// ============================================================================
// 和風旅學｜js/ruby-utils.js
// 振假名（<ruby> 漢字拼音）轉換、TTS 準確讀音萃取與全站自動漢字加註工具
// ============================================================================

import { JAPAN_SPOTS } from "../data/japan-spots.js";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 將 `{漢字|かな}` 轉為標準 HTML `<ruby>漢字<rt>かな</rt></ruby>`
 */
export function renderRubyHtml(rubyStr) {
  const str = String(rubyStr || "");
  let result = "";
  let lastIndex = 0;
  const re = /\{([^{}|]+)\|([^{}|]+)\}/g;
  let m;
  while ((m = re.exec(str)) !== null) {
    result += escapeHtml(str.slice(lastIndex, m.index));
    result += `<ruby>${escapeHtml(m[1])}<rt>${escapeHtml(m[2])}</rt></ruby>`;
    lastIndex = re.lastIndex;
  }
  result += escapeHtml(str.slice(lastIndex));
  return result;
}

/**
 * 將 `{漢字|かな}` 轉為純假名（給 SpeechSynthesis 朗讀，100% 避免多音字誤唸）
 */
export function rubyToKana(rubyStr) {
  return String(rubyStr || "").replace(/\{([^{}|]+)\|([^{}|]+)\}/g, "$2");
}

/**
 * 將 `{漢字|かな}` 轉為純漢字原句（給語音辨識比對與純文字顯示）
 */
export function rubyToKanji(rubyStr) {
  return String(rubyStr || "").replace(/\{([^{}|]+)\|([^{}|]+)\}/g, "$1");
}

// 常用旅遊與會話漢字讀音辭典（補充 220 單字之外的高頻詞彙）
const COMMON_RUBY_PAIRS = [
  ["新千歳空港", "しんちとせくうこう"],
  ["中部国際空港", "ちゅうぶこくさいくうこう"],
  ["関西空港", "かんさいくうこう"],
  ["福岡空港", "ふくおかくうこう"],
  ["函館空港", "はこだてくうこう"],
  ["那覇空港", "なはくうこう"],
  ["小松空港", "こまつくうこう"],
  ["成田空港", "なりたくうこう"],
  ["奈良公園", "ならこうえん"],
  ["名古屋城", "なごやじょう"],
  ["道頓堀", "どうとんぼり"],
  ["兼六園", "けんろくえん"],
  ["河口湖", "かわぐちこ"],
  ["富士山", "ふじさん"],
  ["北海道", "ほっかいどう"],
  ["札幌駅", "さっぽろえき"],
  ["東京駅", "とうきょうえき"],
  ["名古屋駅", "なごやえき"],
  ["上野駅", "うえのえき"],
  ["山手線", "やまのてせん"],
  ["新幹線", "しんかんせん"],
  ["宇治抹茶", "うじまっちゃ"],
  ["八丁味噌", "はっちょうみそ"],
  ["柿の葉寿司", "かきのはずし"],
  ["沖縄そば", "おきなわそば"],
  ["和菓子", "わがし"],
  ["京菓子", "きょうがし"],
  ["加賀棒茶", "かがぼうちゃ"],
  ["加賀友禅", "かがゆうぜん"],
  ["九谷焼", "くたにやき"],
  ["輪島塗", "わじまぬり"],
  ["鹿せんべい", "しかせんべい"],
  ["関西弁", "かんさいべん"],
  ["札幌", "さっぽろ"],
  ["函館", "はこだて"],
  ["東京", "とうきょう"],
  ["浅草", "あさくさ"],
  ["京都", "きょうと"],
  ["祇園", "ぎおん"],
  ["嵐山", "あらしやま"],
  ["奈良", "なら"],
  ["大阪", "おおさか"],
  ["金沢", "かなざわ"],
  ["名古屋", "なごや"],
  ["博多", "はかた"],
  ["福岡", "ふくおか"],
  ["沖縄", "おきなわ"],
  ["琉球", "りゅうきゅう"],
  ["台湾", "たいわん"],
  ["日本", "にほん"],
  ["今日", "きょう"],
  ["明日", "あした"],
  ["昨日", "きのう"],
  ["毎年", "まいとし"],
  ["毎日", "まいにち"],
  ["午前", "ごぜん"],
  ["午後", "ごご"],
  ["夕方", "ゆうがた"],
  ["早朝", "そうちょう"],
  ["季節", "きせつ"],
  ["写真", "しゃしん"],
  ["電車", "でんしゃ"],
  ["列車", "れっしゃ"],
  ["旅行", "りょこう"],
  ["旅館", "りょかん"],
  ["時間", "じかん"],
  ["場所", "ばしょ"],
  ["歴史", "れきし"],
  ["世界", "せかい"],
  ["地元", "じもと"],
  ["料理", "りょうり"],
  ["夕食", "ゆうしょく"],
  ["昼食", "ちゅうしょく"],
  ["朝食", "ちょうしょく"],
  ["抹茶", "まっちゃ"],
  ["大仏", "だいぶつ"],
  ["海ぶどう", "うみぶどう"],
  ["明太子", "めんたいこ"],
  ["豚骨", "とんこつ"],
  ["醤油", "しょうゆ"],
  ["味噌", "みそ"],
  ["海鮮丼", "かいせんどん"],
  ["三線", "さんしん"],
  ["本場", "ほんば"],
  ["笑顔", "えがお"],
  ["人々", "ひとびと"],
  ["言葉", "ことば"],
  ["気をつけて", "きをつけて"],
  ["お願いします", "おねがいします"],
  ["着きました", "つきました"],
  ["食べます", "たべます"],
  ["飲みます", "のみます"],
  ["行きます", "いきます"],
  ["見ます", "みます"],
  ["買います", "かいます"],
  ["歩きます", "あるきます"]
];

let cachedRubyDict = null;

function getAutoRubyDict() {
  if (cachedRubyDict) return cachedRubyDict;
  const map = new Map();

  // 先納入 11 大地區全部 220 個單字（僅限包含漢字者）
  const hasKanji = s => /[\u4E00-\u9FFF]/.test(s);
  JAPAN_SPOTS.forEach(spot => {
    Object.values(spot.levels || {}).forEach(lvl => {
      (lvl.vocab || []).forEach(v => {
        if (v.word && v.kana && hasKanji(v.word) && !map.has(v.word)) {
          map.set(v.word, v.kana);
        }
      });
    });
  });

  COMMON_RUBY_PAIRS.forEach(([w, k]) => {
    if (!map.has(w)) map.set(w, k);
  });

  // 依長度由長到短排序，避免短詞搶先匹配
  cachedRubyDict = Array.from(map.entries()).sort((a, b) => b[0].length - a[0].length);
  return cachedRubyDict;
}

/**
 * 自動為一般日文例句／會話中的漢字加上 <ruby> 拼音標註
 */
export function autoRubyHtml(plainJp) {
  const src = String(plainJp || "");
  if (!src) return "";
  if (src.includes("{") && src.includes("|")) {
    return renderRubyHtml(src);
  }

  const dict = getAutoRubyDict();
  let out = "";
  let i = 0;

  while (i < src.length) {
    let matched = false;
    for (let d = 0; d < dict.length; d++) {
      const [word, kana] = dict[d];
      if (src.startsWith(word, i)) {
        out += `<ruby>${escapeHtml(word)}<rt>${escapeHtml(kana)}</rt></ruby>`;
        i += word.length;
        matched = true;
        break;
      }
    }
    if (!matched) {
      out += escapeHtml(src[i]);
      i++;
    }
  }
  return out;
}
