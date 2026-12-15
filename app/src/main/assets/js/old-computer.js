
/* ================= 舊電腦小劇場 v2 · 每個 AI 一台電腦 ================= */
(function(){
  'use strict';

  var root = document.getElementById('lzpc_rig_root');
  if (!root) return;

  var PKEY = 'pcStore';
  var store = DB.get(PKEY, {});
  var sel = DB.get('pcSelected', 'me');
  var mediaCache = {};        // 本次會話的影片 blob
  var currentAudio = null;
  var currentAudioItem = null;
  var ttsCache = {}, pendingSpeak = null;
  var activeDiary = 0;
  var activeBbs = 0;
  var pendingRestore = [];
  var selectedTrashEl = null;
  var diaryAdded = false;

  /* ---------- 人物與資料 ---------- */
  function computers(){
    var list = [{key:'me', name:(userProfile.name || '我') + '（我自己）'}];
    (typeof chars !== 'undefined' ? chars : []).forEach(function(c, i){
      list.push({key:c.id || ('c'+i), name:(c.remark || c.name || '未命名')});
    });
    return list;
  }
  function curPerson(){
    if (sel === 'me') return {name:userProfile.name || '我', setting:'我自己', remark:''};
    var c = (typeof chars !== 'undefined' ? chars : []).find(function(x){ return x.id === sel; });
    if (!c) { sel = 'me'; return {name:userProfile.name || '我', setting:'我自己', remark:''}; }
    return c;
  }
  function personName(){
    var p = curPerson();
    return p.remark || p.name;
  }

  function defaultData(){
    var p = curPerson(), nm = p.remark || p.name;
    var d = {
      album: [
        {name:'窗边的午后.JPG', img:''},
        {name:'旧书桌一角.JPG', img:''},
        {name:'没寄出的照片.PNG', img:''},
        {name:'深夜的走廊.JPG', img:''}
      ],
      videos: [
        {name:'夏末的操场.MP4', desc:'镜头有点晃，风声盖过了说话声。', src:'', cover:''},
        {name:'窗外下雨了.MP4', desc:'雨打在铁皮棚上，一拍就是十分钟。', src:'', cover:''},
        {name:'凌晨两点的街道.MP4', desc:'路灯下没有人，只有影子和脚步声。', src:'', cover:''}
      ],
      diary: [
        {label:'档案 01', date:'11月20日 23:47', raw:'今天又把想说的话咽回去了。\n她问我要不要一起吃饭，我说不饿。\n其实我只是怕坐在对面的时候，表情藏不住。', trans:'翻译：他拒绝了邀约，是因为不敢让自己被看出来。'},
        {label:'档案 02', date:'11月18日 01:12', raw:'睡不着，翻到三年前的合照。\n那时候还觉得以后很长，什么都可以慢慢来。\n现在才知道有些话拖着拖着就没有机会了。', trans:'翻译：拖延不是不在意，是害怕失去。'},
        {label:'档案 03', date:'11月14日 22:05', raw:'下过雨的' + nm + '有点凉。\n我把外套搭在椅背上，想着要是有人提醒我加件衣服就好了。\n结果一整晚都没等到。', trans:'翻译：想要的不是外套，是有人惦记。'}
      ],
      audios: [
        {title:'给未来的自己.M4A', text:'喂，是我。今天把该做的事都做完了，虽然还是有点累。你要记得，别总是把话憋着，累了就说累。'},
        {title:'深夜的三分钟.MP3', text:'灯已经关了，楼下的车还在响。我其实没有什么大事要说，就是想找个人讲讲话。'},
        {title:'没说出口的那句.WAV', text:'今天看到你笑了一下，我站在走廊尽头没敢过去。算了，就这样吧。'}
      ],
      bbs: [
        {av:'01', user:'夜行的猫', title:'【树洞】有人也总是在凌晨醒着吗', body:'睡不着的时候会翻很久以前的消息，明知道不该看，还是会看。', replies:['1L 同款，翻完更睡不着。','2L 建议把手机放到另一个房间。']},
        {av:'02', user:'旧磁带', title:'【求助】怎么跟很重要的人道歉', body:'话说重了，现在想道歉又不知道怎么开口，怕对方已经不想要这个台阶了。', replies:['1L 直接说吧，拖着更糟。','2L 先发一句“在吗”，别一上来就长篇大论。']},
        {av:'03', user:'半杯凉茶', title:'【日常】今天终于把房间收拾干净了', body:'扔掉了很多没用的东西，也包括一直舍不得删的那张照片。', replies:['1L 收拾房间真的会让人清醒。','2L 有些东西删掉反而轻松。']}
      ],
      trash: []
    };
    d.trash = [
      {type:'audio', title:'没有寄出去的语音留言.MP3', desc:'深夜录下、又立刻删掉的一段话。', text:d.audios[2].text},
      {type:'audio', title:'删掉的抱怨.M4A', desc:'录完之后听了一遍，觉得自己太矫情，就删了。', text:d.audios[1].text},
      {type:'diary', title:'不能被看见的草稿.TXT', desc:'那天写下这一行的时候，其实已经决定好了。', label:'档案 · 已删除', date:'11月16日 03:20', raw:'如果有一天我不再主动找你了，不是不在意，是终于学会不打扰。', trans:'翻译：他在练习放手。'}
    ];
    return d;
  }

  function D(){
    if (!store[sel]) store[sel] = defaultData();
    var d = store[sel];
    if (!d.album) d.album = defaultData().album;
    if (!d.videos) d.videos = defaultData().videos;
    if (!d.diary) d.diary = defaultData().diary;
    if (!d.audios) d.audios = defaultData().audios;
    if (!d.bbs) d.bbs = defaultData().bbs;
    if (!d.trash) d.trash = [];
    return d;
  }
  function persist(){
    try { DB.set(PKEY, store); } catch(e) { toast('本機存儲滿了，換小一點的圖片'); }
    DB.set('pcSelected', sel);
  }

  /* ---------- AI ---------- */
  function ai(prompt){
    var cfg = (typeof activeApi === 'function') ? activeApi() : null;
    if (!cfg || !cfg.url || !cfg.key) return Promise.reject(new Error('no api'));
    return sendChat(cfg, [{role:'user', content:prompt}]);
  }
  function persona(){
    var p = curPerson();
    /* v1213：舊電腦裡這些私人內容也是他這個人寫的，內置創作詞與世界書要跟進 prompt */
    return '你在扮演「' + (p.remark || p.name) + '」，人設：' + (p.setting || '普通年輕人，話不多，心思細') + '。'
      + ((typeof charRuleBlock === 'function') ? charRuleBlock(p, '你在替這位角色寫舊電腦裡的私人內容（日記／語音留言／論壇貼文），下面這份規則與世界觀要先整份讀完再動筆。') : '');
  }
  function splitBlocks(t){
    return String(t || '').replace(/\r/g,'').split(/\n?\s*===+\s*\n?/).map(function(s){return s.trim()}).filter(Boolean);
  }

  /* ---------- 桌面（螢幕） ---------- */
  function renderTask(){
    var el = root.querySelector('.lzpc-task-status');
    if (el){
      el.textContent = '[' + personName() + '的電腦]';
      el.title = '點擊切換要查看誰的電腦';
      el.style.cursor = 'pointer';
      if (!el._bound){
        el._bound = true;
        el.addEventListener('click', function(e){ e.stopPropagation(); openPicker(); });
      }
    }
    tickClock();
  }
  function tickClock(){
    var c = root.querySelector('.lzpc-task-clock');
    if (!c) return;
    var d = new Date();
    c.textContent = (d.getMonth()+1) + '月' + d.getDate() + '日 ' +
      String(d.getHours()).padStart(2,'0') + ':' + String(d.getMinutes()).padStart(2,'0');
  }
  setInterval(tickClock, 30000);

  /* ---------- 相簿 ---------- */
  function renderAlbum(){
    var grid = root.querySelector('.lzpc-photo-grid');
    if (!grid) return;
    var list = D().album;
    grid.innerHTML = list.map(function(p, i){
      var cover = p.img ? 'background-image:url(' + p.img + ');color:transparent;' : '';
      return '<div class="lzpc-photo-card" data-i="' + i + '">' +
        '<div class="lzpc-photo-thumb" style="' + cover + '">' + (p.img ? '' : '[圖床預留位 0' + (i+1) + ']') + '</div>' +
        '<div class="lzpc-photo-name">' + esc(p.name) + '</div>' +
        '<span class="lzpc-photo-replace" data-replace="' + i + '" title="替換這張照片">換</span>' +
      '</div>';
    }).join('') || '<div class="lzpc-trash-empty">相簿是空的，點 換 換一張照片</div>';

    grid.querySelectorAll('.lzpc-photo-card').forEach(function(card){
      card.addEventListener('click', function(e){
        if (e.target.closest('[data-replace]')) return;
        var i = +card.getAttribute('data-i');
        var p = D().album[i];
        openViewer('photo', p.name, '相片背面留下的字跡：' + (p.desc || p.name), p.img);
      });
    });
    grid.querySelectorAll('[data-replace]').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        pickImage(function(d){
          var i = +btn.getAttribute('data-replace');
          D().album[i].img = d;
          persist(); renderAlbum();
        });
      });
    });
  }
  function pickImage(cb){
    var inp = document.createElement('input');
    inp.type = 'file'; inp.accept = 'image/*';
    inp.onchange = function(){
      var f = inp.files && inp.files[0];
      if (!f) return;
      readImageScaled(f, 420, function(d){ cb(d); });
    };
    inp.click();
  }

  /* ---------- 錄像 ---------- */
  function renderVideos(){
    var grid = root.querySelector('.lzpc-video-grid');
    if (!grid) return;
    var list = D().videos;
    grid.innerHTML = list.map(function(v, i){
      var src = v.src || (mediaCache[sel] && mediaCache[sel]['v'+i]) || '';
      var cover = v.cover ? 'background-image:url(' + v.cover + ')' : '';
      return '<div class="lzpc-video-item" data-i="' + i + '">' +
        '<div class="lzpc-video-screen-mini" style="' + cover + '"><div class="lzpc-play-tri"></div><div class="lzpc-video-dur">' + (v.dur||'--:--') + '</div></div>' +
        '<div class="lzpc-video-title">' + esc(v.name) + '</div>' +
        '<span class="lzpc-photo-replace" data-vreplace="' + i + '" title="替換視頻">換</span>' +
      '</div>';
    }).join('') || '<div class="lzpc-trash-empty">還沒有錄像，點 換 選一個本機視頻</div>';

    grid.querySelectorAll('.lzpc-video-item').forEach(function(item){
      item.addEventListener('click', function(e){
        if (e.target.closest('[data-vreplace]')) return;
        var i = +item.getAttribute('data-i'), v = D().videos[i];
        var src = v.src || (mediaCache[sel] && mediaCache[sel]['v'+i]) || '';
        openViewer('video', v.name, v.desc || '家人的舊錄像。', v.cover, src);
      });
    });
    grid.querySelectorAll('[data-vreplace]').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        var i = +btn.getAttribute('data-vreplace');
        var inp = document.createElement('input');
        inp.type = 'file'; inp.accept = 'video/*';
        inp.onchange = function(){
          var f = inp.files && inp.files[0];
          if (!f) return;
          mediaCache[sel] = mediaCache[sel] || {};
          mediaCache[sel]['v'+i] = URL.createObjectURL(f);
          D().videos[i].name = f.name;
          persist(); renderVideos();
          toast('已換上《' + f.name + '》（本次打開有效）');
        };
        inp.click();
      });
    });
  }

  /* ---------- 備忘錄（日記） ---------- */
  function genDiary(){
    toast('AI 正在寫日記…');
    ai('生成「' + personName() + '」的三篇私人日記。' + persona() +
      '每篇 70-110 字，第一人稱，口語，暗含沒說出口的心事。三篇之間用單獨一行 "===" 分隔，只輸出日記正文，不要標題。')
      .then(function(txt){
        var parts = splitBlocks(txt);
        if (parts.length >= 2){
          D().diary = parts.slice(0,3).map(function(p, i){
            return {label:'檔案 0' + (i+1), date: D().diary[i] ? D().diary[i].date : '11月20日 23:47', raw:p, trans:'（AI 批註）這段話裡藏著他沒說出口的部分。'};
          });
          while (D().diary.length < 3) D().diary.push(defaultData().diary[D().diary.length]);
          activeDiary = 0; persist(); renderDiary(); toast('日記已重寫');
        } else toast('AI 沒按格式回，再試一次？');
      })
      .catch(function(){ toast('還沒配置 API，先去設置裡加一個'); });
  }

  function renderDiary(){
    var bar = document.getElementById('lzpc_diary_sidebar');
    if (!bar) return;
    var list = D().diary;
    bar.innerHTML = list.map(function(d, i){
      return '<div class="lzpc-diary-tab' + (i === activeDiary ? ' lzpc-tab-active' : '') + '" data-d="' + i + '">' + esc(d.label) + '</div>';
    }).join('');
    bar.querySelectorAll('[data-d]').forEach(function(t){
      t.addEventListener('click', function(){ activeDiary = +t.getAttribute('data-d'); renderDiary(); });
    });
    var d = D().diary[activeDiary] || D().diary[0];
    if (!d) return;
    document.getElementById('lzpc_diary_date').textContent = d.date || '';
    document.getElementById('lzpc_diary_raw').textContent = d.raw || '';
    document.getElementById('lzpc_diary_trans').textContent = d.trans || '';
    document.getElementById('lzpc_diary_trans').classList.remove('lzpc-trans-show');
  }
  document.getElementById('lzpc_diary_trans_btn').addEventListener('click', function(){
    document.getElementById('lzpc_diary_trans').classList.toggle('lzpc-trans-show');
  });

  /* ---------- 錄音（TTS） ---------- */
  function genAudio(){
    toast('AI 正在生成錄音文字…');
    ai('寫 3 段「' + personName() + '」在深夜錄下的語音留言。' + persona() +
      '每段 40-80 字，第一人稱，口語，帶一點沒說出口的情緒。每段用單獨一行 "===" 分隔，只輸出內容。')
      .then(function(txt){
        var parts = splitBlocks(txt);
        if (parts.length >= 2){
          D().audios = parts.slice(0,3).map(function(t, i){
            return {title: ['深夜的三分鐘.MP3','沒寄出的留言.M4A','凌晨的獨白.WAV'][i] || ('錄音 0'+(i+1)+'.MP3'), text:t};
          });
          persist(); renderAudios(); toast('錄音已重新生成，點卡片聽');
        } else toast('AI 沒按格式回，再試一次？');
      })
      .catch(function(){ toast('還沒配置 API，先去設置裡加一個'); });
  }

  function renderAudios(){
    var list = document.getElementById('lzpc_audio_list');
    var stEl = document.getElementById('lzpc_tts_state');
    if (stEl){
      var c = getTtsCfg();
      stEl.className = 'lzpc-tts-state' + (c ? '' : ' bad');
      stEl.textContent = c ? ('語音：MiniMax 已就緒') : '語音：未配置 · 點此';
      stEl.onclick = function(){
        if (getTtsCfg()) return;
        if (typeof closeLzpcModal === 'function') closeLzpcModal();
        if (typeof go === 'function') go('settings');
        setTimeout(function(){ var t=document.getElementById('ttsKey'); if(t) t.scrollIntoView({block:'center'}); }, 300);
      };
    }
    if (!list) return;
    var arr = D().audios;
    list.innerHTML = arr.map(function(a, i){
      return '<div class="lzpc-audio-item" data-a="' + i + '">' +
        '<div class="lzpc-audio-cover">♪</div>' +
        '<div class="lzpc-audio-info">' +
          '<div class="lzpc-audio-title">' + esc(a.title) + '</div>' +
          '<div class="lzpc-audio-desc">' + esc(a.text || '') + '</div>' +
          '<div class="lzpc-audio-controls">' +
            '<div class="lzpc-audio-playbtn" data-play="' + i + '">▶</div>' +
            '<div class="lzpc-audio-progress"><div class="lzpc-audio-progress-fill"></div></div>' +
            '<div class="lzpc-audio-time">00:00</div>' +
          '</div>' +
        '</div>' +
        '<span class="lzpc-photo-replace" data-areplace="' + i + '" title="換一段本機音頻">換</span>' +
      '</div>';
    }).join('');

    list.querySelectorAll('.lzpc-audio-item').forEach(function(item){
      item.addEventListener('click', function(e){
        if (e.target.closest('[data-areplace]')) return;
        speakItem(+item.getAttribute('data-a'), item);
      });
    });
    list.querySelectorAll('[data-areplace]').forEach(function(btn){
      btn.addEventListener('click', function(e){
        e.stopPropagation();
        var i = +btn.getAttribute('data-areplace');
        var inp = document.createElement('input');
        inp.type = 'file'; inp.accept = 'audio/*';
        inp.onchange = function(){
          var f = inp.files && inp.files[0];
          if (!f) return;
          mediaCache[sel] = mediaCache[sel] || {};
          mediaCache[sel]['a'+i] = URL.createObjectURL(f);
          D().audios[i].title = f.name;
          persist(); renderAudios();
          toast('已換上《' + f.name + '》，點卡片播放');
        };
        inp.click();
      });
    });
  }

  function stopAudio(){
    if (currentAudio){
      try { currentAudio.pause(); } catch(e) {}
      if (currentAudio.__url) URL.revokeObjectURL(currentAudio.__url);
      currentAudio = null;
    }
    if ('speechSynthesis' in window) { try { speechSynthesis.cancel(); } catch(e) {} }
    if (currentAudioItem){
      var b = currentAudioItem.querySelector('.lzpc-audio-playbtn');
      if (b) b.textContent = '▶';
      currentAudioItem = null;
    }
  }
  function getTtsCfg(){
    var c = null;
    try { if (typeof DB !== 'undefined') c = DB.get('ttsConfig', null); } catch(e){}
    if (!c || !c.key || !c.group){
      try { if (typeof ttsConfig !== 'undefined' && ttsConfig && ttsConfig.key) c = ttsConfig; } catch(e){}
    }
    return (c && c.key && c.group) ? c : null;
  }
  function playUrl(u, item, btn, fill, time, revoke){
    var au = new Audio(u); au.__url = revoke ? u : null; currentAudio = au;
    btn.textContent = '❚❚';
    au.addEventListener('timeupdate', function(){
      if (au.duration){
        fill.style.width = (au.currentTime/au.duration*100) + '%';
        time.textContent = fmt(au.currentTime) + ' / ' + fmt(au.duration);
      }
    });
    au.addEventListener('ended', function(){ stopAudio(); fill.style.width='0%'; time.textContent='00:00'; });
    au.play().catch(function(){ toast('這段音頻放不出來'); stopAudio(); });
  }
  function speakItem(i, item){
    var a = D().audios[i];
    var btn = item.querySelector('.lzpc-audio-playbtn');
    var fill = item.querySelector('.lzpc-audio-progress-fill');
    var time = item.querySelector('.lzpc-audio-time');
    var url = mediaCache[sel] && mediaCache[sel]['a'+i];

    if (currentAudioItem === item){
      if (pendingSpeak && pendingSpeak.item === item){ pendingSpeak.cancel = true; if (pendingSpeak.timer) clearInterval(pendingSpeak.timer); pendingSpeak = null; time.textContent = '已取消'; }
      stopAudio(); fill.style.width='0%'; return;
    }
    stopAudio();
    if (pendingSpeak && pendingSpeak.timer) { clearInterval(pendingSpeak.timer); }
    pendingSpeak = null;

    if (url){ playUrl(url, item, btn, fill, time, false); currentAudioItem = item; return; }

    var ck = sel + '|' + i + '|' + ((a.text||a.title).slice(0,40));
    var c = getTtsCfg();
    if (c){
      if (ttsCache[ck]){ playUrl(ttsCache[ck], item, btn, fill, time, false); currentAudioItem = item; return; }
      currentAudioItem = item; btn.textContent = '❚❚'; fill.style.width='0%';
      var t0 = Date.now();
      time.textContent = 'MiniMax 合成中… 0s';
      var ps = {item:item, btn:btn, fill:fill, time:time, cacheKey:ck, cancel:false};
      ps.timer = setInterval(function(){
        time.textContent = 'MiniMax 合成中… ' + Math.round((Date.now()-t0)/1000) + 's（再點一次可取消）';
      }, 1000);
      pendingSpeak = ps;
      minimaxSpeak(a.text || a.title, c).then(function(u){
        if (ps.timer) clearInterval(ps.timer);
        ttsCache[ck] = u;
        if (pendingSpeak === ps) pendingSpeak = null;
        if (ps.cancel || currentAudioItem !== item) return;
        playUrl(u, item, btn, fill, time, false);
      }).catch(function(err){
        if (ps.timer) clearInterval(ps.timer);
        if (pendingSpeak === ps) pendingSpeak = null;
        if (ps.cancel) return;
        toast('MiniMax 合成失敗：' + (err && err.message ? err.message : '未知') + '，先用本機語音');
        fallbackTTS(a, item, btn, fill, time);
      });
      return;
    }
    fallbackTTS(a, item, btn, fill, time);
  }
  function fallbackTTS(a, item, btn, fill, time){
    if (!('speechSynthesis' in window)) {
      toast(getTtsCfg() ? 'MiniMax 沒合成出來，這個瀏覽器也沒有內建朗讀' : '還沒配置 MiniMax 語音：去 設定 → TTS 語音 填 Key，點「試聽」成功後再回來');
      return;
    }
    var u = new SpeechSynthesisUtterance(a.text || a.title);
    u.lang = 'zh-CN'; u.rate = 0.95; u.pitch = sel === 'me' ? 1 : 0.92;
    var voices = speechSynthesis.getVoices().filter(function(v){ return /zh|Chinese/i.test(v.lang); });
    if (voices.length) u.voice = voices[0];
    currentAudioItem = item; btn.textContent = '❚❚';
    fill.style.width = '0%';
    u.onend = function(){ stopAudio(); fill.style.width='0%'; time.textContent='00:00'; };
    u.onerror = function(){ stopAudio(); };
    time.textContent = '朗讀中…';
    speechSynthesis.speak(u);
  }
  function fmt(s){ s=Math.max(0,Math.floor(s||0)); return String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0'); }

  /* ---------- 論壇 ---------- */
  function renderBbs(){
    var nav = root.querySelector('.lzpc-bbs-nav');
    var data = D().bbs;
    if (!nav) return;
    if (activeBbs >= data.length) activeBbs = 0;
    nav.innerHTML = data.map(function(b, i){
      return '<div class="lzpc-bbs-tab' + (i===activeBbs?' lzpc-bbs-active':'') + '" data-b="' + i + '">' + esc(b.tab || ('熱門帖 0'+(i+1))) + '</div>';
    }).join('');
    nav.querySelectorAll('[data-b]').forEach(function(t){
      t.addEventListener('click', function(){ activeBbs = +t.getAttribute('data-b'); renderBbs(); });
    });

    var b = data[activeBbs];
    if (!b) return;
    document.getElementById('lzpc_bbs_av').textContent = b.av || '01';
    document.getElementById('lzpc_bbs_user').textContent = b.user || '匿名';
    document.getElementById('lzpc_bbs_title').textContent = b.title || '';
    document.getElementById('lzpc_bbs_body').textContent = b.body || '';
    document.getElementById('lzpc_bbs_replies').innerHTML = (b.replies||[]).map(function(r){
      return '<div class="lzpc-bbs-reply-item">' + esc(r) + '</div>';
    }).join('');
  }
  function genBbs(){
    toast('AI 正在生成論壇帖子…');
    ai('為「' + personName() + '」常逛的舊論壇生成 3 個帖子。' + persona() +
      '每個帖子第一行標題（帶【】），第二行正文 40-70 字，然後 2 條回復，每條以 "1L "/"2L " 開頭。帖與帖之間用單獨一行 "===" 分隔。')
      .then(function(txt){
        var blocks = splitBlocks(txt);
        if (blocks.length >= 2){
          D().bbs = blocks.slice(0,3).map(function(blk, i){
            var lines = blk.split('\n').map(function(x){return x.trim()}).filter(Boolean);
            var title = lines.shift() || ('【帖】' + (i+1));
            var replies = lines.filter(function(l){ return /^\d+L/.test(l); });
            var body = lines.filter(function(l){ return !/^\d+L/.test(l); }).join(' ');
            return {av:'0'+(i+1), tab:'熱門帖 0'+(i+1), user:['夜行的貓','舊磁帶','半杯涼茶'][i] || '匿名', title:title, body:body, replies:replies.length?replies:['1L 路過看看。']};
          });
          activeBbs = 0; persist(); renderBbs(); toast('論壇已更新');
        } else toast('AI 沒按格式回，再試一次？');
      })
      .catch(function(){ toast('還沒配置 API，先去設置裡加一個'); });
  }

  /* ---------- 回收站 ---------- */
  function renderTrash(){
    var list = document.getElementById('lzpc_trash_list');
    if (!list) return;
    var rows = D().trash;
    list.innerHTML = rows.length ? rows.map(function(r, i){
      return '<div class="lzpc-trash-row' + (i===0?' lzpc-trash-selected':'') + '" data-t="' + i + '">' +
        '<div>' + esc(r.title) + '</div><div>' + (r.type==='audio'?'錄音':r.type==='video'?'視頻':r.type==='photo'?'圖片':'文檔') + '</div>' +
      '</div>';
    }).join('') : '<div class="lzpc-trash-empty">—— 回收站已清空 ——</div>';
    selectedTrashEl = rows.length ? list.querySelector('.lzpc-trash-row') : null;

    list.querySelectorAll('[data-t]').forEach(function(row){
      row.addEventListener('click', function(){
        list.querySelectorAll('.lzpc-trash-row').forEach(function(x){ x.classList.remove('lzpc-trash-selected'); });
        row.classList.add('lzpc-trash-selected'); selectedTrashEl = row;
      });
    });
  }
  function genTrash(){
    ai('寫「' + personName() + '」已經刪掉的 3 條東西：兩條夜裡錄下又刪掉的語音留言、一條沒人看見的日記草稿。' + persona() +
      '每條 50-80 字，第一人稱，口語。三條之間用單獨一行 "===" 分隔，只輸出內容。')
      .then(function(txt){
        var parts = splitBlocks(txt);
        if (parts.length >= 2){
          D().trash = parts.slice(0,3).map(function(t, i){
            if (i === 2) return {type:'diary', title:'不能被看見的草稿.TXT', desc:'刪掉的那一頁。', label:'檔案 · 已刪除', date:'11月16日 03:20', raw:t, trans:'（AI 批註）他寫下這些，又立刻刪掉了。'};
            return {type:'audio', title:(i===0?'沒寄出的語音留言.MP3':'刪掉的抱怨.M4A'), desc:'錄完聽了一遍就刪了。', text:t};
          });
          persist(); renderTrash(); toast('回收站已更新');
        } else toast('AI 沒按格式回，再試一次？');
      })
      .catch(function(){ toast('還沒配置 API，先看看已有的回收站內容'); });
  }

  function restoreRow(r){
    var d = D();
    if (r.type === 'audio') d.audios.push({title:r.title, text:r.text || r.desc || ''});
    else if (r.type === 'diary'){
      d.diary.push({label:r.label || '檔案 · 已恢復', date:r.date || '11月20日 23:47', raw:r.raw || '', trans:r.trans || ''});
      diaryAdded = true;
    }
    else if (r.type === 'photo') d.album.push({name:r.title, img:r.img || ''});
    else if (r.type === 'video') d.videos.push({name:r.title, desc:r.desc || '', src:r.src || '', cover:r.cover || ''});
  }

  /* ---------- 全屏檢視 ---------- */
  var fsModal = document.getElementById('lzpc_fs_modal');
  var fsHeader = document.getElementById('lzpc_fs_header');
  var fsStage = document.getElementById('lzpc_fs_stage');
  var fsContent = document.getElementById('lzpc_fs_content');
  var fsCaption = document.getElementById('lzpc_fs_caption');

  function openViewer(type, title, desc, img, video){
    fsStage.style.backgroundImage = 'none';
    fsContent.innerHTML = '';
    fsHeader.textContent = type === 'video' ? 'PLAYER // 全屏放映中' : 'VIEWER // 全屏檢視';
    fsCaption.textContent = title + (desc ? ' — ' + desc : '');
    if (type === 'video' && video){
      var v = document.createElement('video');
      v.src = video; v.controls = true; v.autoplay = true; v.playsInline = true;
      fsContent.appendChild(v);
    } else if (img){
      fsStage.style.backgroundImage = 'url("' + img + '")';
      fsStage.style.backgroundSize = 'contain';
    } else {
      fsContent.innerHTML = '<div style="color:#e6b873;font-size:12px;margin:0 auto 6px auto;">[全屏影像檢視]</div>' +
        '<div style="font-size:12px;color:#efe7da;line-height:1.6;">' + esc(desc || '這一格還空著，點 換 放一張照片進來。') + '</div>';
    }
    fsModal.classList.add('lzpc-fs-open');
  }
  function closeViewer(){
    var v = fsContent.querySelector('video');
    if (v){ try{v.pause()}catch(e){} v.removeAttribute('src'); try{v.load()}catch(e){} }
    fsContent.innerHTML = ''; fsStage.style.backgroundImage = 'none';
    fsModal.classList.remove('lzpc-fs-open');
  }
  document.getElementById('lzpc_fs_close').addEventListener('click', closeViewer);

  /* ---------- 視窗開關 ---------- */
  root.querySelectorAll('.lzpc-desk-icon[data-open]').forEach(function(icon){
    icon.addEventListener('click', function(){
      var k = icon.getAttribute('data-open');
      var w = document.getElementById('lzpc_win_' + k);
      if (!w) return;
      root.querySelectorAll('.lzpc-app-win').forEach(function(x){ x.classList.remove('lzpc-win-open'); });
      w.classList.add('lzpc-win-open');
      if (k === 'diary') renderDiary();
      if (k === 'audio') renderAudios();
      if (k === 'bbs') renderBbs();
      if (k === 'album') renderAlbum();
      if (k === 'video') renderVideos();
      if (k === 'trash') renderTrash();
    });
  });
  root.querySelectorAll('[data-close]').forEach(function(btn){
    btn.addEventListener('click', function(e){
      e.stopPropagation();
      var w = document.getElementById('lzpc_win_' + btn.getAttribute('data-close'));
      if (w) w.classList.remove('lzpc-win-open');
    });
  });
  document.getElementById('lzpc_home_btn').addEventListener('click', function(){
    root.querySelectorAll('.lzpc-app-win').forEach(function(x){ x.classList.remove('lzpc-win-open'); });
  });

  /* ---------- 管理員驗證 ---------- */
  var adminModal = document.getElementById('lzpc_admin_modal');
  var adminBox = document.getElementById('lzpc_admin_box');
  var adminInput = document.getElementById('lzpc_admin_input');
  var adminErr = document.getElementById('lzpc_admin_err');
  var adminDesc = document.getElementById('lzpc_admin_desc');

  function requestRestore(rows, desc){
    if (!rows.length) return;
    pendingRestore = rows;
    if (desc) adminDesc.textContent = desc;
    adminInput.value = ''; adminErr.textContent = '';
    adminModal.classList.add('lzpc-admin-open');
    setTimeout(function(){ adminInput.focus(); }, 60);
  }
  document.getElementById('lzpc_restore_trigger').addEventListener('click', function(){
    if (!selectedTrashEl) return;
    requestRestore([D().trash[+selectedTrashEl.getAttribute('data-t')]].filter(Boolean), '恢復選中檔案需要管理員權限。請輸入你的【用戶名】：');
  });
  document.getElementById('lzpc_restore_all_trigger').addEventListener('click', function(){
    var all = D().trash.slice();
    if (!all.length) return;
    requestRestore(all, '恢復所有檔案需要管理員權限。請輸入你的【用戶名】：');
  });
  function closeAdmin(){ adminModal.classList.remove('lzpc-admin-open'); }
  document.getElementById('lzpc_admin_cancel').addEventListener('click', closeAdmin);
  document.getElementById('lzpc_admin_cancel_x').addEventListener('click', closeAdmin);

  function verify(){
    var val = adminInput.value.trim();
    var real = (userProfile.name || '').trim();
    if (!val){ adminErr.textContent = '[系統拒絕] 請輸入管理員真實名稱。'; return; }
    if (!real || val !== real){
      adminErr.textContent = '[權限拒絕] 身份核驗失敗，非系統最高管理員本人。';
      adminBox.classList.remove('lzpc-shake-err'); void adminBox.offsetWidth; adminBox.classList.add('lzpc-shake-err');
      return;
    }
    closeAdmin();
    diaryAdded = false;
    var rows = pendingRestore.slice(); pendingRestore = [];
    rows.forEach(restoreRow);
    D().trash = D().trash.filter(function(x){ return rows.indexOf(x) < 0; });
    persist();
    if (diaryAdded) renderDiary();
    renderTrash(); renderAudios(); renderAlbum(); renderVideos();
    document.getElementById('lzpc_trash_tip').textContent = '已恢復 ' + rows.length + ' 個檔案，回到對應軟體裡了。';
  }
  document.getElementById('lzpc_admin_confirm').addEventListener('click', verify);
  adminInput.addEventListener('keydown', function(e){
    pressKey(e.key);
    if (e.key === 'Enter'){ e.preventDefault(); verify(); }
  });

  /* ---------- 鍵盤 / 鼠標小動效 ---------- */
  var mouse = document.getElementById('lzpc_mouse');
  function pressKey(ch){
    var up = String(ch || '').toUpperCase();
    var keys = root.querySelectorAll('.lzpc-key');
    var t = null;
    keys.forEach(function(k){ if (!t && k.getAttribute('data-key') === up) t = k; });
    if (!t && keys.length) t = keys[Math.floor(Math.random()*keys.length)];
    if (!t) return;
    t.classList.add('lzpc-key-down');
    setTimeout(function(){ t.classList.remove('lzpc-key-down'); }, 120);
  }
  root.addEventListener('click', function(){
    if (!mouse) return;
    mouse.classList.add('lzpc-mouse-click');
    setTimeout(function(){ mouse.classList.remove('lzpc-mouse-click'); }, 140);
  });
  root.querySelectorAll('.lzpc-key').forEach(function(k){
    k.addEventListener('click', function(){
      var code = k.getAttribute('data-key');
      if (adminModal.classList.contains('lzpc-admin-open')){
        if (code === 'ENTER') verify();
        else if (code === 'BS') adminInput.value = adminInput.value.slice(0,-1);
        else if (code === 'ESC') closeAdmin();
        else if (code === 'SPACE') adminInput.value += ' ';
        else if (code && code.length === 1) adminInput.value += code;
      }
    });
  });

  /* ---------- 切換看誰的電腦 ---------- */
  var picker = document.getElementById('lzpc_pc_picker');
  if (!picker){
    picker = document.createElement('div');
    picker.id = 'lzpc_pc_picker';
    picker.className = 'lzpc-pc-picker';
    picker.innerHTML = '<div class="lzpc-picker-box"><div class="lzpc-picker-title">要看誰的電腦？</div><div id="lzpc_picker_list"></div><div class="lzpc-admin-btn" id="lzpc_picker_close">取消</div></div>';
    document.getElementById('lzpc_global_modal').appendChild(picker);
    picker.querySelector('#lzpc_picker_close').addEventListener('click', function(){ picker.classList.remove('show'); });
    picker.addEventListener('click', function(e){ if (e.target === picker) picker.classList.remove('show'); });
  }
  function openPicker(){
    var list = document.getElementById('lzpc_picker_list');
    var items = computers();
    list.innerHTML = items.map(function(it){
      return '<div class="lzpc-picker-row' + (it.key===sel?' sel':'') + '" data-k="' + it.key + '">' +
        '<span>' + esc(it.name) + '</span><span>' + (it.key===sel?'●':'○') + '</span></div>';
    }).join('');
    list.querySelectorAll('[data-k]').forEach(function(row){
      row.addEventListener('click', function(){
        sel = row.getAttribute('data-k');
        persist();
        renderAll();
        picker.classList.remove('show');
      });
    });
    picker.classList.add('show');
  }

  /* ---------- 統一刷新 ---------- */
  function renderAll(){
    renderTask();
    if (document.getElementById('lzpc_win_album').classList.contains('lzpc-win-open')) renderAlbum();
    if (document.getElementById('lzpc_win_video').classList.contains('lzpc-win-open')) renderVideos();
    if (document.getElementById('lzpc_win_diary').classList.contains('lzpc-win-open')) renderDiary();
    if (document.getElementById('lzpc_win_audio').classList.contains('lzpc-win-open')) renderAudios();
    if (document.getElementById('lzpc_win_bbs').classList.contains('lzpc-win-open')) renderBbs();
    if (document.getElementById('lzpc_win_trash').classList.contains('lzpc-win-open')) renderTrash();
  }

  /* ---------- AI 總控（浮動） ---------- */
  var fab = document.createElement('div');
  fab.className = 'lzpc-ai-fab';
  fab.textContent = 'AI';
  var menu = document.createElement('div');
  menu.className = 'lzpc-ai-menu';
  menu.innerHTML = '<div class="lzpc-ai-menu-title">AI 內容生成</div>' +
    '<div data-a="diary">重寫備忘錄日記</div>' +
    '<div data-a="bbs">生成當年論壇帖</div>' +
    '<div data-a="audio">生成錄音文字</div>' +
    '<div data-a="trash">生成回收站檔案</div>';
  document.getElementById('lzpc_global_modal').appendChild(fab);
  document.getElementById('lzpc_global_modal').appendChild(menu);
  fab.addEventListener('click', function(){ menu.classList.toggle('show'); });
  menu.addEventListener('click', function(e){
    var row = e.target.closest('[data-a]');
    if (!row) return;
    menu.classList.remove('show');
    var a = row.getAttribute('data-a');
    if (a === 'diary') genDiary();
    if (a === 'bbs') genBbs();
    if (a === 'audio') genAudio();
    if (a === 'trash') genTrash();
  });

  renderTask();
  renderAlbum();
  renderVideos();
  renderDiary();
  renderAudios();
  renderBbs();
  renderTrash();

})();


