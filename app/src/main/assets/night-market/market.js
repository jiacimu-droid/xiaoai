(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const html = value => String(value ?? '').replace(/[&<>"']/g, c => (
    {'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]
  ));
  const VERSION = 'xiaoai.night-market.1';
  const RENT = 100;
  const DEFAULT_LOOK = {body:'body-1', front:'front-1', rear:'rear-1', clothes:'clothes-1', shoes:'shoes-1'};
  const layers = [
    ['head', '头部配件'], ['front', '初始头发'], ['hairpin', '后发配件'], ['clothes', '衣服'],
    ['shoes', '鞋子'], ['body', '初始人模'], ['rear', '后发'], ['accessory', '配件']
  ];
  const wardrobe = window.NightWardrobe;
  const food = [
    '五花肉','鸡肉','牛肉','烤肠','玉米','香菇','青椒','茄子','豆腐','鱼丸','虾串','鱿鱼',
    '培根葱卷','小番茄','土豆','秋葵','杏鲍菇','藕片'
  ].map((name, i) => ({
    id:'food-' + (i + 1), name, price:i < 8 ? 0 : 115 + (i - 8) * 10,
    income:36 + (i % 4) * 6 + (i >= 8 ? 12 : 0),
    art:'art/sprites/' + (i < 9 ? 'food-' + (i + 1) : 'extra-' + (i - 8)) + '.webp'
  }));
  const flavors = [
    {id:'scallion', name:'葱花', price:0, icon:'🌱'},
    {id:'cilantro', name:'香菜', price:0, icon:'🌿'},
    {id:'chili', name:'辣椒', price:95, icon:'🌶️'},
    {id:'cumin', name:'孜然', price:95, icon:'🟤'}
  ];
  const goods = ['星星挂件','小猫糖包','兔兔灯','木头小凳','山茶花盆','柿子灯'].map((name,i) => ({
    id:'gift-' + (i + 1), name, art:'art/sprites/gifts-' + (i + 1) + '.webp', price:[55,45,80,110,140,160][i],
    kind:i < 3 ? 'gift' : 'decor'
  }));
  const items = new Map([...food, ...flavors, ...goods, ...wardrobe].map(item => [item.id, item]));
  const profiles = [
    {name:'小铃', persona:'拿着风车的小女孩，喜欢碎碎念', lines:['风车一吹就转，好神奇！','我要挑一串香香的。']},
    {name:'林加', persona:'刚下班的职员，忙了一天', lines:['刚下班，闻着香味就过来了。','今晚总算能吃口热的。']},
    {name:'周爷爷', persona:'习惯来夜市散步的老人，慢性子', lines:['你慢慢烤，我先在这儿歇会儿。','这灯一亮，就知道该出来走走啦。']},
    {name:'阿锐', persona:'急性子的骑手，脾气冲、会抱怨', lines:['老板可别把我这单忘了啊！','还要多久？我在这儿等着呢。']},
    {name:'小棠', persona:'背着笔记本的大学生，有些害羞', lines:['嗯……我想要这几串。','味道好香，我能在这儿等等吗？']},
    {name:'方阿姨', persona:'热心爽朗的街坊，笑声很大', lines:['哎哟，老远就闻着香啦！','我来照顾照顾你的小摊。']}
  ];

  function fresh() {
    return {day:1, balance:400, earned:0, owned:{}, looks:{}, cast:[], lead:'model', shift:null, summary:null};
  }

  function load() {
    try {
      const saved = JSON.parse(localStorage.getItem(VERSION));
      return saved && saved.owned && saved.looks && Array.isArray(saved.cast) ? {...fresh(), ...saved} : fresh();
    } catch {
      return fresh();
    }
  }

  let state = load();
  let roster = [];
  let rosterLoaded = false;
  let page = 'home';
  let selected = null;
  let requestedStock = null;
  let errandTicket = 0;
  let panelKind, shopTab = 'food', wardrobeLayer = 'body', wardrobeRole;
  let idleAt = 30;
  let pendingIdle = false;
  let pulseSinceSave = 0;
  let toastTimer;
  const histories = new Map();
  const pending = new Map();
  let requestId = 0;
  const embedded = parent !== window;
  const hostOrigin = location.origin === 'null' ? '*' : location.origin;
  const post = (type, fields = {}) => {
    if (embedded) parent.postMessage({channel:'night-market', type, ...fields}, hostOrigin);
  };
  const has = item => !item.price || (state.owned[item.id] || 0) > 0;
  const roleName = id => roster.find(role => role.id === id)?.name || (id === 'model' ? '初始人模' : '角色');
  const actorIds = () => state.cast.length ? state.cast : ['model'];

  function save() {
    try {
      localStorage.setItem(VERSION, JSON.stringify(state));
    } catch {
      notify('存档空间不足，本次操作暂时保留在当前页面。');
    }
  }

  function notify(message) {
    clearTimeout(toastTimer);
    $('toast').textContent = message;
    toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2600);
  }

  function caption(message, role) {
    $('caption').textContent = role ? roleName(role) + '：' + message : message;
  }

  function ask(type, payload, timeout = 22000) {
    if (!embedded) return Promise.reject(new Error('在小爱机内打开，才能调用角色模型。'));
    return new Promise((resolve,reject) => {
      const id = ++requestId;
      const timer = setTimeout(() => {
        pending.delete(id);
        reject(new Error('角色暂时没有回应。'));
      }, timeout);
      pending.set(id, {resolve,reject,timer});
      post(type, {...payload, id});
    });
  }

  addEventListener('message', event => {
    const data = event.data;
    if (event.source !== parent || (hostOrigin !== '*' && event.origin !== hostOrigin) || data?.channel !== 'night-market-host') return;
    if (data.type === 'exit-request') {
      closeGame();
      return;
    }
    if (data.type === 'roster') {
      roster = data.roles.map(role => ({id:String(role.id), name:String(role.name)}));
      rosterLoaded = true;
      state.cast = state.cast.filter(id => roster.some(role => role.id === id));
      if (!actorIds().includes(state.lead)) state.lead = actorIds()[0];
      if (state.shift?.staff && !roster.some(role => role.id === state.shift.staff)) state.shift.staff = null;
      if (state.shift && !state.shift.customers.length && state.shift.arrival <= 0) newWave();
      save();
      render();
      if ($('panel').open && panelKind === 'cast') renderPanel();
      return;
    }
    if (data.type !== 'reply') return;
    const request = pending.get(data.id);
    if (!request) return;
    clearTimeout(request.timer);
    pending.delete(data.id);
    if (data.error) request.reject(new Error(data.error));
    else request.resolve(data.value);
  });

  function avatar(id) {
    const look = {...DEFAULT_LOOK, ...state.looks[id]};
    return '<div class="avatar" aria-hidden="true">' + [...layers].reverse().map(([layer]) => {
      const item = items.get(look[layer]);
      if (!item || !has(item)) return '';
      const [x,y,w,h] = item.bounds.map(value => value / 11.52);
      return '<img src="art/wardrobe/' + item.id + '.webp" alt="" draggable="false" style="left:' + x + '%;top:' + y + '%;width:' + w + '%;height:' + h + '%">';
    }).join('') + '</div>';
  }

  function itemImage(item) {
    const art = item.layer ? 'art/wardrobe/' + item.id + '.webp' : item.art;
    return art ? '<img src="' + art + '" alt="" draggable="false">' : '<span class="tile-icon">' + (item.icon || '×') + '</span>';
  }

  function render() {
    const shift = state.shift;
    $('market').classList.toggle('is-service', page === 'service');
    $('home').hidden = page !== 'home';
    $('service').hidden = page !== 'service';
    $('day').textContent = '第 ' + state.day + ' 天';
    $('balance').textContent = '¥ ' + state.balance.toLocaleString('zh-CN');
    $('earnings').textContent = '今日收入 ¥' + state.earned;
    const cast = actorIds();
    const chatIds = cast.filter(id => id !== 'model');
    $('cast').innerHTML = cast.map(id => '<button class="actor' + (state.lead === id ? ' active' : '') + '" data-role="' + html(id) + '" aria-label="' + html(roleName(id)) + '">' + avatar(id) + '<span>' + html(roleName(id)) + '</span></button>').join('');
    const speaker = chatIds.includes(state.lead) ? state.lead : chatIds[0];
    $('speaker').innerHTML = chatIds.length ? chatIds.map(id => '<option value="' + html(id) + '">' + html(roleName(id)) + '</option>').join('') : '<option value="">未选角色</option>';
    $('speaker').value = speaker || '';
    $('message').placeholder = speaker ? '和角色说句话…' : '选择角色后就能聊天';
    $('message').disabled = !speaker;
    $('chat').querySelector('button').disabled = !speaker;
    $('solo').textContent = shift ? '继续营业' : '单人营业';
    $('duo').hidden = !!shift;
    $('decorations').innerHTML = goods.filter(item => item.kind === 'decor' && has(item)).map(item => '<img src="' + item.art + '" alt="' + item.name + '" title="' + item.name + '">').join('');
    $('gifts').innerHTML = goods.filter(item => item.kind === 'gift' && has(item)).map(item =>
      '<button data-gift="' + item.id + '" title="拖给角色，或先轻点礼物再点角色" aria-label="' + item.name + '">' +
      itemImage(item) + '<span>×' + state.owned[item.id] + '</span></button>'
    ).join('');
    if (page === 'service' && shift) renderService();
    markSelection();
  }

  function panel(title, kind) {
    panelKind = kind;
    $('panel-title').textContent = title;
    if (!$('panel').open) $('panel').showModal();
    renderPanel();
  }

  function tile(item, attr, text, active = false) {
    return '<button class="tile" ' + attr + ' aria-pressed="' + active + '">' +
      itemImage(item) + '<span>' + html(item.name) + (text ? '<br><small>' + html(text) + '</small>' : '') + '</span></button>';
  }

  function renderPanel() {
    const body = $('panel-body');
    if (panelKind === 'cast') {
      body.innerHTML = !roster.length ? '<p>' + (rosterLoaded || !embedded ? '小爱机通讯录里还没有可选角色。' : '正在读取小爱机通讯录…') + '</p>' :
        '<p>可选三位角色同场。点一下人模就能切换聊天对象。</p><div class="choices">' +
        roster.map(role => '<button data-cast="' + html(role.id) + '" aria-pressed="' + state.cast.includes(role.id) + '">' + html(role.name) + '</button>').join('') + '</div>';
    } else if (panelKind === 'wardrobe') {
      const ids = actorIds();
      if (!ids.includes(wardrobeRole)) wardrobeRole = state.lead;
      const look = {...DEFAULT_LOOK, ...state.looks[wardrobeRole]};
      const cloth = wardrobe.filter(item => item.layer === wardrobeLayer && has(item));
      body.innerHTML = '<div class="choices">' + ids.map(id => '<button data-wardrobe-role="' + html(id) +
        '" aria-pressed="' + (id === wardrobeRole) + '">' + html(roleName(id)) + '</button>').join('') +
        '</div><div class="panel-columns"><div class="panel-avatar">' + avatar(wardrobeRole) + '</div><div><div class="tabs">' +
        layers.map(([key,name]) => '<button data-layer="' + key + '" aria-pressed="' + (key === wardrobeLayer) + '">' + name + '</button>').join('') +
        '</div><div class="tiles">' + (wardrobeLayer === 'body' ? '' :
          tile({name:'不佩戴',icon:'×'}, 'data-wear="none"', '', !look[wardrobeLayer])) +
        cloth.map(item => tile(item, 'data-wear="' + item.id + '"', '', look[wardrobeLayer] === item.id)).join('') +
        '</div></div></div>';
    } else if (panelKind === 'shop') {
      const tabs = [['food','新食材'], ['flavor','调料'], ['wear','服饰'], ['gift','礼物'], ['decor','家具']];
      const list = {food, flavor:flavors, wear:wardrobe, gift:goods.filter(i => i.kind === 'gift'), decor:goods.filter(i => i.kind === 'decor')}[shopTab];
      body.innerHTML = '<div class="tabs">' + tabs.map(([key,title]) =>
        '<button data-shop-tab="' + key + '" aria-pressed="' + (key === shopTab) + '">' + title + '</button>').join('') +
        '</div><p>余额 ¥' + state.balance + '</p><div class="tiles">' + list.filter(item => item.price).map(item =>
          tile(item, 'data-buy="' + item.id + '"' + (has(item) && item.kind !== 'gift' || state.balance < item.price ? ' disabled' : ''),
            item.kind === 'gift' ? '¥' + item.price + ' · 持有 ' + (state.owned[item.id] || 0) : has(item) ? '已拥有' : '¥' + item.price)
        ).join('') + '</div>';
    } else if (panelKind === 'background') {
      body.innerHTML = '<div class="choices"><button data-wallpaper="pick">从相册选图</button><button data-wallpaper="reset">恢复内置背景</button></div>';
    } else if (panelKind === 'staff') {
      const ids = state.cast.length ? state.cast : roster.map(role => role.id);
      body.innerHTML = ids.length ? '<p>你负责烤串，角色负责按你的要求递食材和调料。</p><div class="choices">' +
        ids.map(id => '<button data-staff="' + html(id) + '">' + html(roleName(id)) + '</button>').join('') +
        '</div>' : '<p>请先在小爱机通讯录添加角色。</p>';
    } else if (panelKind === 'errand') {
      body.innerHTML = '<p>请' + html(roleName(state.shift.staff)) + '帮你拿：</p><div class="tiles">' +
        [...food.filter(has), ...flavors.filter(has)].map(item => tile(item, 'data-errand="' + item.id + '"')).join('') + '</div>';
    } else if (panelKind === 'summary') {
      const summary = state.summary;
      body.innerHTML = '<p>营业收入 ¥' + summary.earned + ' · 今日租金 ¥' + RENT +
        ' · 净收益 ¥' + (summary.earned - RENT) + '</p><p>招待 ' + summary.served + ' 位 · 离开 ' + summary.left +
        ' 位 · 余额 ¥' + state.balance + '</p><button class="accent" data-summary="close">回到摊位</button>';
    } else if (panelKind === 'end') {
      body.innerHTML = '<p>现在收摊将结算今天的营业，并扣除 ¥' + RENT + ' 租金。正在等待的订单会结束。</p><div class="choices"><button data-end="yes" class="accent">确认收摊</button><button data-end="no">继续营业</button></div>';
    }
  }

  function renderService() {
    const shift = state.shift;
    const partner = !!shift.staff;
    $('customers').innerHTML = shift.customers.map(order => {
      const profile = profiles[order.profile];
      const text = order.lines.map(line => (line.done ? '✓ ' : '') + items.get(line.food).name +
        ' · ' + (line.flavor === 'plain' ? '原味' : items.get(line.flavor).name)).join(' / ');
      return '<button class="customer" data-customer="' + order.id + '" aria-label="' + profile.name + '，' + html(text) + '">' +
        '<img src="art/sprites/customers-' + (order.profile + 1) + '.webp" alt="" draggable="false">' +
        '<span class="customer-says" data-line="' + order.id + '">' + html(order.words) + '</span>' +
        '<span class="ticket"><span>' + profile.name + '</span><b>' + html(text) + '</b>' +
        '<meter min="0" max="100" low="25" optimum="100" aria-label="顾客耐心" data-patience="' + order.id + '"></meter></span></button>';
    }).join('');
    $('grill').innerHTML = shift.grill.map((slot,i) =>
      '<button class="grill-slot" data-slot="' + i + '" aria-label="' +
      (slot ? items.get(slot.food).name : '空烤位 ' + (i + 1)) + '">' +
      (slot ? itemImage(items.get(slot.food)) + '<small></small><progress aria-label="烤制进度" max="100"></progress>' : '') +
      '</button>'
    ).join('');
    $('stock-title').textContent = partner ? roleName(shift.staff) + '递来的食材' : '食材箱';
    $('assistant-pick').hidden = !partner;
    const stock = partner ? (requestedStock && food.some(item => item.id === requestedStock) ? [items.get(requestedStock)] : []) : food.filter(has);
    $('stock').innerHTML = stock.map(item =>
      '<button class="food" data-food="' + item.id + '" aria-label="' + item.name + '">' + itemImage(item) + '<span>' + item.name + '</span></button>'
    ).join('');
    if (partner && !stock.length) $('stock').textContent = '请角色拿食材';
    $('seasonings').innerHTML = flavors.map(item => {
      const available = has(item) && (!partner || requestedStock === item.id);
      return '<button data-flavor="' + item.id + '"' + (available ? '' : ' disabled') + ' title="' +
        (has(item) ? item.name : '商城解锁') + '">' + (has(item) ? html(item.name) : '＋') + '</button>';
    }).join('');
    $('end').textContent = shift.wave >= 3 && !shift.customers.length ? '结算' : '收摊';
    refreshClocks();
  }

  function heat(slot) {
    const elapsed = state.shift.clock - slot.started;
    if (elapsed < 9) return ['raw', '未熟', elapsed / 9 * 100];
    if (elapsed < 39) return ['ready', '熟了', (39 - elapsed) / 30 * 100];
    return ['burnt', '烤糊', 0];
  }

  function refreshClocks() {
    const shift = state.shift;
    if (!shift) return;
    for (const order of shift.customers) {
      const meter = $('customers').querySelector('[data-patience="' + order.id + '"]');
      if (meter) meter.value = 100 * (order.until - shift.clock) / order.patience;
    }
    shift.grill.forEach((slot,i) => {
      if (!slot) return;
      const button = $('grill').children[i];
      if (!button?.querySelector('small')) return;
      const [stage,label,progress] = heat(slot);
      button.dataset.stage = stage;
      button.querySelector('small').textContent = label + (slot.flavor ? ' · ' + items.get(slot.flavor).name : '');
      button.querySelector('progress').value = progress;
    });
  }

  function begin(staff = null) {
    if (staff && !state.cast.includes(staff)) {
      state.cast = [staff, ...state.cast].slice(0,3);
      state.lead = staff;
    }
    if (!state.shift) {
      state.earned = 0;
      state.shift = {staff, clock:0, wave:0, served:0, left:0, customers:[], grill:Array(6).fill(null), arrival:0};
      requestedStock = null;
      idleAt = 30;
    } else {
      idleAt = state.shift.clock + 30;
    }
    page = 'service';
    selected = null;
    if (state.shift.wave === 0) newWave();
    save();
    render();
  }

  async function newWave() {
    const shift = state.shift;
    if (!shift || shift.wave >= 3 || shift.customers.length) return;
    shift.wave++;
    const menu = food.filter(has);
    const season = ['plain', ...flavors.filter(has).map(item => item.id)];
    const random = list => list[Math.floor(Math.random() * list.length)];
    const available = profiles.map((_,i) => i);
    const count = Math.min(3, shift.wave + (Math.random() < .4 ? 1 : 0));
    shift.customers = Array.from({length:count}, (_,i) => {
      const profile = available.splice(Math.floor(Math.random() * available.length),1)[0];
      const pairs = i === 0 && shift.wave === 1 ? 1 : 1 + Math.floor(Math.random() * 2);
      const patience = (profile === 3 ? 115 : 145) + (shift.staff ? 35 : 0);
      return {
        id:shift.wave * 10 + i, profile, patience, until:shift.clock + patience, words:random(profiles[profile].lines),
        lines:Array.from({length:pairs}, () => ({food:random(menu).id, flavor:random(season), done:false}))
      };
    });
    save();
    render();
    try {
      const orders = shift.customers.map(order => ({
        id:order.id, persona:profiles[order.profile].persona,
        order:order.lines.map(line => items.get(line.food).name + ' ' + (items.get(line.flavor)?.name || '原味'))
      }));
      const lines = await ask('customers', {orders});
      if (state.shift !== shift || !Array.isArray(lines)) return;
      for (const order of shift.customers) {
        const words = lines.find(line => line.id === order.id)?.text;
        if (!words) continue;
        order.words = words;
        const node = $('customers').querySelector('[data-line="' + order.id + '"]');
        if (node) node.textContent = words;
      }
    } catch {
      // Keep the portrait's built-in dialogue on an offline night.
    }
  }

  function closeShift() {
    const shift = state.shift;
    if (!shift) return;
    state.balance -= RENT;
    state.summary = {earned:state.earned, served:shift.served, left:shift.left + shift.customers.length};
    state.day++;
    state.shift = null;
    state.earned = 0;
    page = 'home';
    selected = null;
    requestedStock = null;
    errandTicket++;
    save();
    render();
    panel('今日营业', 'summary');
  }

  function nextCustomer() {
    const shift = state.shift;
    if (!shift.customers.length) shift.arrival = shift.clock + 3;
  }

  function markSelection() {
    document.querySelectorAll('.selected').forEach(node => node.classList.remove('selected'));
    if (!selected) return;
    const panel = selected.kind === 'slot' ? $('grill') : selected.kind === 'food' ? $('stock') : $('gifts');
    for (const button of panel.querySelectorAll('button')) {
      if (button.dataset[selected.kind] === String(selected.id)) button.classList.add('selected');
    }
  }

  function select(kind,id) {
    if (selected?.kind === kind && selected.id === id) selected = null;
    else selected = {kind,id};
    markSelection();
  }

  function grillFood(foodId, index) {
    const shift = state.shift;
    if (!shift || !food.some(item => item.id === foodId && has(item))) return;
    if (shift.staff && requestedStock !== foodId) return notify('先请角色把食材递过来。');
    if (shift.grill[index]) return notify('这个烤位已经有一串了。');
    shift.grill[index] = {food:foodId, started:shift.clock, flavor:null};
    if (shift.staff) requestedStock = null;
    selected = {kind:'slot', id:index};
    save();
    render();
  }

  function seasonSlot(flavor, index) {
    const shift = state.shift;
    const slot = shift?.grill[index];
    if (!slot) return notify('先选中烤架上的一串。');
    if (!flavors.some(item => item.id === flavor && has(item)) || (shift.staff && requestedStock !== flavor)) return;
    if (heat(slot)[0] === 'burnt') return notify('这串已经烤糊了。');
    slot.flavor = flavor;
    if (shift.staff) requestedStock = null;
    save();
    render();
  }

  function serve(index, id) {
    const shift = state.shift;
    const slot = shift?.grill[index];
    const order = shift?.customers.find(entry => entry.id === id);
    if (!slot || !order) return;
    const stage = heat(slot)[0];
    if (stage !== 'ready') return notify(stage === 'raw' ? '还没烤熟，再等一下。' : '这串糊了，可以丢掉。');
    const line = order.lines.find(line => !line.done && line.food === slot.food && line.flavor === (slot.flavor || 'plain'));
    if (!line) return notify('这串和订单上的食材或调料对不上。');
    line.done = true;
    shift.grill[index] = null;
    selected = null;
    if (order.lines.every(line => line.done)) {
      const income = order.lines.reduce((sum,line) => sum + items.get(line.food).income, 0);
      state.balance += income;
      state.earned += income;
      shift.served++;
      shift.customers = shift.customers.filter(entry => entry !== order);
      notify(profiles[order.profile].name + '结账 ¥' + income);
      nextCustomer();
    }
    save();
    render();
  }

  function discard(index) {
    if (!state.shift?.grill[index]) return notify('先选择要丢弃的烤串。');
    state.shift.grill[index] = null;
    selected = null;
    save();
    render();
  }

  function gift(id, role) {
    const item = items.get(id);
    if (!item || !has(item) || item.kind !== 'gift') return;
    if (role === 'model' || !state.cast.includes(role)) return notify('先选择要送礼的角色。');
    state.owned[id]--;
    selected = null;
    save();
    render();
    notify('把' + item.name + '送给了' + roleName(role));
    converse(role, '我送给你一个' + item.name + '。', 'gift');
  }

  async function converse(role, text, intent = 'chat') {
    if (!role || role === 'model') return;
    const history = histories.get(role) || [];
    try {
      const result = await ask('chat', {role, text, intent, scene:page, history:history.slice(-8)});
      if (result?.text) {
        history.push({role:'user', content:text}, {role:'assistant', content:result.text});
        histories.set(role, history.slice(-8));
        caption(result.text, role);
      }
    } catch (error) {
      if (intent !== 'idle') caption(error.message);
    }
  }

  async function fetchStock(id) {
    const shift = state.shift;
    if (!shift?.staff) return;
    const item = items.get(id);
    if (!item || !has(item)) return;
    const ticket = ++errandTicket;
    const options = [...food.filter(has), ...flavors.filter(has)].map(item => ({id:item.id, name:item.name}));
    caption('正在取' + item.name + '…', shift.staff);
    try {
      const result = await ask('errand', {role:shift.staff, item:{id,name:item.name}, options});
      if (state.shift !== shift || errandTicket !== ticket) return;
      if (!options.some(entry => entry.id === result?.item)) {
        caption(result?.text || '没有拿到食材，请再叫我一声。', shift.staff);
        return;
      }
      requestedStock = result.item;
      caption(result.text || '拿来' + items.get(result.item).name + '了。', shift.staff);
      if (result.item !== id) notify('拿来的是' + items.get(result.item).name + '，可以请角色重拿。');
      render();
    } catch (error) {
      if (state.shift === shift && errandTicket === ticket) caption(error.message);
    }
  }

  function closeGame() {
    save();
    if (embedded) post('exit');
    else if (page === 'service') {
      page = 'home';
      selected = null;
      render();
    }
  }

  function applyBackdrop(data) {
    if (data) $('market').style.setProperty('--wallpaper', 'url("' + data + '")');
    else $('market').style.removeProperty('--wallpaper');
  }

  $('background-file').addEventListener('change', async event => {
    const input = event.target;
    const file = input.files[0];
    if (!file) return;
    const url = URL.createObjectURL(file);
    try {
      const im = new Image();
      im.src = url;
      await im.decode();
      const ratio = Math.min(1, 1440 / Math.max(im.width, im.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(im.width * ratio));
      canvas.height = Math.max(1, Math.round(im.height * ratio));
      canvas.getContext('2d').drawImage(im,0,0,canvas.width,canvas.height);
      const wallpaper = canvas.toDataURL('image/webp', .83);
      localStorage.setItem(VERSION + '.wallpaper', wallpaper);
      applyBackdrop(wallpaper);
      $('panel').close();
    } catch {
      notify('这张图片无法保存，请换一张。');
    } finally {
      URL.revokeObjectURL(url);
      input.value = '';
    }
  });

  $('chat').addEventListener('submit', event => {
    event.preventDefault();
    const role = $('speaker').value;
    const text = $('message').value.trim();
    if (!text || !role) return;
    $('message').value = '';
    converse(role, text);
  });
  $('speaker').addEventListener('change', () => {
    state.lead = $('speaker').value;
    save();
    render();
  });
  $('panel-close').onclick = () => $('panel').close();
  $('cast-pick').onclick = () => panel('选择一起逛夜市的角色','cast');
  $('shop').onclick = () => panel('夜市商城','shop');
  $('wardrobe').onclick = () => {
    wardrobeRole = state.lead;
    panel('衣橱和捏脸','wardrobe');
  };
  $('background').onclick = () => panel('初始界面背景','background');
  $('solo').onclick = () => begin();
  $('duo').onclick = () => panel('选择帮厨角色','staff');
  $('assistant-pick').onclick = () => panel('帮我拿一下','errand');
  $('exit').onclick = closeGame;
  $('trash').onclick = () => discard(selected?.kind === 'slot' ? selected.id : -1);
  $('end').onclick = () => {
    if (state.shift.wave >= 3 && !state.shift.customers.length) closeShift();
    else panel('收摊', 'end');
  };

  $('panel-body').addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if ('cast' in data) {
      const id = data.cast;
      if (state.cast.includes(id)) state.cast = state.cast.filter(role => role !== id);
      else if (state.cast.length < 3) state.cast.push(id);
      else return notify('一次最多放三位角色。');
      if (!actorIds().includes(state.lead)) state.lead = actorIds()[0];
    } else if ('wardrobeRole' in data) {
      wardrobeRole = data.wardrobeRole;
    } else if ('layer' in data) {
      wardrobeLayer = data.layer;
    } else if ('wear' in data) {
      const item = items.get(data.wear);
      if (data.wear === 'none' && wardrobeLayer !== 'body' || item?.layer === wardrobeLayer && has(item)) {
        state.looks[wardrobeRole] = {...DEFAULT_LOOK, ...state.looks[wardrobeRole], [wardrobeLayer]:item?.id || null};
      }
    } else if ('shopTab' in data) {
      shopTab = data.shopTab;
    } else if ('buy' in data) {
      const item = items.get(data.buy);
      if (!item?.price || state.balance < item.price || has(item) && item.kind !== 'gift') return;
      state.balance -= item.price;
      state.owned[item.id] = (state.owned[item.id] || 0) + 1;
      notify('已买下' + item.name);
    } else if ('wallpaper' in data) {
      if (data.wallpaper === 'pick') $('background-file').click();
      else {
        localStorage.removeItem(VERSION + '.wallpaper');
        applyBackdrop(null);
        $('panel').close();
      }
      return;
    } else if ('staff' in data) {
      $('panel').close();
      begin(data.staff);
      return;
    } else if ('errand' in data) {
      $('panel').close();
      fetchStock(data.errand);
      return;
    } else if ('summary' in data || 'end' in data) {
      $('panel').close();
      if (data.end === 'yes') closeShift();
      return;
    }
    save();
    render();
    renderPanel();
  });

  let drag, swallowClick = false;
  function transfer(source, target) {
    const from = source.dataset;
    const to = target?.dataset;
    if (!to) return;
    if (from.food && 'slot' in to) grillFood(from.food, Number(to.slot));
    if (from.flavor && 'slot' in to) seasonSlot(from.flavor, Number(to.slot));
    if ('slot' in from && 'customer' in to) serve(Number(from.slot),Number(to.customer));
    if ('slot' in from && target.id === 'trash') discard(Number(from.slot));
    if (from.gift && 'role' in to) gift(from.gift,to.role);
  }

  $('market').addEventListener('pointerdown', event => {
    const source = event.target.closest('[data-food],[data-slot],[data-gift],[data-flavor]');
    if (!source || source.disabled || event.button !== 0) return;
    if (source.dataset.slot !== undefined && !state.shift?.grill[Number(source.dataset.slot)]) return;
    drag = {source, id:event.pointerId, x:event.clientX, y:event.clientY};
  });
  addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    if (!drag.ghost && Math.hypot(event.clientX - drag.x, event.clientY - drag.y) > 8) {
      drag.ghost = document.createElement('div');
      drag.ghost.className = 'drag-ghost';
      drag.ghost.textContent = drag.source.getAttribute('aria-label') || drag.source.textContent;
      document.body.append(drag.ghost);
      drag.source.setPointerCapture(event.pointerId);
    }
    if (drag.ghost) drag.ghost.style.transform = 'translate(' + (event.clientX + 12) + 'px,' + (event.clientY + 12) + 'px)';
  });
  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    const {source,ghost} = drag;
    drag = null;
    if (!ghost) return;
    ghost.remove();
    if (event.type === 'pointerup') {
      swallowClick = true;
      setTimeout(() => { swallowClick = false; },0);
      const target = document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-slot],[data-customer],[data-role],#trash');
      transfer(source,target);
    }
  }
  addEventListener('pointerup', finishDrag);
  addEventListener('pointercancel', finishDrag);
  $('market').addEventListener('click', event => {
    if (swallowClick) {
      event.stopImmediatePropagation();
      return;
    }
    const button = event.target.closest('button');
    if (!button) return;
    const data = button.dataset;
    if (data.role) {
      if (selected?.kind === 'gift') gift(selected.id,data.role);
      else {
        state.lead = data.role;
        save();
        render();
      }
    } else if (data.gift) {
      select('gift',data.gift);
    } else if (data.food) {
      select('food',data.food);
    } else if (data.slot !== undefined) {
      const index = Number(data.slot);
      if (selected?.kind === 'food') grillFood(selected.id,index);
      else if (state.shift?.grill[index]) select('slot',index);
    } else if (data.flavor) {
      seasonSlot(data.flavor, selected?.kind === 'slot' ? selected.id : -1);
    } else if (data.customer) {
      if (selected?.kind === 'slot') serve(selected.id,Number(data.customer));
      else notify('先选择一串烤好的串，再递给顾客。');
    }
  }, true);

  let lastTick = performance.now();
  setInterval(() => {
    const now = performance.now();
    const elapsed = Math.min(.5, (now - lastTick) / 1000);
    lastTick = now;
    const shift = state.shift;
    if (!shift || page !== 'service' || document.hidden || $('panel').open) return;
    shift.clock += elapsed;
    pulseSinceSave += elapsed;
    const expired = shift.customers.filter(order => order.until <= shift.clock).length;
    if (expired) {
      shift.left += expired;
      shift.customers = shift.customers.filter(order => order.until > shift.clock);
      notify(expired === 1 ? '有一位顾客等不及，先走了。' : '有顾客等不及，先走了。');
      nextCustomer();
      save();
      render();
    }
    if (!shift.customers.length && shift.wave < 3 && shift.arrival <= shift.clock) newWave();
    if (!shift.customers.length && shift.wave === 3 && shift.arrival <= shift.clock) closeShift();
    if (shift.staff && shift.clock >= idleAt && !pendingIdle && state.shift === shift) {
      idleAt = shift.clock + 65;
      pendingIdle = true;
      converse(shift.staff, '趁我们烤串，闲聊一句吧。', 'idle').finally(() => { pendingIdle = false; });
    }
    if (pulseSinceSave >= 5) {
      pulseSinceSave = 0;
      save();
    }
    refreshClocks();
  }, 240);
  addEventListener('pagehide', save);
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(); });
  try { applyBackdrop(localStorage.getItem(VERSION + '.wallpaper')); } catch {}
  render();
  post('roster');
})();
