/* ===== 愛愛乙 v2 · 抽卡 + 羈絆（Child B 所有）===== */
(function () {
  'use strict';
  var A = window.AYI2;
  if (!A) return;

  /* ============================================================
     一、文案資料（一律繁體）
     ============================================================ */

  /* 限定卡池字素版頭：兩句、逐字獨立樣式 */
  var VERSE = [
    { c: '紅', s: 'a' }, { c: '葉', s: 'b' }, { c: '落', s: 'c' },
    { c: '滿', s: 'd' }, { c: '肩', s: 'e' },
    { br: 1 },
    { c: '我', s: 'f' }, { c: '把', s: 'g' }, { c: '你', s: 'h' },
    { c: '認得', s: 'i', ring: 1 }
  ];
  var VERSE_FOOT = '<span class="ayi2fxl-hl">掃了三年落葉</span>的他<span class="ayi2fxl-x">×</span>第一次上山的<span class="ayi2fxl-hl">你</span>';

  /* 配件小劇情：20 段（5 套 × 4 件） */
  var PART_STORY = {
    'hongye:cloak': '秋雨把石階洗得發亮，他解下披風，先替你擋住半邊風。衣料上有杉木與香灰的味道，很重，壓得你不敢動。「別回頭。」他說，「我還在。」你感覺他的指尖在你肩頭停了一瞬，才慢慢收走。',
    'hongye:robe': '他換長衫時你剛好推門，看見那條繫帶繫到第三遍。你伸手去幫，他整個人僵住，任你的指節擦過腰側。「袖子太長了。」他低聲說。其實一點也不長。你退開時才發現自己手心是濕的。',
    'hongye:skirt': '下裳是他替你挑的，說走山路的衣擺不能太長；他自己卻留著長擺，風一過就掃過你的手背。你們踩在紅葉堆上誰都不說話，只有布料摩擦的細響，像有人在替你們心跳。',
    'hongye:boots': '台階太高，他蹲下去替你把靴帶勒緊，動作慢得不像在繫鞋。你說自己可以，他「嗯」了一聲，沒有起來。後來你走路總低頭看鞋，看那雙靴子是不是還貼著你的腳踝。',
    'summer:jacket': '操場邊的風把外套吹得鼓起來，他一把抓住衣領，順手披回你肩上。「冷氣太強。」他這話說得很急，眼睛卻不再看你了。你把拉鍊拉到最上面，聞到一點曬過太陽的棉布味。',
    'summer:inner': '內襯是他借你的，領口有洗衣精的味道。你穿起來袖子長出一截，他笑著替你摺了兩折，摺到一半改口：「這樣就好。」你聽出來，他剛才真正想說的是「別摺」。',
    'summer:pants': '他在校門口等你，看見你褲腳沾了水漬，二話不說蹲下去拍。你說不髒，他拍得更用力，像在跟誰賭氣。起身時他膝蓋沾了一片白，自己沒發現，你先笑了出來。',
    'summer:shoes': '兩雙鞋在走廊並排脫下，鞋頭都朝外，是他擺的。你問為什麼，他說：「這樣明早出門，你不用彎腰。」你坐在階上把這句話聽了很久，久到他回來時你的臉有點燙。',
    'dessert:hat': '打烊之後他把廚師帽扣到你頭上，太大，滑下來蓋住半張臉。他在帽子底下笑，笑到一半忽然停住——你一抬頭，就親到他的下巴。兩人隔著一層紗，誰都沒敢先退開。',
    'dessert:top': '他廚師服的第二顆扣子鬆了線，你替他捏住，他去拿針線，回來時手比剛才穩。針穿過去那一下你們同時屏住呼吸，像把很長的夜班縫進了什麼不能說的東西。',
    'dessert:apron': '圍裙的帶子在背後打結，他說自己打不好，讓你試試。你踮腳打了三次都是歪的，他忽然接手，手背貼著你的肩胛，兩秒就繫好了。「你出汗了。」他說，聲音比平時低。',
    'dessert:trousers': '他長褲膝蓋沾了麵粉，你替他拍，他往旁邊躲：「髒。」你堅持拍完，他就不躲了，站著讓你的手在膝蓋上多停了一會兒。那會兒烤箱「啪」一聲，像有人在替你們咳嗽。',
    'breeze:top': '空蕩的泳館有回音，你說句話像被複製兩次。他游到你面前，把濕頭髮往後撥，只露出一雙很認真的眼睛：「下一圈，我數著你。」你在水聲裡聽清楚了，也假裝沒聽清。',
    'breeze:bottom': '池水漫到大腿，他站在離你一步的地方。你往前，他就往旁邊挪一步，始終留著那道碰得到又碰不到的距離。後來你游累了，他才把那一步收回來，扶住你的手肘。',
    'breeze:wrap': '他把自己曬乾的紗籠遞給你裹，帶著太陽和氯水的味道。你裹得鬆，走兩步就往下掉，他伸手接住，一路替你提著，像提著一件全世界最不該掉在地上的東西。',
    'breeze:goggles': '泳鏡在你眼周壓出兩圈紅印，他笑著笑著就停了，伸出拇指輕輕按在你的頰骨上：「這裡……痛不痛？」水的涼意還留在指尖，你們都忘了把手抽開。',
    'taboo:dress': '他替你拉背後那條隱形拉鍊，拉到一半停住，因為你的背在發抖。「穿不好也沒關係。」他說，手卻沒有放開，扶著你的肩，像扶著一件他很清楚自己承不住的東西。',
    'taboo:suit': '他把西裝外套披在你肩上，袖長蓋過你的手指。你走起來像偷穿大人的衣服，他在後面一米跟著：「慢一點，地滑。」廊燈把兩個人的影子疊在一起，疊成同一種肩線。',
    'taboo:tie': '他學系領結，鏡子裡怎麼弄都不對。你站到他面前替他繫，一繫好他就低頭看著你，距離忽然近得不合理。「好了。」他說，其實尾端還沒收。你替他收，指節擦過他的喉結。',
    'taboo:pumps': '你踩著他挑的皮鞋走了十步，第十一步歪了。他單膝跪下去查看你的腳踝，很小心地把鞋脫下來，替你揉。你聽見他的呼吸亂了一次——你以為是因為疼，其實不是。'
  };

  /* 場景劇情：5 段（每段 3~4 小節，每節 2~3 個選項，每個選項一段回應） */
  var SCENES = {
    hongye: [
      { t: ['秋雨把石階沖得發亮，他提著一盞燈站在山門下，位置像你昨天見過的那個。', '你踩進水窪，鞋濕了。他蹲下去，沒有抬頭。'], o: [
        { x: '把腳收回來', r: '他握住你的腳踝，抬眼看你：「別動，水涼。」聲音很輕，像怕驚動什麼。' },
        { x: '讓他替你看鞋', r: '他把鞋裡的水倒掉，指尖在你腳背多停了一秒。「明天別走這條路。」他說，其實明天他會替你走。' },
        { x: '問他在等誰', r: '他站起來，把燈舉高一點：「等一個明知會下雨還上山的人。」燈罩裡的光晃了一下，不知是風。' }
      ] },
      { t: ['藏經閣的門舊了，推開時響得讓人心虛。燭灰還沒冷，有人來過。', '他從架上抽書，袖口掃落一片紅葉——不是風帶進來的，是夾在書裡很久的那種。'], o: [
        { x: '把紅葉撿起來', r: '「丟了吧。」他說得很快，快得來不及掩飾。你把它夾進經書，他看見了，沒再說話。' },
        { x: '問他是誰來過', r: '「住持。」他頓了頓，「還有我。每天早上來擦一遍……今天擦到你站的那一格。」' },
        { x: '靠在他背上不動', r: '燭火歪了一下。他沒有回身，只把手往後伸，覆在你交疊的手背上：「再撐一會兒，就一會兒。」' }
      ] },
      { t: ['下山只有這一盞燈。他把燈柄塞進你手心，自己走在外側，肩膀隔著一寸布料貼你。', '走到第三個轉彎，你手抖了一下，燈芯嗶地一聲。'], o: [
        { x: '抓緊燈，也抓緊他的袖子', r: '他低頭看見你的手指，沒有抽走，反而把自己的袖子往你掌心裡送了半寸。「拿好。」他說的是燈。' },
        { x: '把燈舉高照他的臉', r: '燈光照出一雙一直沒有眨的眼睛。「做什麼。」他笑著退半步，退到燈照不到的那一邊。' }
      ] },
      { t: ['山門外有棵老楓，落葉堆到階腳。他忽然停下來，從樹枝上解下一段很細的紅線。', '「廟裡說的，」他把線繞了兩圈，繞在你手腕上，「繫住的兩雙腳會走同一條路。」'], o: [
        { x: '問他繫了幾年', r: '他把手指從你脈搏上收回去：「從我學會打這個結開始。」風把落葉吹成一個小小的旋。' },
        { x: '伸出另一隻手', r: '他看了那隻手很久，久到你以為他不肯。然後他低頭，把另一端繫上，兩個結並排，像誰的秘密被複印了一份。' },
        { x: '什麼都不說，讓風吹', r: '他就那樣陪你站著，紅線在你之間繡出一條很細的直線。下山的路那麼長，這一段你們都走得很慢。' }
      ] }
    ],
    summer: [
      { t: ['海邊的更衣室只有一盞壞燈，他站在簾外，隔著一條布簾把外套遞進來。', '「大小不一定對。」他說，「我先前試穿過了。」'], o: [
        { x: '拉開簾子一條縫', r: '他把眼睛移到別處，耳朵卻很誠實。「……看見了嗎。」你問。「沒有。」他說謊的時候肩膀繃得很緊。' },
        { x: '直接穿出去', r: '風立刻把你的下擺吹起來，他半側過身替你擋住，像擋一棵很輕的樹。「剛好。」他說，其實長了一截。' },
        { x: '問他試穿是什麼樣子', r: '「比你好看一點。」說完他自己先笑，笑到一半彎腰去撿拖鞋，把發紅的脖子留給你看。' }
      ] },
      { t: ['潮線剛過腳踝。他把褲腳捲了三折，整整齊齊，然後回頭看你還站在水裡。', '「下來。」他的語氣像在念一句排練了很久的台詞。'], o: [
        { x: '走過去，讓水漫到膝蓋', r: '他伸手扶住你的手肘，力度剛好。「涼不涼。」你點頭，他又問：「那這樣呢。」他的手換到掌心。' },
        { x: '把水潑向他', r: '他整件內襯都濕了，怔了兩秒，然後舀起一整捧很平靜地倒在你肩上。「你等什麼。」他說，笑得像第一次做對了一件事的孩子。' },
        { x: '站在原地不動', r: '他走回來牽你，像牽一件很容易被浪帶走的東西。「你不下來，」他說，「我就上去把你撈下來。」' }
      ] },
      { t: ['夕陽把沙灘切成兩種顏色。他坐在防潮墊上，把外套攤開蓋在你腿邊——是留給你蓋的。', '「我其實不怕曬。」他說，「我在陰涼處長大。」'], o: [
        { x: '把外套分一半給他', r: '他接過那半幅布，兩人的指尖在同一條縫上停住。太陽沉下去一格，沒有誰先挪開。' },
        { x: '枕著他的肩睡十分鐘', r: '你醒來時外套整整齊齊地蓋好了，他保持同一個姿勢，脖頸僵得像塊木板。「再十分鐘。」他說，聲音啞了。' },
        { x: '問他的手怎麼不放', r: '他低頭看了看自己托著你後腦的那隻手：「好像……麻了。」說完還是沒有動。' }
      ] }
    ],
    dessert: [
      { t: ['打烊的燈牌「啪」地滅了。甜品店只剩烤箱那一格暖光，他把最後一塊蛋糕推到你能拿到的位置。', '「不是賣剩的。」他補得很快，「是留了三個小時的那一種。」'], o: [
        { x: '直接咬一口', r: '他看著你嘴角那一點奶油，抬手用拇指抹掉，然後在圍裙上擦，擦得很用力。「甜嗎。」他問的是蛋糕。' },
        { x: '問為什麼留三小時', r: '「因為你說過喜歡這一個。」他把臉轉向烤箱，「我記性沒那麼好……剛剛是亂說的。」' },
        { x: '反問他吃了沒有', r: '他把叉子收起來，自己舔掉叉尖上那一點：「吃了。現在吃過了。」烤箱叮了一聲，像替誰解圍。' }
      ] },
      { t: ['他洗碗，你擦。水汽把玻璃糊成一片白，他在上面畫了一個很圓的東西，然後立刻擦掉。', '「洗潔精。」他說，「手癢。」'], o: [
        { x: '趁他轉身，在玻璃上寫字', r: '你寫了半個字就被擦掉了。他背對著你，耳朵紅了：「……寫完整再擦給我。」你把那個人的名字寫完。' },
        { x: '把泡沫抹在他鼻尖', r: '他抓住你的手腕，抓到了又放開，改成把你攬進懷裡一秒，隔著圍裙。「只一秒。」他說，然後去洗第二遍碗。' },
        { x: '什麼都不問，靠在他肩上', r: '他手上的動作慢了下來，泡沫在碗裡越堆越高，誰都不管。「這樣很危險。」他聲音很輕，「但再靠一下。」' }
      ] },
      { t: ['最後一盞燈要關了。他站在門口，手放在開關上，卻不回身。', '「今天不趕時間。」他說，「你可以不用那麼快說再見。」'], o: [
        { x: '說「那我等你打烊」', r: '他關燈的手停在半空，然後把燈又開回原位：「不行，太晚了。」頓了兩秒，「……那你站到門邊，我看得到。」' },
        { x: '踮腳親他的側臉', r: '整條街安靜了一次。他慢慢轉過來，額頭抵住你的：「我等這個動作，」他說，「等了兩個月的夜班。」' }
      ] }
    ],
    breeze: [
      { t: ['夜裡的室內泳池只留兩盞地燈，水面像一塊被人撫平的黑色綢。他把紗籠擰乾，遞一半給你。', '「水不涼。」他說，「我先試過了。」'], o: [
        { x: '先把腳伸進水裡', r: '你縮了一下，他立刻把紗籠蓋在你膝上：「……我抱你下去？」問完他就後悔了，轉身去撈池邊的葉子。' },
        { x: '問他試了多久', r: '「從九點。」他把手舉起來，指腹皺成一圈一圈的，「現在是十二點。」你聽懂了他沒有說的那半句。' },
        { x: '直接跳下去', r: '水花打濕他的褲腳，他笑著罵了一句，罵到一半游過來，捧住你的臉，把水從你眼簾邊撥開。' }
      ] },
      { t: ['他讓你靠著池邊，自己托著你的背。水的浮力把重量分掉，你們都輕了一點。', '「我數拍子，」他說，「你跟著呼吸就好。」'], o: [
        { x: '故意打亂拍子', r: '他改去數你的心跳，數到第三下就停了：「……你故意的。」水聲太大，剛好蓋住你沒有承認的那一句。' },
        { x: '閉眼靠在他掌心', r: '他的手一動不動地托著，托到手臂發抖也不換。「換手。」你說。「不換。」他說，「換手你就會發現我在抖。」' },
        { x: '問他離這麼近做什麼', r: '他把目光移向天花板：「池燈太暗，我怕看不見你。」說完自己先愣了一下，好像沒想到會說出來。' }
      ] },
      { t: ['上岸後他替你裹紗籠，低頭打了個很用力的結，結打得太緊，勒出一道淺淺的印。', '「鬆一點……」你剛開口，他立刻伸手去解，指尖在你腰側停住。'], o: [
        { x: '讓他解', r: '他解得很慢，慢到紗籠又滑回原位。最後他把手收回來，握成拳：「解不開。」他說，然後耳朵紅了。' },
        { x: '自己解，再繫到他腰上', r: '他低頭看那道結，看了很久。「你會打。」他說，「你會打的結，我就沒打算解了。」' },
        { x: '拉他坐到燈下烘頭髮', r: '兩盞地燈把濕頭髮照成銀色。「像一場雨下了兩次。」他對著你說，說完自己先別過臉。' }
      ] }
    ],
    taboo: [
      { t: ['宴會散場，宅邸只剩最後一盞廊燈。他替你提著裙擺跨過大理石台階，提得很小心。', '「失禮了。」他說，「但地上涼。」'], o: [
        { x: '讓他一路提著走完', r: '十二級台階，他提了十二次。到門口才放手，手掌在褲縫上擦了兩下，像要擦掉什麼不肯承認的溫度。' },
        { x: '突然停下', r: '他撞在你肩上，退開半步：「……抱歉。」你轉身，他就站在燈光分界上，一半在看你，一半在克制。' },
        { x: '把裙擺接過來自己提', r: '他看著你笨拙地走，忽然只伸手扶你的手腕，不碰布料。「這樣就行，」他說，「你走，我看著。」' }
      ] },
      { t: ['書房的門只關了一半。他解開袖扣放在桌上，一共兩枚，擺得很整齊，像在收拾一份要交出去的東西。', '「今晚之後，」他說，「我可能就不是你的管家了。」'], o: [
        { x: '問他想去哪裡', r: '他把第二枚袖扣也放下：「哪裡都行，只要不是站著替你開門的地方。」說完整張臉都別向窗外。' },
        { x: '把袖扣一枚一枚扣回他袖口', r: '你扣得很慢，他不敢動，呼吸全亂了。「這樣我就得留下來了。」他說，「你故意的。」語氣像在求你繼續。' },
        { x: '說「那就別是了」', r: '他怔住，然後笑，笑得像撐了很久的東西終於塌了一角：「我等這句話，」他說，「等到都忘記自己在等。」' }
      ] },
      { t: ['走廊盡頭那盞燈忽明忽暗。他走在你左側，隔一臂，每一步都剛好補在你影子外面。', '「再走十步就到房間了。」你聽見他數，聲音乾得像紙。'], o: [
        { x: '放慢，讓十步變成二十步', r: '他立刻懂了，把步伐再拖慢一點。那二十步是你們走過最長的一段路，誰都沒有說晚安。' },
        { x: '數到七的時候回頭', r: '他正在看你，被抓到的那種怔。七步之外，他把手伸出來又收回去：「……路滑。」他說，地是乾的。' }
      ] },
      { t: ['你房間的門關上前，他把領結從自己脖子上解下來，放到你手心，還有體溫。', '「今晚借你。」他說，「明天我再繫。」'], o: [
        { x: '收進抽屜最深處', r: '他看著那個抽屜，看著你合上它。「好了。」他說，聲音低下去：「明天我就不用再繫了，對吧。」' },
        { x: '當場替他繫回去', r: '你的手在他喉結前發抖，他全程不敢呼吸。繫好了他沒走，站在原地問：「你剛剛緊張什麼。」明知故問。' },
        { x: '把領結繞在自己手腕上', r: '他盯著那道布，盯了三秒，然後轉身很快就走了。門口的燈光把他的影子拉得很長，長到拐角才斷。' }
      ] }
    ]
  };

  /* ============================================================
     一·B　長劇情資料的外部來源（story_v3 有就用，沒有就用上面內建短版）
     ============================================================ */
  function STORY() {
    try {
      var S = window.AYI2_STORY;
      if (S && S.sets && typeof S.sets === 'object') return S;
    } catch (e) { }
    return null;
  }
  function partStory(k) {
    var S = STORY(), v = '';
    try { if (S && S.parts) v = String(S.parts[k] || ''); } catch (e) { }
    if (!v) v = PART_STORY[k] || '';
    return v;
  }
  function nodesOf(sid) {
    var S = STORY(), nd = null;
    try { if (S && S.sets && S.sets[sid] && S.sets[sid].nodes) nd = S.sets[sid].nodes; } catch (e) { }
    if (!nd || !nd.length) nd = SCENES[sid] || null;
    return nd;
  }
  function premiseOf(sid) {
    var S = STORY(), v = '';
    try { if (S && S.sets && S.sets[sid]) v = String(S.sets[sid].premise || ''); } catch (e) { }
    return v;
  }
  function hookOf(sid) {
    var S = STORY(), v = '';
    try { if (S && S.hooks) v = String(S.hooks[sid] || ''); } catch (e) { }
    return v;
  }
  function contText(d, f) {
    var S = STORY(), v = '';
    try { if (S && S.cont) v = String(S.cont[d] || ''); } catch (e) { }
    return v || f;
  }

  /* ============================================================
     二、小工具
     ============================================================ */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return A.esc(s); }
  function pic(path, cls) {
    var s = A.img(path);
    if (!s) return '<span class="ayi2ph ' + (cls || '') + '"></span>';
    return '<img class="' + (cls || '') + '" src="' + s + '" alt="">';
  }
  function pieceName(sid, pid) {
    var p = A.pieceOf(sid, pid);
    return p ? p.name : pid;
  }
  function setName(sid) { var s = A.setOf(sid); return s ? s.name : sid; }
  function seen(k) { return !!(A.S.storySeen && A.S.storySeen[k]); }
  function mark(k) { A.S.storySeen[k] = 1; A.save(); }
  function who() { var c = A.partner(); return (c && (c.remark || c.name)) || 'TA'; }
  var ICON = {
    back: '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>',
    help: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.4 9.2a2.7 2.7 0 0 1 5.2.9c0 1.8-2.6 2-2.6 3.9"/><path d="M12 17.4h.01"/></svg>',
    gift: '<svg viewBox="0 0 24 24"><path d="M4 10h16v10H4z"/><path d="M4 10h16M12 10v10M9 7a2 2 0 1 1 3 3M15 7a2 2 0 1 0-3 3"/></svg>',
    flask: '<svg viewBox="0 0 24 24"><path d="M10 3h4M11 3v6l-5 9a2 2 0 0 0 2 3h8a2 2 0 0 0 2-3l-5-9V3"/></svg>',
    book: '<svg viewBox="0 0 24 24"><path d="M4 5h7v15H4z"/><path d="M13 5h7v15h-7z"/></svg>',
    swap: '<svg viewBox="0 0 24 24"><path d="M4 8h12l-3-3M20 16H8l3 3"/></svg>',
    chest: '<svg viewBox="0 0 24 24"><path d="M4 9h16v11H4z"/><path d="M4 9l2-5h12l2 5"/><path d="M12 9v11"/></svg>',
    close: '<svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    camera: '<svg viewBox="0 0 24 24"><path d="M3 8h4l2-2h6l2 2h4v12H3z"/><circle cx="12" cy="14" r="3.4"/></svg>'
  };
  /* 紅線亂麻（純 SVG，不引外部資源） */
  var CHAOS = '<svg class="ayi2fxl-line" viewBox="0 0 100 100" preserveAspectRatio="none">'
    + '<path d="M-10,32 Q28,68 52,44 T92,62"/><path d="M0,58 Q40,22 62,64 T112,38"/>'
    + '<path d="M112,74 Q70,34 38,60 T-12,48"/><path d="M-10,26 Q50,58 112,88"/>'
    + '<path d="M112,28 Q48,56 -10,82"/><path d="M32,46 C46,26 58,76 40,56 C24,44 66,34 52,52"/>'
    + '<path d="M18,12 C60,20 30,86 84,92"/><path d="M86,10 C44,26 78,70 14,84"/></svg>';
  var RINGS = '<svg class="ayi2fxl-ring" viewBox="0 0 100 100" preserveAspectRatio="none">'
    + '<path d="M10,40 C30,-10 110,-5 90,60 C70,115 -10,85 15,40"/>'
    + '<path d="M5,50 C0,15 95,-10 95,45 C95,100 15,110 10,50"/>'
    + '<path d="M20,35 C45,0 100,5 85,65 C65,110 -5,90 20,40"/></svg>';

  /* ============================================================
     三、抽卡視圖
     ============================================================ */
  var curPool = 'lim';
  var busy = false;
  var lastRes = [];
  var raf = 0;

  function poolTitle(p) { return p === 'lim' ? '限定召喚' : '常駐召喚'; }
  function covVidId(p) { return (A.S.coverVid || {})[(p === 'nrm') ? 'nrm' : 'lim'] || ''; }
  function coverSrc(p) {
    p = (p === 'nrm') ? 'nrm' : 'lim';
    var mine = null, vid = covVidId(p), m;
    try { if (A.S.cover) mine = A.S.cover[p] || null; } catch (e) { }
    if (!mine && p === 'lim') { try { mine = A.S.coverLimit || null; } catch (e2) { } }
    if (vid && !mine && window.AYI2LIB) {          /* 影片封面：底下那層先鋪一張縮圖，才不會黑一下 */
      m = AYI2LIB.meta(vid);
      if (m && m.thumb) return m.thumb;
    }
    return mine || A.img('cover/' + p + '.png');
  }
  function ticketOf(p) { return A.S.tickets && A.S.tickets[p] ? (A.S.tickets[p] | 0) : 0; }
  function ptsOf() { return A.S.points | 0; }
  var PRICE = 1000;                                    /* 一次召喚的積分單價 */
  function payNeed(pool, n) {                          /* 回傳 {use:'ticket'|'points', cost:n*PRICE} */
    var cost = PRICE * n;
    if (ticketOf(pool) >= n) return { use: 'ticket', tickets: n, cost: 0 };
    return { use: 'points', tickets: 0, cost: cost };
  }
  function payLabel(pool, n) {
    var p = payNeed(pool, n);
    return p.use === 'ticket' ? ('券 ×' + n) : (p.cost + ' 積分');
  }
  function canPay(pool, n) {
    var p = payNeed(pool, n);
    return p.use === 'ticket' || ptsOf() >= p.cost;
  }

  function poolTab(p) {
    var cov = coverSrc(p);
    return '<div class="ayi2g-tab' + (curPool === p ? ' on' : '') + '" onclick="ayi2PoolTab(\'' + p + '\')">'
      + (cov ? '<img src="' + cov + '" alt="">' : '<span class="ayi2ph"></span>')
      + '<span>' + (p === 'lim' ? '限定 · 紅葉寺' : '常駐 · 全校服') + '</span></div>';
  }

  function rewState(pool) {
    var pulls = A.S.pulls[pool] || 0;
    var earned = Math.floor(pulls / 100), claimed = 0, i;
    for (i = 1; i <= earned; i++) if (seen('prw:' + pool + ':' + i)) claimed++;
    return { pulls: pulls, at: pulls % 100, got: claimed < earned, next: claimed + 1 };
  }

  function verseBlock(lim) {
    if (lim) return '<div class="ayi2g-verse"><span>紅葉落滿肩</span><span>我把你認得</span><em>LIMITED · 紅葉寺</em></div>';
    return '<div class="ayi2g-verse"><span>風吹過走廊</span><span>你剛好回頭</span><em>NORMAL · 常駐召喚</em></div>';
  }

  A.reg('gacha', {
    html: function () {
      var pool = curPool, lim = pool === 'lim';
      var cov = coverSrc(pool);
      var pity = A.S.pity[pool] || { ssr: 0 };
      var left = Math.max(0, 80 - (pity.ssr || 0));
      var rw = rewState(pool);
      return '<div class="ayi2g" id="ayi2G">'
        + (cov ? '<img class="ayi2g-cov" src="' + cov + '" alt="">' : '<div class="ayi2g-cov ayi2g-covmiss"></div>')
        + '<div class="ayi2g-covv' + (covVidId(pool) ? '' : ' off') + '" id="ayi2GCovV"></div>'
        + '<div class="ayi2g-shade"></div>'
        + '<div class="ayi2g-hd">'
        + '<i class="ayi2g-back" onclick="ayi2Go(\'home\')">' + ICON.back + '</i>'
        + '<b>' + poolTitle(pool) + '</b>'
        + '<i class="ayi2g-help" onclick="ayi2GachaInfo()">' + ICON.help + '</i>'
        + '<div class="ayi2g-curw">' + A.money() + '</div>'
        + '<div class="ayi2g-detail" onclick="ayi2PoolDetail()"><i>' + ICON.gift + '</i><span>卡池詳情</span>'
        + '<em>' + (lim ? '結束時間：20天12小時' : '常年開放，隨時可來') + '</em></div>'
        + '</div>'
        + verseBlock(lim)
        + '<div class="ayi2g-side">'
        + '<i onclick="ayi2GachaTry()">' + ICON.flask + '<u>試用</u></i>'
        + '<i onclick="ayi2Go(\'bond\')">' + ICON.book + '<u>劇情</u></i>'
        + '<i onclick="ayi2Exchange()">' + ICON.swap + '<u>兌換</u></i>'
        + '</div>'
        + '<div class="ayi2g-reward' + (rw.got ? ' can' : '') + '" onclick="ayi2ClaimRew(\'' + pool + '\')"><i>' + ICON.chest + '</i>'
        + '<span>召喚獎勵</span><u>' + rw.at + '/100</u><b>' + (rw.got ? '可領取' : '未滿') + '</b></div>'
        + '<div class="ayi2g-pity">再召喚 ' + left + ' 次必得 SSR'
        + (lim ? '<small>每100次召喚必得限定SSR</small>' : '') + '</div>'
        + '<div class="ayi2g-btns">'
        + '<div class="ayi2g-b' + (canPay(pool, 1) ? '' : ' off') + '" onclick="ayi2Pull(\'' + pool + '\',1)">召喚一次<i>×1</i><u>' + payLabel(pool, 1) + '</u></div>'
        + '<div class="ayi2g-b big' + (canPay(pool, 10) ? '' : ' off') + '" onclick="ayi2Pull(\'' + pool + '\',10)">召喚十次<i>×10</i><u>' + payLabel(pool, 10) + '</u></div>'
        + '</div>'
        + '<div class="ayi2g-covbtn" onclick="ayi2CoverSwap()"><i>' + ICON.camera + '</i><span>換封面</span></div>'
        + '<div class="ayi2g-tabs">' + poolTab('lim') + poolTab('nrm') + '</div>'
        + '<div class="ayi2fx" id="ayi2Fx"></div>'
        + '<div class="ayi2rs" id="ayi2Rs"></div>'
        + '</div>';
    },
    boot: function () { busy = false; window.ayi2CovMount(); }
  });

  /* ---------- 封面影片：整個遊戲只有一個 <video>，重繪時搬來搬去，不重建 ---------- */
  var covEl = null;
  function covPlay(el) {
    var pr = el.play();
    if (pr && typeof pr['catch'] === 'function') pr['catch'](function () { });   /* 瀏覽器擋自動播放時別噴錯 */
  }
  function covDetach() {
    if (covEl) { try { covEl.pause(); } catch (e) { } if (covEl.parentNode) covEl.parentNode.removeChild(covEl); }
  }
  window.ayi2CovMount = function () {
    var host = document.getElementById('ayi2GCovV');
    var id = covVidId(curPool);
    if (!host) { covDetach(); return; }
    if (!id) { covDetach(); host.className = 'ayi2g-covv off'; return; }
    host.className = 'ayi2g-covv';
    if (!covEl) {
      covEl = document.createElement('video');
      covEl.className = 'ayi2g-covvid';
      covEl.muted = true; covEl.loop = true; covEl.playsInline = true;
      covEl.setAttribute('muted', ''); covEl.setAttribute('loop', '');
      covEl.setAttribute('playsinline', ''); covEl.setAttribute('webkit-playsinline', '');
      covEl.setAttribute('preload', 'auto');
    }
    if (covEl.parentNode !== host) host.appendChild(covEl);
    if (covEl.getAttribute('data-id') === id) { covPlay(covEl); return; }   /* 同一條：接續播，不重新 load */
    covEl.setAttribute('data-id', id);
    if (!window.AYI2LIB || !window.AYI2LIB.url) return;
    AYI2LIB.url(id).then(function (u) {
      if (!covEl || covEl.getAttribute('data-id') !== id) return;           /* 等待期間已經換過了 */
      if (!u) { A.toast('封面影片不見了，先改用圖片'); window.ayi2CovMount(); return; }
      var m = AYI2LIB.meta(id);
      if (m && m.thumb) covEl.setAttribute('poster', m.thumb);
      covEl.src = u;
      try { covEl.load(); } catch (e) { }
      covPlay(covEl);
    });
  };
  /* 離開抽卡頁就搬走暫停，別在背後繼續解碼 */
  A.onView = function (v) { if (v !== 'gacha') covDetach(); };
  window.ayi2CovVidOff = function () {
    if (covEl) { covEl.removeAttribute('src'); covEl.setAttribute('data-id', ''); try { covEl.load(); } catch (e) { } }
    covDetach();
    if (A.view === 'gacha') A.go('gacha'); else if (A.view === 'settings') A.go('settings');
  };

  window.ayi2PoolTab = function (p) {
    if (p !== 'lim' && p !== 'nrm') return;
    if (curPool === p) return;
    curPool = p;
    A.go('gacha');
  };
  window.ayi2GachaTry = function () { A.toast('試用未開放'); };
  window.ayi2GachaInfo = function () {
    A.sheet('<div class="ayi2-sh-hd">召喚說明<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2g-note">'
      + '<p>・抽到的是「服裝配件」，同一件同時給 TA（男版）與你（女版）。</p>'
      + '<p>・集齊一套，羈絆裡那一格就擦得乾淨，可以進入場景劇情。</p>'
      + '<p>・SSR 保底：累計 80 次未出 SSR，下一次必得；限定池該次必為限定 SSR。</p>'
      + '<p>・每 100 次召喚必得一次限定 SSR，並可在左下領一次召喚獎勵。</p>'
      + '<p>・重複配件自動轉積分：SSR 300／SR 120／R 40。</p>'
      + '<p>・1000 積分可在左下「兌換」換 限定券×1 或 普通券×3。</p>'
      + '</div>');
  };
  window.ayi2PoolDetail = function () {
    var it = A.poolItems(curPool), rows = '', last = '', i;
    for (i = 0; i < it.length; i++) {
      if (it[i].sname !== last) { rows += '<div class="ayi2g-ds">' + esc(it[i].sname) + (it[i].lim ? ' 限定' : '') + '</div>'; last = it[i].sname; }
      rows += '<span class="ayi2g-dc" style="color:' + (A.rColor[it[i].r] || '#ccc') + '">' + esc(it[i].r) + '　' + esc(it[i].name) + '</span>';
    }
    A.sheet('<div class="ayi2-sh-hd">' + poolTitle(curPool) + ' · 卡池詳情<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2g-note"><p>SSR 2%／SR 10%／R 88%（保底另計）</p>'
      + '<p>本期 UP：' + (curPool === 'lim' ? '紅葉寺全套（限定 SSR）' : '盛夏 · 甜品時刻 · 海風 · 禁忌之戀') + '</p>'
      + '<div class="ayi2g-dl">' + rows + '</div></div>');
  };
  window.ayi2Exchange = function () {
    A.sheet('<div class="ayi2-sh-hd">積分兌換<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2g-note"><p>目前積分 ' + (A.S.points || 0) + '，一次 1000 積分。</p>'
      + '<div class="ayi2g-exr"><div class="ayi2-btn sm gold" onclick="ayi2Ex(\'lim\')">限定券 ×1</div>'
      + '<div class="ayi2-btn sm" onclick="ayi2Ex(\'nrm\')">普通券 ×3</div></div></div>');
  };
  window.ayi2Ex = function (pool) {
    if (pool !== 'lim' && pool !== 'nrm') return;
    if ((A.S.points || 0) < 1000) { A.toast('積分不足'); return; }
    A.S.points -= 1000;
    A.addTicket(pool, pool === 'lim' ? 1 : 3);
    A.save(); A.closeSheet(); A.refreshTop();
    A.toast('兌換成功：' + (pool === 'lim' ? '限定券 ×1' : '普通券 ×3'));
    if (A.view === 'gacha') A.go('gacha');
  };
  window.ayi2ClaimRew = function (pool) {
    if (pool !== 'lim' && pool !== 'nrm') pool = curPool;
    var st = rewState(pool);
    if (!st.got) { A.toast('再召喚 ' + (100 - st.at) + ' 次可領獎勵'); return; }
    mark('prw:' + pool + ':' + st.next);
    A.addTicket('lim', 2);
    A.S.points += 888;
    A.save(); A.refreshTop();
    A.toast('領取成功：限定券×2、積分 888');
    if (A.view === 'gacha') A.go('gacha');
  };

  /* ---------- 抽取 ---------- */
  window.ayi2Pull = function (pool, n) {
    if (busy) return;
    pool = (pool === 'nrm') ? 'nrm' : 'lim';
    n = (n === 10) ? 10 : 1;
    /* 券優先；券不夠就直接扣積分，不用再跑一趟兌換 */
    var pay = payNeed(pool, n), spent = 0;
    if (pay.use === 'points') {
      if (ptsOf() < pay.cost) { A.toast('積分不足，還差 ' + (pay.cost - ptsOf())); return; }
      A.S.points = ptsOf() - pay.cost; spent = pay.cost;
      A.S.tickets[pool] = ticketOf(pool) + n;      /* 現兌現用，下方 A.pull 照原樣扣券 */
      A.save(); A.refreshTop();
    }
    var before = {};
    A.sets.forEach(function (s) { if (s.pool) before[s.id] = A.setProgress(s.id).done; });
    var res = A.pull(pool, n);
    if (!res || !res.length) {
      if (spent) {                                /* 極端情況：沒抽到就退錢 */
        A.S.tickets[pool] = Math.max(0, ticketOf(pool) - n);
        A.S.points = ptsOf() + spent; A.save(); A.refreshTop();
        A.toast('召喚未完成，積分已退回');
      }
      return;
    }
    if (spent) A.toast('已扣 ' + spent + ' 積分');
    curPool = pool;
    busy = true;
    lastRes = res;
    var news = [];
    A.sets.forEach(function (s) { if (s.pool && !before[s.id] && A.setProgress(s.id).done) news.push(s.name); });
    playFx(pool, function () { renderResult(pool, res, news); });
  };

  /* ---------- 換封面（用戶自己導入）---------- */
  window.ayi2CoverSwap = function () {
    try {
      if (typeof window.ayi2Imp === 'function') { window.ayi2Imp(curPool); return; }
      A.toast('導入器未就緒');
    } catch (e) { A.toast('換封面失敗'); }
  };
  window.ayi2CoverReset = function () {
    try {
      if (A.S.cover) { A.S.cover[curPool] = null; }
      if (curPool === 'lim') { A.S.coverLimit = null; }
      if (A.S.coverVid) { A.S.coverVid[curPool] = null; }
      A.save(); A.toast('已還原內置封面');
      if (A.view === 'gacha') A.go('gacha');
    } catch (e) { }
  };

  function playFx(pool, after) {
    var fx = $('ayi2Fx');
    if (!fx) { after(); return; }
    fx.innerHTML = (pool === 'lim') ? glyphHtml() : ringHtml(lastRes.length);
    fx.className = 'ayi2fx on';
    var root = document.getElementById('ayi2');
    if (root) root.classList.add('fx-on');      /* 動畫期間把封面那行直排詩藏掉，免得兩行字重疊 */
    if (covEl) { try { covEl.pause(); } catch (e) { } }   /* 別讓解碼跟抽卡動畫搶同一幀 */ 
    if (pool === 'lim') setTimeout(function () { clearFx(); after(); }, 1950);
    else runRing(lastRes.length, function () { clearFx(); after(); });
  }
  function clearFx() {
    var fx = $('ayi2Fx');
    if (fx) { fx.className = 'ayi2fx'; fx.innerHTML = ''; }
    if (covEl && A.view === 'gacha') covPlay(covEl);
    var root = document.getElementById('ayi2');
    if (root) root.classList.remove('fx-on');
    if (raf) { cancelAnimationFrame(raf); raf = 0; }
  }

  /* 限定池：字素版頭，逐字浮上來 */
  function glyphHtml() {
    var idx = 0, out = '', line = '<div class="ayi2fxl-r">', i, v;
    for (i = 0; i < VERSE.length; i++) {
      v = VERSE[i];
      if (v.br) { out += '<div class="ayi2fxl-in">' + line + '</div>'; line = '<div class="ayi2fxl-r">'; continue; }
      line += '<span class="ayi2fxl-ch ayi2fxl-' + v.s + '" style="animation-delay:' + (idx * 90) + 'ms">'
        + esc(v.c) + (v.ring ? RINGS : '') + '</span>';
      idx++;
    }
    out += '<div class="ayi2fxl-in">' + line + '</div>'
      + '<div class="ayi2fxl-ft" style="animation-delay:' + (idx * 90 + 140) + 'ms">' + VERSE_FOOT + '</div>';
    return '<div class="ayi2fxl">' + CHAOS + out + '</div>';
  }

  /* 普通池：3D 圓環 */
  function ringHtml(n) {
    var cards = '', i, r, it;
    for (i = 0; i < n; i++) {
      it = lastRes[i] && lastRes[i].item;
      r = (it && it.r) || 'R';
      cards += '<div class="ayi2rcard ayi2rcard-' + r.toLowerCase() + '">'
        + (it ? pic(A.clothPath(it.set, 'a', it.pid), 'ayi2rcard-img') : '')
        + '<span>' + esc(r) + '</span><em></em></div>';
    }
    var g = '', k;
    for (k = 0; k < 22; k++) {
      g += '<i class="ayi2rgl ' + (k % 3 === 0 ? 'warm' : (k % 3 === 1 ? 'cool' : 'pale')) + '" style="width:'
        + (1 + (k % 4)) + 'px;height:' + (1 + (k % 4)) + 'px;top:' + ((k * 17) % 92) + '%;left:' + ((k * 29 + 7) % 94)
        + '%;animation-duration:' + (2200 + (k % 6) * 400) + 'ms;animation-delay:' + (k * 130) + 'ms"></i>';
    }
    return '<div class="ayi2ring" id="ayi2Ring"><div class="ayi2rgl-w">' + g + '</div>'
      + '<div class="ayi2ring-persp"><div class="ayi2ring-tilt"><div class="ayi2ring-stage" id="ayi2Stage">' + cards + '</div></div>'
      + '<div class="ayi2ring-glow"></div><div class="ayi2ring-floor"></div></div>'
      + '<div class="ayi2ring-cap">' + (n > 1 ? '十次召喚展開中' : '召喚展開中') + '</div></div>';
  }

  function runRing(n, after) {
    var stage = $('ayi2Stage'), ring = $('ayi2Ring');
    if (!stage || !ring) { after(); return; }
    var step = 360 / n, R = n > 1 ? 185 : 95;
    var cards = stage.childNodes, i;
    for (i = 0; i < cards.length; i++) {
      if (cards[i].nodeType !== 1) continue;
      cards[i].style.transform = 'rotateY(' + (i * step) + 'deg) translateZ(' + R + 'px)';
    }
    var turn = n > 1 ? 760 : 360, dur = 1650, t0 = 0;
    function loop(ts) {
      if (!t0) t0 = ts;
      var p = (ts - t0) / dur;
      if (p > 1) p = 1;
      var e = 1 - Math.pow(1 - p, 3);
      stage.style.transform = 'rotateY(' + (-(turn * e)) + 'deg)';
      if (p < 1) { raf = requestAnimationFrame(loop); return; }
      ring.className = 'ayi2ring stop';
      setTimeout(after, 480);
    }
    raf = requestAnimationFrame(loop);
  }

  /* ---------- 結果 ---------- */
  function cardBox(it, i) {
    var r = it.item.r, ssr = r === 'SSR';
    return '<div class="ayi2rc' + (ssr ? ' ssr' : '') + '" style="animation-delay:' + (i * 80) + 'ms" onclick="ayi2ShowCard(' + i + ')">'
      + '<em style="color:' + (A.rColor[r] || '#ccc') + '">' + esc(r) + '</em>'
      + pic(A.clothPath(it.item.set, 'a', it.item.pid), 'ayi2rc-img')
      + '<span>' + esc(it.item.name) + '</span>'
      + '<small>' + esc(setName(it.item.set)) + ' · ' + esc(pieceName(it.item.set, it.item.pid)) + '</small>'
      + '<b class="' + (it.first ? 'new' : 'dup') + '">' + (it.first ? 'NEW' : '重複+' + (r === 'SSR' ? 300 : r === 'SR' ? 120 : 40)) + '</b>'
      + '</div>';
  }

  function renderResult(pool, res, news) {
    var box = $('ayi2Rs');
    if (!box) { busy = false; return; }
    var i, body, one = res.length === 1;
    if (one) body = '<div class="ayi2rs-one">' + cardBox(res[0], 0) + '</div>';
    else {
      var g = '';
      for (i = 0; i < res.length; i++) g += cardBox(res[i], i);
      body = '<div class="ayi2rs-grid">' + g + '</div>';
    }
    var bond = '';
    if (news && news.length) {
      bond = '<div class="ayi2rs-bond" onclick="ayi2ToBond()">羈絆解鎖：' + esc(news.join('、')) + '<i>前往羈絆</i></div>';
    }
    box.innerHTML = '<div class="ayi2rs-in">'
      + '<div class="ayi2rs-hd">' + poolTitle(pool) + '<u>' + res.length + ' 件入袋</u>'
      + '<i onclick="ayi2RsClose()">' + ICON.close + '</i></div>'
      + body + bond
      + '<div class="ayi2rs-btns"><span class="ayi2-btn sm" onclick="ayi2Pull(\'' + pool + '\',' + (one ? 1 : 10) + ')">再來一次</span>'
      + '<span class="ayi2-btn sm gold" onclick="ayi2RsClose()">確認</span></div></div>';
    box.className = 'ayi2rs on';
    A.refreshTop();
  }
  function closeRs() {
    var box = $('ayi2Rs');
    if (box) { box.className = 'ayi2rs'; box.innerHTML = ''; }
    busy = false;
  }
  window.ayi2RsClose = function () { closeRs(); if (A.view === 'gacha') A.go('gacha'); };
  window.ayi2ToBond = function () { closeRs(); A.go('bond'); };
  window.ayi2ShowCard = function (i) {
    var it = lastRes[i];
    if (!it) return;
    var k = A.ikey(it.item.set, it.item.pid);
    A.sheet('<div class="ayi2-sh-hd">' + esc(it.item.name) + '<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2rs-big' + (it.item.r === 'SSR' ? ' ssr' : '') + '">' + pic(A.clothPath(it.item.set, 'a', it.item.pid), 'ayi2rs-bigimg')
      + '<div class="ayi2rs-bmeta"><em style="color:' + (A.rColor[it.item.r] || '#ccc') + '">' + esc(it.item.r) + '</em>'
      + '<b>' + esc(setName(it.item.set)) + ' · ' + esc(pieceName(it.item.set, it.item.pid)) + '</b>'
      + '<span>' + (it.first ? '首次獲得（TA 與你各一件）' : '重複，已轉積分') + '</span></div>'
      + (partStory(k) ? '<p class="ayi2rs-bstory">' + esc(partStory(k)) + '</p>' : '')
      + '</div>');
  };

  /* ============================================================
     四、羈絆視圖（霧面格子 + 擦拭）
     ============================================================ */
  var WIPED = {};        /* { setId: [{x,y}] } 歸一化軌跡，重渲染後可重放 */
  var wipeBlockAt = 0;
  var play = null;

  function bondCell(s) {
    var p = A.setProgress(s.id), art = '', i;
    for (i = 0; i < s.pieces.length; i++) art += pic(A.clothPath(s.id, 'a', s.pieces[i].id), 'ayi2b-art' + (i + 1));
    return '<div class="ayi2b-cell" data-set="' + s.id + '">'
      + '<div class="ayi2b-artw">' + art + '<div class="ayi2b-artn">' + esc(s.name) + '</div></div>'
      + '<canvas class="ayi2b-fog" data-set="' + s.id + '"></canvas>'
      + '<div class="ayi2b-hud"><b>' + esc(s.name) + '</b><span>' + p.have + '/' + p.total + '</span>'
      + '<small>' + esc(s.sub || '') + '</small></div>'
      + '<div class="ayi2b-act">'
      + (p.done
        ? '<span class="ayi2-btn sm gold" onclick="ayi2Scene(\'' + s.id + '\')">進入場景</span>'
          + (seen('scene:' + s.id) ? '<span class="ayi2-btn sm" onclick="ayi2BondChat(\'' + s.id + '\')">繼續聊</span>' : '')
        : '<span class="ayi2-btn sm ghost" onclick="ayi2BondDetail(\'' + s.id + '\')">查看收集</span>')
      + '</div></div>';
  }

  A.reg('bond', {
    html: function () {
      var list = [], i, done = 0, cells = '';
      for (i = 0; i < A.sets.length; i++) if (A.sets[i].pool) list.push(A.sets[i]);
      for (i = 0; i < list.length; i++) { cells += bondCell(list[i]); if (A.setProgress(list[i].id).done) done++; }
      return '<div class="ayi2b">'
        + '<div class="ayi2b-hd"><i onclick="ayi2Go(\'home\')">' + ICON.back + '</i><b>羈絆</b>'
        + '<u>' + done + '/' + list.length + ' 已解鎖</u></div>'
        + '<div class="ayi2b-tip">在格子上滑動＝擦拭霧氣，最多擦到你收集到的比例；集齊一套，整格都會亮起來。</div>'
        + '<div class="ayi2b-grid">' + cells + '</div>'
        + '<div class="ayi2play" id="ayi2Play"></div>'
        + '<div class="ayi2bc" id="ayi2Bc"></div></div>';
    },
    boot: function () { initFogs(); }
  });

  function paintFog(cv) {
    var box = cv.parentNode;
    var w = box ? box.clientWidth : 0, h = box ? box.clientHeight : 0;
    if (!w || !h) return null;
    cv.width = w; cv.height = h;
    var ctx = cv.getContext && cv.getContext('2d');
    if (!ctx) return null;
    var g = ctx.createLinearGradient(0, 0, w, h);
    g.addColorStop(0, 'rgba(230,236,240,0.95)');
    g.addColorStop(0.5, 'rgba(205,215,225,0.90)');
    g.addColorStop(1, 'rgba(186,198,212,0.95)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    var i, x, y, rr, rg;
    for (i = 0; i < 64; i++) {                  /* 霧團 */
      x = (i * 71) % w; y = (i * 133) % h; rr = 8 + (i % 9) * 5;
      rg = ctx.createRadialGradient(x, y, 0, x, y, rr);
      rg.addColorStop(0, 'rgba(255,255,255,0.55)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
    }
    for (i = 0; i < 52; i++) {                  /* 水珠 */
      x = (i * 97 + 13) % w; y = (i * 61 + 29) % h; rr = 1 + (i % 3);
      ctx.fillStyle = 'rgba(120,138,158,0.28)';
      ctx.beginPath(); ctx.arc(x + rr * 0.4, y + rr * 0.5, rr * 1.2, 0, 6.2832); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.75)';
      ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.2832); ctx.fill();
    }
    for (i = 0; i < 900; i++) {                 /* 噪點 */
      x = (i * 37 + 11) % w; y = (i * 113 + 7) % h;
      ctx.fillStyle = (i % 2) ? 'rgba(255,255,255,0.06)' : 'rgba(90,110,130,0.05)';
      ctx.fillRect(x, y, 1, 1);
    }
    ctx.globalCompositeOperation = 'destination-out';
    return { ctx: ctx, w: w, h: h };
  }

  function initFogs() {
    var cvs = document.querySelectorAll('#ayi2 .ayi2b-fog'), i;
    for (i = 0; i < cvs.length; i++) bindFog(cvs[i]);
  }

  function bindFog(cv) {
    if (cv._b2) return;
    var sid = cv.getAttribute('data-set');
    var s = A.setOf(sid);
    if (!s) return;
    var p = A.setProgress(sid);
    if (p.done) { cv.style.display = 'none'; return; }
    var st = paintFog(cv);
    if (!st) { setTimeout(function () { try { bindFog(cv); } catch (e) { } }, 140); return; }
    cv._b2 = 1;
    var maxFrac = p.have / p.total;
    var BR = Math.max(20, Math.round(st.w * 0.13));
    var hist = WIPED[sid] || (WIPED[sid] = []);
    var frac = 0, down = false, moved = 0, lx = 0, ly = 0, nStroke = 0, i;

    function erase(x, y) {
      st.ctx.fillStyle = '#fff';           /* destination-out 只看來源 alpha，必須不透明才擦得乾淨 */
      st.ctx.beginPath(); st.ctx.arc(x, y, BR, 0, 6.2832); st.ctx.fill();
    }
    function dist(ax, ay, bx, by) { var dx = ax - bx, dy = ay - by; return Math.sqrt(dx * dx + dy * dy); }
    /* 擦掉多少要量像素：軌跡來回重疊時，用圓面積累加會高估好幾倍 */
    function measure() {
      try {
        var d = st.ctx.getImageData(0, 0, st.w, st.h).data, n = 0, clr = 0, q;
        for (q = 3; q < d.length; q += 16) { n++; if (d[q] < 12) clr++; }   /* 每 4 像素取樣一次 */
        if (n) frac = clr / n;
      } catch (e) { }
    }
    for (i = 0; i < hist.length; i++) erase(hist[i].x * st.w, hist[i].y * st.h);   /* 重渲染後回放舊軌跡 */
    measure();

    function pos(e) {
      var r = cv.getBoundingClientRect();
      var t = (e.touches && e.touches[0]) || (e.changedTouches && e.changedTouches[0]) || e;
      return { x: t.clientX - r.left, y: t.clientY - r.top };
    }
    function cap() { return frac >= maxFrac - 0.004; }
    function blocked() {
      if (Date.now() - wipeBlockAt > 1500) {
        wipeBlockAt = Date.now();
        A.toast('還差 ' + (p.total - p.have) + ' 件才擦得開');
      }
      if (moved > 40) { down = false; window.ayi2BondDetail(sid); }   /* 擦到盡頭＝直接看收集清單 */
    }
    function strokeTo(x, y) {
      var d = dist(lx, ly, x, y), n = Math.min(24, Math.max(1, Math.floor(d / (BR * 0.4)))), k, cx, cy;
      for (k = 1; k <= n; k++) {
        cx = lx + (x - lx) * k / n; cy = ly + (y - ly) * k / n;
        erase(cx, cy);
        if (hist.length < 900) hist.push({ x: cx / st.w, y: cy / st.h });
      }
      nStroke++;
      if (nStroke % 2 === 0) measure();
    }
    function start(e) {
      down = true; moved = 0;
      var q = pos(e); lx = q.x; ly = q.y;
      if (!cap()) { erase(q.x, q.y); if (hist.length < 900) hist.push({ x: q.x / st.w, y: q.y / st.h }); }
      if (e.cancelable !== false) { try { e.preventDefault(); } catch (err) { } }
    }
    function move(e) {
      if (!down) return;
      var q = pos(e);
      moved += Math.abs(q.x - lx) + Math.abs(q.y - ly);
      if (cap()) blocked(); else strokeTo(q.x, q.y);
      lx = q.x; ly = q.y;
      if (e.cancelable !== false) { try { e.preventDefault(); } catch (err) { } }
    }
    function end() {
      if (down && moved >= 6) measure();
      if (down && moved < 6) window.ayi2BondDetail(sid);
      down = false;
    }
    function opt(v) { try { return { passive: v, capture: false }; } catch (e) { return false; } }
    cv.addEventListener('mousedown', start, false);
    cv.addEventListener('mousemove', move, false);
    cv.addEventListener('mouseup', end, false);
    cv.addEventListener('mouseleave', function () { down = false; }, false);
    cv.addEventListener('touchstart', start, opt(false));
    cv.addEventListener('touchmove', move, opt(false));
    cv.addEventListener('touchend', end, opt(true));
  }

  window.ayi2BondDetail = function (sid) {
    var s = A.setOf(sid);
    if (!s) return;
    var p = A.setProgress(sid), rows = '', i, k, got;
    for (i = 0; i < s.pieces.length; i++) {
      k = A.ikey(sid, s.pieces[i].id); got = A.have(k);
      rows += '<div class="ayi2b-pr' + (got ? '' : ' off') + '" onclick="ayi2BondPiece(\'' + sid + '\',\'' + s.pieces[i].id + '\')">'
        + pic(A.clothPath(sid, 'a', s.pieces[i].id), 'ayi2b-pi')
        + '<b>' + esc(s.pieces[i].name) + '</b>'
        + '<em style="color:' + (A.rColor[s.pieces[i].r] || '#ccc') + '">' + esc(s.pieces[i].r) + '</em>'
        + '<span>' + (got ? (seen('p:' + k) ? '再看小劇情' : '看小劇情') : '未獲得') + '</span></div>';
    }
    A.sheet('<div class="ayi2-sh-hd">' + esc(s.name) + ' · ' + p.have + '/' + p.total + '<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2b-pl">' + rows + '</div>'
      + (p.done ? '<div class="ayi2b-pgo"><span class="ayi2-btn sm gold" onclick="ayi2Scene(\'' + sid + '\')">進入場景：' + esc(s.scene || '') + '</span></div>' : '')
      + '<div class="ayi2g-note"><p>重複抽到同一件會轉成積分，不會阻擋集齊。集齊之後整格霧氣自己會散。</p></div>');
  };

  window.ayi2BondPiece = function (sid, pid) {
    var k = A.ikey(sid, pid);
    if (!A.have(k)) { A.toast('還沒有抽到這一件'); return; }
    mark('p:' + k);
    A.sheet('<div class="ayi2-sh-hd">' + esc(setName(sid)) + ' · ' + esc(pieceName(sid, pid)) + '<i onclick="ayi2SheetClose()">✕</i></div>'
      + '<div class="ayi2b-story">' + esc(partStory(k) || '他在心裡替你留了一格，只是還沒有說出口。') + '</div>'
      + '<div class="ayi2b-storyf"><span class="ayi2-btn sm" onclick="ayi2BondDetail(\'' + sid + '\')">返回收集</span></div>');
  };

  /* ---------- 場景劇情播放器 ---------- */
  window.ayi2Scene = function (sid) {
    var sc = nodesOf(sid), s = A.setOf(sid);
    if (!sc || !s) { A.toast('場景尚未開放'); return; }
    if (!A.setProgress(sid).done) { A.toast('集齊整套才能進入場景'); return; }
    A.closeSheet();
    play = { sid: sid, scene: s.scene || (s.name + '·羈絆場景'), node: 0, ans: false };
    var box = $('ayi2Play');
    if (!box) return;
    box.className = 'ayi2play on';
    drawNode();
  };

  /* ---------- 場景背景：跟主頁背景同一條導入路，每套羈絆各存各的 ---------- */
  function sceneBgSet(box) {
    box.classList[A.sceneBgSrc(play.sid) ? 'add' : 'remove']('hasbg');
    return A.sceneBgHtml(play.sid);
  }
  window.ayi2SceneBg = function (sid) {
    sid = sid || (play && play.sid);
    if (!sid) { A.toast('先進場景再換背景'); return; }
    if (typeof window.ayi2Imp !== 'function') { A.toast('導入器未就緒'); return; }
    window.ayi2Imp('scn:' + sid);
  };
  window.ayi2SceneBgReset = function (sid) {
    sid = sid || (play && play.sid);
    if (!sid) return;
    try { if (A.S.sceneBg) delete A.S.sceneBg[sid]; A.save(); } catch (e) { }
    A.toast('已還原內置背景');
    if (play && play.sid === sid) drawNode();
  };
  /* 導入器換完背景後叫這個，畫面立刻重畫（不用退出場景） */
  window.ayi2SceneRepaint = function () { if (play) drawNode(); };

  function paraHtml(nd, instant) {
    var out = '', i;
    for (i = 0; i < nd.t.length; i++) {
      out += '<p class="' + (instant ? 'on' : '') + '" style="' + (instant ? '' : 'animation-delay:' + (i * 460) + 'ms') + '">' + esc(nd.t[i]) + '</p>';
    }
    return out;
  }
  function bgBtns() {
    var h = '<i class="cam" onclick="ayi2SceneBg()" title="換這個場景的背景">' + ICON.camera + '</i>';
    if (A.sceneBgSrc(play.sid)) h += '<i class="cam" onclick="ayi2SceneBgReset()" title="還原內置背景">' + ICON.swap + '</i>';
    return h;
  }
  function headHtml(node, total) {
    return '<div class="ayi2pl-hd">' + esc(play.scene) + '<u>第 ' + (node + 1) + ' / ' + total + ' 節</u>'
      + bgBtns() + '<i onclick="ayi2StoryClose()">' + ICON.close + '</i></div>';
  }

  function drawNode() {
    var box = $('ayi2Play');
    if (!box || !play) return;
    var sc = nodesOf(play.sid), nd = sc[play.node], i, opts = '';
    if (!nd) { endScene(); return; }
    for (i = 0; i < nd.o.length; i++) opts += '<span class="ayi2pl-o" style="animation-delay:' + (nd.t.length * 460 + 160 + i * 120) + 'ms" onclick="ayi2StoryOpt(' + i + ')">' + esc(nd.o[i].x) + '</span>';
    box.innerHTML = sceneBgSet(box) + '<div class="ayi2pl-in">' + headHtml(play.node, sc.length)
      + '<div class="ayi2pl-body">' + paraHtml(nd, false) + '</div>'
      + '<div class="ayi2pl-opts">' + opts + '</div></div>';
  }

  window.ayi2StoryOpt = function (i) {
    if (!play || play.ans) return;
    var sc = nodesOf(play.sid), nd = sc[play.node];
    if (!nd || !nd.o[i]) return;
    play.ans = true;
    A.S.bondChoice[play.sid] = String(i);
    A.save();
    var box = $('ayi2Play');
    if (!box) return;
    var last = play.node >= sc.length - 1;
    box.innerHTML = sceneBgSet(box) + '<div class="ayi2pl-in">' + headHtml(play.node, sc.length)
      + '<div class="ayi2pl-body">' + paraHtml(nd, true)
      + '<p class="ayi2pl-u">' + esc(nd.o[i].x) + '</p>'
      + '<div class="ayi2pl-a"><b>' + esc(who()) + '</b>'
      + '<span id="ayi2Ans">' + esc(nd.o[i].r) + '</span><em id="ayi2Off">離線文案</em></div></div>'
      + '<div class="ayi2pl-next"><span class="ayi2-btn sm gold" onclick="ayi2StoryNext()">'
      + (last ? '結束這段羈絆' : '下一節') + '</span></div></div>';
    var prompt = '（羈絆劇情《' + play.scene + '》第 ' + (play.node + 1) + ' 節）情境：' + nd.t.join('　')
      + '　用戶的選擇：' + nd.o[i].x + '。'
      + '請以伴侶的身分接住這個選擇：先一個動作或神態（用括號），再一句說出來的話，'
      + '40 到 70 字，克制、留白、有心跳感；不要複述選項，不要旁白標籤，不要 Markdown。';
    try {
      A.aiSay(prompt).then(function (t) {
        if (!t) return;
        var a = $('ayi2Ans'), off = $('ayi2Off');
        if (a) a.textContent = t;
        if (off) off.style.display = 'none';
      });
    } catch (e) { }
  };

  window.ayi2StoryNext = function () {
    if (!play) return;
    play.ans = false;
    play.node++;
    drawNode();
  };

  function endScene() {
    var box = $('ayi2Play');
    if (!box || !play) return;
    var key = 'scene:' + play.sid, first = !seen(key);
    if (first) { mark(key); A.S.points += 200; A.save(); A.refreshTop(); }
    var hk = hookOf(play.sid);
    box.innerHTML = sceneBgSet(box) + '<div class="ayi2pl-in">'
      + '<div class="ayi2pl-hd">' + esc(play.scene) + '<u>完</u>'
      + bgBtns() + '<i onclick="ayi2StoryClose()">' + ICON.close + '</i></div>'
      + '<div class="ayi2pl-body">'
      + (hk ? '<p class="on">' + esc(hk) + '</p>' : '<p class="on">燈在你之間暗了一次，又亮回來。誰都沒有先開口說再見。</p>')
      + '<p class="on">' + (first ? '這段羈絆第一次走完，積分 +200。' : '這一段你已經走過一次，他還是陪你再走一遍。') + '</p></div>'
      + '<div class="ayi2pl-opts"><span class="ayi2pl-o" onclick="ayi2StoryAgain()">再玩一次</span>'
      + '<span class="ayi2pl-o" onclick="ayi2BondChat(\'' + play.sid + '\')">繼續聊（下線）</span>'
      + '<span class="ayi2pl-o" onclick="ayi2StoryClose()">關閉</span></div></div>';
  }
  window.ayi2StoryAgain = function () {
    if (!play) return;
    play.node = 0; play.ans = false;
    drawNode();
  };
  window.ayi2StoryClose = function () {
    var box = $('ayi2Play');
    if (box) { box.className = 'ayi2play'; box.innerHTML = ''; }
    play = null;
    if (A.view === 'bond') A.go('bond');
  };

  /* ============================================================
     五·B　下線續聊：劇情走完之後，同一個場景裡繼續傳訊息
     ============================================================ */
  var bc = null;                    /* { sid: 目前聊的那一套 } */

  function bcList(sid) {
    if (!A.S.bondChat) A.S.bondChat = {};
    var l = A.S.bondChat[sid];
    if (!l || Object.prototype.toString.call(l) !== '[object Array]') l = A.S.bondChat[sid] = [];
    return l;
  }
  function bcMsgs(sid) {
    var l = bcList(sid), out = [], i, m;
    for (i = 0; i < l.length; i++) {
      m = l[i]; if (!m || !m.t) continue;
      out.push('<div class="ayi2bc-m ' + (m.r === 'u' ? 'u' : (m.r === 'e' ? 'e' : 'a')) + '">'
        + (m.r === 'a' ? '<b>' + esc(who()) + '</b>' : '') + esc(m.t) + '</div>');
    }
    if (!out.length) {
      var hk = hookOf(sid);
      out.push('<div class="ayi2bc-m e">' + esc(hk || '這段羈絆已經走完了。') + '</div>');
    }
    return out.join('');
  }
  function bcBox(sid) {
    var s = A.setOf(sid), nodes = nodesOf(sid);
    var total = nodes ? nodes.length : 0;
    var done = seen('scene:' + sid);
    return '<div class="ayi2bc-hd"><i onclick="ayi2BondChatClose()">' + ICON.back + '</i>'
      + '<span><b>' + esc(s ? s.name : sid) + ' · 下線</b>'
      + '<u>' + (done ? ('全 ' + total + ' 節已走完，在這裡接著聊') : '劇情還沒走完，先回格子把那一段玩完') + '</u></span></div>'
      + '<div class="ayi2bc-tip">' + esc(contText('tail', '像傳訊息一樣跟他說話，他會在這個場景裡回你。')) + '</div>'
      + '<div class="ayi2bc-list" id="ayi2BcL">' + bcMsgs(sid) + '</div>'
      + '<div class="ayi2bc-in"><input id="ayi2BcI" type="text" placeholder="說點什麼…" maxlength="200" onkeydown="ayi2BcKey(event)">'
      + '<button onclick="ayi2BcSend()">送出</button></div>';
  }
  window.ayi2BondChat = function (sid) {
    var box = $('ayi2Bc');
    if (!box) { A.toast('從羈絆頁進入'); return; }
    if (!nodesOf(sid)) { A.toast('這一套還沒有劇情'); return; }
    A.closeSheet();
    bc = { sid: sid };
    box.className = 'ayi2bc on';
    box.innerHTML = bcBox(sid);
    var l = $('ayi2BcL'); if (l) l.scrollTop = l.scrollHeight;
  };
  window.ayi2BondChatClose = function () {
    var box = $('ayi2Bc');
    if (box) { box.className = 'ayi2bc'; box.innerHTML = ''; }
    bc = null;
  };
  function bcScroll() { var l = $('ayi2BcL'); if (l) l.scrollTop = l.scrollHeight; }
  function bcPush(r, t) {
    if (!bc) return null;
    var l = bcList(bc.sid);
    l.push({ r: r, t: String(t || '') });
    if (l.length > 80) l.splice(0, l.length - 80);
    A.save();
    return l[l.length - 1];
  }
  window.ayi2BcKey = function (e) {
    if (e && (e.keyCode === 13 || e.key === 'Enter')) { e.preventDefault(); window.ayi2BcSend(); }
  };
  window.ayi2BcSend = function () {
    if (!bc) return;
    var inp = $('ayi2BcI'); if (!inp) return;
    var txt = String(inp.value || '').trim();
    if (!txt) { A.toast('先打幾個字'); return; }
    inp.value = '';
    bcPush('u', txt);
    var l = $('ayi2BcL');
    if (l) { l.innerHTML = bcMsgs(bc.sid); bcScroll(); }
    var nodes = nodesOf(bc.sid) || [];
    var last = nodes.length ? nodes[nodes.length - 1] : null;
    var extra = contText('open',
      '以下是這段羈絆劇情結束之後的下線續聊。請務必：1) 照原本的前提與關係繼續，不要跳出場景；2) 繁體中文；3) 每次不超過 60 字；'
      + '4) 可以用（）寫一個小動作；5) 不要自稱 AI 或模型，不要解釋規則。')
      + '\n【場景前提】' + (premiseOf(bc.sid) || setName(bc.sid))
      + '\n【目前狀態】' + (hookOf(bc.sid) || '劇情已走完，兩人仍在這個場景裡。')
      + (last ? '\n【最後一幕】' + String((last.t && last.t[0]) || '').slice(0, 120) : '');
    A.aiSay(txt, extra).then(function (t) {
      if (!bc) return;
      if (t) { bcPush('a', t); }
      else { bcPush('e', '（他沒有回話——先去設置裡配置 API，或把這段劇情再走一次）'); }
      var l2 = $('ayi2BcL');
      if (l2) { l2.innerHTML = bcMsgs(bc.sid); bcScroll(); }
    });
  };

  A.gachaPool = function () { return curPool; };
})();
/* ===== mod_gacha.js 結束 ===== */