/* ===== 設置頁：時間感知 + 存儲 ===== */
function timeAwareOn(){try{return DB.get('timeAware',true)!==false}catch(e){return true}}
function fsModeOn(){return DB.get('fsMode',false)===true;}
function applyFsMode(){
  document.body.classList.toggle('fs',fsModeOn());
  const tg=document.getElementById('tgFs'); if(tg)tg.classList.toggle('on',fsModeOn());
  const sub=document.getElementById('fsSub'); if(sub)sub.textContent=fsModeOn()?'已開啟：頁面佔滿螢幕，手機邊框已隱藏':'關閉後保留小手機邊框；開啟後頁面佔滿整個螢幕';
}
function toggleFsMode(){
  DB.set('fsMode',!fsModeOn());applyFsMode();
}
function toggleTimeAware(){
 const on=!timeAwareOn();
 DB.set('timeAware',on);
 const tg=document.getElementById('tgTimeAware'); if(tg)tg.classList.toggle('on',on);
 const sub=document.getElementById('timeAwareSub'); if(sub)sub.textContent=on?'開啟後 AI 知道今天幾號、星期幾、現在幾點':'已關閉，AI 不會知道現在的時間';
 renderTimeTip();
}
function timeContext(c,now=new Date()){
 if(!timeAwareOn())return '';
 let text='手机当地时间 '+leaveTime(now)+'。';
 // Only use real timestamps. Older backups have a display time without a date.
 const seen=new Set();
 for(let i=(c?.msgs?.length||0)-1;i>=0&&seen.size<2;i--){
  const m=c.msgs[i];
  if(!m||m.type==='recalled'||!['u','a'].includes(m.role)||seen.has(m.role))continue;
  seen.add(m.role);
  if(!Number.isFinite(m.sentAt)||m.sentAt<=0||m.sentAt>now.getTime())continue;
  const minutes=Math.floor((now.getTime()-m.sentAt)/60000);
  const ago=minutes<1?'刚刚':minutes<60?minutes+'分钟前':Math.floor(minutes/60)+'小时'+minutes%60+'分钟前';
  text+=(m.role==='u'?'对方':'你')+'上次发消息在'+ago+'。';
 }
 return text+'只以这个时刻为现在，旧消息和心声里的钟点已是过去，不要接着推算时间或假设对方仍在睡觉。自然交流，无需报时。';
}
function renderTimeTip(){
 const el=document.getElementById('timeNowTip'); if(!el)return;
 const t=timeContext();
 el.textContent=t?('目前：'+leaveTime()):'時間感知已關閉，AI 只知道對話內容。';
 el.style.opacity=t?'1':'.7';
}
function leaveTime(d=new Date()){
 const wk=['日','一','二','三','四','五','六'][d.getDay()];
 const hh=d.getHours();
 const seg=hh<6?'凌晨':(hh<11?'上午':(hh<13?'中午':(hh<18?'下午':'晚上')));
 const mm=String(d.getMinutes()).padStart(2,'0');
 return d.getFullYear()+'年'+(d.getMonth()+1)+'月'+d.getDate()+'日 星期'+wk+' '+String(hh).padStart(2,'0')+':'+mm+'（'+seg+(hh%12||12)+'点'+mm+'分）';
}
function renderSettings(){
 if(typeof renderLang==='function')renderLang();
 if(typeof applyFsMode==='function')applyFsMode();
 if(typeof renderAiRules==='function')renderAiRules();
 const tg=document.getElementById('tgTimeAware'); if(tg)tg.classList.toggle('on',timeAwareOn());
 const sub=document.getElementById('timeAwareSub'); if(sub)sub.textContent=timeAwareOn()?'開啟後 AI 知道今天幾號、星期幾、現在幾點':'已關閉，AI 不會知道現在的時間';
 renderTimeTip();
 const si=document.getElementById('storeInfo');
 if(si){
  const ch=(typeof chars!=='undefined'&&chars.length)?chars.length:0;
  const msg=(typeof moments!=='undefined'&&moments.length)?moments.length:0;
  si.innerHTML='本機目前：'+ch+' 個角色 · '+msg+' 條朋友圈 · 備份包含所有聊天、約會與查手機內容。';
 }
}

