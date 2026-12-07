// ============================================================================
// 和風旅學｜js/speech-engine.js
// 封裝 ja-JP 聲優管理、慢速跟讀、Web Audio 環境音效合成器、SpeechRecognition 逐字比對
// ============================================================================

let jaVoices = [];
let audioCtx = null;
let recognitionInstance = null;
let voicePrefsGetter = () => ({ preset: "female_guide", voiceURI: "", voiceName: "", rate: 0.94, pitch: 1.06 });

const MALE_VOICE_RE = /(keita|ichiro|hattori|otoya|daichi|naoki|takumi|male|男)/i;
const FEMALE_VOICE_RE = /(nanami|haruka|ayumi|sayaka|kyoko|o-ren|shiori|mayu|mizuki|female|女|google 日本語)/i;

export const VOICE_PRESETS = {
  female_guide: {
    label: "🌸 溫柔女聲導覽",
    gender: "female",
    rate: 0.94,
    pitch: 1.08,
    fallbackPitch: 1.08
  },
  male_narrator: {
    label: "🎙️ 沉穩男聲播報",
    gender: "male",
    rate: 0.88,
    pitch: 0.96,
    fallbackPitch: 0.72
  },
  teacher_clear: {
    label: "🐢 清晰慢速老師",
    gender: "female",
    rate: 0.76,
    pitch: 1.0,
    fallbackPitch: 1.0
  }
};

function detectVoiceGender(voice) {
  const name = voice?.name || "";
  if (MALE_VOICE_RE.test(name)) return "male";
  if (FEMALE_VOICE_RE.test(name)) return "female";
  return "neutral";
}

function getVoiceId(voice) {
  return voice?.voiceURI || voice?.name || "";
}

function formatVoiceLabel(voice) {
  const gender = detectVoiceGender(voice);
  const genderTag = gender === "male" ? "👨 男聲" : gender === "female" ? "👩 女聲" : "🎙️ 標準";
  const sourceTag = voice.localService ? "本機" : "雲端";
  return `${voice.name}｜${genderTag}・${sourceTag}`;
}

export function getVoiceInventorySummary() {
  const hasMale = jaVoices.some(v => detectVoiceGender(v) === "male");
  const hasFemale = jaVoices.some(v => detectVoiceGender(v) === "female");
  return { total: jaVoices.length, hasMale, hasFemale };
}

