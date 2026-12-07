// ============================================================================
// 和風旅學｜data/daily-life.js
// 17 大日常生活用語會話庫（全漢字 {漢字|かな} 拼音標註，確保閱讀與 TTS 發音 100% 準確）
// ============================================================================

export const DAILY_LIFE_SCENARIOS = [
  {
    id: "numbers",
    icon: "🔢",
    title: "數字",
    subtitle: "基本數字、百千萬、價格與電話號碼",
    phrases: [
      {
        role: "基本數數",
        ruby: "{一|いち}、{二|に}、{三|さん}、{四|よん}、{五|ご}、{六|ろく}、{七|なな}、{八|はち}、{九|きゅう}、{十|じゅう}。",
        romaji: "Ichi, ni, san, yon, go, roku, nana, hachi, kyuu, juu.",
        zh: "一、二、三、四、五、六、七、八、九、十。"
      },
      {
        role: "百千音變",
        ruby: "{三百|さんびゃく}、{六百|ろっぴゃく}、{八百|はっぴゃく}、{三千|さんぜん}、{八千|はっせん}。",
        romaji: "Sanbyaku, roppyaku, happyaku, sanzen, hassen.",
        zh: "三百、六百、八百、三千、八千（常見音變）。"
      },
      {
        role: "詢價會話",
        ruby: "これは{全部|ぜんぶ}で{千五百円|せんごひゃくえん}になります。",
        romaji: "Kore wa zenbu de sengohyaku-en ni narimasu.",
        zh: "這些總共是一千五百日圓。"
      },
      {
        role: "報數確認",
        ruby: "{番号|ばんごう}は{零九零|ぜろきゅうぜろ}の{一二三四|いちにいさんよん}です。",
        romaji: "Bangou wa zero-kyuu-zero no ichi-ni-san-yon desu.",
        zh: "號碼是 090-1234。"
      }
    ]
  },
  {
    id: "time",
    icon: "⏰",
    title: "時間",
    subtitle: "幾點幾分、四點／七點／九點特殊讀音、半點",
    phrases: [
      {
        role: "詢問時間",
        ruby: "すみません、{今|いま}{何時|なんじ}ですか？",
        romaji: "Sumimasen, ima nanji desu ka?",
        zh: "不好意思，請問現在幾點？"
      },
      {
        role: "特殊點鐘",
        ruby: "{午前|ごぜん}{四時|よじ}、{七時|しちじ}、{九時|くじ}{半|はん}に{起|お}きます。",
        romaji: "Gozen yoji, shichiji, kuji han ni okimasu.",
        zh: "上午四點、七點、九點半起床（注意 4/7/9 點讀音）。"
      },
      {
        role: "分鐘音變",
        ruby: "{電車|でんしゃ}はあと{一分|いっぷん}、{三分|さんぷん}、{十分|じゅっぷん}で{着|つ}きます。",
        romaji: "Densha wa ato ippun, sanpun, juppun de tsukimasu.",
        zh: "電車再過 1 分、3 分、10 分鐘就到了。"
      },
      {
        role: "約定時間",
        ruby: "{午後|ごご}{三時|さんじ}{十五分|じゅうごふん}に{駅前|えきまえ}で{会|あ}いましょう。",
        romaji: "Gogo sanji juugofun ni ekimae de aimashou.",
        zh: "我們下午三點十五分在車站前見面吧。"
      }
    ]
  },
  {
    id: "dates",
    icon: "📅",
    title: "日期",
    subtitle: "1～10 日特殊訓讀、幾月幾號、今明昨天",
    phrases: [
      {
        role: "1～5 日",
        ruby: "{一日|ついたち}、{二日|ふつか}、{三日|みっか}、{四日|よっか}、{五日|いつか}。",
        romaji: "Tsuitachi, futsuka, mikka, yokka, itsuka.",
        zh: "一號、二號、三號、四號、五號。"
      },
      {
        role: "6～10 日",
        ruby: "{六日|むいか}、{七日|なのか}、{八日|ようか}、{九日|ここのか}、{十日|とおか}。",
        romaji: "Muika, nanoka, youka, kokonoka, tooka.",
        zh: "六號、七號、八號、九號、十號。"
      },
      {
        role: "詢問日期",
        ruby: "{今日|きょう}は{何月|なんがつ}{何日|なんにち}ですか？{四月|しがつ}{二十日|はつか}です。",
        romaji: "Kyou wa nangatsu nannichi desu ka? Shigatsu hatsuka desu.",
        zh: "今天是幾月幾號？是四月二十號。"
      },
      {
        role: "行程日期",
        ruby: "{昨日|きのう}{到着|とうちゃく}して、{明日|あした}の{朝|あさ}{出発|しゅっぱつ}します。",
        romaji: "Kinou touchaku shite, ashita no asa shuppatsu shimasu.",
        zh: "昨天抵達，明天早上出發。"
      }
    ]
  },
  {
    id: "weekdays",
    icon: "🗓️",
    title: "星期",
    subtitle: "月火水木金土日曜日、週末與公休日",
    phrases: [
      {
        role: "平日星期",
        ruby: "{月曜日|げつようび}、{火曜日|かようび}、{水曜日|すいようび}、{木曜日|もくようび}、{金曜日|きんようび}。",
        romaji: "Getsuyoubi, Kayoubi, Suiyoubi, Mokuyoubi, Kinyoubi.",
        zh: "星期一、星期二、星期三、星期四、星期五。"
      },
      {
        role: "週末假日",
        ruby: "{土曜日|どようび}と{日曜日|にちようび}は{週末|しゅうまつ}で{休|やす}みです。",
        romaji: "Doyoubi to Nichiyoubi wa shuumatsu de yasumi desu.",
        zh: "星期六和星期日是週末放假。"
      },
      {
        role: "詢問星期",
        ruby: "{今日|きょう}は{何曜日|なんようび}ですか？{水曜日|すいようび}です。",
        romaji: "Kyou wa nanyoubi desu ka? Suiyoubi desu.",
        zh: "今天是星期幾？是星期三。"
      },
      {
        role: "公休確認",
        ruby: "この{美術館|びじゅつかん}は{毎週|まいしゅう}{月曜日|げつようび}が{休館日|きゅうかんび}です。",
        romaji: "Kono bijutsukan wa maishuu getsuyoubi ga kyuukanbi desu.",
        zh: "這間美術館每週一休館。"
      }
    ]
  },
  {
    id: "weather",
    icon: "☀️",
    title: "天氣",
    subtitle: "晴陰雨雪、強風、天氣預報與帶傘",
    phrases: [
      {
        role: "晴朗天氣",
        ruby: "{今日|きょう}はよく{晴|は}れていて、{気持|きも}ちのいい{天気|てんき}ですね。",
        romaji: "Kyou wa yoku harete ite, kimochi no ii tenki desu ne.",
        zh: "今天非常晴朗，真是令人舒服的好天氣呢。"
      },
      {
        role: "降雨預報",
        ruby: "{天気予報|てんきよほう}によると、{夕方|ゆうがた}から{雨|あめ}が{降|ふ}るそうです。",
        romaji: "Tenkiyohou ni yoru to, yuugata kara ame ga furu sou desu.",
        zh: "根據天氣預報，傍晚起好像會下雨。"
      },
      {
        role: "多雲強風",
        ruby: "{曇|くも}っていて{風|かぜ}が{強|つよ}いので、{上着|うわぎ}が{必要|ひつよう}です。",
        romaji: "Kumotte ite kaze ga tsuyoi node, uwagi ga hitsuyou desu.",
        zh: "因為陰天而且風很大，需要穿外套。"
      },
      {
        role: "雪與颱風",
        ruby: "{冬|ふゆ}は{雪|ゆき}が{積|つ}もり、{秋|あき}は{台風|たいふう}に{注意|ちゅうい}が{必要|ひつよう}です。",
        romaji: "Fuyu wa yuki ga tsumori, aki wa taifuu ni chuui ga hitsuyou desu.",
        zh: "冬天會積雪，秋天需要注意颱風。"
      }
    ]
  },
  {
    id: "health_mood",
    icon: "🩺",
    title: "身心情況",
    subtitle: "身體不適、感冒發燒、疲倦、心情放鬆",
    phrases: [
      {
        role: "精神良好",
        ruby: "おかげさまで、{体調|たいちょう}もよくてとても{元気|げんき}です。",
        romaji: "Okagesama de, taichou mo yokute totemo genki desu.",
        zh: "託您的福，身體狀況很好，非常有精神。"
      },
      {
        role: "感冒發燒",
        ruby: "{風邪|かぜ}をひいたみたいで、{少|すこ}し{熱|ねつ}と{頭痛|ずつう}があります。",
        romaji: "Kaze o hiita mitai de, sukoshi netsu to zutsuu ga arimasu.",
        zh: "我好像感冒了，有點發燒和頭痛。"
      },
      {
        role: "疲勞休息",
        ruby: "たくさん{歩|ある}いて{疲|つか}れたので、{少|すこ}し{休憩|きゅうけい}したいです。",
        romaji: "Takusan aruite tsukareta node, sukoshi kyuukei shitai desu.",
        zh: "走太多路累了，想稍微休息一下。"
      },
      {
        role: "心情狀態",
        ruby: "{静|しず}かな{温泉|おんせん}に{入|はい}って、{心|こころ}も{体|からだ}もリラックスしました。",
        romaji: "Shizuka na onsen ni haitte, kokoro mo karada mo rirakkusu shimashita.",
        zh: "泡了安靜的溫泉，身心都徹底放鬆了。"
      }
    ]
  },
  {
    id: "temperature",
    icon: "🌡️",
    title: "溫度",
    subtitle: "攝氏幾度、零下、室溫與冷暖氣調整",
    phrases: [
      {
        role: "今日氣溫",
        ruby: "{今日|きょう}の{最高気温|さいこうきおん}は{二十六度|にじゅうろくど}、{最低気温|さいていきおん}は{十五度|じゅうごど}です。",
        romaji: "Kyou no saikou kion wa nijuurokudo, saitei kion wa juugodo desu.",
        zh: "今天最高氣溫是 26 度，最低氣溫是 15 度。"
      },
      {
        role: "零下低溫",
        ruby: "{今朝|けさ}は{氷点下|ひょうてんか}{三度|さんど}まで{冷|ひ}え{込|こ}みました。",
        romaji: "Kesa wa hyoutenka sando made hiekomimashita.",
        zh: "今天早上氣溫驟降到零下 3 度。"
      },
      {
        role: "冷氣溫度",
        ruby: "{エアコン|えあこん}の{温度|おんど}を{二度|にど}{上|あ}げていただけますか？",
        romaji: "Eakon no ondo o nido agete itadakemasu ka?",
        zh: "可以幫我把冷氣溫度調高兩度嗎？"
      },
      {
        role: "水溫湯溫",
        ruby: "この{温泉|おんせん}のお{湯|ゆ}は{四十二度|よんじゅうにど}でちょうどいい{熱|あつ}さです。",
        romaji: "Kono onsen no oyu wa yonjuunido de choudo ii atsusa desu.",
        zh: "這池溫泉的水溫是 42 度，熱度剛剛好。"
      }
    ]
  },
  {
    id: "humidity",
    icon: "💧",
    title: "濕度",
    subtitle: "濕度百分比、梅雨悶濕、冬季乾燥、除濕加濕",
    phrases: [
      {
        role: "潮濕悶熱",
        ruby: "{今日|きょう}は{湿度|しつど}が{八十|はちじゅう}パーセントもあって、{蒸|む}し{暑|あつ}いですね。",
        romaji: "Kyou wa shitsudo ga hachijuu paasento mo atte, mushiatsui desu ne.",
        zh: "今天濕度高達 80%，真是悶熱呢。"
      },
      {
        role: "空氣乾燥",
        ruby: "{冬|ふゆ}は{空気|くうき}が{乾燥|かんそう}するので、{加湿器|かしつき}をつけています。",
        romaji: "Fuyu wa kuuki ga kansou suru node, kashitsuki o tsukete imasu.",
        zh: "冬天空氣很乾燥，所以我開著加濕器。"
      },
      {
        role: "除濕運轉",
        ruby: "{梅雨|つゆ}の{時期|じき}は{除湿|じょしつ}モードにすると{快適|かいてき}です。",
        romaji: "Tsuyu no jiki wa joshitsu moodo ni suru to kaiteki desu.",
        zh: "梅雨季節切換成除濕模式會很舒適。"
      },
      {
        role: "乾爽舒適",
        ruby: "{湿度|しつど}が{低|ひく}くてカラッとしているので、とても{過|す}ごしやすいです。",
        romaji: "Shitsudo ga hikukute karatto shite iru node, totemo sugoshiyasui desu.",
        zh: "因為濕度低很乾爽，住起來非常舒服。"
      }
    ]
  },
  {
    id: "air_quality",
    icon: "🍃",
    title: "空氣品質",
    subtitle: "空氣清新、PM2.5、花粉、通風換氣與口罩",
    phrases: [
      {
        role: "空氣清新",
        ruby: "{山|やま}の{上|うえ}は{空気|くうき}が{澄|す}んでいて、{深呼吸|しんこきゅう}すると{気持|きも}ちいいです。",
        romaji: "Yama no ue wa kuuki ga sunde ite, shinkokyuu suru to kimochi ii desu.",
        zh: "山上的空氣非常清澈，深呼吸感覺真舒服。"
      },
      {
        role: "花粉與PM2.5",
        ruby: "{今日|きょう}は{花粉|かふん}と{PM2.5|ピーエムにーてんご}が{多|おお}いので、マスクをします。",
        romaji: "Kyou wa kafun to pii-emu nii-ten-go ga ooi node, masuku o shimasu.",
        zh: "今天花粉和 PM2.5 比較多，所以我戴上口罩。"
      },
      {
        role: "通風換氣",
        ruby: "{部屋|へや}の{空気|くうき}を{入|い}れ{替|か}えるために、{窓|まど}を{開|あ}けて{換気|かんき}しましょう。",
        romaji: "Heya no kuuki o irekaeru tame ni, mado o akete kanki shimashou.",
        zh: "為了讓房間空氣流通，我們打開窗戶換氣吧。"
      },
      {
        role: "空氣清淨機",
        ruby: "ホテルの{部屋|へや}に{空気清浄機|くうきせいじょうき}があって{安心|あんしん}です。",
        romaji: "Hoteru no heya ni kuuki seijouki ga atte anshin desu.",
        zh: "飯店房間裡有空氣清淨機，讓人很安心。"
      }
    ]
  },
  {
    id: "angles",
    icon: "📐",
    title: "角度",
    subtitle: "直角 90 度、傾斜角度、鏡頭拍照角度與方向轉彎",
    phrases: [
      {
        role: "直角與度數",
        ruby: "この{角|かど}を{直角|ちょっかく}の{九十度|きゅうじゅうど}に{右|みぎ}へ{曲|ま}がります。",
        romaji: "Kono kado o chokkaku no kyuujuudo ni migi e magarimasu.",
        zh: "在這個轉角直角 90 度向右轉。"
      },
      {
        role: "拍照角度",
        ruby: "もう{少|すこ}し{斜|なな}め{四十五度|よんじゅうごど}の{角度|かくど}から{撮|と}ると{綺麗|きれい}です。",
        romaji: "Mou sukoshi naname yonjuugodo no kakudo kara toru to kirei desu.",
        zh: "再稍微從斜 45 度的角度拍會很好看。"
      },
      {
        role: "傾斜坡度",
        ruby: "この{坂道|さかみち}は{傾斜|けいしゃ}が{急|きゅう}なので、{足元|あしもと}に{気|き}をつけてください。",
        romaji: "Kono sakamichi wa keisha ga kyuu na node, ashimoto ni ki o tsukete kudasai.",
        zh: "這條坡道傾斜角度很陡，請小心腳下。"
      },
      {
        role: "調整椅背",
        ruby: "{座席|ざせき}の{角度|かくど}を{少|すこ}し{倒|たお}してもよろしいでしょうか？",
        romaji: "Zaseki no kakudo o sukoshi taoshite mo yoroshii deshou ka?",
        zh: "請問可以把座椅靠背的角度稍微往後調一點嗎？"
      }
    ]
  },
  {
    id: "counters",
    icon: "📦",
    title: "量詞",
    subtitle: "個・本・枚・杯・匹・台・人等日語必考助數詞",
    phrases: [
      {
        role: "細長物品（本）",
        ruby: "{水|みず}を{一本|いっぽん}、{傘|かさ}を{二本|にほん}、ペンを{三本|さんぼん}{買|か}いました。",
        romaji: "Mizu o ippon, kasa o nihon, pen o sanbon kaimashita.",
        zh: "買了一瓶水、兩把傘和三支筆。"
      },
      {
        role: "扁平物品（枚）",
        ruby: "{切符|きっぷ}を{一枚|いちまい}と、はがきを{三枚|さんまい}ください。",
        romaji: "Kippu o ichimai to, hagaki o sanmai kudasai.",
        zh: "請給我一張車票和三張明信片。"
      },
      {
        role: "飲品碗數（杯）",
        ruby: "コーヒーを{一杯|いっぱい}と、ラーメンを{二杯|にはい}お{願|ねが}いします。",
        romaji: "Koohii o ippai to, raamen o nihai onegai shimasu.",
        zh: "麻煩給我一杯咖啡和兩碗拉麵。"
      },
      {
        role: "人數動物（人・匹）",
        ruby: "{大人|おとな}{二人|ふたり}と{子供|こども}{一人|ひとり}です。{猫|ねこ}が{三匹|さんびき}います。",
        romaji: "Otona futari to kodomo hitori desu. Neko ga sanbiki imasu.",
        zh: "兩位大人和一位小孩。那裡有三隻貓。"
      }
    ]
  },
  {
    id: "colors",
    icon: "🎨",
    title: "顏色",
    subtitle: "基本色彩、深淺色調與購物挑色會話",
    phrases: [
      {
        role: "基本色彩",
        ruby: "{赤|あか}、{青|あお}、{黄色|きいろ}、{緑|みどり}、{白|しろ}、{黒|くろ}が{基本|きほん}の{色|いろ}です。",
        romaji: "Aka, ao, kiiro, midori, shiro, kuro ga kihon no iro desu.",
        zh: "紅、藍、黃、綠、白、黑是基本顏色。"
      },
      {
        role: "深淺色調",
        ruby: "{淡|あわ}い{桜色|さくらいろ}と、{濃|こ}い{藍色|あいいろ}の{着物|きもの}がとても{綺麗|きれい}です。",
        romaji: "Awai sakurairo to, koi aiiro no kimono ga totemo kirei desu.",
        zh: "淡櫻花色與深藍染色的和服非常漂亮。"
      },
      {
        role: "詢問他色",
        ruby: "すみません、これの{別|べつ}の{色|いろ}はありますか？",
        romaji: "Sumimasen, kore no betsu no iro wa arimasu ka?",
        zh: "不好意思，請問這款有其他顏色嗎？"
      },
      {
        role: "色系偏好",
        ruby: "{落|お}ち{着|つ}いた{茶色|ちゃいろ}かベージュが{好|す}きです。",
        romaji: "Ochitsuita chairo ka beeju ga suki desu.",
        zh: "我喜歡沉穩的咖啡色或米色。"
      }
    ]
  },
  {
    id: "taste",
    icon: "🍜",
    title: "味道",
    subtitle: "酸甜苦辣鹹、鮮味旨味、清淡與濃郁",
    phrases: [
      {
        role: "五味總覽",
        ruby: "{甘|あま}い、{辛|から}い、{酸|す}っぱい、{苦|にが}い、しょっぱい。",
        romaji: "Amai, karai, suppai, nigai, shoppai.",
        zh: "甜的、辣的、酸的、苦的、鹹的。"
      },
      {
        role: "鮮味旨味",
        ruby: "この{出汁|だし}は{旨味|うまみ}がたっぷりで、とても{深|ふか}い{味|あじ}ですね。",
        romaji: "Kono dashi wa umami ga tappuri de, totemo fukai aji desu ne.",
        zh: "這鍋高湯充滿鮮味，味道非常有層次呢。"
      },
      {
        role: "清淡濃郁",
        ruby: "あっさりした{塩味|しおあじ}と、{濃厚|のうこう}な{味噌味|みそあじ}があります。",
        romaji: "Assari shita shioaji to, noukou na misoaji ga arimasu.",
        zh: "有清淡的鹽味和濃郁的味噌口味。"
      },
      {
        role: "甜度調整",
        ruby: "{甘|あま}さ{控|ひか}えめで、お{茶|ちゃ}の{香|かお}りがよく{分|わ}かります。",
        romaji: "Amasa hikaeme de, ocha no kaori ga yoku wakarimasu.",
        zh: "甜度適中不膩口，能清楚品嚐到茶香。"
      }
    ]
  },
  {
    id: "softness",
    icon: "🧸",
    title: "柔軟度",
    subtitle: "柔軟蓬鬆、硬脆、Q彈嚼勁與絲滑觸感",
    phrases: [
      {
        role: "蓬鬆柔軟",
        ruby: "この{焼|や}きたてパンは、ふわふわでとても{柔|やわ}らかいです。",
        romaji: "Kono yakitate pan wa, fuwafuwa de totemo yawarakai desu.",
        zh: "這個剛出爐的麵包蓬鬆又非常柔軟。"
      },
      {
        role: "Q彈有嚼勁",
        ruby: "もちもちした{食感|しょっかん}の{和菓子|わがし}が{大好|だいす}きです。",
        romaji: "Mochimochi shita shokkan no wagashi ga daisuki desu.",
        zh: "我最喜歡 Q 彈有嚼勁口感的和菓子。"
      },
      {
        role: "外酥內嫩",
        ruby: "{外|そと}はサクサクして、{中|なか}はとろとろに{柔|やわ}らかいです。",
        romaji: "Soto wa sakusaku shite, naka wa torotoro ni yawarakai desu.",
        zh: "外皮酥脆，裡面滑嫩軟綿。"
      },
      {
        role: "硬脆觸感",
        ruby: "この{布団|ふとん}は{少|すこ}し{硬|かた}めですが、{腰|こし}に{優|やさ}しいです。",
        romaji: "Kono futon wa sukoshi katame desu ga, koshi ni yasashii desu.",
        zh: "這床棉被稍微偏硬一點，但對腰部很友善。"
      }
    ]
  },
  {
    id: "personality",
    icon: "😊",
    title: "個性描述",
    subtitle: "溫柔、開朗、認真、幽默、體貼與害羞",
    phrases: [
      {
        role: "開朗溫柔",
        ruby: "{彼女|かのじょ}はいつも{明|あか}るくて{優|やさ}しい{性格|せいかく}です。",
        romaji: "Kanojo wa itsumo akarukute yasashii seikaku desu.",
        zh: "她總是有著開朗又溫柔的個性。"
      },
      {
        role: "認真可靠",
        ruby: "{田中|たなか}さんはとても{真面目|まじめ}で{親切|しんせつ}な{人|ひと}です。",
        romaji: "Tanaka-san wa totemo majime de shinsetsu na hito desu.",
        zh: "田中先生是一位非常認真又親切的人。"
      },
      {
        role: "幽默隨和",
        ruby: "{大阪|おおさか}の{友人|ゆうじん}は{気|き}さくで{面白|おもしろ}い{話|はなし}が{上手|じょうず}です。",
        romaji: "Oosaka no yuujin wa kisaku de omoshiroi hanashi ga jouzu desu.",
        zh: "大阪的朋友很隨和，很擅長講有趣的故事。"
      },
      {
        role: "細心害羞",
        ruby: "{最初|さいしょ}は{少|すこ}し{恥|は}ずかしがり{屋|や}ですが、とても{気配|きくば}りができます。",
        romaji: "Saisho wa sukoshi hazukashigariya desu ga, totemo kikubari ga dekimasu.",
        zh: "一開始雖然有點害羞，但非常細心體貼。"
      }
    ]
  },
  {
    id: "appearance",
    icon: "👤",
    title: "外觀描述",
    subtitle: "身高髮型、穿搭風格、眼鏡與清爽印象",
    phrases: [
      {
        role: "身高與眼鏡",
        ruby: "{背|せ}が{高|たか}くて、{黒|くろ}い{眼鏡|めがね}をかけている{人|ひと}です。",
        romaji: "Se ga takakute, kuroi megane o kakete iru hito desu.",
        zh: "是那位個子高高、戴著黑框眼鏡的人。"
      },
      {
        role: "髮型印象",
        ruby: "{髪|かみ}が{短|みじか}くて、{笑顔|えがお}がとても{爽|さわ}やかですね。",
        romaji: "Kami ga mijikakute, egao ga totemo sawayaka desu ne.",
        zh: "留著短髮，笑容非常清爽呢。"
      },
      {
        role: "穿搭稱讚",
        ruby: "その{和風|わふう}の{コート|こーと}、とてもおしゃれでお{似合|にあ}いですね。",
        romaji: "Sono wafuu no kooto, totemo oshare de oniai desu ne.",
        zh: "那件和風大衣非常有型，很適合您呢。"
      },
      {
        role: "建築外觀",
        ruby: "この{旅館|りょかん}は{木造|もくぞう}の{外観|がいかん}が{落|お}ち{着|つ}いていて{素敵|すてき}です。",
        romaji: "Kono ryokan wa mokuzou no gaikan ga ochitsuite ite suteki desu.",
        zh: "這間旅館的木造外觀沉穩又迷人。"
      }
    ]
  },
  {
    id: "daily_items",
    icon: "🧴",
    title: "日常用品",
    subtitle: "牙刷毛巾、充電器、雨傘、保溫瓶與衛生紙",
    phrases: [
      {
        role: "盥洗用品",
        ruby: "{歯|は}ブラシと{歯磨|はみが}き{粉|こ}、それにタオルを{持|も}ってきました。",
        romaji: "Haburashi to hamigakiko, sore ni taoru o motte kimashita.",
        zh: "我帶了牙刷、牙膏，還有毛巾。"
      },
      {
        role: "電子充電",
        ruby: "スマホの{充電器|じゅうでんき}とモバイルバッテリーを{借|か}りられますか？",
        romaji: "Sumaho no juudenki to mobairu batterii o kariraremasu ka?",
        zh: "請問可以借手機充電器和行動電源嗎？"
      },
      {
        role: "隨身小物",
        ruby: "{折|お}りたたみ{傘|かさ}とポケットティッシュをカバンに{入|い}れています。",
        romaji: "Oritatamigasa to poketto tisshu o kaban ni irete imasu.",
        zh: "我包包裡放了折疊傘和面紙。"
      },
      {
        role: "日常瓶杯",
        ruby: "{水筒|すいとう}にお{茶|ちゃ}を{入|い}れて、{毎日|まいにち}{持|も}ち{歩|ある}いています。",
        romaji: "Suitou ni ocha o irete, mainichi mochiaruite imasu.",
        zh: "我每天都在保溫瓶裡裝茶隨身帶著。"
      }
    ]
  }
];
