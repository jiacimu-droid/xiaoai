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
  api.setMode('panel');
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

test('translated Japanese appears at playback start and lingers after the whole audio round', async () => {
  const {api, captions, context, translations} = run();
  api.setMode('ball');
  context.callPhase = 'connected';
  const first = new EventTarget();
  api.watch(first, api.prepare('おやすみ。'), true);
  assert.equal(translations[0].messages[1].content, 'おやすみ。');
  translations[0].resolve('晚安。');
  await flush();
  assert.deepEqual(captions(), []);
  first.dispatchEvent(new Event('playing'));
  assert.equal(captions().at(-1).phase, 'start');
  assert.equal(captions().at(-1).text, '晚安。');
  first.dispatchEvent(new Event('ended'));
  assert.equal(captions().at(-1).phase, 'start');
  const second = new EventTarget();
  api.watch(second, api.prepare('いい夢を。'), true);
  second.dispatchEvent(new Event('playing'));
  translations[1].resolve('做个好梦。');
  await flush();
  assert.equal(captions().at(-1).text, '做个好梦。');
  second.dispatchEvent(new Event('ended'));
  api.finishTurn();
  assert.equal(captions().at(-1).remaining, 3500);
});

test('late translation cannot reopen an expired, replaced or hung-up caption', async () => {
  const {api, captions, context, translations, advance} = run();
  api.setMode('ball');
  context.callPhase = 'connected';
  const old = new EventTarget();
  api.watch(old, api.prepare('前の声'));
  old.dispatchEvent(new Event('playing'));
  old.dispatchEvent(new Event('ended'));
  advance(3501);
  translations[0].resolve('已经过期');
  await flush();
  const next = new EventTarget();
  api.watch(next, api.prepare('次の声'));
  next.dispatchEvent(new Event('playing'));
  context.callPhase = 'idle';
  api.callChanged();
  assert.equal(translations[1].options.signal.aborted, true);
  translations[1].resolve('通话已结束');
  await flush();
  assert.equal(captions().some(item => item.phase === 'text'), false);
  assert.equal(captions().at(-1).phase, 'clear');
});

test('going to the floating ball during playback starts translation without replaying audio', async () => {
  const {api, captions, context, translations} = run();
  context.callPhase = 'connected';
  const audio = new EventTarget();
  api.watch(audio, api.prepare('まだ話してる。'));
  audio.dispatchEvent(new Event('playing'));
  assert.equal(translations.length, 0);
  api.setMode('ball');
  assert.equal(translations.length, 1);
  translations[0].resolve('我还在说话。');
  await flush();
  api.setMode('panel');
  assert.deepEqual(captions().map(item => item.phase), ['start', 'text']);
  assert.equal(captions()[1].text, '我还在说话。');
});
