const installReplyRange=require('./fixtures/reply-range.cjs');
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../app/src/main/assets/floating-window.js'), 'utf8');
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

function run() {
  const events = [], translations = [], sent = [];
  let now = 1000, timerId = 0;
  const timers = new Map();
  function advance(ms) {
    const target = now + ms;
    while (true) {
      const next = [...timers.entries()].filter(([, t]) => t.at <= target).sort((a, b) => a[1].at - b[1].at)[0];
      if (!next) break;
      timers.delete(next[0]);
      now = next[1].at;
      next[1].fn();
    }
    now = target;
  }
  const character = {id: 'r1', name: '江渡', msgs: [
    {role: 'a', type: 'text', content: '第一条回复'},
    {role: 'a', type: 'text', content: '最新回复\n'.repeat(100)},
    {role: 'u', type: 'text', content: '用户的消息'}
  ]};
  const context = {
    window: {PhoneNative: {postMessage: value => events.push(JSON.parse(value))}},
    cur: character, callChar: character, callPhase: 'idle', callLog: [],
    callBusy: false, callVideoOn: false,
    xaSanitize: value => value.trim(),
    activeApi: () => ({url: 'https://configured.example', key: 'configured'}),
    sendChatRaw: (cfg, messages, options) => new Promise(resolve => translations.push({cfg, messages, options, resolve})),
    sendUser: value => sent.push(['chat', value]),
    callSay: async value => { sent.push(['call', value]); },
    Date: {now: () => now}, AbortController,
    setTimeout: (fn, ms) => { const id = ++timerId; timers.set(id, {fn, at: now + ms}); return id; },
    clearTimeout: id => timers.delete(id)
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  const api = context.window.XaFloating;
  return {api, events, translations, sent, context, advance,
    captions: () => events.filter(item => item.event === 'floating_caption').map(item => item.data)};
}

test('mini chat publishes a long latest reply and only sends to the current conversation', async () => {
  const {api, events, context, sent} = run();
  api.setMode('panel', true, true);
  await flush();
  const state = events.at(-1).data;
  assert.equal(state.text, context.cur.msgs[1].content);
  assert.equal(api.send(state.key, ' 你好 '), true);
  context.callPhase = 'connected';
  context.callLog.push({role: 'ta', text: '可以听见我吗？'});
  api.callChanged();
  assert.equal(api.send(state.key, '过期的目标'), false);
  await flush();
  const call = events.at(-1).data;
  assert.equal(call.call, true);
  assert.equal(call.text, '可以听见我吗？');
  assert.equal(api.send(call.key, '继续通话'), true);
  assert.deepEqual(sent, [['chat', '你好'], ['call', '继续通话']]);
});

test('Chinese speech displays immediately using native simplification and no model call', () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('今晚會夢見妳。'));
  assert.deepEqual(captions(), []);
  audio.dispatchEvent(new Event('playing'));
  assert.deepEqual(captions().at(-1), {text: '今晚會夢見妳。', simplify: true, remaining: null});
  assert.equal(translations.length, 0);
  audio.dispatchEvent(new Event('ended'));
  assert.equal(captions().at(-1).remaining, 3500);
});

test('kanji-only Japanese uses the subtitle translator when the role speaks Japanese', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  context.callChar.speakLang = '日本語';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('深夜特急'), true);
  assert.equal(translations[0].messages[1].content, '深夜特急');
  translations[0].resolve('深夜特快列车');
  await flush();
  assert.deepEqual(captions(), []);
  audio.dispatchEvent(new Event('playing'));
  assert.deepEqual(captions().at(-1), {text: '深夜特快列车', simplify: true, remaining: null});
  audio.dispatchEvent(new Event('ended'));
  assert.equal(captions().at(-1).remaining, null);
  api.finishTurn();
  assert.equal(captions().at(-1).remaining, 3500);
});

