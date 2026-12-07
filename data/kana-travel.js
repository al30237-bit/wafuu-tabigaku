// ============================================================================
// 和風旅學｜data/kana-travel.js
// 完整 104 音節（清音 46・濁音 20・半濁音 5・拗音 33）＋ 6 大旅遊實戰對話（全漢字振假名）
// 振假名語法：{漢字|かな}，由 js/ruby-utils.js 自動轉為 <ruby> 標籤與校正 TTS 讀音
// ============================================================================

export const KANA_GROUPS = {
  seion: {
    id: "seion",
    label: "清音 (46)",
    cols: 5,
    rows: [
      {
        row: "あ行",
        items: [
          { hira: "あ", kata: "ア", romaji: "a", word: "{朝|あさ}", zh: "早上" },
          { hira: "い", kata: "イ", romaji: "i", word: "{池|いけ}", zh: "池塘" },
          { hira: "う", kata: "ウ", romaji: "u", word: "{海|うみ}", zh: "大海" },
          { hira: "え", kata: "エ", romaji: "e", word: "{駅|えき}", zh: "車站" },
          { hira: "お", kata: "オ", romaji: "o", word: "お{茶|ちゃ}", zh: "茶" }
        ]
      },
      {
        row: "か行",
        items: [
          { hira: "か", kata: "カ", romaji: "ka", word: "{傘|かさ}", zh: "雨傘" },
          { hira: "き", kata: "キ", romaji: "ki", word: "{切符|きっぷ}", zh: "車票" },
          { hira: "く", kata: "ク", romaji: "ku", word: "{空港|くうこう}", zh: "機場" },
          { hira: "け", kata: "ケ", romaji: "ke", word: "{景色|けしき}", zh: "景色" },
          { hira: "こ", kata: "コ", romaji: "ko", word: "{公園|こうえん}", zh: "公園" }
        ]
      },
      {
        row: "さ行",
        items: [
          { hira: "さ", kata: "サ", romaji: "sa", word: "{桜|さくら}", zh: "櫻花" },
          { hira: "し", kata: "シ", romaji: "shi", word: "{鹿|しか}", zh: "鹿" },
          { hira: "す", kata: "ス", romaji: "su", word: "{寿司|すし}", zh: "壽司" },
          { hira: "せ", kata: "セ", romaji: "se", word: "{世界|せかい}", zh: "世界" },
          { hira: "そ", kata: "ソ", romaji: "so", word: "{空|そら}", zh: "天空" }
        ]
      },
      {
        row: "た行",
        items: [
          { hira: "た", kata: "タ", romaji: "ta", word: "{旅|たび}", zh: "旅行" },
          { hira: "ち", kata: "チ", romaji: "chi", word: "{地図|ちず}", zh: "地圖" },
          { hira: "つ", kata: "ツ", romaji: "tsu", word: "{月|つき}", zh: "月亮" },
          { hira: "て", kata: "テ", romaji: "te", word: "{寺|てら}", zh: "寺院" },
          { hira: "と", kata: "ト", romaji: "to", word: "{鳥居|とりい}", zh: "鳥居" }
        ]
      },
      {
        row: "な行",
        items: [
          { hira: "な", kata: "ナ", romaji: "na", word: "{夏|なつ}", zh: "夏天" },
          { hira: "に", kata: "ニ", romaji: "ni", word: "{日本|にほん}", zh: "日本" },
          { hira: "ぬ", kata: "ヌ", romaji: "nu", word: "{布|ぬの}", zh: "布料" },
          { hira: "ね", kata: "ネ", romaji: "ne", word: "{猫|ねこ}", zh: "貓" },
          { hira: "の", kata: "ノ", romaji: "no", word: "{乗|の}り{場|ば}", zh: "乘車處" }
        ]
      },
      {
        row: "は行",
        items: [
          { hira: "は", kata: "ハ", romaji: "ha", word: "{花|はな}", zh: "花朵" },
          { hira: "ひ", kata: "ヒ", romaji: "hi", word: "{飛行機|ひこうき}", zh: "飛機" },
          { hira: "ふ", kata: "フ", romaji: "fu", word: "{富士山|ふじさん}", zh: "富士山" },
          { hira: "へ", kata: "ヘ", romaji: "he", word: "{部屋|へや}", zh: "房間" },
          { hira: "ほ", kata: "ホ", romaji: "ho", word: "ホテル", zh: "飯店" }
        ]
      },
      {
        row: "ま行",
        items: [
          { hira: "ま", kata: "マ", romaji: "ma", word: "{町|まち}", zh: "城鎮" },
          { hira: "み", kata: "ミ", romaji: "mi", word: "{味噌|みそ}", zh: "味噌" },
          { hira: "む", kata: "ム", romaji: "mu", word: "{村|むら}", zh: "村莊" },
          { hira: "め", kata: "メ", romaji: "me", word: "{名物|めいぶつ}", zh: "名產" },
          { hira: "も", kata: "モ", romaji: "mo", word: "{紅葉|もみじ}", zh: "楓葉" }
        ]
      },
      {
        row: "や行",
        items: [
          { hira: "や", kata: "ヤ", romaji: "ya", word: "{山|やま}", zh: "山" },
          null,
          { hira: "ゆ", kata: "ユ", romaji: "yu", word: "{雪|ゆき}", zh: "雪" },
          null,
          { hira: "よ", kata: "ヨ", romaji: "yo", word: "{夜|よる}", zh: "夜晚" }
        ]
      },
      {
        row: "ら行",
        items: [
          { hira: "ら", kata: "ラ", romaji: "ra", word: "ラーメン", zh: "拉麵" },
          { hira: "り", kata: "リ", romaji: "ri", word: "{旅館|りょかん}", zh: "溫泉旅館" },
          { hira: "る", kata: "ル", romaji: "ru", word: "{留守|るす}", zh: "不在家" },
          { hira: "れ", kata: "レ", romaji: "re", word: "{列車|れっしゃ}", zh: "列車" },
          { hira: "ろ", kata: "ロ", romaji: "ro", word: "{露天風呂|ろてんぶろ}", zh: "露天溫泉" }
        ]
      },
      {
        row: "わ行・ん",
        items: [
          { hira: "わ", kata: "ワ", romaji: "wa", word: "{和食|わしょく}", zh: "和食" },
          null,
          { hira: "を", kata: "ヲ", romaji: "o (wo)", word: "お{茶|ちゃ}を{飲|の}む", zh: "助詞（喝茶）", speak: "お" },
          null,
          { hira: "ん", kata: "ン", romaji: "n", word: "{温泉|おんせん}", zh: "溫泉" }
        ]
      }
    ]
  },

  dakuon: {
    id: "dakuon",
    label: "濁音 (20)",
    cols: 5,
    rows: [
      {
        row: "が行",
        items: [
          { hira: "が", kata: "ガ", romaji: "ga", word: "{学校|がっこう}", zh: "學校" },
          { hira: "ぎ", kata: "ギ", romaji: "gi", word: "{銀行|ぎんこう}", zh: "銀行" },
          { hira: "ぐ", kata: "グ", romaji: "gu", word: "{具合|ぐあい}", zh: "身體狀況" },
          { hira: "げ", kata: "ゲ", romaji: "ge", word: "{元気|げんき}", zh: "有精神" },
          { hira: "ご", kata: "ゴ", romaji: "go", word: "ご{飯|はん}", zh: "白飯／餐點" }
        ]
      },
      {
        row: "ざ行",
        items: [
          { hira: "ざ", kata: "ザ", romaji: "za", word: "{座席|ざせき}", zh: "座位" },
          { hira: "じ", kata: "ジ", romaji: "ji", word: "{時間|じかん}", zh: "時間" },
          { hira: "ず", kata: "ズ", romaji: "zu", word: "ずっと", zh: "一直" },
          { hira: "ぜ", kata: "ゼ", romaji: "ze", word: "{全部|ぜんぶ}", zh: "全部" },
          { hira: "ぞ", kata: "ゾ", romaji: "zo", word: "{象|ぞう}", zh: "大象" }
        ]
      },
      {
        row: "だ行",
        items: [
          { hira: "だ", kata: "ダ", romaji: "da", word: "{大学|だいがく}", zh: "大學" },
          { hira: "ぢ", kata: "ヂ", romaji: "ji (di)", word: "{鼻血|はなぢ}", zh: "流鼻血", speak: "じ" },
          { hira: "づ", kata: "ヅ", romaji: "zu (du)", word: "{続|つづ}く", zh: "持續", speak: "ず" },
          { hira: "で", kata: "デ", romaji: "de", word: "{電車|でんしゃ}", zh: "電車" },
          { hira: "ど", kata: "ド", romaji: "do", word: "{土曜日|どようび}", zh: "星期六" }
        ]
      },
      {
        row: "ば行",
        items: [
          { hira: "ば", kata: "バ", romaji: "ba", word: "バス", zh: "巴士" },
          { hira: "び", kata: "ビ", romaji: "bi", word: "{美術館|びじゅつかん}", zh: "美術館" },
          { hira: "ぶ", kata: "ブ", romaji: "bu", word: "{豚肉|ぶたにく}", zh: "豬肉" },
          { hira: "べ", kata: "ベ", romaji: "be", word: "{便利|べんり}", zh: "方便" },
          { hira: "ぼ", kata: "ボ", romaji: "bo", word: "{帽子|ぼうし}", zh: "帽子" }
        ]
      }
    ]
  },

  handakuon: {
    id: "handakuon",
    label: "半濁音 (5)",
    cols: 5,
    rows: [
      {
        row: "ぱ行",
        items: [
          { hira: "ぱ", kata: "パ", romaji: "pa", word: "パン", zh: "麵包" },
          { hira: "ぴ", kata: "ピ", romaji: "pi", word: "ピンク", zh: "粉紅色" },
          { hira: "ぷ", kata: "プ", romaji: "pu", word: "プール", zh: "游泳池" },
          { hira: "ぺ", kata: "ペ", romaji: "pe", word: "ペン", zh: "筆" },
          { hira: "ぽ", kata: "ポ", romaji: "po", word: "ポスト", zh: "郵筒" }
        ]
      }
    ]
  },

  yoon: {
    id: "yoon",
    label: "拗音 (33)",
    cols: 3,
    rows: [
      {
        row: "きゃ行",
        items: [
          { hira: "きゃ", kata: "キャ", romaji: "kya", word: "{客|きゃく}", zh: "客人" },
          { hira: "きゅ", kata: "キュ", romaji: "kyu", word: "{休日|きゅうじつ}", zh: "假日" },
          { hira: "きょ", kata: "キョ", romaji: "kyo", word: "{京都|きょうと}", zh: "京都" }
        ]
      },
      {
        row: "しゃ行",
        items: [
          { hira: "しゃ", kata: "シャ", romaji: "sha", word: "{写真|しゃしん}", zh: "照片" },
          { hira: "しゅ", kata: "シュ", romaji: "shu", word: "{趣味|しゅみ}", zh: "興趣" },
          { hira: "しょ", kata: "ショ", romaji: "sho", word: "{食事|しょくじ}", zh: "用餐" }
        ]
      },
      {
        row: "ちゃ行",
        items: [
          { hira: "ちゃ", kata: "チャ", romaji: "cha", word: "{茶色|ちゃいろ}", zh: "茶色／咖啡色" },
          { hira: "ちゅ", kata: "チュ", romaji: "chu", word: "{注意|ちゅうい}", zh: "注意" },
          { hira: "ちょ", kata: "チョ", romaji: "cho", word: "ちょっと", zh: "稍微／一下" }
        ]
      },
      {
        row: "にゃ行",
        items: [
          { hira: "にゃ", kata: "ニャ", romaji: "nya", word: "にゃんこ", zh: "小貓咪" },
          { hira: "にゅ", kata: "ニュ", romaji: "nyu", word: "{牛乳|ぎゅうにゅう}", zh: "牛奶" },
          { hira: "にょ", kata: "ニョ", romaji: "nyo", word: "{尿|にょう}", zh: "（醫學用語）" }
        ]
      },
      {
        row: "ひゃ行",
        items: [
          { hira: "ひゃ", kata: "ヒャ", romaji: "hya", word: "{百|ひゃく}", zh: "一百" },
          { hira: "ひゅ", kata: "ヒュ", romaji: "hyu", word: "ひゅうが", zh: "日向（地名）" },
          { hira: "ひょ", kata: "ヒョ", romaji: "hyo", word: "{表|ひょう}", zh: "表格" }
        ]
      },
      {
        row: "みゃ行",
        items: [
          { hira: "みゃ", kata: "ミャ", romaji: "mya", word: "{脈|みゃく}", zh: "脈搏" },
          { hira: "みゅ", kata: "ミュ", romaji: "myu", word: "ミュージック", zh: "音樂" },
          { hira: "みょ", kata: "ミョ", romaji: "myo", word: "{名字|みょうじ}", zh: "姓氏" }
        ]
      },
      {
        row: "りゃ行",
        items: [
          { hira: "りゃ", kata: "リャ", romaji: "rya", word: "{略|りゃく}", zh: "簡稱／省略" },
          { hira: "りゅ", kata: "リュ", romaji: "ryu", word: "{留学|りゅうがく}", zh: "留學" },
          { hira: "りょ", kata: "リョ", romaji: "ryo", word: "{旅行|りょこう}", zh: "旅行" }
        ]
      },
      {
        row: "ぎゃ行",
        items: [
          { hira: "ぎゃ", kata: "ギャ", romaji: "gya", word: "{逆|ぎゃく}", zh: "相反" },
          { hira: "ぎゅ", kata: "ギュ", romaji: "gyu", word: "{牛肉|ぎゅうにく}", zh: "牛肉" },
          { hira: "ぎょ", kata: "ギョ", romaji: "gyo", word: "{餃子|ぎょうざ}", zh: "煎餃" }
        ]
      },
      {
        row: "じゃ行",
        items: [
          { hira: "じゃ", kata: "ジャ", romaji: "ja", word: "じゃあね", zh: "待會見" },
          { hira: "じゅ", kata: "ジュ", romaji: "ju", word: "{準備|じゅんび}", zh: "準備" },
          { hira: "じょ", kata: "ジョ", romaji: "jo", word: "{上手|じょうず}", zh: "擅長" }
        ]
      },
      {
        row: "びゃ行",
        items: [
          { hira: "びゃ", kata: "ビャ", romaji: "bya", word: "{三百|さんびゃく}", zh: "三百" },
          { hira: "びゅ", kata: "ビュ", romaji: "byu", word: "ビュッフェ", zh: "自助餐" },
          { hira: "びょ", kata: "ビョ", romaji: "byo", word: "{病院|びょういん}", zh: "醫院" }
        ]
      },
      {
        row: "ぴゃ行",
        items: [
          { hira: "ぴゃ", kata: "ピャ", romaji: "pya", word: "{六百|ろっぴゃく}", zh: "六百" },
          { hira: "ぴゅ", kata: "ピュ", romaji: "pyu", word: "ピューマ", zh: "美洲獅" },
          { hira: "ぴょ", kata: "ピョ", romaji: "pyo", word: "{発表|はっぴょう}", zh: "發表" }
        ]
      }
    ]
  }
};

