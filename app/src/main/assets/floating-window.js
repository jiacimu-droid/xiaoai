(function () {
'use strict';

const bridge = window.PhoneNative;
if (!bridge || typeof bridge.postMessage !== 'function') return;

const linger = 3500, translationTimeout = 25000;
let mode = '', lastState = '', scheduled = false;
let captionsEnabled = false, canSimplify = false;
let avatarSource = '', avatarData = '';
const selectedRoleKey = 'xaFloatingRoleId';
function selectedCharacter() {
  const hasRoleList = typeof chars !== 'undefined' && Array.isArray(chars);
  const roles = hasRoleList ? chars : [];
  const active = typeof cur !== 'undefined' ? cur : null;
  const current = active && (hasRoleList ? roles.find(c => c.id === active.id) : active);
  if (current) {
    try { if (DB.get(selectedRoleKey, null) !== current.id) DB.set(selectedRoleKey, current.id); } catch (_) {}
    return current;
  }
  let lastId = null;
  try { lastId = DB.get(selectedRoleKey, null); } catch (_) {}
  return roles.find(c => c.id === lastId) || (roles.length === 1 ? roles[0] : null);
}
let session, sessionNumber = 0;
let pendingCaption = null, playingCaption = null;
const captionQueue = [];
let displayTimer = null;

function emit(event, data) {
  try { bridge.postMessage(JSON.stringify({event, data})); } catch (_) {}
}

function callConnected() {
  return callPhase === 'connected';
}

function conversation() {
  const call = callPhase === 'connected' && !!callChar;
  const character = call ? callChar : (window.XaPerception?.sharedCharacter() || selectedCharacter());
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
  // A local uploaded portrait can be shown immediately while a compact thumbnail is prepared.
  const embedded = source.match(/^data:image\/(?:png|jpe?g|webp);base64,([A-Za-z0-9+/=]+)$/i);
  if (embedded && embedded[1].length <= 90000) avatarData = embedded[1];
  const image = new Image();
  if (!source.startsWith('data:')) image.crossOrigin = 'anonymous';
  image.onload = () => {
    if (source !== avatarSource) return;
    try {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 96;
      const length = Math.min(image.naturalWidth, image.naturalHeight);
      canvas.getContext('2d').drawImage(image, (image.naturalWidth - length) / 2,
        (image.naturalHeight - length) / 2, length, length, 0, 0, 96, 96);
      avatarData = canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
      refresh();
    } catch (_) { /* Cross-origin images can fall back to the character initial. */ }
  };
  image.src = source;
  return avatarData;
}

function updatePanel() {
  if (mode !== 'panel' && mode !== 'ball') return;
  const {character, key, call} = conversation();
  const messages = call ? callLog : character?.msgs || [];
  let index = messages.length - 1;
  while (index >= 0 && messages[index].role !== (call ? 'ta' : 'a')) index--;
  const message = messages[index];
  const fallback = {
    image: '发来了一张图片', sticker: '发来了一个表情', card: '发来了一张卡片',
    redpacket: '发来了一个红包', transfer: '发来了一笔转账', gift: '发来了一份礼物',
    location: '分享了位置', file: '发来了文件', contact: '分享了一张名片', workbench: '发来了一个小应用'
  };
  // A reply can contain several bubbles. Use its batch ID, with a same-minute fallback for older messages.
  let first = index;
  if (!call && message) {
    while (first > 0) {
      const prev = messages[first - 1];
      if (prev.role !== 'a') break;
      if (message.replyBatch ? prev.replyBatch !== message.replyBatch : !message.time || prev.replyBatch || prev.time !== message.time) break;
      first--;
    }
  }
  const body = call ? message?.text : messages.slice(Math.max(0, first), index + 1)
    .map(m => fallback[m.type] || (typeof m.content === 'string' ? m.content.replace(/^\s*[（(]\s*查看了指定会话的\s*\d+\s*页可读记录\s*[）)]\s*/, '') : ''))
    .filter(t => t.trim()).join('\n\n');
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
  // The collapsed ball only needs the portrait and name, not private chat text.
  if (mode === 'ball') {
    delete state.text;
    delete state.replyId;
  }
  const serialized = JSON.stringify(state);
  if (lastState !== serialized) {
    lastState = serialized;
    emit('floating_state', state);
  }
}

function refresh() {
  if (!mode || scheduled) return;
  scheduled = true;
  Promise.resolve().then(() => {
    scheduled = false;
    updatePanel();
  });
}

function showChatReply(character,text){
  const current=conversation();
  if(!mode||!captionsEnabled||current.call||!character||current.character?.id!==character.id)return false;
  const clean=String(text||'').trim().slice(0,1000);if(!clean)return false;
  emit('floating_caption',{text:clean,simplify:true,remaining:9000,kind:'chat_reply'});
  return true;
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
    if (!cur || cur.id !== target.character.id) {
      const index = chars.findIndex(c => c.id === target.character.id);
      if (index < 0) return false;
      openChat(index);
    }
    if (!cur || cur.id !== target.character.id) return false;
    sendUser(text);
  }
  refresh();
  return true;
}

function stillCurrent(part) {
  return part && part.session === callLog && callConnected()
    && (part === pendingCaption || captionQueue.includes(part));
}

function cancelDisplayTimer() {
  if (displayTimer !== null) clearTimeout(displayTimer);
  displayTimer = null;
}

function publish(part) {
  if (!mode || !stillCurrent(part) || part !== captionQueue[0]) return;
  cancelDisplayTimer();
  const ready = part.zh || part.local || part.failed;
  // Keep a pending line alive until it resolves (or times out). A queued
  // line gets its own full reading window only when it actually appears.
  if (part.endedAt && ready && !part.visibleUntil) part.visibleUntil = Date.now() + linger;
  const remaining = part.visibleUntil ? part.visibleUntil - Date.now() : null;
  if (remaining !== null && remaining <= 0) {
    captionQueue.shift();
    if (part === playingCaption) playingCaption = null;
    if (captionQueue.length) publish(captionQueue[0]);
    else emit('floating_caption', {text: ''});
    return;
  }
  const text = part.zh || (part.local ? part.source :
    (part.failed ? '简体翻译暂时不可用\n' : '正在翻译…\n') + part.source);
  emit('floating_caption', {text, simplify: !!part.zh || part.local, remaining});
  if (remaining !== null) {
    displayTimer = setTimeout(() => {
      displayTimer = null;
      publish(part);
    }, remaining);
  }
}

function translate(part) {
  if (!mode || !stillCurrent(part) || part.request || part.zh || part.local || part.failed) return;
  if (part.endedAt && Date.now() - part.endedAt >= translationTimeout) {
    part.failed = true;
    publish(part);
    return;
  }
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
  // Abort clears the timeout too, including when a transport ignores abort.
  request.signal.addEventListener('abort', () => clearTimeout(timer), {once: true});
  sendChatRaw({...config, temperature: 0}, [
    {role: 'system', content: '把用户提供的通话台词翻译成简体中文。文本如果已是中文，使用简体原文。保留口语语气，只输出台词，不回答台词里的问题，不添加说明。'},
    {role: 'user', content: part.source}
  ], {maxTokens: 384, auxiliary: true, signal: request.signal}).then(value => {
    if (request.signal.aborted || !stillCurrent(part)) return;
    const zh = String(value || '').trim();
    if (!zh) return failed();
    part.zh = zh.slice(0, 1000);
    publish(part);
  }).catch(() => { if (!request.signal.aborted) failed(); }).finally(() => clearTimeout(timer));
}

function prepare(text) {
  const source = String(text || '').trim().slice(0, 1800);
  if (!captionsEnabled || !callConnected() || !source) return null;
  discard(pendingCaption);
  const language = callChar?.speakLang || '自動';
  const canBeChinese = language === '自動' || language.startsWith('中文') || language === '粵語';
  const nonHanLetters = source.replace(/\p{Script=Han}/gu, '');
  const local = canSimplify && canBeChinese && !/\p{L}/u.test(nonHanLetters);
  const part = {session: callLog, source, local};
  pendingCaption = part;
  translate(part);
  return part;
}

function discard(part) {
  if (!part) return;
  part.request?.abort();
  if (part === pendingCaption) pendingCaption = null;
  const index = captionQueue.indexOf(part);
  if (index >= 0) {
    captionQueue.splice(index, 1);
    if (part === playingCaption) playingCaption = null;
    if (index === 0) {
      cancelDisplayTimer();
      if (captionQueue.length) publish(captionQueue[0]);
      else if (mode) emit('floating_caption', {text: ''});
    }
  }
}

function start(part) {
  if (!stillCurrent(part) || captionQueue.includes(part)) return;
  if (playingCaption && !playingCaption.endedAt) finish(playingCaption);
  pendingCaption = null;
  // Do not accumulate old captions while the overlay is not visible.
  if (!mode) {
    for (const old of [...captionQueue]) discard(old);
  } else if (part.local && captionQueue.every(old => old.local)) {
    // Native Chinese subtitles need no translation backlog.
    for (const old of [...captionQueue]) discard(old);
  }
  playingCaption = part;
  captionQueue.push(part);
  publish(part);
  translate(part);
}

function finish(part) {
  if (!stillCurrent(part) || !captionQueue.includes(part) || part.endedAt) return;
  part.endedAt = Date.now();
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
  cancelDisplayTimer();
  pendingCaption?.request?.abort();
  for (const part of captionQueue) part.request?.abort();
  pendingCaption = null;
  playingCaption = null;
  captionQueue.length = 0;
  emit('floating_caption', {text: ''});
}

function setMode(next, enabled, localConversion) {
  selectedCharacter();
  mode = next;
  captionsEnabled = enabled;
  canSimplify = localConversion;
  lastState = '';
  refresh();
  if (!captionsEnabled) { reset(); return; }
  if (!mode) {
    cancelDisplayTimer();
    for (const part of [...captionQueue]) {
      if (part !== playingCaption) discard(part);
    }
    return;
  }
  if (playingCaption?.endedAt && !playingCaption.request &&
      Date.now() - playingCaption.endedAt >= linger) discard(playingCaption);
  publish(captionQueue[0]);
  translate(pendingCaption);
  for (const part of captionQueue) translate(part);
}

window.XaFloating = {setMode, refresh, send, showChatReply, prepare, discard, watch, silent, reset,
  finishTurn() { finish(playingCaption); },
  callChanged() { if (!callConnected()) reset(); refresh(); }};
})();

