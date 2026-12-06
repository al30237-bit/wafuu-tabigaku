// ============================================================================
// 和風旅學｜data/kana-travel.js
// 完整 46 清音（平假名・片假名・羅馬拼音・例字）與 6 大日本旅遊實戰對話庫
// ============================================================================

export const KANA_ROWS = [
  {
    row: "あ行",
    items: [
      { hira: "あ", kata: "ア", romaji: "a", word: "あさ（朝）", zh: "早上" },
      { hira: "い", kata: "イ", romaji: "i", word: "いけ（池）", zh: "池塘" },
      { hira: "う", kata: "ウ", romaji: "u", word: "うみ（海）", zh: "大海" },
      { hira: "え", kata: "エ", romaji: "e", word: "えき（駅）", zh: "車站" },
      { hira: "お", kata: "オ", romaji: "o", word: "おちゃ（お茶）", zh: "茶" }
    ]
  },
  {
    row: "か行",
    items: [
      { hira: "か", kata: "カ", romaji: "ka", word: "かさ（傘）", zh: "雨傘" },
      { hira: "き", kata: "キ", romaji: "ki", word: "きっぷ（切符）", zh: "車票" },
      { hira: "く", kata: "ク", romaji: "ku", word: "くうこう（空港）", zh: "機場" },
      { hira: "け", kata: "ケ", romaji: "ke", word: "けしき（景色）", zh: "景色" },
      { hira: "こ", kata: "コ", romaji: "ko", word: "こうえん（公園）", zh: "公園" }
    ]
  },
  {
    row: "さ行",
    items: [
      { hira: "さ", kata: "サ", romaji: "sa", word: "さくら（桜）", zh: "櫻花" },
      { hira: "し", kata: "シ", romaji: "shi", word: "しか（鹿）", zh: "鹿" },
      { hira: "す", kata: "ス", romaji: "su", word: "すし（寿司）", zh: "壽司" },
      { hira: "せ", kata: "セ", romaji: "se", word: "せかい（世界）", zh: "世界" },
      { hira: "そ", kata: "ソ", romaji: "so", word: "そら（空）", zh: "天空" }
    ]
  },
  {
    row: "た行",
    items: [
      { hira: "た", kata: "タ", romaji: "ta", word: "たび（旅）", zh: "旅行" },
      { hira: "ち", kata: "チ", romaji: "chi", word: "ちず（地図）", zh: "地圖" },
      { hira: "つ", kata: "ツ", romaji: "tsu", word: "つき（月）", zh: "月亮" },
      { hira: "て", kata: "テ", romaji: "te", word: "てら（寺）", zh: "寺院" },
      { hira: "と", kata: "ト", romaji: "to", word: "とりい（鳥居）", zh: "鳥居" }
    ]
  },
  {
    row: "な行",
    items: [
      { hira: "な", kata: "ナ", romaji: "na", word: "なつ（夏）", zh: "夏天" },
      { hira: "に", kata: "ニ", romaji: "ni", word: "にほん（日本）", zh: "日本" },
      { hira: "ぬ", kata: "ヌ", romaji: "nu", word: "ぬの（布）", zh: "布料" },
      { hira: "ね", kata: "ネ", romaji: "ne", word: "ねこ（猫）", zh: "貓" },
      { hira: "の", kata: "ノ", romaji: "no", word: "のりば（乗り場）", zh: "乘車處" }
    ]
  },
  {
    row: "は行",
    items: [
      { hira: "は", kata: "ハ", romaji: "ha", word: "はな（花）", zh: "花朵" },
      { hira: "ひ", kata: "ヒ", romaji: "hi", word: "ひこうき（飛行機）", zh: "飛機" },
      { hira: "ふ", kata: "フ", romaji: "fu", word: "ふじさん（富士山）", zh: "富士山" },
      { hira: "へ", kata: "ヘ", romaji: "he", word: "へや（部屋）", zh: "房間" },
      { hira: "ほ", kata: "ホ", romaji: "ho", word: "ほてる（ホテル）", zh: "飯店" }
    ]
  },
  {
    row: "ま行",
    items: [
      { hira: "ま", kata: "マ", romaji: "ma", word: "まち（町）", zh: "城鎮" },
      { hira: "み", kata: "ミ", romaji: "mi", word: "みそ（味噌）", zh: "味噌" },
      { hira: "む", kata: "ム", romaji: "mu", word: "むら（村）", zh: "村莊" },
      { hira: "め", kata: "メ", romaji: "me", word: "めいぶつ（名物）", zh: "名產" },
      { hira: "も", kata: "モ", romaji: "mo", word: "もみじ（紅葉）", zh: "楓葉" }
    ]
  },
  {
    row: "や行",
    items: [
      { hira: "や", kata: "ヤ", romaji: "ya", word: "やま（山）", zh: "山" },
      null,
      { hira: "ゆ", kata: "ユ", romaji: "yu", word: "ゆき（雪）", zh: "雪" },
      null,
      { hira: "よ", kata: "ヨ", romaji: "yo", word: "よる（夜）", zh: "夜晚" }
    ]
  },
  {
    row: "ら行",
    items: [
      { hira: "ら", kata: "ラ", romaji: "ra", word: "らーめん（ラーメン）", zh: "拉麵" },
      { hira: "り", kata: "リ", romaji: "ri", word: "りょかん（旅館）", zh: "溫泉旅館" },
      { hira: "る", kata: "ル", romaji: "ru", word: "るす（留守）", zh: "不在家" },
      { hira: "れ", kata: "レ", romaji: "re", word: "れっしゃ（列車）", zh: "列車" },
      { hira: "ろ", kata: "ロ", romaji: "ro", word: "ろてんぶろ（露天風呂）", zh: "露天溫泉" }
    ]
  },
  {
    row: "わ行・ん",
    items: [
      { hira: "わ", kata: "ワ", romaji: "wa", word: "わしょく（和食）", zh: "和食" },
      null,
      { hira: "を", kata: "ヲ", romaji: "wo", word: "おちゃをのむ", zh: "助詞（喝茶）" },
      null,
      { hira: "ん", kata: "ン", romaji: "n", word: "おんせん（温泉）", zh: "溫泉" }
    ]
  }
];