/* --- 導出 --- */
/* iPhone 朋友圈的 i5Lock／i5Pwd／i5Wall 存在角色物件上，跟著 'chars' 一起備份，不必另加鍵 */
const BACKUP_KEYS=['xaNameV2','apis','chars','wbs','stickers','userProfile','favorites','moments','desktopItems','widgetConfig','customWidgets','customAppIcons','cmpStore','pchIcons','wyStore','aiRules','fsMode','appleMode','ttsConfig','pfChar','pfIdentities','pfActiveId','theme','iconShape','font','wp','deskTextColor','deskPresets','mailPapers','mailLetters','xappData','lang','momentCover','wbStyle','momentSkin','cardSend','wyWall','wyWallDim','benti_cfg','benti_books','benti_act','wyWzStat','wyWzVer','YANJUE_QQSHOW_PERSISTENT_DATA_V11','YANJUE_QQSHOW_CUSTOM_ITEMS_V1','npcReq','npcDone','npcReject','npcDay','pcSelected','pcStore','timeAware','xjcTheaters','xjcRecords','xjcSeeded','wkFlows','wkRuns','workbenchApps','nkBox','nkUnread','nkMaster','nkNative','proMaster','proTail'];
function backupObject(){
 const data={};
 BACKUP_KEYS.forEach(k=>{const v=localStorage.getItem(k);if(v!==null){try{data[k]=JSON.parse(v)}catch(e){data[k]=v}}});
 return {__app:'小爱机',__ver:'v1',__at:new Date().toISOString(),__count:Object.keys(data).length,data:data};
}
function backupName(){
 const d=new Date();
 const t=d.getFullYear()+String(d.getMonth()+1).padStart(2,'0')+String(d.getDate()).padStart(2,'0')+'_'+String(d.getHours()).padStart(2,'0')+String(d.getMinutes()).padStart(2,'0');
 return '小愛機備份_'+t+'.json';
}
function exportData(){
 try{
  const txt=JSON.stringify(backupObject(),null,2);
  const blob=new Blob([txt],{type:'application/json;charset=utf-8'});
  const url=URL.createObjectURL(blob);
  const a=document.createElement('a');
  a.href=url;a.download=backupName();
  document.body.appendChild(a);a.click();
  setTimeout(()=>{document.body.removeChild(a);URL.revokeObjectURL(url);},1500);
  toast('已導出備份檔：'+backupName()+'<br><span style="font-size:11px;color:#8a8a8f">如果手機沒跳出下載，換用「複製備份文本」</span>');
 }catch(e){toast('導出失敗：'+(e.message||'未知錯誤'));}
}
function copyExport(){
 try{
  const txt=JSON.stringify(backupObject());
  if(navigator.clipboard&&navigator.clipboard.writeText){
   navigator.clipboard.writeText(txt).then(()=>toast('備份文本已複製（'+Math.round(txt.length/1024)+' KB），貼到備忘錄存起來')).catch(()=>fallbackCopy(txt));
  }else fallbackCopy(txt);
 }catch(e){toast('複製失敗：'+(e.message||'未知錯誤'));}
}
function fallbackCopy(txt){
 const ta=document.createElement('textarea');ta.value=txt;ta.style.position='fixed';ta.style.opacity='0';
 document.body.appendChild(ta);ta.select();
 try{document.execCommand('copy');toast('備份文本已複製（'+Math.round(txt.length/1024)+' KB）');}catch(e){toast('這台手機不支援複製，請改用導出文件');}
 document.body.removeChild(ta);
}
/* --- 導入 --- */
function importData(inp){
 const f=inp.files&&inp.files[0]; if(!f)return;
 const rd=new FileReader();
 rd.onload=()=>{
  let obj=null;
  try{obj=JSON.parse(String(rd.result||''));}catch(e){toast('這不是有效的備份檔（解析失敗）');inp.value='';return;}
  const data=(obj&&obj.data)?obj.data:(obj&&typeof obj==='object'?obj:null);
  if(!data||typeof data!=='object'){toast('備份檔裡沒有資料');inp.value='';return;}
  const keys=Object.keys(data);
  if(!keys.length){toast('備份檔是空的');inp.value='';return;}
  const cc=(Array.isArray(data.chars)?data.chars.length:0);
  const mm=(Array.isArray(data.moments)?data.moments.length:0);
  modal(`<div class="mhd">導入數據</div>
   <div style="font-size:12px;line-height:1.8;padding:4px 2px 0">
     檔案：${esc(f.name)}<br>
     內容：<b>${cc}</b> 個角色 · <b>${mm}</b> 條朋友圈 · 共 ${keys.length} 項資料<br>
     <span style="color:#a05a4a;font-size:11px">導入會覆蓋現在這台手機裡的所有資料，建議先導出一次備份。</span>
   </div>
   <div style="display:flex;gap:8px;margin-top:16px">
     <button class="btn ghost" style="flex:1" onclick="closeModal()">取消</button>
     <button class="btn full" style="flex:1" onclick="doImport()">確認導入</button>
   </div>`);
  window.__importBuf=data;
  inp.value='';
 };
 rd.readAsText(f);
}
function doImport(){
 const data=window.__importBuf;
 if(!data)return toast('沒有可導入的資料');
 try{
  Object.keys(data).forEach(k=>{
   const v=data[k];
   localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));
  });
  closeModal();
  modal(`<div class="mhd">導入完成</div><div style="font-size:12px;line-height:1.8;padding:6px 2px">資料已寫入，正在重新打開小手機…</div>`);
  setTimeout(()=>location.reload(),900);
 }catch(e){toast('導入失敗：'+(e.message||'未知錯誤'));}
}