export const ALL_KANA_LIST = Object.values(KANA_GROUPS).flatMap(g =>
  g.rows.flatMap(r => r.items.filter(Boolean).map(it => ({ ...it, groupId: g.id })))
);

// ============================================================================
// 6 大日本旅遊實戰會話庫（全面加上 {漢字|かな} 振假名）
// ============================================================================
export const TRAVEL_SCENARIOS = [
  {
    id: "airport_transit",
    icon: "✈️",
    title: "機場入境與交通",
    subtitle: "通關、買車票、IC 卡儲值、轉乘詢問",
    phrases: [
      {
        role: "旅人",
        ruby: "{観光|かんこう}で{来|き}ました。{五日間|いつかかん}{滞在|たいざい}します。",
        romaji: "Kankou de kimashita. Itsukakan taizai shimasu.",
        zh: "我是來觀光的，會停留五天。"
      },
      {
        role: "旅人",
        ruby: "{市内|しない}へ{行|い}く{特急電車|とっきゅうでんしゃ}の{乗|の}り{場|ば}はどこですか？",
        romaji: "Shinai e iku tokkyuu densha no noriba wa doko desu ka?",
        zh: "請問前往市區的特急電車乘車處在哪裡？"
      },
      {
        role: "旅人",
        ruby: "{ICカード|アイシーカード}に{三千円|さんぜんえん}チャージしたいです。",
        romaji: "Aishii kaado ni sanzen-en chaaji shitai desu.",
        zh: "我想在 IC 卡（西瓜卡／ICOCA）儲值三千日圓。"
      },
      {
        role: "站務員",
        ruby: "{次|つぎ}の{駅|えき}で{降|お}りて、{三番線|さんばんせん}に{乗|の}り{換|か}えてください。",
        romaji: "Tsugi no eki de orite, sanban-sen ni norikaete kudasai.",
        zh: "請在下一站下車，轉乘 3 號月台。"
      }
    ]
  },
  {
    id: "hotel_stay",
    icon: "🏨",
    title: "飯店入住與寄放",
    subtitle: "Check-in、寄放行李、Wi-Fi、退房",
    phrases: [
      {
        role: "旅人",
        ruby: "チェックインをお{願|ねが}いします。{予約|よやく}している{林|はやし}です。",
        romaji: "Chekku-in o onegai shimasu. Yoyaku shite iru Hayashi desu.",
        zh: "麻煩幫我辦理入住，我是有預約的林先生／小姐。"
      },
      {
        role: "旅人",
        ruby: "チェックインの{前|まえ}ですが、{荷物|にもつ}を{預|あず}けてもいいですか？",
        romaji: "Chekku-in no mae desu ga, nimotsu o azukete mo ii desu ka?",
        zh: "雖然還沒到入住時間，請問可以先寄放行李嗎？"
      },
      {
        role: "旅人",
        ruby: "{部屋|へや}の{Wi-Fi|ワイファイ}のパスワードを{教|おし}えていただけますか？",
        romaji: "Heya no waifai no pasuwaado o oshiete itadakemasu ka?",
        zh: "請問可以告訴我房間的 Wi-Fi 密碼嗎？"
      },
      {
        role: "櫃檯人員",
        ruby: "{朝食|ちょうしょく}は{二階|にかい}のレストランで、{朝|あさ}{七時|しちじ}から{十時|じゅうじ}までです。",
        romaji: "Choushoku wa nikai no resutoran de, asa shichiji kara juuji made desu.",
        zh: "早餐在二樓餐廳，時間是早上七點到十點。"
      }
    ]
  },
  {
    id: "restaurant_dining",
    icon: "🍜",
    title: "餐廳點餐與結帳",
    subtitle: "候位人數、推薦料理、客製化、買單",
    phrases: [
      {
        role: "旅人",
        ruby: "{二人|ふたり}です。{今|いま}すぐ{入|はい}れますか？",
        romaji: "Futari desu. Ima sugu hairemasu ka?",
        zh: "我們兩位，請問現在可以入座嗎？"
      },
      {
        role: "旅人",
        ruby: "おすすめは{何|なん}ですか？{写真付|しゃしんつ}きのメニューはありますか？",
        romaji: "Osusume wa nan desu ka? Shashin-tsuki no menyuu wa arimasu ka?",
        zh: "請問有推薦的料理嗎？有附照片的菜單嗎？"
      },
      {
        role: "旅人",
        ruby: "すみません、ネギ{抜|ぬ}きでお{願|ねが}いできますか？",
        romaji: "Sumimasen, negi-nuki de onegai dekimasu ka?",
        zh: "不好意思，請問可以不要加蔥嗎？"
      },
      {
        role: "旅人",
        ruby: "お{会計|かいけい}をお{願|ねが}いします。クレジットカードは{使|つか}えますか？",
        romaji: "Okaikei o onegai shimasu. Kurejitto kaado wa tsukaemasu ka?",
        zh: "麻煩結帳，請問可以刷信用卡嗎？"
      }
    ]
  },
  {
    id: "shopping_taxfree",
    icon: "🛍️",
    title: "購物試穿與免稅",
    subtitle: "找尺寸、退稅手續、禮品包裝、袋子",
    phrases: [
      {
        role: "旅人",
        ruby: "これを{試着|しちゃく}してもいいですか？もう{少|すこ}し{大|おお}きいサイズはありますか？",
        romaji: "Kore o shichaku shite mo ii desu ka? Mou sukoshi ookii saizu wa arimasu ka?",
        zh: "請問這件可以試穿嗎？有再大一點的尺寸嗎？"
      },
      {
        role: "旅人",
        ruby: "{免税|めんぜい}の{手続|てつづ}きはできますか？パスポートはこちらです。",
        romaji: "Menzei no tetsuzuki wa dekimasu ka? Pasupooto wa kochira desu.",
        zh: "請問可以辦理免稅手續嗎？這是我的護照。"
      },
      {
        role: "店員",
        ruby: "レジ{袋|ぶくろ}はご{利用|りよう}になりますか？{一枚|いちまい}{五円|ごえん}です。",
        romaji: "Rejibukuro wa goriyou ni narimasu ka? Ichimai go-en desu.",
        zh: "請問需要購物袋嗎？一個五日圓。"
      },
      {
        role: "旅人",
        ruby: "お{土産用|みやげよう}なので、{別々|べつべつ}に{包|つつ}んでいただけますか？",
        romaji: "Omiyage-you na node, betsubetsu ni tsutsunde itadakemasu ka?",
        zh: "因為是要當伴手禮的，可以幫我分開包裝嗎？"
      }
    ]
  },
  {
    id: "directions_help",
    icon: "🗺️",
    title: "問路拍照與求助",
    subtitle: "找路、請人拍照、遺失物品、藥妝店",
    phrases: [
      {
        role: "旅人",
        ruby: "すみません、{一番|いちばん}{近|ちか}いコンビニはどこですか？",
        romaji: "Sumimasen, ichiban chikai konbini wa doko desu ka?",
        zh: "不好意思，請問最近的便利商店在哪裡？"
      },
      {
        role: "旅人",
        ruby: "よろしければ、{写真|しゃしん}を{撮|と}っていただけませんか？",
        romaji: "Yoroshikereba, shashin o totte itadakemasen ka?",
        zh: "如果方便的話，可以請您幫我們拍張照嗎？"
      },
      {
        role: "旅人",
        ruby: "{電車|でんしゃ}の{中|なか}に{財布|さいふ}を{忘|わす}れてしまいました。",
        romaji: "Densha no naka ni saifu o wasurete shimaimashita.",
        zh: "我不小心把錢包忘在電車裡了。"
      },
      {
        role: "旅人",
        ruby: "{喉|のど}が{痛|いた}いのですが、おすすめの{薬|くすり}はありますか？",
        romaji: "Nodo ga itai no desu ga, osusume no kusuri wa arimasu ka?",
        zh: "我喉嚨痛，請問有推薦的成藥嗎？"
      }
    ]
  },
  {
    id: "onsen_culture",
    icon: "♨️",
    title: "溫泉旅館與禮儀",
    subtitle: "大浴場、預約貸切風呂、浴衣與伴手禮",
    phrases: [
      {
        role: "旅人",
        ruby: "{貸切|かしきり}{露天風呂|ろてんぶろ}を{今夜|こんや}{八時|はちじ}に{予約|よやく}したいです。",
        romaji: "Kashikiri rotenburo o konya hachiji ni yoyaku shitai desu.",
        zh: "我想預約今晚八點的私人露天溫泉。"
      },
      {
        role: "旅館人員",
        ruby: "{大浴場|だいよくじょう}にはお{部屋|へや}のタオルをお{持|も}ちくださいませ。",
        romaji: "Daiyokujou ni wa oheya no taoru o omochi kudasaimase.",
        zh: "前往大浴場時，請攜帶房間內的毛巾喔。"
      },
      {
        role: "旅人",
        ruby: "このお{菓子|かし}は{賞味期限|しょうみきげん}がどのくらいありますか？",
        romaji: "Kono okashi wa shoumikigen ga dono kurai arimasu ka?",
        zh: "請問這個點心的賞味期限大概有多久？"
      },
      {
        role: "旅人",
        ruby: "とても{素敵|すてき}な{滞在|たいざい}でした。また{必|かなら}ず{来|き}ます！",
        romaji: "Totemo suteki na taizai deshita. Mata kanarazu kimasu!",
        zh: "這是一趟非常棒的住宿體驗，我一定會再來的！"
      }
    ]
  }
];
