/* Game iframe bridge. Keep model configuration and the contact book in the host. */
(() => {
  'use strict';
  if (typeof chars === 'undefined') return;
  const origin = location.origin === 'null' ? '*' : location.origin;
  const controllers = new Set();
  let frame = null;
  const style = document.createElement('style');
  style.textContent = `
    #night-market-frame {
      position: fixed; inset: 0; width: 100%; height: 100%; border: 0;
      z-index: 2147483646; background: #241b26;
    }
    @media (orientation: portrait) {
      #night-market-frame {
        inset: 0 auto auto 100%; width: 100dvh; height: 100vw;
        transform-origin: 0 0; transform: rotate(90deg);
      }
    }
  `;
  document.head.append(style);

  function orient(enabled) {
    try { window.PhoneNative?.postMessage(JSON.stringify({event:'town_orientation', enabled})); }
    catch (error) { console.warn(error); }
  }

  function close() {
    if (!frame) return;
    for (const controller of controllers) controller.abort();
    frame.remove();
    frame = null;
    orient(false);
    document.getElementById('ghList')?.querySelector('[data-night-market-card]')?.focus();
  }

  window.__openNightMarket = () => {
    if (frame) return;
    frame = document.createElement('iframe');
    frame.id = 'night-market-frame';
    frame.title = '灯下小串';
    frame.src = 'night-market/index.html';
    document.body.append(frame);
    orient(true);
    frame.focus();
  };

  window.__closeNightMarket = () => {
    if (!frame) return false;
    const previous = frame;
    frame.contentWindow.postMessage({channel:'night-market-host', type:'exit-request'}, origin);
    setTimeout(() => { if (frame === previous) close(); }, 300);
    return true;
  };

  function clean(value, limit = 180) {
    return typeof value === 'string' ? value.trim().slice(0,limit) : '';
  }

  function parse(raw) {
    return JSON.parse(raw.trim().replace(/^```(?:json)?\s*/i,'').replace(/\s*```$/,''));
  }

  async function prompt(messages) {
    const config = activeApi();
    if (!config) throw new Error('请先在小爱机设置里配置模型。');
    const controller = new AbortController();
    controllers.add(controller);
    const timeout = setTimeout(() => controller.abort(), 19000);
    try {
      return clean(await sendChatRaw(config, messages, {auxiliary:true, maxTokens:450, signal:controller.signal}), 3000);
    } finally {
      clearTimeout(timeout);
      controllers.delete(controller);
    }
  }

  const roleSetup = role => '你是' + (role.name || role.remark || '来帮忙的朋友') + '。' +
    clean(role.persona || role.setting || role.desc || role.bio,4000) +
    '\n你和用户在温馨的夜市烧烤摊。用简体中文简短自然回应，保持人设。';

  async function chat(data, role) {
    const scene = data.scene === 'service' ? '摊位正在营业。' : '在初始摊位歇脚。';
    const style = {chat:'自然接话。', idle:'在忙碌间隙主动说一句生活化的话。', gift:'收到这份礼物后自然回应。'}[data.intent] || '自然接话。';
    const history = Array.isArray(data.history) ? data.history.slice(-8).filter(item =>
      ['assistant','user'].includes(item?.role) && typeof item.content === 'string'
    ).map(item => ({role:item.role, content:clean(item.content,500)})) : [];
    const reply = await prompt([
      {role:'system',content:roleSetup(role) + scene + style + '只输出一句或两句对话。'},
      ...history,
      {role:'user',content:clean(data.text,500)}
    ]);
    if (!reply) throw new Error('角色没有返回文字。');
    return {text:clean(reply,220)};
  }

  async function errand(data, role) {
    const options = Array.isArray(data.options) ? data.options.slice(0,22).filter(item =>
      /^(food-([1-9]|1[0-8])|scallion|cilantro|chili|cumin)$/.test(item?.id) && clean(item.name,30)
    ).map(item => ({id:item.id,name:clean(item.name,30)})) : [];
    if (!options.some(item => item.id === data.item?.id)) throw new Error('这份食材还没解锁。');
    const request = options.find(item => item.id === data.item.id);
    const raw = await prompt([
      {role:'system',content:roleSetup(role) + '你负责帮忙拿食材或调料。照要求选库里的东西，按角色性格说一句。你可以选错，拿错会实际递出你选的物品。只输出 JSON 对象 {"item":"库存ID","text":"一句话"}。'},
      {role:'user',content:JSON.stringify({request,options})}
    ]);
    const result = parse(raw);
    if (!options.some(item => item.id === result.item)) throw new Error('角色没从现有食材里选出来，可以再叫一次。');
    return {item:result.item,text:clean(result.text)};
  }

  async function customers(data) {
    if (!Array.isArray(data.orders) || !data.orders.length) return [];
    const orders = data.orders.slice(0,3).map(order => ({
      id:Number(order.id), persona:clean(order.persona,100),
      order:Array.isArray(order.order) ? order.order.slice(0,2).map(item => clean(item,45)) : []
    }));
    const raw = await prompt([
      {role:'system',content:'为温馨夜市经营游戏写随机访客的台词。按给出的顾客人设生成有差异的语气和简短碎碎念。小女孩可以聊琐事，急性子可以抱怨。保留订单信息，每人说一句简体中文。只输出 JSON 数组 [{"id":数字,"text":"顾客台词"}]。'},
      {role:'user',content:JSON.stringify(orders)}
    ]);
    const parsed = parse(raw);
    return Array.isArray(parsed) ? parsed.slice(0,3).filter(item =>
      orders.some(order => order.id === item?.id) && clean(item.text)
    ).map(item => ({id:item.id,text:clean(item.text,65)})) : [];
  }

  addEventListener('message', async event => {
    const data = event.data;
    if (!frame || event.source !== frame.contentWindow || (origin !== '*' && event.origin !== origin) || data?.channel !== 'night-market') return;
    const source = event.source;
    const reply = payload => {
      if (source === frame?.contentWindow) source.postMessage({channel:'night-market-host', ...payload}, origin);
    };
    if (data.type === 'exit') {
      close();
      return;
    }
    if (data.type === 'roster') {
      reply({type:'roster', roles:chars.filter(role => role?.id != null).map(role =>
        ({id:String(role.id), name:clean(role.remark || role.name,80) || '友人'})
      )});
      return;
    }
    if (!['chat','errand','customers'].includes(data.type) || !Number.isSafeInteger(data.id)) return;
    try {
      const role = chars.find(role => String(role?.id) === data.role);
      if (data.type !== 'customers' && !role) throw new Error('通讯录里找不到这位角色。');
      const value = data.type === 'chat' ? await chat(data, role) :
        data.type === 'errand' ? await errand(data, role) : await customers(data);
      reply({type:'reply', id:data.id, value});
    } catch (error) {
      reply({type:'reply', id:data.id, error:error.name === 'AbortError' ? '模型回应超时，可以再试一次。' :
        (error instanceof SyntaxError ? '模型返回的内容暂时无法识别，可以再试一次。' : clean(error.message,130))});
    }
  });
})();