export const FLAT_KANA_LIST = KANA_ROWS.flatMap(r => r.items.filter(Boolean));

// ============================================================================
// 6 大日本旅遊實戰會話庫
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
        jp: "観光で来ました。五日間滞在します。",
        kana: "かんこうで きました。いつかかん たいざいします。",
        romaji: "Kankou de kimashita. Itsukakan taizai shimasu.",
        zh: "我是來觀光的，會停留五天。"
      },
      {
        role: "旅人",
        jp: "市内へ行く特急電車の乗り場はどこですか？",
        kana: "しないへ いく とっきゅうでんしゃの のりばは どこですか？",
        romaji: "Shinai e iku tokkyuu densha no noriba wa doko desu ka?",
        zh: "請問前往市區的特急電車乘車處在哪裡？"
      },
      {
        role: "旅人",
        jp: "ICカードに三千円チャージしたいです。",
        kana: "あいしーかーどに さんぜんえん ちゃーじしたいです。",
        romaji: "IC kaado ni sanzen-en chaaji shitai desu.",
        zh: "我想在 IC 卡（西瓜卡／ICOCA）儲值三千日圓。"
      },
      {
        role: "站務員",
        jp: "次の駅で降りて、三番線に乗り換えてください。",
        kana: "つぎの えきで おりて、さんばんせんに のりかえてください。",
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
        jp: "チェックインをお願いします。予約している林です。",
        kana: "ちぇっくいんを おねがいします。よやくしている はやしです。",
        romaji: "Chekku-in o onegai shimasu. Yoyaku shite iru Hayashi desu.",
        zh: "麻煩幫我辦理入住，我是有預約的林先生／小姐。"
      },
      {
        role: "旅人",
        jp: "チェックインの前ですが、荷物を預けてもいいですか？",
        kana: "ちぇっくいんの まえですが、にもつを あずけても いいですか？",
        romaji: "Chekku-in no mae desu ga, nimotsu o azukete mo ii desu ka?",
        zh: "雖然還沒到入住時間，請問可以先寄放行李嗎？"
      },
      {
        role: "旅人",
        jp: "部屋のWi-Fiのパスワードを教えていただけますか？",
        kana: "へやの わいふぁいの ぱすわーどを おしえていただけますか？",
        romaji: "Heya no Wi-Fi no pasuwaado o oshiete itadakemasu ka?",
        zh: "請問可以告訴我房間的 Wi-Fi 密碼嗎？"
      },
      {
        role: "櫃檯人員",
        jp: "朝食は二階のレストランで、朝七時から十時までです。",
        kana: "ちょうしょくは にかいの れすとらんで、あさ しちじから じゅうじまでです。",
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
        jp: "二人です。今すぐ入れますか？",
        kana: "ふたりです。いますぐ はいれますか？",
        romaji: "Futari desu. Ima sugu hairemasu ka?",
        zh: "我們兩位，請問現在可以入座嗎？"
      },
      {
        role: "旅人",
        jp: "おすすめは何ですか？写真付きのメニューはありますか？",
        kana: "おすすめは なんですか？しゃしんつきの めにゅーは ありますか？",
        romaji: "Osusume wa nan desu ka? Shashin-tsuki no menyuu wa arimasu ka?",
        zh: "請問有推薦的料理嗎？有附照片的菜單嗎？"
      },
      {
        role: "旅人",
        jp: "すみません、ネギ抜きでお願いできますか？",
        kana: "すみません、ねぎぬきで おねがいできますか？",
        romaji: "Sumimasen, negi-nuki de onegai dekimasu ka?",
        zh: "不好意思，請問可以不要加蔥嗎？"
      },
      {
        role: "旅人",
        jp: "お会計をお願いします。クレジットカードは使えますか？",
        kana: "おかいけいを おねがいします。くれじっとかーどは つかえますか？",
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
        jp: "これを試着してもいいですか？もう少し大きいサイズはありますか？",
        kana: "これを しちゃくしても いいですか？もうすこし おおきい さいずは ありますか？",
        romaji: "Kore o shichaku shite mo ii desu ka? Mou sukoshi ookii saizu wa arimasu ka?",
        zh: "請問這件可以試穿嗎？有再大一點的尺寸嗎？"
      },
      {
        role: "旅人",
        jp: "免税の手続きはできますか？パスポートはこちらです。",
        kana: "めんぜいの てつづきは できますか？ぱすぽーとは こちらです。",
        romaji: "Menzei no tetsuzuki wa dekimasu ka? Pasupooto wa kochira desu.",
        zh: "請問可以辦理免稅手續嗎？這是我的護照。"
      },
      {
        role: "店員",
        jp: "レジ袋はご利用になりますか？一枚五円です。",
        kana: "れじぶくろは ごりように なりますか？いちまい ごえんです。",
        romaji: "Rejibukuro wa goriyou ni narimasu ka? Ichimai go-en desu.",
        zh: "請問需要購物袋嗎？一個五日圓。"
      },
      {
        role: "旅人",
        jp: "お土産用なので、別々に包んでいただけますか？",
        kana: "おみやげようなので、べつべつに つつんでいただけますか？",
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
        jp: "すみません、一番近いコンビニはどこですか？",
        kana: "すみません、いちばん ちかい こんびには どこですか？",
        romaji: "Sumimasen, ichiban chikai konbini wa doko desu ka?",
        zh: "不好意思，請問最近的便利商店在哪裡？"
      },
      {
        role: "旅人",
        jp: "よろしければ、写真を撮っていただけませんか？",
        kana: "よろしければ、しゃしんを とっていただけませんか？",
        romaji: "Yoroshikereba, shashin o totte itadakemasen ka?",
        zh: "如果方便的話，可以請您幫我們拍張照嗎？"
      },
      {
        role: "旅人",
        jp: "電車の中に財布を忘れてしまいました。",
        kana: "でんしゃの なかに さいふを わすれてしまいました。",
        romaji: "Densha no naka ni saifu o wasurete shimaimashita.",
        zh: "我不小心把錢包忘在電車裡了。"
      },
      {
        role: "旅人",
        jp: "喉が痛いのですが、おすすめの薬はありますか？",
        kana: "のどが いたいのですが、おすすめの くすりは ありますか？",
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
        jp: "貸切露天風呂を今夜八時に予約したいです。",
        kana: "かしきり ろてんぶろを こんや はちじに よやくしたいです。",
        romaji: "Kashikiri rotenburo o konya hachiji ni yoyaku shitai desu.",
        zh: "我想預約今晚八點的私人露天溫泉。"
      },
      {
        role: "旅館人員",
        jp: "大浴場にはお部屋のタオルをお持ちくださいませ。",
        kana: "だいよくじょうには おへやの たおるを おもちくださいませ。",
        romaji: "Daiyokujou ni wa oheya no taoru o omochi kudasaimase.",
        zh: "前往大浴場時，請攜帶房間內的毛巾喔。"
      },
      {
        role: "旅人",
        jp: "このお菓子は賞味期限がどのくらいありますか？",
        kana: "この おかしは しょうみきげんが どのくらい ありますか？",
        romaji: "Kono okashi wa shoumikigen ga dono kurai arimasu ka?",
        zh: "請問這個點心的賞味期限大概有多久？"
      },
      {
        role: "旅人",
        jp: "とても素敵な滞在でした。また必ず来ます！",
        kana: "とても すてきな たいざいでした。また かならず きます！",
        romaji: "Totemo suteki na taizai deshita. Mata kanarazu kimasu!",
        zh: "這是一趟非常棒的住宿體驗，我一定會再來的！"
      }
    ]
  }
];
