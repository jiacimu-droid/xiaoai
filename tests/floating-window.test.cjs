const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');

const source = fs.readFileSync(require.resolve('../app/src/main/assets/floating-window.js'), 'utf8');
const flush = async () => { await Promise.resolve(); await Promise.resolve(); };

function run() {
  const events = [], translations = [], sent = [];
  let now = 1000;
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
    Date: {now: () => now}, AbortController, setTimeout: () => 1, clearTimeout() {}
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  const api = context.window.XaFloating;
  return {api, events, translations, sent, context, advance: ms => { now += ms; },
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

test('Japanese playback uses inline simplified captions without sending them to speech synthesis', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  assert.match(api.captionPrompt(), /\[ZH\]/);
  const line = api.splitReply('おやすみ。\n[ZH]晚安。[/ZH]');
  assert.equal(line.reply, 'おやすみ。');
  const audio = new EventTarget();
  api.watch(audio, api.prepare(line.reply, line.zh), true);
  audio.dispatchEvent(new Event('playing'));
  assert.deepEqual(captions().at(-1), {text: '晚安。', simplify: true, remaining: null});
  audio.dispatchEvent(new Event('ended'));
  assert.equal(captions().at(-1).remaining, null);
  api.finishTurn();
  assert.equal(captions().at(-1).remaining, 3500);
  assert.equal(translations.length, 0);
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

test('live video and an audio failure can still display the latest simplified caption', () => {
  const {api, captions, context} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  context.callVideoOn = true;
  const audio = new EventTarget();
  const part = api.prepare('おかえり。', '回来啦。');
  api.watch(audio, part);
  audio.dispatchEvent(new Event('error'));
  api.silent(part);
  assert.deepEqual(captions().at(-1), {text: '回来啦。', simplify: true, remaining: 3500});
});

test('replaced and hung-up translations cannot return to the floating screen', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball', true, true);
  context.callPhase = 'connected';
  const old = new EventTarget();
  api.watch(old, api.prepare('前の声'));
  old.dispatchEvent(new Event('playing'));
  old.dispatchEvent(new Event('ended'));
  const next = new EventTarget();
  api.watch(next, api.prepare('次の声'));
  next.dispatchEvent(new Event('playing'));
  assert.equal(translations[0].options.signal.aborted, true);
  translations[0].resolve('上一句');
  await flush();
  assert.match(captions().at(-1).text, /次の声/);
  context.callPhase = 'idle';
  api.callChanged();
  assert.equal(translations[1].options.signal.aborted, true);
  translations[1].resolve('通话已结束');
  await flush();
  assert.deepEqual(captions().at(-1), {text: ''});
});

test('switching to the floating ball during playback publishes the current translated line', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('', true, true);
  context.callPhase = 'connected';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('まだ話してる。', '我还在说话。'));
  audio.dispatchEvent(new Event('playing'));
  assert.equal(captions().length, 0);
  api.setMode('ball', true, true);
  assert.equal(captions().at(-1).text, '我还在说话。');
  api.setMode('panel', true, true);
  assert.equal(captions().at(-1).text, '我还在说话。');
  assert.equal(translations.length, 0);
});

test('the actual voice-call reply keeps the translation out of the spoken text and history', async () => {
  const {api, context} = run();
  api.setMode('ball', true, true);
  const html = fs.readFileSync(require.resolve('../app/src/main/assets/index.html'), 'utf8');
  const start = html.indexOf('async function callSay(overlayText)');
  const callSaySource = html.slice(start, html.indexOf('function openRedPacketModal()', start));
  const spoken = [];
  Object.assign(context, {
    callPhase: 'connected', callHist: [], callPush() {}, callTip() {},
    document: {getElementById: () => null},
    buildSys: () => 'role',
    sendChat: async (cfg, messages) => {
      assert.ok(messages[0].content.includes('[ZH]'));
      return 'おやすみ。\n[ZH]晚安。[/ZH]';
    },
    friendly: error => { throw error; },
    parseReply: text => [{content: text}],
    callSpeak: (...args) => spoken.push(args)
  });
  await vm.runInContext(callSaySource + '\ncallSay("用日语说晚安")', context);
  assert.equal(spoken[0][0], 'おやすみ。');
  assert.equal(spoken[0][2], '晚安。');
  assert.equal(context.callHist.at(-1).content, 'おやすみ。');
});