/* ===== 查手機 ===== */
const PCH_THEMES={
 dusk:{name:'暮色',bg:'linear-gradient(165deg,#2f3646 0%,#1a1d26 55%,#0e1014 100%)',ink:'#f3f1ec',card:'rgba(255,255,255,.10)',veil:'rgba(10,12,16,.10)'},
 warm:{name:'暖陽',bg:'linear-gradient(165deg,#f6e6cf 0%,#e8cfae 55%,#d9b892 100%)',ink:'#3a3025',card:'rgba(255,255,255,.42)',veil:'rgba(255,250,240,.16)'},
 forest:{name:'森林',bg:'linear-gradient(165deg,#33463a 0%,#233129 55%,#151d18 100%)',ink:'#eef3ea',card:'rgba(255,255,255,.11)',veil:'rgba(8,14,10,.10)'},
 ink:{name:'墨水',bg:'linear-gradient(170deg,#3a3a3c 0%,#232325 55%,#131314 100%)',ink:'#ececec',card:'rgba(255,255,255,.10)',veil:'rgba(0,0,0,.12)'}
};
const PCH_WG={clock:{n:'時鐘'},weather:{n:'天氣'},player:{n:'正在播放'},memo:{n:'便籤'},photo:{n:'相片'},calendar:{n:'日程'}};
const PCH_APPS=[
 {k:'chat',n:'聊天',ic:'💬',bg:'linear-gradient(150deg,#7fd0a8,#4aa87c)'},
 {k:'memo',n:'備忘錄',ic:'🗒',bg:'linear-gradient(150deg,#f3dfa8,#dcc078)'},
 {k:'calls',n:'通話',ic:'📞',bg:'linear-gradient(150deg,#9fc6e8,#6d9ec9)'},
 {k:'browser',n:'瀏覽器',ic:'🔍',bg:'linear-gradient(150deg,#cfc6e8,#a795cf)'},
 {k:'music',n:'音樂',ic:'🎵',bg:'linear-gradient(150deg,#f0b0ad,#d47f80)'},
 {k:'beauty',n:'美化',ic:'✨',bg:'linear-gradient(150deg,#cfd8c2,#9fae8e)'}
];
let pchChar=null,pchView='pick',pchBusy=false,pchChatIdx=-1,pchCallIdx=-1,pchCallTimer=null,pchCallSec=0,pchCallEnded=false,pchFlash='';