test('a slow translation gets a full reading window even when the original audio ended', async () => {
  const {api, captions, context, translations, advance} = run();
  api.setMode('panel', true, true);
  context.callPhase = 'connected';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('また明日。'));
  audio.dispatchEvent(new Event('playing'));
  assert.match(captions().at(-1).text, /正在翻译/);
  audio.dispatchEvent(new Event('ended'));
  advance(6000);
  translations[0].resolve('明天见。');
  await flush();
  assert.deepEqual(captions().at(-1), {text: '明天见。', simplify: true, remaining: 3500});
});

test('live video and an audio failure can still display the latest simplified caption', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  context.callVideoOn = true;
  const audio = new EventTarget();
  const part = api.prepare('おかえり。');
  translations[0].resolve('回来啦。');
  await flush();
  api.watch(audio, part);
  audio.dispatchEvent(new Event('error'));
  api.silent(part);
  assert.deepEqual(captions().at(-1), {text: '回来啦。', simplify: true, remaining: 3500});
});

test('rapid Japanese lines keep translations and display in speech order even if results arrive out of order', async () => {
  const {api, captions, context, translations, advance} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  context.callChar.speakLang = '日本語';
  for (const line of ['前の声', '次の声', '最後の声']) {
    const audio = new EventTarget();
    api.watch(audio, api.prepare(line));
    audio.dispatchEvent(new Event('playing'));
    audio.dispatchEvent(new Event('ended'));
  }
  assert.equal(translations.length, 3);
  assert.equal(translations[0].options.signal.aborted, false);
  translations[2].resolve('第三句');
  translations[1].resolve('第二句');
  await flush();
  assert.match(captions().at(-1).text, /前の声/);
  translations[0].resolve('第一句');
  await flush();
  assert.deepEqual(captions().at(-1), {text: '第一句', simplify: true, remaining: 3500});
  advance(3499);
  assert.equal(captions().at(-1).text, '第一句');
  advance(1);
  assert.deepEqual(captions().at(-1), {text: '第二句', simplify: true, remaining: 3500});
  advance(3500);
  assert.deepEqual(captions().at(-1), {text: '第三句', simplify: true, remaining: 3500});
  advance(3500);
  assert.deepEqual(captions().at(-1), {text: ''});
});

test('a timed out line does not block later translated lines', async () => {
  const {api, captions, context, translations, advance} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  api.silent(api.prepare('前の声'));
  api.silent(api.prepare('次の声'));
  translations[1].resolve('第二句');
  await flush();
  advance(25000);
  assert.equal(translations[0].options.signal.aborted, true);
  assert.match(captions().at(-1).text, /简体翻译暂时不可用/);
  advance(3500);
  assert.equal(captions().at(-1).text, '第二句');
});

test('hangup aborts all queued translations and prevents late captions', async () => {
  const {api, captions, context, translations, advance} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  api.silent(api.prepare('前の声'));
  api.silent(api.prepare('次の声'));
  context.callPhase = 'idle';
  api.callChanged();
  assert.equal(translations[0].options.signal.aborted, true);
  assert.equal(translations[1].options.signal.aborted, true);
  translations[0].resolve('上一句');
  translations[1].resolve('通话已结束');
  await flush();
  advance(30000);
  assert.deepEqual(captions().at(-1), {text: ''});
});

test('switching to the floating ball during playback publishes the current translated line', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('', true, true);
  context.callPhase = 'connected';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('まだ話してる。'));
  audio.dispatchEvent(new Event('playing'));
  assert.equal(captions().length, 0);
  api.setMode('ball', true, true);
  translations[0].resolve('我还在说话。');
  await flush();
  assert.equal(captions().at(-1).text, '我还在说话。');
  api.setMode('panel', true, true);
  assert.equal(captions().at(-1).text, '我还在说话。');
  assert.equal(translations.length, 1);
});

