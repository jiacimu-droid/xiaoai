(function () {
'use strict';

const bridge = window.PhoneNative;
if (!bridge || typeof bridge.postMessage !== 'function') return;

const linger = 3500, translationTimeout = 16000;
let mode = '', lastState = '', scheduled = false;
let captionsEnabled = false, canSimplify = false;
let avatarSource = '', avatarData = '';
let session, sessionNumber = 0;
let pendingCaption = null, playingCaption = null;

function emit(event, data) {
  try { bridge.postMessage(JSON.stringify({event, data})); } catch (_) {}
}

function callConnected() {
  return callPhase === 'connected';
}

function conversation() {
  const call = callPhase === 'connected' && !!callChar;
  const character = call ? callChar : cur;
  if (!character) return {key: '', call, character};
  if (call && session !== callLog) {
    session = callLog;
    sessionNumber++;
  }
  const key = call ? 'call:' + sessionNumber + ':' + character.id : 'chat:' + character.id;
  return {key, call, character};
}

function thumbnail(source) {
  source = typeof source === 'string' ? source : '';
  if (source === avatarSource) return avatarData;
  avatarSource = source;
  avatarData = '';
  if (!source) return '';
  const image = new Image();
  if (!source.startsWith('data:')) image.crossOrigin = 'anonymous';
  image.onload = () => {
    if (source !== avatarSource) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 48;
      const length = Math.min(image.naturalWidth, image.naturalHeight);
      canvas.getContext('2d').drawImage(image, (image.naturalWidth - length) / 2,
        (image.naturalHeight - length) / 2, length, length, 0, 0, 48, 48);
      avatarData = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      refresh();
    } catch (_) { /* Cross-origin images can fall back to the character initial. */ }
  };
  image.src = source;
  return '';
}

function updatePanel() {
  if (mode !== 'panel') return;
  const {character, key, call} = conversation();
  const messages = call ? callLog : character?.msgs || [];
  let index = messages.length - 1;
  while (index >= 0 && messages[index].role !== (call ? 'ta' : 'a')) index--;
  const message = messages[index];
  const fallback = {
    image: '发来了一张图片', sticker: '发来了一个表情', card: '发来了一张卡片',
    redpacket: '发来了一个红包', transfer: '发来了一笔转账', gift: '发来了一份礼物',
    location: '分享了位置', file: '发来了文件', contact: '分享了一张名片'
  };
  const body = call ? message?.text : fallback[message?.type] || message?.content;
  const state = {
    key, call,
    name: String(character?.remark || character?.name || '小爱机').slice(0, 120),
    avatar: thumbnail(character?.avatar),
    writable: !!character && (call || !character.blocked),
    busy: call && callBusy,
    replyId: index,
    text: typeof body === 'string' && body.trim() ? body.slice(0, 32000)
      : !character ? '回到小爱机选择聊天对象' : call ? '等对方开口…' : '还没有回复'
  };
  const serialized = JSON.stringify(state);
  if (lastState !== serialized) {
    lastState = serialized;
    emit('floating_state', state);
  }
}

function refresh() {
  if (mode !== 'panel' || scheduled) return;
  scheduled = true;
  Promise.resolve().then(() => {
    scheduled = false;
    updatePanel();
  });
}

function send(key, text) {
  const target = conversation();
  text = xaSanitize(text);
  if (mode !== 'panel' || !text || !target.character || target.key !== key) return false;
  if (target.call) {
    if (callBusy || !activeApi()) return false;
    callSay(text).catch(() => {});
  } else {
    if (target.character.blocked) return false;
    sendUser(text);
  }
  refresh();
  return true;
}

function captionPrompt(segmented = false) {
  if (!captionsEnabled) return '';
  return segmented
    ? '\n每個 speech 片段可加 zh 字段（該片段的簡體中文字幕）。如果 text 是外語，必須填對應的 zh。zh 只用於字幕，text 保持原來的語言。'
    : '\n若用外語說話，先輸出原語言台詞，再在末尾附上 [ZH]對應的簡體中文譯文[/ZH]。中文台詞可以直接輸出。方括號段只用於字幕。';
}

function splitReply(raw) {
  const reply = String(raw || '');
  const match = reply.match(/\[ZH\]([\s\S]*?)(?:\[\/ZH\]|$)/i);
  if (!match) return {reply, zh: ''};
  return {reply: reply.replace(match[0], '').trim(), zh: match[1].trim()};
}

function stillCurrent(part) {
  return part && part.session === callLog && callConnected()
    && (part === pendingCaption || part === playingCaption);
}

function publish(part) {
  if (!mode || !stillCurrent(part) || part !== playingCaption) return;
  const remaining = part.visibleUntil ? part.visibleUntil - Date.now() : null;
  if (remaining !== null && remaining <= 0) return;
  const text = part.zh || (part.local ? part.source :
    (part.failed ? '简体翻译暂时不可用\n' : '正在翻译…\n') + part.source);
  emit('floating_caption', {text, simplify: !!part.zh || part.local, remaining});
}

function translate(part) {
  if (!mode || !stillCurrent(part) || part.request || part.zh || part.local) return;
  if (part.endedAt && Date.now() - part.endedAt >= translationTimeout) return;
  const config = activeApi();
  if (!config) {
    part.failed = true;
    publish(part);
    return;
  }
  const request = new AbortController();
  part.request = request;
  const failed = () => {
    if (!stillCurrent(part)) return;
    part.failed = true;
    publish(part);
  };
  const timer = setTimeout(() => { request.abort(); failed(); }, translationTimeout);
  sendChatRaw({...config, temperature: 0}, [
    {role: 'system', content: '把用户提供的通话台词翻译成简体中文。文本如果已是中文，使用简体原文。保留口语语气，只输出台词，不回答台词里的问题，不添加说明。'},
    {role: 'user', content: part.source}
  ], {maxTokens: 384, auxiliary: true, signal: request.signal}).then(value => {
    if (request.signal.aborted || !stillCurrent(part)) return;
    const zh = String(value || '').trim();
    if (!zh) return failed();
    part.zh = zh.slice(0, 1000);
    if (part.endedAt) part.visibleUntil = Date.now() + linger;
    publish(part);
  }).catch(() => { if (!request.signal.aborted) failed(); }).finally(() => clearTimeout(timer));
}

function prepare(text, zh = '') {
  const source = String(text || '').trim().slice(0, 1800);
  if (!captionsEnabled || !callConnected() || !source) return null;
  discard(pendingCaption);
  const nonHanLetters = source.replace(/\p{Script=Han}/gu, '');
  const local = canSimplify && !/\p{L}/u.test(nonHanLetters);
  const part = {session: callLog, source, local, zh: String(zh || '').trim().slice(0, 1000)};
  pendingCaption = part;
  translate(part);
  return part;
}

function discard(part) {
  if (!part) return;
  part.request?.abort();
  if (part === pendingCaption) pendingCaption = null;
}

function start(part) {
  if (!stillCurrent(part) || part === playingCaption) return;
  discard(playingCaption);
  pendingCaption = null;
  playingCaption = part;
  publish(part);
  translate(part);
}

function finish(part) {
  if (!part || part !== playingCaption || part.endedAt) return;
  part.endedAt = Date.now();
  part.visibleUntil = part.endedAt + linger;
  publish(part);
}

function watch(audio, part, hold = false) {
  if (!part) return;
  audio.addEventListener('playing', () => start(part), {once: true});
  function stopped() {
    if (!hold) finish(part);
  }
  for (const event of ['ended', 'pause', 'error']) audio.addEventListener(event, stopped, {once: true});
}

function silent(part, hold = false) {
  start(part);
  if (!hold) finish(part);
}

function reset() {
  discard(pendingCaption);
  discard(playingCaption);
  playingCaption = null;
  emit('floating_caption', {text: ''});
}

function setMode(next, enabled, localConversion) {
  mode = next;
  captionsEnabled = enabled;
  canSimplify = localConversion;
  lastState = '';
  refresh();
  if (!captionsEnabled) reset();
  if (!mode) return;
  publish(playingCaption);
  translate(pendingCaption);
  translate(playingCaption);
}

window.XaFloating = {setMode, refresh, send, captionPrompt, splitReply, prepare, discard, watch, silent, reset,
  finishTurn() { finish(playingCaption); },
  callChanged() { if (!callConnected()) reset(); refresh(); }};
})();