function pchEnsure(c){
 if(!c)return;
 if(!c.pcd)c.pcd=null;
}
function openPhoneCheck(){
 pchChar=null;pchView='pick';pchFlash='';go('phonecheck');
}
function pchBack(){
 if(pchView==='call'){pchStopTimer();pchView='calls';pchRender();return;}
 if(pchView==='chatdetail'){pchView='chat';pchRender();return;}
 if(pchView==='home'){pchView='pick';pchChar=null;pchRender();return;}
 if(pchView==='pick'){home();return;}
 pchView='home';pchRender();
}
function pchPick(id){
 pchChar=chars.find(c=>c.id===id)||null; if(!pchChar)return;
 pchEnsure(pchChar);pchView='home';pchRender();
 if(!pchChar.pcd)setTimeout(()=>pchRegen(true),80);
}
function pchTheme(){const c=pchChar;const k=(c&&c.pcd&&c.pcd.theme&&PCH_THEMES[c.pcd.theme])?c.pcd.theme:'dusk';return {k:k,t:PCH_THEMES[k]};}
function pchData(){return (pchChar&&pchChar.pcd)?pchChar.pcd:{};}
function pchArr(v){return Array.isArray(v)?v:[];}
function pchHasData(d){if(!d)return false;return ['theme','widgets','memo','calls','searches','songs','chats','weather','schedule'].some(k=>d[k]&&(Array.isArray(d[k])?d[k].length:true));}