test('the caption switch leaves the Japanese role prompt, call history and MiniMax input identical', async () => {
  const html = require('../tools/build-web.cjs').readSourceHtml();
  const functions = html.slice(html.indexOf('function callStopAudio('), html.indexOf('function openRedPacketModal()'))
    + html.slice(html.indexOf('function buildSys(c,'), html.indexOf('function cleanPunct('));
  const spoken = [], prompts = [];

  for (const enabled of [false, true]) {
    const {api, captions, context, translations} = run();
    installReplyRange(context);
    api.setMode('ball', enabled, true);
    Object.assign(context, {
      callPhase: 'connected', callHist: [], callPush() {}, callTip() {}, callTtsOn: true,
      callSpeechRequest: 0, callAudio: null, callRenderCaps() {},
      document: {getElementById: () => null},
      DB: {get: (key, fallback) => key === 'ttsConfig' ? {key: 'tts', group: 'group'} : fallback},
      wbActive: () => [],
      Audio: class extends EventTarget { play() { this.dispatchEvent(new Event('playing')); return Promise.resolve(); } },
      URL: {revokeObjectURL() {}},
      minimaxSpeak: async text => { spoken.push(text); return 'blob:audio'; },
      sendChat: async (cfg, messages) => {
        prompts.push(messages[0].content);
        // A provider may still emit an old chat translation marker despite the call prompt.
        return 'おやすみ。\n[譯]晚安。';
      },
      friendly: error => { throw error; },
      parseReply: text => [{content: text}]
    });
    Object.assign(context.callChar, {speakLang: '日本語', translate: true, replyRange:{min:2,max:3}});
    await vm.runInContext(functions + '\ncallSay("晚安")', context);
    await flush();
    assert.equal(context.callHist.at(-1).content, 'おやすみ。');
    if (enabled) {
      assert.equal(translations[0].messages[1].content, 'おやすみ。');
      translations[0].resolve('晚安。');
      await flush();
      assert.equal(captions().at(-1).text, '晚安。');
      api.setMode('ball', false, true);
      assert.deepEqual(captions().at(-1), {text: ''});
      assert.equal(api.prepare('またね。'), null);
    } else assert.equal(translations.length, 0);

    const ordinaryChat = vm.runInContext('buildSys(callChar)', context);
    assert.match(ordinaryChat, /【翻譯·硬性】/);
    assert.match(ordinaryChat, /至少发 2 条[^\n]+最多 3 条/);
  }
  assert.deepEqual(spoken, ['おやすみ。', 'おやすみ。']);
  assert.equal(prompts[0], prompts[1]);
  assert.match(prompts[0], /【說話語言·硬性·優先級最高】[^\n]+日本語/);
  assert.doesNotMatch(prompts[0], /【聊天气泡数量·硬性】|【翻譯·硬性】|\[譯\]|\[ZH\]|默認繁體中文/);
});


test('collapsed ball receives the current portrait identity without message content', async () => {
  const {api, events, context} = run();
  api.setMode('ball', true, true);
  await flush();
  let state = events.filter(e => e.event === 'floating_state').at(-1).data;
  assert.equal(state.name, '江渡');
  assert.equal(state.key, 'chat:r1');
  assert.equal(state.text, undefined);
  context.cur = {id: 'r2', name: '另一个角色', msgs: []};
  api.refresh();
  await flush();
  state = events.filter(e => e.event === 'floating_state').at(-1).data;
  assert.equal(state.name, '另一个角色');
  assert.equal(state.key, 'chat:r2');
});


test('final review speech reaches the right-side floating caption, not tool state or another role',async()=>{
 const {api,context,captions}=run();
 api.setMode('ball',true,true);await flush();
 assert.equal(api.showChatReply({id:'other'},'不能传给另一个角色'),false);
 assert.equal(api.showChatReply(context.cur,'这是我的看法。'),true);
 assert.deepEqual(captions().at(-1),{text:'这是我的看法。',simplify:true,remaining:9000,kind:'chat_reply'});
 context.callPhase='connected';
 assert.equal(api.showChatReply(context.cur,'不要抢占通话字幕'),false);
});
