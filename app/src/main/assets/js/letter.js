/* cx_letter.js —「昨日來信」AI 可發卡片（小愛機單檔 HTML 宿主版）
   來源：/tmp/suite_letter.js（mufyLetter）改寫為單命名空間 CXLetter。
   只暴露 window.CXLetter：fields / build(data) / init(root) / setTemplate(html) / count()
   - build：填槽（createTextNode 一律轉義）→ 變體 motif 置換 → id/url(#) 唯一化 →
            回傳 '<div class="cx-wrap cx-letter">…</div>' 字串。
   - init：冪等綁定抽出/翻頁/鍵盤；IntersectionObserver 離屏暫停 transition；
           元素被移除時由共用 MutationObserver 自動 disconnect，不留無限執行緒。
   不含粒子計時器（組件只有 transition）。不碰 localStorage，不抓全域 id。 */
(function (global, doc) {
  'use strict';

  var ROOT_CLS = '.mufy-mail-wrapper';
  var SLOT_KEYS = ['p1a', 'p1b', 'p2a', 'p2b', 'p3a'];
  var TPL = null;
  var seq = 0;
  var live = [];
  var GC = null;

  var VARIANTS = {
 "autumn": {
  "label": "秋日交互信封",
  "stamp": "<svg width=\"20\" height=\"20\" viewBox=\"0 0 64 64\"> <path fill=\"#b63720\" d=\"M32 3l3.6 9.8 6.4-2.8-1.6 7.4 9.6-4.2-2.2 6.8 9.2 1.8-7.4 6.2 4.6 4.8-9.2 2.4 1.8 6.8-12.8-4.4-.6 18.4h-2.8l-.6-18.4-12.8 4.4 1.8-6.8-9.2-2.4 4.6-4.8-7.4-6.2 9.2-1.8-2.2-6.8 9.6 4.2-1.6-7.4 6.4 2.8z\"/> </svg>",
  "seal": "<svg width=\"100%\" height=\"100%\" viewBox=\"0 0 64 64\"> <defs> <radialGradient id=\"cxlWaxGrad\" cx=\"34%\" cy=\"28%\" r=\"72%\"> <stop offset=\"0%\" stop-color=\"#e36246\"/> <stop offset=\"48%\" stop-color=\"#b63720\"/> <stop offset=\"85%\" stop-color=\"#872111\"/> <stop offset=\"100%\" stop-color=\"#611408\"/> </radialGradient> <radialGradient id=\"cxlWaxInner\" cx=\"42%\" cy=\"38%\" r=\"60%\"> <stop offset=\"0%\" stop-color=\"#a22c18\"/> <stop offset=\"100%\" stop-color=\"#7c1d0e\"/> </radialGradient> </defs> <path fill=\"url(#cxlWaxGrad)\" d=\"M32 4c5.5 0 9.6 2.1 13.8 4.3 4.1 2.1 8.4 4.2 10.9 8.2 2.5 4 2.1 8.8 2.6 13.4.5 4.8 1.5 9.8-.8 14-2.3 4.2-6.9 6.6-11.2 9.2-4.3 2.6-8.9 5.3-14.3 5.3-5.2 0-9.9-2.2-14.2-4.8-4.4-2.6-8.8-5.7-10.9-10.1-2-4.4-.6-9.5-.8-14.3 -.2-4.7-1.1-9.5 1.3-13.5 2.4-4 7-6.1 11.4-8.2C22.2 6.1 26.6 4 32 4z\"/> <circle cx=\"32\" cy=\"32\" r=\"20.5\" fill=\"url(#cxlWaxInner)\" stroke=\"#df775d\" stroke-width=\"1.2\" stroke-opacity=\".65\"/> <circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"none\" stroke=\"#530f05\" stroke-width=\"1\" stroke-opacity=\".5\"/> <path fill=\"#f7dec8\" fill-opacity=\".85\" d=\"M32 17l1.8 4.9 3.2-1.4-.8 3.7 4.8-2.1-1.1 3.4 4.6.9-3.7 3.1 2.3 2.4-4.6 1.2.9 3.4-6.4-2.2-.3 9.2h-1.4l-.3-9.2-6.4 2.2.9-3.4-4.6-1.2 2.3-2.4-3.7-3.1 4.6-.9-1.1-3.4 4.8 2.1-.8-3.7 3.2 1.4z\"/> <ellipse cx=\"23\" cy=\"18\" rx=\"6\" ry=\"2.6\" transform=\"rotate(-24 23 18)\" fill=\"#ffffff\" fill-opacity=\".2\"/> </svg>",
  "deco": "<svg class=\"mufy-deco-maple-1\" viewBox=\"0 0 64 64\"> <path fill=\"#d96832\" d=\"M32 3l3.6 9.8 6.4-2.8-1.6 7.4 9.6-4.2-2.2 6.8 9.2 1.8-7.4 6.2 4.6 4.8-9.2 2.4 1.8 6.8-12.8-4.4-.6 18.4h-2.8l-.6-18.4-12.8 4.4 1.8-6.8-9.2-2.4 4.6-4.8-7.4-6.2 9.2-1.8-2.2-6.8 9.6 4.2-1.6-7.4 6.4 2.8z\"/> <path stroke=\"#f7d5b5\" stroke-width=\"1.5\" fill=\"none\" d=\"M32 11v32M32 28l-10-6M32 28l10-6M32 34l-13-3M32 34l13-3\"/> </svg> <svg class=\"mufy-deco-maple-2\" viewBox=\"0 0 64 64\"> <path fill=\"#b63720\" d=\"M32 3l3.6 9.8 6.4-2.8-1.6 7.4 9.6-4.2-2.2 6.8 9.2 1.8-7.4 6.2 4.6 4.8-9.2 2.4 1.8 6.8-12.8-4.4-.6 18.4h-2.8l-.6-18.4-12.8 4.4 1.8-6.8-9.2-2.4 4.6-4.8-7.4-6.2 9.2-1.8-2.2-6.8 9.6 4.2-1.6-7.4 6.4 2.8z\"/> <path stroke=\"#f7e2cc\" stroke-width=\"1.5\" fill=\"none\" d=\"M32 10v34M32 28l-11-7M32 28l11-7M32 34l-14-3M32 34l14-3\"/> </svg>"
 },
 "winter": {
  "label": "冬日雪花交互信封",
  "stamp": "<svg width=\"22\" height=\"22\" viewBox=\"0 0 64 64\"> <path fill=\"#5c82a6\" d=\"M32 6 L18 28 H26 L12 50 H52 L38 28 H46 Z\"/> <rect x=\"28\" y=\"50\" width=\"8\" height=\"10\" fill=\"#3a536b\"/> </svg>",
  "seal": "<svg width=\"100%\" height=\"100%\" viewBox=\"0 0 64 64\"> <defs> <radialGradient id=\"cxlWaxGrad\" cx=\"34%\" cy=\"28%\" r=\"72%\"> <stop offset=\"0%\" stop-color=\"#b8d4e8\"/> <stop offset=\"48%\" stop-color=\"#7da1c4\"/> <stop offset=\"85%\" stop-color=\"#557c9e\"/> <stop offset=\"100%\" stop-color=\"#35536e\"/> </radialGradient> <radialGradient id=\"cxlWaxInner\" cx=\"42%\" cy=\"38%\" r=\"60%\"> <stop offset=\"0%\" stop-color=\"#80a8c9\"/> <stop offset=\"100%\" stop-color=\"#50799e\"/> </radialGradient> </defs> <path fill=\"url(#cxlWaxGrad)\" d=\"M32 4c5.5 0 9.6 2.1 13.8 4.3 4.1 2.1 8.4 4.2 10.9 8.2 2.5 4 2.1 8.8 2.6 13.4.5 4.8 1.5 9.8-.8 14-2.3 4.2-6.9 6.6-11.2 9.2-4.3 2.6-8.9 5.3-14.3 5.3-5.2 0-9.9-2.2-14.2-4.8-4.4-2.6-8.8-5.7-10.9-10.1-2-4.4-.6-9.5-.8-14.3 -.2-4.7-1.1-9.5 1.3-13.5 2.4-4 7-6.1 11.4-8.2C22.2 6.1 26.6 4 32 4z\"/> <circle cx=\"32\" cy=\"32\" r=\"20.5\" fill=\"url(#cxlWaxInner)\" stroke=\"#a1c4e0\" stroke-width=\"1.2\" stroke-opacity=\".65\"/> <circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"none\" stroke=\"#253a4d\" stroke-width=\"1\" stroke-opacity=\".4\"/> <g transform=\"translate(32, 32) scale(0.65)\" stroke=\"#e6f2fa\" stroke-width=\"2.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\" opacity=\"0.9\"> <path d=\"M0 -22 L0 22 M-19 -11 L19 11 M-19 11 L19 -11\" /> <path d=\"M0 -11 L6 -17 M0 -11 L-6 -17 M0 11 L6 17 M0 11 L-6 17\" /> <path d=\"M-10 -5 L-15 0 M-10 -5 L-9 -12 M10 5 L15 0 M10 5 L9 12\" /> <path d=\"M-10 5 L-15 0 M-10 5 L-9 12 M10 -5 L15 0 M10 -5 L9 -12\" /> <circle cx=\"0\" cy=\"0\" r=\"3\" fill=\"#e6f2fa\" stroke=\"none\" /> </g> <ellipse cx=\"23\" cy=\"18\" rx=\"6\" ry=\"2.6\" transform=\"rotate(-24 23 18)\" fill=\"#ffffff\" fill-opacity=\".35\"/> </svg>",
  "deco": "<svg class=\"mufy-deco-snow-1\" viewBox=\"0 0 64 64\"> <g stroke=\"#d6e8f7\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"> <path d=\"M32 4v56 M4 32h56 M12 12l40 40 M12 52l40-40\"/> <polygon points=\"32,20 44,32 32,44 20,32\" fill=\"rgba(214,232,247,0.15)\"/> <path d=\"M32 12l5-5 M32 12l-5-5 M32 52l5 5 M32 52l-5 5 M12 32l-5-5 M12 32l-5 5 M52 32l5-5 M52 32l5 5\"/> <path d=\"M20 20l0-6 M20 20l-6 0 M44 44l0 6 M44 44l6 0 M20 44l0 6 M20 44l-6 0 M44 20l0-6 M44 20l6 0\"/> <circle cx=\"32\" cy=\"32\" r=\"3.5\" fill=\"#d6e8f7\"/> </g> </svg> <svg class=\"mufy-deco-snow-2\" viewBox=\"0 0 64 64\"> <g stroke=\"#c2daee\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\" fill=\"none\"> <path d=\"M32 4v56 M4 32h56 M12 12l40 40 M12 52l40-40\"/> <polygon points=\"32,20 44,32 32,44 20,32\" fill=\"rgba(194,218,238,0.15)\"/> <path d=\"M32 12l5-5 M32 12l-5-5 M32 52l5 5 M32 52l-5 5 M12 32l-5-5 M12 32l-5 5 M52 32l5-5 M52 32l5 5\"/> <path d=\"M20 20l0-6 M20 20l-6 0 M44 44l0 6 M44 44l6 0 M20 44l0 6 M20 44l-6 0 M44 20l0-6 M44 20l6 0\"/> <circle cx=\"32\" cy=\"32\" r=\"3.5\" fill=\"#c2daee\"/> </g> </svg>"
 },
 "xmas": {
  "label": "圣诞风交互信封",
  "stamp": "<svg width=\"22\" height=\"22\" viewBox=\"0 0 64 64\"> <path fill=\"#d9a326\" d=\"M32 12 C20 12 16 26 16 38 C16 42 12 44 12 46 H52 C52 44 48 42 48 38 C48 26 44 12 32 12 Z\"/> <circle cx=\"32\" cy=\"52\" r=\"4\" fill=\"#c48f1c\"/> <path fill=\"none\" stroke=\"#ffe082\" stroke-width=\"2\" d=\"M22 36 Q32 42 42 36\"/> </svg>",
  "seal": "<svg width=\"100%\" height=\"100%\" viewBox=\"0 0 64 64\"> <defs> <radialGradient id=\"cxlWaxGrad\" cx=\"34%\" cy=\"28%\" r=\"72%\"> <stop offset=\"0%\" stop-color=\"#f25555\"/> <stop offset=\"48%\" stop-color=\"#b81d1d\"/> <stop offset=\"85%\" stop-color=\"#7a0d0d\"/> <stop offset=\"100%\" stop-color=\"#4a0606\"/> </radialGradient> <radialGradient id=\"cxlWaxInner\" cx=\"42%\" cy=\"38%\" r=\"60%\"> <stop offset=\"0%\" stop-color=\"#d92b2b\"/> <stop offset=\"100%\" stop-color=\"#8f1212\"/> </radialGradient> </defs> <path fill=\"url(#cxlWaxGrad)\" d=\"M32 4c5.5 0 9.6 2.1 13.8 4.3 4.1 2.1 8.4 4.2 10.9 8.2 2.5 4 2.1 8.8 2.6 13.4.5 4.8 1.5 9.8-.8 14-2.3 4.2-6.9 6.6-11.2 9.2-4.3 2.6-8.9 5.3-14.3 5.3-5.2 0-9.9-2.2-14.2-4.8-4.4-2.6-8.8-5.7-10.9-10.1-2-4.4-.6-9.5-.8-14.3 -.2-4.7-1.1-9.5 1.3-13.5 2.4-4 7-6.1 11.4-8.2C22.2 6.1 26.6 4 32 4z\"/> <circle cx=\"32\" cy=\"32\" r=\"20.5\" fill=\"url(#cxlWaxInner)\" stroke=\"#ff8c8c\" stroke-width=\"1.2\" stroke-opacity=\".5\"/> <circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"none\" stroke=\"#3d0303\" stroke-width=\"1\" stroke-opacity=\".4\"/> <polygon points=\"32,9 33.5,12 37,12.5 34.5,15 35,18.5 32,17 29,18.5 29.5,15 27,12.5 30.5,12\" fill=\"#ffea99\" opacity=\"0.95\"/> <path fill=\"#ffd97d\" fill-opacity=\".9\" d=\"M32 15 L38 23 H34 L40 32 H35 L42 42 H22 L29 32 H24 L30 23 H26 Z\"/> <rect x=\"30\" y=\"42\" width=\"4\" height=\"6\" fill=\"#ffd97d\" fill-opacity=\".85\"/> <ellipse cx=\"23\" cy=\"18\" rx=\"6\" ry=\"2.6\" transform=\"rotate(-24 23 18)\" fill=\"#ffffff\" fill-opacity=\".3\"/> </svg>",
  "deco": "<svg class=\"mufy-deco-holly-1\" viewBox=\"0 0 64 64\"> <g transform=\"rotate(25 32 32)\"> <path fill=\"#1a5933\" stroke=\"#2a824e\" stroke-width=\"1\" d=\"M32 12 Q38 18 42 16 Q40 24 46 27 Q38 32 32 46 Q26 32 18 27 Q24 24 22 16 Q26 18 32 12 Z\"/> <path d=\"M32 15 L32 43 M32 28 L38 22 M32 33 L26 27 M32 38 L36 34\" stroke=\"#10381f\" stroke-width=\"1.2\" fill=\"none\"/> </g> <g transform=\"rotate(-45 28 36)\"> <path fill=\"#21663d\" stroke=\"#319e5d\" stroke-width=\"1\" d=\"M32 12 Q38 18 42 16 Q40 24 46 27 Q38 32 32 46 Q26 32 18 27 Q24 24 22 16 Q26 18 32 12 Z\"/> <path d=\"M32 15 L32 43 M32 28 L38 22 M32 33 L26 27 M32 38 L36 34\" stroke=\"#16472a\" stroke-width=\"1.2\" fill=\"none\"/> </g> <g> <circle cx=\"28\" cy=\"28\" r=\"5.5\" fill=\"#d92b2b\" stroke=\"#7a0d0d\" stroke-width=\"1\"/> <circle cx=\"26.5\" cy=\"26.5\" r=\"1.5\" fill=\"#ffffff\" opacity=\"0.6\"/> <circle cx=\"38\" cy=\"24\" r=\"5\" fill=\"#e63939\" stroke=\"#8f1212\" stroke-width=\"1\"/> <circle cx=\"36.5\" cy=\"22.5\" r=\"1.2\" fill=\"#ffffff\" opacity=\"0.6\"/> <circle cx=\"33\" cy=\"18\" r=\"4.5\" fill=\"#c41c1c\" stroke=\"#660a0a\" stroke-width=\"1\"/> <circle cx=\"32\" cy=\"16.5\" r=\"1\" fill=\"#ffffff\" opacity=\"0.5\"/> </g> </svg> <svg class=\"mufy-deco-holly-2\" viewBox=\"0 0 64 64\"> <g transform=\"rotate(-15 32 32)\"> <path fill=\"#1a5933\" stroke=\"#2a824e\" stroke-width=\"1\" d=\"M32 12 Q38 18 42 16 Q40 24 46 27 Q38 32 32 46 Q26 32 18 27 Q24 24 22 16 Q26 18 32 12 Z\"/> <path d=\"M32 15 L32 43 M32 28 L38 22 M32 33 L26 27\" stroke=\"#10381f\" stroke-width=\"1.2\" fill=\"none\"/> </g> <g> <circle cx=\"24\" cy=\"34\" r=\"5.5\" fill=\"#d92b2b\" stroke=\"#7a0d0d\" stroke-width=\"1\"/> <circle cx=\"22.5\" cy=\"32.5\" r=\"1.5\" fill=\"#ffffff\" opacity=\"0.6\"/> <circle cx=\"34\" cy=\"36\" r=\"4.5\" fill=\"#e63939\" stroke=\"#8f1212\" stroke-width=\"1\"/> <circle cx=\"32.5\" cy=\"34.5\" r=\"1.2\" fill=\"#ffffff\" opacity=\"0.6\"/> </g> </svg>"
 },
 "rain": {
  "label": "忧郁雨天交互信封",
  "stamp": "<svg width=\"22\" height=\"22\" viewBox=\"0 0 64 64\"> <path fill=\"#7a8794\" d=\"M18 28 Q18 16 32 16 Q44 16 44 26 Q54 26 52 38 L14 38 Q10 28 18 28 Z\"/> <path fill=\"none\" stroke=\"#5a6774\" stroke-width=\"2\" stroke-linecap=\"round\" d=\"M22 44 L20 50 M32 44 L30 52 M42 44 L40 48\"/> </svg>",
  "seal": "<svg width=\"100%\" height=\"100%\" viewBox=\"0 0 64 64\"> <defs> <radialGradient id=\"cxlWaxGrad\" cx=\"34%\" cy=\"28%\" r=\"72%\"> <stop offset=\"0%\" stop-color=\"#939da8\"/> <stop offset=\"48%\" stop-color=\"#64707d\"/> <stop offset=\"85%\" stop-color=\"#3c4652\"/> <stop offset=\"100%\" stop-color=\"#1e252b\"/> </radialGradient> <radialGradient id=\"cxlWaxInner\" cx=\"42%\" cy=\"38%\" r=\"60%\"> <stop offset=\"0%\" stop-color=\"#768391\"/> <stop offset=\"100%\" stop-color=\"#46515e\"/> </radialGradient> </defs> <path fill=\"url(#cxlWaxGrad)\" d=\"M32 4c5.5 0 9.6 2.1 13.8 4.3 4.1 2.1 8.4 4.2 10.9 8.2 2.5 4 2.1 8.8 2.6 13.4.5 4.8 1.5 9.8-.8 14-2.3 4.2-6.9 6.6-11.2 9.2-4.3 2.6-8.9 5.3-14.3 5.3-5.2 0-9.9-2.2-14.2-4.8-4.4-2.6-8.8-5.7-10.9-10.1-2-4.4-.6-9.5-.8-14.3 -.2-4.7-1.1-9.5 1.3-13.5 2.4-4 7-6.1 11.4-8.2C22.2 6.1 26.6 4 32 4z\"/> <circle cx=\"32\" cy=\"32\" r=\"20.5\" fill=\"url(#cxlWaxInner)\" stroke=\"#a1abb5\" stroke-width=\"1.2\" stroke-opacity=\".5\"/> <circle cx=\"32\" cy=\"32\" r=\"18\" fill=\"none\" stroke=\"#1c2229\" stroke-width=\"1\" stroke-opacity=\".5\"/> <path fill=\"#d1d7de\" opacity=\"0.85\" d=\"M32 15 C20 15 16 27 15 29 C19 28 23 29 25 31 C27 28 32 28 32 28 C32 28 37 28 39 31 C41 29 45 28 49 29 C48 27 44 15 32 15 Z\" /> <path fill=\"none\" stroke=\"#d1d7de\" stroke-width=\"1.5\" stroke-linecap=\"round\" stroke-linejoin=\"round\" d=\"M32 28 V 40 A 3 3 0 0 0 36 40\" /> <circle cx=\"21\" cy=\"20\" r=\"0.8\" fill=\"#fff\" opacity=\"0.6\"/> <circle cx=\"42\" cy=\"22\" r=\"1\" fill=\"#fff\" opacity=\"0.7\"/> <ellipse cx=\"23\" cy=\"18\" rx=\"6\" ry=\"2.6\" transform=\"rotate(-24 23 18)\" fill=\"#ffffff\" fill-opacity=\".25\"/> </svg>",
  "deco": "<svg class=\"mufy-deco-water-1\" viewBox=\"0 0 64 64\"> <path fill=\"#9eb0c2\" opacity=\"0.45\" d=\"M32 12 Q38 25 38 34 A 6 6 0 1 1 26 34 Q26 25 32 12 Z\"/> <path fill=\"#ffffff\" opacity=\"0.6\" d=\"M30 30 A 2 2 0 0 1 33 28\" stroke=\"#ffffff\" stroke-width=\"0.5\" fill=\"none\"/> <circle cx=\"32\" cy=\"46\" r=\"2\" fill=\"#9eb0c2\" opacity=\"0.5\"/> <circle cx=\"33\" cy=\"45.5\" r=\"0.6\" fill=\"#fff\" opacity=\"0.7\"/> <circle cx=\"22\" cy=\"38\" r=\"1.5\" fill=\"#9eb0c2\" opacity=\"0.4\"/> <circle cx=\"40\" cy=\"22\" r=\"1\" fill=\"#9eb0c2\" opacity=\"0.5\"/> </svg> <svg class=\"mufy-deco-water-2\" viewBox=\"0 0 64 64\"> <path fill=\"#9eb0c2\" opacity=\"0.5\" d=\"M28 20 Q33 30 33 37 A 5 5 0 1 1 23 37 Q23 30 28 20 Z\"/> <path fill=\"#ffffff\" opacity=\"0.6\" d=\"M26.5 34 A 1.5 1.5 0 0 1 29 32\" stroke=\"#ffffff\" stroke-width=\"0.5\" fill=\"none\"/> <circle cx=\"38\" cy=\"28\" r=\"1.2\" fill=\"#9eb0c2\" opacity=\"0.4\"/> <circle cx=\"20\" cy=\"46\" r=\"2.5\" fill=\"#9eb0c2\" opacity=\"0.4\"/> </svg>"
 }
};

  var DEFAULT_TEXT = {
 "autumn": {
  "p1a": "風把楓葉染成赭紅\n黃昏的街鋪滿碎金\n我撿起一片最瘦的\n夾進要寄給你的信封",
  "p1b": "雁陣劃過淡藍的天\n桂花香繞過舊圍牆\n秋天適合寫幾行字\n不署名的那種",
  "p2a": "黃昏把影子拉得很長\n桂花的香繞過舊牆\n一年又到了收信的季節\n請記得添衣，記得回家",
  "p2b": "若你問我秋天像什麼\n像爐上慢燉的一壺茶\n像街口那盞晚來的燈\n把歸路照得溫柔些",
  "p3a": "我在信封角畫了片楓葉\n壓一枚十月的郵戳\n願它越過千重山水\n比你先到家"
 },
 "winter": {
  "p1a": "雪把屋脊線抹平了\n窗上的霜開成白花\n爐火煨著半壺老茶\n等你拍落一身寒",
  "p1b": "街燈把雪照得很慢\n一片一片寄給夜晚\n最冷的那幾行字\n留給你回來再讀",
  "p2a": "凍住的河收走了水聲\n麻雀在簷下數著日子\n我把爐子燒得旺旺的\n連同舊事一起溫熱",
  "p2b": "若要寄一段冬天給你\n就寄清晨窗上的白霧\n用指尖寫下你名字\n太陽一出，就藏好",
  "p3a": "雪停的時候記得推門\n屋裡有燈，壺裡有水\n信封上的火漆還溫著\n像我不說的那句話"
 },
 "xmas": {
  "p1a": "襪子掛在爐火旁邊\n松枝蘸了金色的雪\n鐘聲還沒敲過午夜\n願望先一步打了結",
  "p1b": "麵包爐裡煨著肉桂\n薑餅人排好了隊伍\n我把一年的好運氣\n折一半放進你口袋",
  "p2a": "槲寄生下別急著低頭\n蠟燭替人說著祝福\n雪花替鐘敲著伴奏\n禮物替我問候你",
  "p2b": "若要問我祝些什麼\n祝你夜夜睡得安穩\n祝你走路總有人等\n祝你拆信時正在笑",
  "p3a": "紅綠緞帶打了個蝴蝶結\n結裡藏一句秘密\n節日的歌都不會唱\n我替你唱：想你"
 },
 "rain": {
  "p1a": "雨把整條街下舊了\n窗上的水痕斜斜地走\n我寫的幾行小字\n跟著一起發潮",
  "p1b": "傘撐開像一朵沉默\n踩過水窪，響一聲\n想念是受潮的火柴\n劃了幾次都不著",
  "p2a": "烏雲把山頭收走了\n鴿子躲進騎樓底下\n今天適合不說話\n聽雨替我說心事",
  "p2b": "晾不乾的衣服掛著\n收不攏的日子擱著\n我把心情摺了又摺\n壓進信封最底層",
  "p3a": "雨不停，信就不結尾\n留幾行空白給你回填\n潮濕的日子裡\n記得有人惦記你"
 }
};
  var LABELS = {"autumn": "秋日信封來信", "winter": "冬日信封來信", "xmas": "聖誕信封來信", "rain": "雨天信封來信"};

  var FIELDS = [
    { k: 'variant', d: '變體配色：autumn秋(預設) / winter冬 / xmas聖誕 / rain雨；決定色板、郵票、火漆與裝飾。' },
    { k: 'activePage', d: '初始顯示第幾頁，1～3，預設 1。' },
    { k: 'ariaLabel', d: '無障礙語意一句話，例：「冬日信封來信」；留空自動給。' },
    { k: 'p1a', d: '第1頁·第一段：開頭，4 行、每行 6～14 字，用 \n 換行；與 p1b 合計第1頁不超過 135 字。' },
    { k: 'p1b', d: '第1頁·第二段：承接，4 行、每行 6～14 字，用 \n 換行。' },
    { k: 'p2a', d: '第2頁·第一段：主文，4 行、每行 6～14 字，用 \n 換行；與 p2b 合計不超過 135 字。' },
    { k: 'p2b', d: '第2頁·第二段：轉折或細節，4 行；超長會在 260px 內變成滾動，不爆頁。' },
    { k: 'p3a', d: '第3頁·收尾段：落款／短祝賀，4 行、建議不超過 60 字。' }
  ];

  function str(v, dft) {
    return (v == null || v === false || String(v).trim() === '') ? dft : String(v);
  }

  function textToNodes(str_) {
    var frag = doc.createDocumentFragment();
    var parts = String(str_).split(/\r?\n/);
    for (var i = 0; i < parts.length; i++) {
      if (i) { frag.appendChild(doc.createElement('br')); }
      frag.appendChild(doc.createTextNode(parts[i]));
    }
    return frag;
  }

  function fillSlotOne(root, name, value) {
    var walker = doc.createTreeWalker(root, global.NodeFilter.SHOW_COMMENT, null, false);
    var open = null, node;
    while ((node = walker.nextNode())) {
      var v = node.nodeValue.trim();
      if (!open) {
        if (v === 'SLOT:' + name) { open = node; }
        continue;
      }
      if (v === '/SLOT:' + name) {
        var only = open.nextSibling;
        if (only && only.nodeType === 1 && only.tagName.toLowerCase() === 'span' &&
            only.nextSibling === node) {
          while (only.firstChild) { only.removeChild(only.firstChild); }
          var paras = String(value).split(/\n\s*\n/);
          only.appendChild(textToNodes(paras[0]));
          var anchor = only, host = open.parentNode;
          for (var k = 1; k < paras.length; k++) {
            var sp = doc.createElement('span');
            sp.appendChild(textToNodes(paras[k]));
            host.insertBefore(sp, anchor.nextSibling);
            anchor = sp;
          }
          return true;
        }
        var frag = doc.createDocumentFragment();
        frag.appendChild(textToNodes(value));
        var cursor = open.nextSibling;
        while (cursor && cursor !== node) {
          var next = cursor.nextSibling;
          cursor.parentNode.removeChild(cursor);
          cursor = next;
        }
        open.parentNode.insertBefore(frag, node);
        return true;
      }
    }
    return false;
  }

  function uniquify(root) {
    seq += 1;
    var salt = 'cxl' + seq.toString(36) + Math.floor(Math.random() * 1e6).toString(36);
    var els = [], i;
    if (root.id) { els.push(root); }
    var q = root.querySelectorAll('[id]');
    for (i = 0; i < q.length; i++) { els.push(q[i]); }
    var map = {};
    for (i = 0; i < els.length; i++) {
      var old = els[i].getAttribute('id');
      if (!old || map[old]) { continue; }
      map[old] = old + '-' + salt;
      els[i].setAttribute('id', map[old]);
    }
    var all = root.querySelectorAll('*');
    for (i = 0; i < all.length; i++) {
      var el = all[i];
      var attrs = ['fill', 'stroke', 'clip-path', 'mask', 'filter', 'href', 'xlink:href'];
      for (var k = 0; k < attrs.length; k++) {
        var val = el.getAttribute(attrs[k]);
        if (!val) { continue; }
        var nv = val;
        if (nv.indexOf('url(#') >= 0) {
          for (var old2 in map) { nv = nv.split('url(#' + old2 + ')').join('url(#' + map[old2] + ')'); }
        }
        if (nv !== val && /^#/.test(val)) {
          for (var old3 in map) {
            if (val === '#' + old3) { nv = '#' + map[old3]; break; }
          }
        }
        if (nv !== val) { el.setAttribute(attrs[k], nv); }
      }
    }
  }

  function getTemplate() {
    if (TPL) { return TPL; }
    var n = doc.querySelector('[data-cx-letter-template]');
    if (n) { TPL = n.innerHTML; }
    return TPL;
  }

  function build(data) {
    data = data || {};
    var tpl = getTemplate();
    if (!tpl) {
      if (global.console) { console.warn('[CXLetter] 找不到模板容器（請把 cx_letter_tpl.html 放進 [data-cx-letter-template] 隱藏節點）'); }
      return '';
    }
    var variant = VARIANTS[data.variant] ? data.variant : 'autumn';
    var host = doc.createElement('div');
    host.innerHTML = tpl;
    var root = host.querySelector(ROOT_CLS);
    if (!root) { return ''; }

    root.setAttribute('data-variant', variant);
    root.setAttribute('aria-label', str(data.ariaLabel, LABELS[variant]));
    var ap = parseInt(data.activePage, 10);
    root.setAttribute('data-active-page', (ap >= 1 && ap <= 3) ? String(ap) : '1');

    var stampBox = root.querySelector('.mufy-stamp-inner');
    if (stampBox) { stampBox.innerHTML = VARIANTS[variant].stamp; }
    var sealBox = root.querySelector('.mufy-wax-seal');
    if (sealBox) { sealBox.innerHTML = VARIANTS[variant].seal; }
    var env = root.querySelector('.mufy-env-container');
    if (env) {
      var olds = env.querySelectorAll('[class*="mufy-deco-"]');
      for (var d = 0; d < olds.length; d++) { olds[d].parentNode.removeChild(olds[d]); }
      env.insertAdjacentHTML('beforeend', VARIANTS[variant].deco);
    }

    for (var i = 0; i < SLOT_KEYS.length; i++) {
      var k = SLOT_KEYS[i];
      var v = data[k];
      if (v == null || v === false || String(v).trim() === '') {
        v = (DEFAULT_TEXT[variant] && DEFAULT_TEXT[variant][k]) || '';
      }
      fillSlotOne(root, k, String(v));
    }

    uniquify(root);
    return '<div class="cx-wrap cx-letter">' + host.innerHTML + '</div>';
  }

  function reduceMotion() {
    return global.matchMedia ? global.matchMedia('(prefers-reduced-motion: reduce)').matches : false;
  }

  function currentPage(root, n) {
    var i = parseInt(root.getAttribute('data-active-page'), 10);
    return (i >= 1 && i <= n) ? i : 1;
  }

  function bindOne(root) {
    if (root.getAttribute('data-cx-bound') === '1') { return; }
    root.setAttribute('data-cx-bound', '1');
    var stack = root.querySelector('.mufy-paper-stack');
    if (!stack) { return; }
    var pages = root.querySelectorAll('.mufy-page').length;
    var n = pages > 0 ? pages : 1;
    var extracted = false;

    stack.addEventListener('click', function (e) {
      e.stopPropagation();
      if (reduceMotion()) {
        root.setAttribute('data-active-page', String(currentPage(root, n) % n + 1));
        return;
      }
      if (!extracted) {
        extracted = true;
        root.classList.add('is-extracted');
      } else {
        root.setAttribute('data-active-page', String(currentPage(root, n) % n + 1));
      }
    }, false);

    root.addEventListener('click', function (e) {
      if (extracted && !stack.contains(e.target)) {
        extracted = false;
        root.classList.remove('is-extracted');
      }
    }, false);

    if (!stack.hasAttribute('tabindex')) { stack.setAttribute('tabindex', '0'); }
    stack.setAttribute('role', 'button');
    stack.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
        e.preventDefault();
        stack.click();
      }
    }, false);
  }

  function observeOne(root) {
    if (root.__cxIO) { return; }
    if (!global.IntersectionObserver) { return; }
    root.__cxIO = new global.IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        root.classList.toggle('is-offscreen', !entries[i].isIntersecting);
      }
    }, { threshold: 0.01 });
    root.__cxIO.observe(root);
    var seen = false;
    for (var j = 0; j < live.length; j++) { if (live[j] === root) { seen = true; break; } }
    if (!seen) { live.push(root); }
    ensureGC();
  }

  function sweep() {
    for (var i = live.length - 1; i >= 0; i--) {
      var el = live[i];
      if (!el.isConnected || !doc.documentElement.contains(el)) {
        if (el.__cxIO) {
          try { el.__cxIO.disconnect(); } catch (e) {}
          el.__cxIO = null;
        }
        live.splice(i, 1);
      }
    }
    if (!live.length && GC) {
      try { GC.disconnect(); } catch (e) {}
      GC = null;
    }
  }

  function ensureGC() {
    if (GC || !global.MutationObserver) { return; }
    GC = new global.MutationObserver(function () { sweep(); });
    GC.observe(doc.documentElement, { childList: true, subtree: true });
  }

  function collect(scope) {
    var out = [];
    if (!scope) { return out; }
    if (scope.matches && scope.matches(ROOT_CLS)) { out.push(scope); }
    var q = scope.querySelectorAll(ROOT_CLS);
    for (var i = 0; i < q.length; i++) { out.push(q[i]); }
    return out;
  }

  function init(root) {
    var scope = root;
    if (typeof root === 'string') { scope = doc.querySelector(root); }
    if (!scope) { return 0; }
    var nodes = collect(scope);
    for (var i = 0; i < nodes.length; i++) { bindOne(nodes[i]); observeOne(nodes[i]); }
    sweep();
    return nodes.length;
  }

  global.CXLetter = {
    fields: FIELDS,
    variants: ['autumn', 'winter', 'xmas', 'rain'],
    build: build,
    init: init,
    setTemplate: function (html) { TPL = String(html); return global.CXLetter; },
    count: function () { return live.length; },
    version: 'cx-letter-1'
  };
})(window, document);