function pchNowStr(){const d=new Date();const p2=n=>(n<10?'0':'')+n;return p2(d.getHours())+':'+p2(d.getMinutes());}
function pchDateStr(){const d=new Date();const p2=n=>(n<10?'0':'')+n;return d.getFullYear()+'.'+p2(d.getMonth()+1)+'.'+p2(d.getDate());}
let pchTickT=null;
function pchTick(){const t=pchNowStr(),dt=pchDateStr();
 ['pchSbTime','pchSbTime2'].forEach(id=>{const e=document.getElementById(id);if(e)e.textContent=t;});
 const b=document.getElementById('pchClockBig');if(b)b.textContent=t;
 const d1=document.getElementById('pchClockDate');if(d1)d1.textContent=dt;
}
function pchTickStop(){if(pchTickT){clearInterval(pchTickT);pchTickT=null;}}
function pchRender(){
 const T=document.getElementById('pchTitle'),S=document.getElementById('pchSub');
 const body=document.getElementById('pchBody');
 const gb=document.getElementById('pchGenB');
 if(!body)return;
 if(gb){gb.style.display=(pchView!=='pick')?'flex':'none';gb.classList.toggle('busy',pchBusy);}
 if(pchView==='pick'){
  if(T)T.textContent='查手機'; if(S)S.textContent='選一台要檢查的手機';
  body.innerHTML=pchPickHtml();
  return;
 }
 const c=pchChar; if(!c)return;
 if(T)T.textContent=(c.remark||c.name)+' 的手機';
 if(S)S.textContent=pchBusy?'正在連接他的手機…':(pchFlash||'可以翻他的手機了');
 pchTickStop();
 if(pchView!=='home'){
  const TT=pchTheme().t;
  const only='<div class="pch-phone pch-only" style="color:'+TT.ink+'">'
   +'<div class="wallpaper" style="background:'+TT.bg+'"></div><div class="veil" style="background:'+TT.veil+'"></div>'
   +pchViewHtml(true)+'</div>';
  body.innerHTML='<div class="pch-wrap">'+only+'</div>';
  pchTick();
  pchTickT=setInterval(pchTick,20000);
  if(pchView==='call'&&!pchCallEnded)pchStartTimer();
  return;
 }
 body.innerHTML='<div class="pch-wrap">'+pchPhoneHtml()+'</div>';
 pchTick();
 pchTickT=setInterval(pchTick,20000);
}
function pchPickHtml(){
 if(!chars.length)return '<div class="pch-empty">還沒有 AI 角色。<br>先去微信建一個，再回來查手機。</div>';
 let h='<div class="pch-pick"><div class="ph-hint">選一個角色，進去翻他的手機。</div>';
 h+=chars.map(c=>{
   pchEnsure(c);
   const has=c.pcd?'已生成':'還沒生成';
   return '<div class="pch-ch" onclick="pchPick(\''+c.id+'\')">'+
     '<div class="av">'+(c.avatar?'<img src="'+c.avatar+'">':esc((c.remark||c.name||'?').slice(0,1)))+'</div>'+
     '<div><div class="nm">'+esc(c.remark||c.name)+'</div><div class="su">'+esc(c.pcd?(c.pcd.lastGen||pchDateStr()):'點進去會先幫你翻一次')+' · '+has+'</div></div>'+
     '<div class="go">›</div></div>';
 }).join('');
 return h+'</div>';
}
function pchPhoneHtml(){
 const T=pchTheme().t; const d=pchData(); const c=pchChar;
 const bgImg=c.pcdBg?('background-image:url('+c.pcdBg+');background-size:cover;background-position:center;'):('background:'+T.bg+';');
 let h='<div class="pch-phone" style="color:'+T.ink+'">';
 h+='<div class="wallpaper" style="'+bgImg+'"></div><div class="veil" style="background:'+T.veil+'"></div>';
 h+='<div class="pch-inner">';
 h+='<div class="pch-sbar"><span id="pchSbTime">'+pchNowStr()+'</span><span>▮▮▮ 87%</span></div>';
 if(!pchHasData(d)){
   h+='<div class="pch-load">'+(pchBusy?'正在翻他的手機…<br>備忘錄、通話、瀏覽、音樂、聊天都在一起生成。':'還沒有內容。<br>點右上角 ⟳ 生成一次。')+'</div>';
 }else{
   h+=pchWidgetsHtml(T,d);
   h+='<div class="pch-apps">'+PCH_APPS.map(a=>{const ci=pchIcGet(c.id,a.k);return '<div class="pch-app" onclick="pchOpen(\''+a.k+'\')"><div class="ic" style="background:'+a.bg+'">'+(ci?'<img src="'+ci+'" style="width:100%;height:100%;object-fit:cover;border-radius:13px">':a.ic)+'</div><div class="nm" style="color:'+T.ink+';opacity:.85">'+a.n+'</div></div>';}).join('')+'</div>';
   h+='<div class="pch-dock"><div class="dockbar" style="background:'+T.card+'">'+['📞','💬','🔍','🎵'].map(x=>'<div style="font-size:19px">'+x+'</div>').join('')+'</div></div>';
 }
 h+='</div>';
 h+='</div>';
 return h;
}
function pchWidgetsHtml(T,d){
 const w=pchArr(d.widgets).length?pchArr(d.widgets):['clock','weather','player','memo'];
 let h='<div class="pch-wg">';
 w.slice(0,6).forEach(k=>{
  if(k==='clock')h+='<div class="pch-wcard wide" style="background:'+T.card+'"><div class="lab">CLOCK</div><div class="big" id="pchClockBig">'+pchNowStr()+'</div><div class="sm" id="pchClockDate">'+pchDateStr()+'</div></div>';
  else if(k==='weather')h+='<div class="pch-wcard" style="background:'+T.card+'"><div class="lab">WEATHER</div><div class="big" style="font-size:20px">'+esc((d.weather&&d.weather.temp)||'--')+'</div><div class="sm">'+esc(((d.weather&&d.weather.city)||'')+' · '+((d.weather&&d.weather.cond)||''))+'</div></div>';
  else if(k==='player')h+='<div class="pch-wcard" style="background:'+T.card+'"><div class="lab">NOW PLAYING</div><div class="sm" style="font-size:12px;margin-top:4px">'+esc((pchArr(d.songs)[0]&&pchArr(d.songs)[0].title)||'—')+'</div><div class="sm">'+esc((pchArr(d.songs)[0]&&pchArr(d.songs)[0].artist)||'')+'</div></div>';
  else if(k==='memo')h+='<div class="pch-wcard" style="background:'+T.card+'"><div class="lab">MEMO</div><div class="sm" style="font-size:11px;margin-top:4px">'+esc((pchArr(d.memo)[0]&&pchArr(d.memo)[0].title)||'—')+'</div></div>';
  else if(k==='photo')h+='<div class="pch-wcard" style="background:linear-gradient(140deg,rgba(190,170,220,.5),rgba(120,140,180,.6))"><div class="lab">PHOTO</div><div class="sm" style="margin-top:4px">'+esc((d.photoCaption||'最近一張相片'))+'</div></div>';
  else if(k==='calendar')h+='<div class="pch-wcard" style="background:'+T.card+'"><div class="lab">TODAY</div><div class="sm" style="font-size:11px;margin-top:4px">'+esc(d.schedule||'—')+'</div></div>';
 });
 return h+'</div>';
}
function pchViewHtml(standalone){
 const T=pchTheme().t; const d=pchData();
 const head=(title)=>'<div class="pch-vhd" style="background:'+T.card+';backdrop-filter:blur(10px)"><div class="bk" onclick="pchBack()">‹</div><div class="ti">'+title+'</div></div>';
 if(pchView==='chat'){
  const list=pchArr(d.chats);
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('聊天')+'<div class="pch-vlist">'+(list.length?list.map((x,i)=>'<div class="pch-row" onclick="pchOpenChat('+i+')"><div class="av">'+esc((x.name||'?').slice(0,1))+'</div><div class="mn"><div class="t1"><span>'+esc(x.name||'')+'</span><span class="tm">'+esc(x.time||'')+'</span></div><div class="t2">'+esc(x.last||'')+'</div></div></div>').join(''):'<div class="pch-empty">沒有聊天記錄</div>')+'</div></div>';
 }
 if(pchView==='chatdetail'){
  const x=pchArr(d.chats)[pchChatIdx]; if(!x)return '';
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head(esc(x.name||'聊天'))+'<div class="pch-vlist" style="padding-top:6px">'+pchArr(x.msgs).map(m=>'<div class="pch-bub '+(m.side==='r'?'r':'l')+'"><span class="bt">'+esc(m.time||'')+'</span>'+esc(m.t||'')+'</div>').join('')+'</div></div>';
 }
 if(pchView==='memo'){
  const list=pchArr(d.memo);
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('備忘錄')+'<div class="pch-vlist">'+(list.length?list.map(x=>'<div class="pch-note"><div class="nt"><span>'+esc(x.title||'')+'</span><span class="tm">'+esc(x.time||'')+'</span></div><div class="nb">'+esc(x.body||'')+'</div></div>').join(''):'<div class="pch-empty">備忘錄是空的</div>')+'</div></div>';
 }
 if(pchView==='calls'){
  const list=pchArr(d.calls);
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('通話記錄')+'<div class="pch-vlist">'+(list.length?list.map((x,i)=>'<div class="pch-row" onclick="pchCallStart('+i+')"><div class="av">'+(x.type==='in'?'↙':'↗')+'</div><div class="mn"><div class="t1"><span>'+esc(x.name||'')+'</span><span class="tm">'+esc(x.time||'')+'</span></div><div class="t2">'+esc((x.relation||'')+' · '+((x.type==='in'?'來電':'撥出')+' '+ (x.duration||'')))+'</div></div></div>').join(''):'<div class="pch-empty">沒有通話記錄</div>')+'</div></div>';
 }
 if(pchView==='call'){
  const x=pchArr(d.calls)[pchCallIdx]||{};
  if(pchCallEnded){
   return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('通話結束')+'<div class="pch-callui"><div class="bigav">'+esc((x.name||'?').slice(0,1))+'</div><div class="cn">'+esc(x.name||'')+'</div><div class="cs">通話結束 · 時長 '+pchFmt(pchCallSec)+'</div>'+(x.summary?'<div class="sm" style="opacity:.7;font-size:11px;text-align:center;line-height:1.8;margin-top:14px;max-width:260px">'+esc(x.summary)+'</div>':'')+'<div style="margin-top:26px;display:flex;gap:14px"><div class="pch-callbtn" style="background:#4aa87c" onclick="pchCallAgain()">📞</div><div class="pch-callbtn" style="background:rgba(255,255,255,.18)" onclick="pchBack()">↩</div></div></div></div>';
  }
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('通話中')+'<div class="pch-callui"><div class="bigav">'+esc((x.name||'?').slice(0,1))+'</div><div class="cn">'+esc(x.name||'')+'</div><div class="cs">'+esc(x.relation||'')+'</div><div class="ct" id="pchCallTimeout">00:00</div>'+(x.summary?'<div class="sm" style="opacity:.55;font-size:10px;text-align:center;line-height:1.8;margin-top:12px;max-width:250px">'+esc(x.summary)+'</div>':'')+'</div><div class="pch-callbar"><div class="pch-callico"><div class="b">🔇</div>靜音</div><div class="pch-callico"><div class="b">📢</div>免提</div><div class="pch-callico" onclick="pchCallEnd()"><div class="b" style="background:#d46a68;color:#fff">✕</div>掛斷</div></div></div>';
 }
 if(pchView==='browser'){
  const list=pchArr(d.searches);
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('瀏覽器')+'<div class="pch-vlist"><div class="pch-search" style="background:'+T.card+'"><span style="opacity:.6">🔍</span><span style="opacity:.7">'+(list[0]?esc(list[0].q):'搜尋或輸入網址')+'</span></div>'+(list.length?list.map(x=>'<div class="pch-row"><div class="av">🕘</div><div class="mn"><div class="t1"><span>'+esc(x.q||'')+'</span><span class="tm">'+esc(x.time||'')+'</span></div><div class="t2">'+esc(x.site||'')+'</div></div></div>').join(''):'<div class="pch-empty">瀏覽記錄是空的</div>')+'</div></div>';
 }
 if(pchView==='music'){
  const songs=pchArr(d.songs); const s0=songs[0]||{};
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('音樂')+'<div class="pch-vlist" style="padding:0"><div class="pch-music"><div class="cover">🎧</div><div class="now">'+esc(s0.title||'—')+'</div><div class="ar">'+esc((s0.artist||'')+' · '+(s0.dur||''))+'</div><div class="pch-bar"><i style="width:38%"></i></div><div class="pch-timebar"><span>1:12</span><span>'+esc(s0.dur||'')+'</span></div>'
   +'<div class="pch-sec" style="margin-top:18px">本週共聽 '+esc(d.musicTotal||'—')+(d.topArtist?' · 最常聽 '+esc(d.topArtist):'')+'</div>'
   +'<div class="pch-sec">歌單</div>'
   +(songs.length?songs.map(x=>'<div class="pch-row"><div class="av">♪</div><div class="mn"><div class="t1"><span>'+esc(x.title||'')+'</span><span class="tm">'+esc(x.dur||'')+'</span></div><div class="t2">'+esc((x.artist||'')+' · 聽了 '+(x.plays||1)+' 次')+'</div></div></div>').join(''):'<div class="pch-empty">沒有播放記錄</div>')
   +'</div></div></div>';
 }
 if(pchView==='beauty'){
  const wOn=pchArr(d.widgets); const th=pchTheme().k;
  return '<div class="pch-view'+(standalone?' standalone':'')+'" style="color:'+T.ink+';background:'+T.bg+'">'+head('美化')+'<div class="pch-vlist"><div class="pch-beauty">'
   +'<div class="pch-sec" style="margin-top:4px">桌面組件（AI 自己挑的，你可以改）</div>'
   +'<div class="pch-wgrow">'+Object.keys(PCH_WG).map(k=>'<div class="pch-wchip '+(wOn.indexOf(k)>=0?'on':'')+'" onclick="pchToggleWg(\''+k+'\')"><span>'+PCH_WG[k].n+'</span><span style="opacity:.6">'+(wOn.indexOf(k)>=0?'已加':'＋')+'</span></div>').join('')+'</div>'
   +'<div class="pch-sec">桌布風格</div><div class="pch-themes">'+Object.keys(PCH_THEMES).map(k=>'<div class="pch-th '+(th===k?'on':'')+'" style="background:'+PCH_THEMES[k].bg+'" onclick="pchSetTheme(\''+k+'\')"><span>'+PCH_THEMES[k].name+'</span></div>').join('')+'</div>'
   +'<div class="pch-sec">自訂桌布</div>'
   +'<div class="pch-wchip" style="display:inline-flex" onclick="document.getElementById(\'pchBgInput\').click()">📷 從相簿選一張</div><input id="pchBgInput" type="file" accept="image/*" onchange="pchPickBg(this)" style="display:none">'
   +(pchChar.pcdBg?'<div class="pch-wchip" style="margin-top:8px;display:inline-flex" onclick="pchClearBg()">清除自訂桌布</div>':'')
   +'<div class="pch-sec">自訂軟件封面（點圖示換圖片）</div>'
   +'<div class="pch-iconrow">'+PCH_APPS.map(a=>{const ci=pchIcGet(pchChar.id,a.k);
      return '<div class="pch-icset" onclick="document.getElementById(\'pchIc_'+a.k+'\').click()">'
       +'<div class="ic" style="background:'+a.bg+'">'+(ci?'<img src="'+ci+'" style="width:100%;height:100%;object-fit:cover;border-radius:13px">':a.ic)+'</div>'
       +'<div class="nm">'+a.n+'</div></div>'
       +'<input id="pchIc_'+a.k+'" type="file" accept="image/*" style="display:none" onchange="pchPickIcon(this,\''+a.k+'\')">';
     }).join('')+'</div>'
   +(pchIcCount(pchChar.id)?'<div class="pch-wchip" style="display:inline-flex;margin-top:10px" onclick="pchResetIcons()">恢復預設圖示</div>':'')
   +'<div class="pch-sec">重新生成</div><div class="pch-wchip" style="display:inline-flex" onclick="pchRegen(false)">⟳ 讓他重新挑一次組件與內容</div>'
   +'</div></div></div>';
 }
 return '';
}
function pchOpen(k){pchView=k;pchChatIdx=-1;if(k==='call')pchStopTimer();pchRender();}
function pchOpenChat(i){pchChatIdx=i;pchView='chatdetail';pchRender();}
function pchToggleWg(k){
 const d=pchData(); let w=pchArr(d.widgets).slice();
 const i=w.indexOf(k); if(i>=0)w.splice(i,1); else w.push(k);
 d.widgets=w; save(); pchRender();
}
function pchSetTheme(k){const d=pchData();d.theme=k;save();pchRender();}
function pchPickBg(inp){
 const f=inp.files&&inp.files[0]; if(!f)return;
 compress(f,d=>{pchChar.pcdBg=d;save();pchRender();toast('桌布已換');});
}
function pchPickIcon(inp,k){
 const c=pchChar;const f=inp.files&&inp.files[0];if(!f||!c)return;
 compressIcon(f,d=>{
  if(pchIcSet(c.id,k,d)){toast('已換上，回到手機桌面就看得見');}
  inp.value='';pchRender();
 });
}
function pchResetIcons(){const c=pchChar;if(!c)return;pchIcClear(c.id);if(c.pcdIcons)c.pcdIcons={};save();pchRender();toast('已恢復預設圖示');}
function pchClearBg(){pchChar.pcdBg='';save();pchRender();}
function pchFmt(s){const m=Math.floor(s/60),r=s%60;return (m<10?'0':'')+m+':'+(r<10?'0':'')+r;}
function pchStartTimer(){
 const el=document.getElementById('pchCallTimeout'); if(!el)return;
 pchCallSec=0; el.textContent='00:00';
 if(pchCallTimer)clearInterval(pchCallTimer);
 pchCallTimer=setInterval(()=>{pchCallSec++;const e2=document.getElementById('pchCallTimeout');if(e2)e2.textContent=pchFmt(pchCallSec);},1000);
}
function pchStopTimer(){if(pchCallTimer){clearInterval(pchCallTimer);pchCallTimer=null;}}
function pchCallStart(i){pchCallIdx=i;pchCallEnded=false;pchView='call';pchRender();}
function pchCallEnd(){pchStopTimer();pchCallEnded=true;pchRender();}
function pchCallAgain(){pchCallEnded=false;pchSec=0;pchRender();}