export function resolveVoiceForPreset(presetKey) {
  if (jaVoices.length === 0) refreshJapaneseVoices();
  const preset = VOICE_PRESETS[presetKey];
  if (!preset) return null;

  const matchingGender = jaVoices.find(v => detectVoiceGender(v) === preset.gender);
  const chosen = matchingGender || jaVoices[0] || null;
  const isTrueGenderMatch = Boolean(matchingGender);

  return {
    voice: chosen,
    voiceURI: chosen ? getVoiceId(chosen) : "",
    voiceName: chosen ? chosen.name : "",
    rate: preset.rate,
    pitch: isTrueGenderMatch ? preset.pitch : preset.fallbackPitch,
    isCalibratedFallback: !isTrueGenderMatch && preset.gender === "male"
  };
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * 註冊語音偏好來源（與 app state 同步）
 */
export function configureSpeechEngine(getPrefsFn) {
  if (typeof getPrefsFn === "function") {
    voicePrefsGetter = getPrefsFn;
  }
}

/**
 * 在首次觸控/點擊時解鎖 iOS Safari / Android Chrome 的 AudioContext
 */
export function unlockAudioOnFirstGesture() {
  const unlock = () => {
    const ctx = getAudioCtx();
    if (ctx && ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }
    window.removeEventListener("touchstart", unlock, { passive: true });
    window.removeEventListener("pointerdown", unlock, { passive: true });
    window.removeEventListener("click", unlock);
  };
  window.addEventListener("touchstart", unlock, { passive: true });
  window.addEventListener("pointerdown", unlock, { passive: true });
  window.addEventListener("click", unlock);
}

/**
 * 篩選、去重並排序高品質 ja-JP 聲優列表
 */
export function refreshJapaneseVoices(selectEl = null, countLabelEl = null, hintEl = null) {
  if (!("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices() || [];
  const filtered = all.filter(v => /^ja([_-]|$)/i.test(v.lang));

  // 去除重複的 voiceURI 或同名稱重複項目
  const dedupedMap = new Map();
  filtered.forEach(v => {
    const uriKey = (v.voiceURI || v.name || "").trim().toLowerCase();
    const nameKey = (v.name || "").trim().toLowerCase();
    const key = uriKey || nameKey;
    if (!dedupedMap.has(key)) {
      dedupedMap.set(key, v);
    }
  });

  const priorityScore = v => {
    const n = (v.name || "").toLowerCase();
    if (n.includes("nanami") || n.includes("keita") || n.includes("kyoko") || n.includes("otoya")) return 4;
    if (n.includes("o-ren") || n.includes("hattori") || n.includes("ichiro") || n.includes("haruka")) return 3;
    if (n.includes("google 日本語")) return 2;
    if (v.localService) return 1;
    return 0;
  };

  jaVoices = Array.from(dedupedMap.values()).sort((a, b) => priorityScore(b) - priorityScore(a));

  if (selectEl) {
    const prefs = voicePrefsGetter();
    const activeId = prefs.voiceURI || prefs.voiceName || "";
    selectEl.innerHTML = "";
    if (jaVoices.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "系統自動日語引擎 (ja-JP)";
      selectEl.appendChild(opt);
      if (countLabelEl) countLabelEl.textContent = "自動偵測 ja-JP";
    } else {
      jaVoices.forEach(v => {
        const vid = getVoiceId(v);
        const opt = document.createElement("option");
        opt.value = vid;
        opt.textContent = formatVoiceLabel(v);
        if (vid === activeId || v.name === prefs.voiceName) opt.selected = true;
        selectEl.appendChild(opt);
      });
      if (countLabelEl) countLabelEl.textContent = `${jaVoices.length} 組去重日語引擎`;
    }
  }

  if (hintEl) {
    const { total, hasMale, hasFemale } = getVoiceInventorySummary();
    if (total === 0) {
      hintEl.textContent = "💡 裝置尚未回報獨立語音清單，將使用系統預設 ja-JP 並套用角色音調校正。";
    } else if (hasMale && hasFemale) {
      hintEl.textContent = "✅ 已偵測到獨立日語男聲與女聲引擎，切換上方角色即可使用不同原聲聲優！";
    } else {
      hintEl.textContent = "💡 偵測到您的系統目前僅安裝女聲日語語音包（或兩者為同聲線）；已為「🎙️ 沉穩男聲」自動啟用音調與語速校正，切換角色即可明顯區分！";
    }
  }

  return jaVoices;
}

export function initVoiceListeners(selectEl, countLabelEl, hintEl = null) {
  if (!("speechSynthesis" in window)) return;
  refreshJapaneseVoices(selectEl, countLabelEl, hintEl);
  window.speechSynthesis.onvoiceschanged = () => refreshJapaneseVoices(selectEl, countLabelEl, hintEl);
  // iOS Safari 有時不會立即觸發 voiceschanged，做一次延遲補抓
  setTimeout(() => {
    if (jaVoices.length === 0) {
      refreshJapaneseVoices(selectEl, countLabelEl, hintEl);
    }
  }, 450);
}

/**
 * 停止目前朗讀
 */
export function stopSpeaking() {
  if ("speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch (_) {}
  }
}

// 句內難讀漢字／多音字／外來語 TTS 發音校正表（確保 ja-JP 引擎唸法 100% 準確）
const TTS_READING_OVERRIDES = [
  ["防寒着", "ぼうかんぎ"],
  ["行き交う", "いきかう"],
  ["金鯱", "きんしゃち"],
  ["芳ばしさ", "こうばしさ"],
  ["徽軫灯籠", "ことじとうろう"],
  ["鹿威し", "ししおどし"],
  ["雪吊り", "ゆきづり"],
  ["替玉", "かえだま"],
  ["老舗", "しにせ"],
  ["漁火", "いさりび"],
  ["佇まい", "たたずまい"],
  ["侘び寂び", "わびさび"],
  ["慈しみ", "いつくしみ"],
  ["息吹", "いぶき"],
  ["真骨頂", "しんこっちょう"],
  ["醍醐味", "だいごみ"],
  ["粉もん", "こなもん"],
  ["食い倒れ", "くいだおれ"],
  ["手羽先", "てばさき"],
  ["味噌カツ", "みそかつ"],
  ["串カツ", "くしかつ"],
  ["シークヮーサー", "シークワーサー"],
  ["ICカード", "アイシーカード"],
  ["Wi-Fi", "ワイファイ"],
  ["PM2.5", "ピーエムにーてんご"]
];

export function calibrateJapaneseForTTS(text) {
  // 若傳入含 {漢字|かな} 格式，直接抽出校正假名朗讀
  let out = String(text || "").replace(/\{([^{}|]+)\|([^{}|]+)\}/g, "$2");
  for (const [src, reading] of TTS_READING_OVERRIDES) {
    if (out.includes(src)) {
      out = out.split(src).join(reading);
    }
  }
  return out;
}

/**
 * 播放純正日語（ja-JP）
 * 注意：在 iOS Safari 中應由使用者點擊事件同步呼叫以確保順利出聲
 */
export function speakJapanese(text, rateOverride = null, onUnavailable = null) {
  if (!text) return false;
  if (!("speechSynthesis" in window)) {
    if (typeof onUnavailable === "function") onUnavailable("此裝置不支援語音合成");
    return false;
  }

  try {
    window.speechSynthesis.cancel();
  } catch (_) {}

  const prefs = voicePrefsGetter();
  const calibratedText = calibrateJapaneseForTTS(text);
  const utter = new SpeechSynthesisUtterance(calibratedText);

  if (jaVoices.length === 0) {
    refreshJapaneseVoices();
  }

  let chosen = null;
  let effectiveRate = Number(prefs.rate) || 0.92;
  let effectivePitch = Number(prefs.pitch) || 1.0;

  if (prefs.preset && prefs.preset !== "custom" && VOICE_PRESETS[prefs.preset]) {
    const resolved = resolveVoiceForPreset(prefs.preset);
    if (resolved) {
      chosen = resolved.voice;
      effectiveRate = resolved.rate;
      effectivePitch = resolved.pitch;
    }
  } else {
    const activeId = prefs.voiceURI || prefs.voiceName || "";
    chosen =
      jaVoices.find(v => getVoiceId(v) === activeId) ||
      jaVoices.find(v => v.name === prefs.voiceName) ||
      jaVoices[0] ||
      null;
  }

  utter.lang = chosen?.lang || "ja-JP";
  utter.rate = rateOverride !== null ? rateOverride : effectiveRate;
  utter.pitch = Math.max(0.5, Math.min(1.5, effectivePitch));

  if (chosen) {
    utter.voice = chosen;
  }

  window.speechSynthesis.speak(utter);
  return true;
}

/**
 * 慢速跟讀（0.7x）
 */
export function speakSlow(text, onUnavailable = null) {
  return speakJapanese(text, 0.7, onUnavailable);
}

// ============================================================================
// Web Audio API 環境音效與遊戲回饋音效合成器（100% 離線可用，無需外部音檔）
// ============================================================================
function getAudioCtx() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playAmbientSound(type) {
  const ctx = getAudioCtx();
  if (!ctx) return;

  const now = ctx.currentTime;
  if (type === "temple_bell") {
    [523.25, 783.99, 1046.5].forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = idx === 0 ? "sine" : "triangle";
      osc.frequency.setValueAtTime(freq, now);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(0.085 / (idx + 1), now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now);
      osc.stop(now + 1.45);
    });
  } else {
    const duration = 1.05;
    const bufferSize = Math.floor(ctx.sampleRate * duration);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    if (type === "ember_hiss") {
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(2100, now);
    } else if (type === "ocean_bubbles") {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(380, now);
    } else {
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(540, now);
    }

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.008, now);
    gain.gain.linearRampToValueAtTime(0.075, now + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start(now);
    noise.stop(now + duration + 0.02);
  }
}

export function playFeedbackTone(kind = "ok") {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  if (kind === "ok") {
    osc.type = "sine";
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.08);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.09, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (kind === "err") {
    osc.type = "triangle";
    osc.frequency.setValueAtTime(260, now);
    osc.frequency.linearRampToValueAtTime(190, now + 0.18);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.24);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.26);
  } else {
    // subtle countdown tick
    osc.type = "sine";
    osc.frequency.setValueAtTime(740, now);
    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.035, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.07);
  }
}

