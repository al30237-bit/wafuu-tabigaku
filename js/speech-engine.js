// ============================================================================
// 和風旅學｜js/speech-engine.js
// 封裝 ja-JP 聲優管理、慢速跟讀、Web Audio 環境音效合成器、SpeechRecognition 逐字比對
// ============================================================================

let jaVoices = [];
let audioCtx = null;
let recognitionInstance = null;
let voicePrefsGetter = () => ({ voiceName: "", rate: 0.92, pitch: 1.0 });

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
 * 篩選並排序高品質 ja-JP 聲優列表
 */
export function refreshJapaneseVoices(selectEl = null, countLabelEl = null) {
  if (!("speechSynthesis" in window)) return [];
  const all = window.speechSynthesis.getVoices() || [];
  const filtered = all.filter(v => /^ja([_-]|$)/i.test(v.lang));

  // 優先將自然度較高的日語聲優排前面（iOS Kyoko/O-Ren、Chrome Google 日本語等）
  const priorityScore = v => {
    const n = (v.name || "").toLowerCase();
    if (n.includes("kyoko") || n.includes("o-ren") || n.includes("google 日本語")) return 3;
    if (n.includes("hattori") || n.includes("nanami") || n.includes("keita")) return 2;
    if (v.localService) return 1;
    return 0;
  };
  jaVoices = [...filtered].sort((a, b) => priorityScore(b) - priorityScore(a));

  if (selectEl) {
    const prefs = voicePrefsGetter();
    selectEl.innerHTML = "";
    if (jaVoices.length === 0) {
      const opt = document.createElement("option");
      opt.value = "";
      opt.textContent = "系統自動日語引擎 (ja-JP)";
      selectEl.appendChild(opt);
      if (countLabelEl) countLabelEl.textContent = "自動偵測 ja-JP";
    } else {
      jaVoices.forEach(v => {
        const opt = document.createElement("option");
        opt.value = v.name;
        opt.textContent = `${v.name} (${v.lang})`;
        if (v.name === prefs.voiceName) opt.selected = true;
        selectEl.appendChild(opt);
      });
      if (countLabelEl) countLabelEl.textContent = `${jaVoices.length} 位日語聲優`;
    }
  }
  return jaVoices;
}

export function initVoiceListeners(selectEl, countLabelEl) {
  if (!("speechSynthesis" in window)) return;
  refreshJapaneseVoices(selectEl, countLabelEl);
  window.speechSynthesis.onvoiceschanged = () => refreshJapaneseVoices(selectEl, countLabelEl);
  // iOS Safari 有時不會立即觸發 voiceschanged，做一次延遲補抓
  setTimeout(() => {
    if (jaVoices.length === 0) {
      refreshJapaneseVoices(selectEl, countLabelEl);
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
  const utter = new SpeechSynthesisUtterance(String(text));
  utter.lang = "ja-JP";
  utter.rate = rateOverride !== null ? rateOverride : (Number(prefs.rate) || 0.92);
  utter.pitch = Number(prefs.pitch) || 1.0;

  if (jaVoices.length === 0) {
    refreshJapaneseVoices();
  }
  const chosen = jaVoices.find(v => v.name === prefs.voiceName) || jaVoices[0];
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