async function pchRegen(silent){
 if(!pchChar)return toast('先選一台手機');
 if(pchBusy)return;
 const c=pchChar; const cfg=activeApi();
 if(!cfg)return toast('先去「設置」配置 API');
 pchBusy=true;pchFlash='';pchRender();
 const who=(c.remark||c.name);
 const me=(typeof pfActiveObj==='function'&&pfActiveObj())?pfActiveObj().name:'我';
 const req='請生成角色「'+who+'」自己手機裡的內容，只輸出合法JSON，不要解釋、不要代碼塊。全部用繁體中文，語氣要符合角色，不要露骨描寫。'
  +'設定：'+(c.setting||'').slice(0,600)+'；關係人：'+me+'。\n'
  +'欄位：theme(從dusk/warm/forest/ink選一個)、widgets(數組,從clock/weather/player/memo/photo/calendar選3-5個)、'
  +'weather{temp,cond,city}、schedule(今天一件安排)、photoCaption(最近一張相片說明)、'
  +'memo(數組6條,每條{title,body,time},body 30-60字,像本人隨手記的,可帶情緒)、'
  +'calls(數組6條,每條{name,relation,type(in或out),duration(如"04:12"),time,summary(20-30字這通電話說了什麼)})、'
  +'searches(數組8條,每條{q,time,site},是本人真的會搜的關鍵字,包含一些私心)、'
  +'musicTotal(本週總時長如"3 小時 12 分")、topArtist、songs(數組7條,每條{title,artist,dur,plays})、'
  +'chats(數組3條,每條{name,relation,time,last,msgs:數組5條,每條{side(l左為對方/r右為本人),time,t(15-40字)}})。'
  +'所有內容必須彼此呼應，像同一個人同一天的生活。';
 try{
  const raw=await sendChat(cfg,[{role:'system',content:'你是角色手機資料生成器，只輸出合法JSON。'},{role:'user',content:req}]);
  const j=parseJsonLoose(raw);
  if(!j||!Object.keys(j).length)throw new Error('返回內容解析失敗');
  c.pcd=j;c.pcd.lastGen=pchDateStr();save();
  pchFlash='剛剛翻完一次 · '+pchDateStr();
 }catch(e){
  console.warn('查手機生成失敗',e);
  pchFlash='生成失敗：'+(e&&e.message?e.message:'未知錯誤');
 }finally{
  pchBusy=false;pchRender();
  if(!silent)setTimeout(()=>{pchFlash='';const S=document.getElementById('pchSub');if(S&&pchView!=='pick')S.textContent='可以翻他的手機了';},2200);
 }
}