// ============================================================================
// Web Speech API 開口跟讀（ja-JP）與逐字比對演算法（LCS 序列對齊）
// ============================================================================
export function normalizeJpForCompare(str) {
  return String(str || "")
    .replace(/[。、！？!?,.\s「」『』（）()【】・ー〜~]/g, "")
    .trim();
}

function lcsMatchIndices(targetChars, spokenChars) {
  const m = targetChars.length;
  const n = spokenChars.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));

  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (targetChars[i - 1] === spokenChars[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1] + 1;
      } else {
        dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
      }
    }
  }

  const matchedSet = new Set();
  let i = m;
  let j = n;
  while (i > 0 && j > 0) {
    if (targetChars[i - 1] === spokenChars[j - 1]) {
      matchedSet.add(i - 1);
      i--;
      j--;
    } else if (dp[i - 1][j] >= dp[i][j - 1]) {
      i--;
    } else {
      j--;
    }
  }
  return matchedSet;
}

function scoreSinglePair(targetStr, spokenStr) {
  const a = normalizeJpForCompare(targetStr);
  const b = normalizeJpForCompare(spokenStr);
  if (!a) return { score: 100, html: escapeHtml(spokenStr || "") };
  if (!b) return { score: 0, html: `<span class="diff-char-miss">未偵測到語音</span>` };

  const targetChars = Array.from(a);
  const spokenChars = Array.from(b);
  const matchedSet = lcsMatchIndices(targetChars, spokenChars);

  const lcsRatio = matchedSet.size / targetChars.length;
  const lenPenalty = Math.max(0, (spokenChars.length - targetChars.length) * 0.05);
  const exactBonus = a === b ? 1 : (b.includes(a) || a.includes(b) ? 0.15 : 0);
  const score = Math.max(0, Math.min(100, Math.round((lcsRatio + exactBonus - lenPenalty) * 100)));

  const html = targetChars
    .map((ch, idx) => {
      const hit = matchedSet.has(idx) || score >= 90;
      return `<span class="${hit ? "diff-char-ok" : "diff-char-miss"}">${escapeHtml(ch)}</span>`;
    })
    .join("");

  return { score, html };
}

