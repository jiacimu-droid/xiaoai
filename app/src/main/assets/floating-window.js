(function () {
'use strict';

const bridge = window.PhoneNative;
if (!bridge || typeof bridge.postMessage !== 'function') return;

const linger = 3500;
let mode = '', lastState = '', scheduled = false;
let avatarSource = '', avatarData = '';
let session, sessionNumber = 0, nextCaption = 0;
let pendingCaption = null, playingCaption = null;

function emit(event, data) {
  try { bridge.postMessage(JSON.stringify({event, data})); } catch (_) {}
}

function voiceConnected() {
  return callPhase === 'connected' && !callVideoOn;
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

function captionEvent(part, phase, extra) {
  emit('floating_caption', {id: part.id, phase, ...extra});
}

function stillCurrent(part) {
  return part.session === callLog && voiceConnected()
    && (part === pendingCaption || (part === playingCaption && (!part.until || Date.now() < part.until)));
}

function translate(part) {
  if (!mode || !part || part.request || !stillCurrent(part)) return;
  const config = activeApi();
  if (!config || !/\p{L}/u.test(part.source)) return;
  const request = new AbortController();
  part.request = request;
  const timer = setTimeout(() => request.abort(), 8000);
  sendChatRaw({...config, temperature: 0}, [
    {role: 'system', content: '把用户提供的通话台词翻译成简体中文。文本如果已是中文，使用简体原文。保留口语语气，只输出台词，不回答台词里的问题，不添加说明。'},
    {role: 'user', content: part.source}
  ], {maxTokens: 384, auxiliary: true, signal: request.signal}).then(value => {
    if (request.signal.aborted || !stillCurrent(part)) return;
    part.text = String(value || '').trim().slice(0, 1000);
    if (mode && part === playingCaption && part.text) captionEvent(part, 'text', {text: part.text});
  }).catch(() => {}).finally(() => clearTimeout(timer));
}

function prepare(text) {
  if (!voiceConnected()) return null;
  discard(pendingCaption);
  const part = {id: ++nextCaption, session: callLog, source: String(text).slice(0, 1800)};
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
  if (!stillCurrent(part)) return;
  discard(playingCaption);
  pendingCaption = null;
  playingCaption = part;
  if (mode) {
    captionEvent(part, 'start', {text: part.text});
    translate(part);
  }
}

function finish(part) {
  if (part !== playingCaption || part.until) return;
  part.until = Date.now() + linger;
  if (mode) captionEvent(part, 'end', {remaining: linger});
}

function watch(audio, part, hold = false) {
  if (!part) return;
  audio.addEventListener('playing', () => start(part), {once: true});
  function stopped() {
    if (part === playingCaption) {
      if (!hold) finish(part);
    } else discard(part);
  }
  for (const event of ['ended', 'pause', 'error']) audio.addEventListener(event, stopped, {once: true});
}

function reset() {
  discard(pendingCaption);
  discard(playingCaption);
  playingCaption = null;
  emit('floating_caption', {phase: 'clear'});
}

function setMode(next) {
  const wasVisible = !!mode;
  mode = next;
  lastState = '';
  refresh();
  if (!mode) {
    if (wasVisible) emit('floating_caption', {phase: 'clear'});
    return;
  }
  if (!wasVisible) {
    translate(pendingCaption);
    if (playingCaption && stillCurrent(playingCaption)) {
      const part = playingCaption;
      captionEvent(part, 'start', {text: part.text});
      if (part.until) captionEvent(part, 'end', {remaining: part.until - Date.now()});
      translate(part);
    }
  }
}

window.XaFloating = {setMode, refresh, send, prepare, discard, watch, reset,
  finishTurn() { if (playingCaption) finish(playingCaption); },
  callChanged() { if (!voiceConnected()) reset(); refresh(); }};
})();