/**
 * 同時比對目標漢字句與假名讀音，取較佳配對（避免語音辨識回傳純假名時誤判低分）
 */
export function computeCharSimilarity(targetJp, spokenText, targetKana = "") {
  const mainResult = scoreSinglePair(targetJp, spokenText);
  if (targetKana && normalizeJpForCompare(targetKana)) {
    const kanaResult = scoreSinglePair(targetKana, spokenText);
    if (kanaResult.score > mainResult.score) {
      return kanaResult;
    }
  }
  return mainResult;
}

export function stopRecognitionSession() {
  if (recognitionInstance) {
    try {
      recognitionInstance.stop();
    } catch (_) {}
    recognitionInstance = null;
  }
}

export function startRecognitionSession({ onStart, onResult, onError, onEnd, onUnsupported }) {
  const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!SpeechRec) {
    if (typeof onUnsupported === "function") onUnsupported();
    return false;
  }

  stopRecognitionSession();

  try {
    const rec = new SpeechRec();
    recognitionInstance = rec;
    rec.lang = "ja-JP";
    rec.interimResults = false;
    rec.maxAlternatives = 2;

    rec.onstart = () => {
      if (typeof onStart === "function") onStart();
    };

    rec.onresult = event => {
      const alt0 = event.results?.[0]?.[0]?.transcript || "";
      if (typeof onResult === "function") onResult(alt0);
    };

    rec.onerror = event => {
      if (typeof onError === "function") onError(event?.error || "error");
    };

    rec.onend = () => {
      recognitionInstance = null;
      if (typeof onEnd === "function") onEnd();
    };

    rec.start();
    return true;
  } catch (err) {
    recognitionInstance = null;
    if (typeof onError === "function") onError("start_failed");
    return false;
  }
}
