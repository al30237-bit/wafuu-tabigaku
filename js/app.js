// ============================================================================
// 和風旅學｜js/app.js（主應用程式控制器）
// ============================================================================

import { JAPAN_SPOTS, REGION_FILTERS } from "../data/japan-spots.js";
import {
  configureSpeechEngine,
  unlockAudioOnFirstGesture,
  initVoiceListeners,
  refreshJapaneseVoices,
  resolveVoiceForPreset,
  speakJapanese,
  speakSlow,
  playAmbientSound,
  playFeedbackTone,
  computeCharSimilarity,
  startRecognitionSession,
  stopRecognitionSession
} from "./speech-engine.js";
import { createGamesAndReviewController } from "./games-review.js";
import { createInteractiveGlobe } from "./globe-3d.js";
import { createCesiumGlobeController } from "./cesium-globe.js";
import { createJapaneseDiorama } from "./diorama-3d.js";
import { createKanaAndTravelController } from "./kana-travel.js";
import { autoRubyHtml } from "./ruby-utils.js";
import { createDefaultHistory, createLearningHistoryController } from "./learning-history.js";

const STORAGE_KEY = "wafuu_tabigaku_v2";
const LEGACY_STORAGE_KEY = "wafuu_tabigaku_v1";

const defaultState = {
  selectedSpotId: "sapporo",
  regionFilter: "ALL",
  level: "N5",
  mode: "senses",
  xp: 0,
  bestTimedScore: 0,
  stamps: [],
  stars: [],
  weak: [],
  voice: {
    preset: "female_guide",
    voiceURI: "",
    voiceName: "",
    rate: 0.94,
    pitch: 1.08
  },
  history: createDefaultHistory()
};

function cloneDefaultState() {
  return JSON.parse(JSON.stringify(defaultState));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem(LEGACY_STORAGE_KEY);
    if (!raw) return cloneDefaultState();
    const parsed = JSON.parse(raw);
    return {
      ...cloneDefaultState(),
      ...parsed,
      voice: { ...defaultState.voice, ...(parsed.voice || {}) }
    };
  } catch (_) {
    return cloneDefaultState();
  }
}

let state = loadState();
let activeSpeakItem = { jp: "", kana: "", zh: "", vocabKey: "" };
let gamesController = null;
let globeController = null;
let cesiumController = null;
let cesiumActive = false;
let dioramaController = null;
let kanaTravelController = null;
let historyController = null;
let currentStageView = "globe";

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttr(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function showToast(msg) {
  const el = document.getElementById("toastEl");
  if (!el) return;
  el.textContent = msg;
  el.classList.add("show");
  clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(() => el.classList.remove("show"), 2500);
}

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (_) {}
  updateHeaderBadges();
}

function addXp(amount, reason = "") {
  state.xp += amount;
  saveState();
  if (reason) showToast(`+${amount} XP｜${reason}`);
}

function getCurrentSpot() {
  return JAPAN_SPOTS.find(s => s.id === state.selectedSpotId) || JAPAN_SPOTS[0];
}

function updateHeaderBadges() {
  const xpEl = document.getElementById("xpBadge");
  const stampEl = document.getElementById("stampBadge");
  const nbEl = document.getElementById("notebookCount");
  if (xpEl) xpEl.textContent = `✨ ${state.xp} XP`;
  if (stampEl) stampEl.textContent = `印章 ${state.stamps.length}/${JAPAN_SPOTS.length}`;
  if (nbEl) nbEl.textContent = String(new Set([...state.stars, ...state.weak]).size);
}

function openModalById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.add("open");
  document.body.classList.add("modal-open");
}

function closeModalById(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.classList.remove("open");
  if (id === "speakModal") stopRecognitionSession();
  if (id === "listeningModal" && gamesController) gamesController.stopQuizTimer();

  const anyOpen = document.querySelector(".modal-backdrop.open");
  if (!anyOpen) {
    document.body.classList.remove("modal-open");
  }
}

// ============================================================================
// 3D 季節粒子引擎（Three.js + 離線 Canvas 2D 降級保護）
// ============================================================================
let scene3d, camera3d, renderer3d, particlePoints, particleVelocities;
let current3dTheme = "snow";

function init3DScene() {
  const canvas = document.getElementById("bg3d-canvas");
  if (!canvas || typeof window.THREE === "undefined") return;

  try {
    scene3d = new window.THREE.Scene();
    camera3d = new window.THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 1, 1000);
    camera3d.position.z = 260;

    renderer3d = new window.THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer3d.setSize(window.innerWidth, window.innerHeight);
    renderer3d.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    buildParticles(getCurrentSpot().seasonKey || "snow");
    animate3D();

    window.addEventListener("resize", () => {
      if (!renderer3d || !camera3d) return;
      camera3d.aspect = window.innerWidth / window.innerHeight;
      camera3d.updateProjectionMatrix();
      renderer3d.setSize(window.innerWidth, window.innerHeight);
    });
  } catch (_) {
    // WebGL 不可用時靜默降級
  }
}

function buildParticles(theme) {
  if (!scene3d || typeof window.THREE === "undefined") return;
  current3dTheme = theme;
  if (particlePoints) {
    scene3d.remove(particlePoints);
    particlePoints.geometry.dispose();
    particlePoints.material.dispose();
  }

  const count = window.innerWidth < 768 ? 55 : 95;
  const positions = new Float32Array(count * 3);
  particleVelocities = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 520;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 420;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 240;

    if (theme === "bubbles") {
      particleVelocities[i * 3] = (Math.random() - 0.5) * 0.4;
      particleVelocities[i * 3 + 1] = 0.5 + Math.random() * 0.85;
      particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    } else if (theme === "ember") {
      particleVelocities[i * 3] = (Math.random() - 0.5) * 0.45;
      particleVelocities[i * 3 + 1] = 0.35 + Math.random() * 0.65;
      particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.3;
    } else {
      particleVelocities[i * 3] = (Math.random() - 0.5) * 0.5;
      particleVelocities[i * 3 + 1] = -(0.38 + Math.random() * 0.8);
      particleVelocities[i * 3 + 2] = (Math.random() - 0.5) * 0.35;
    }
  }

  const geo = new window.THREE.BufferGeometry();
  geo.setAttribute("position", new window.THREE.BufferAttribute(positions, 3));

  const colorMap = {
    snow: 0x9ec5d8,
    sakura: 0xf29cb3,
    ember: 0xe87a3e,
    bubbles: 0x5ab9c9
  };

  const mat = new window.THREE.PointsMaterial({
    color: colorMap[theme] || 0x9ec5d8,
    size: theme === "sakura" ? 6.5 : 5,
    transparent: true,
    opacity: 0.55
  });

  particlePoints = new window.THREE.Points(geo, mat);
  scene3d.add(particlePoints);
}

function animate3D() {
  requestAnimationFrame(animate3D);
  if (!renderer3d || !scene3d || !camera3d || !particlePoints) return;

  const pos = particlePoints.geometry.attributes.position.array;
  for (let i = 0; i < pos.length; i += 3) {
    pos[i] += particleVelocities[i];
    pos[i + 1] += particleVelocities[i + 1];
    pos[i + 2] += particleVelocities[i + 2];

    if (pos[i + 1] < -220) pos[i + 1] = 220;
    if (pos[i + 1] > 220) pos[i + 1] = -220;
    if (pos[i] < -270) pos[i] = 270;
    if (pos[i] > 270) pos[i] = -270;
  }
  particlePoints.geometry.attributes.position.needsUpdate = true;
  renderer3d.render(scene3d, camera3d);
}

/**
 * 僅在滑鼠裝置啟用視差，避免影響手機觸控捲動流暢度
 */
function initMapParallax() {
  const stage = document.getElementById("mapStage");
  const layer = document.getElementById("mapParallaxLayer");
  if (!stage || !layer) return;

  stage.addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse") return;
    const rect = stage.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    layer.style.transform = `translate3d(${(-nx * 6.5).toFixed(1)}px, ${(-ny * 6.5).toFixed(1)}px, 0)`;
  });

  stage.addEventListener("pointerleave", () => {
    layer.style.transform = "translate3d(0, 0, 0)";
  });
}

// ============================================================================
// 地圖圖釘與地區篩選列渲染
// ============================================================================
const LEFT_LABEL_SPOTS = new Set(["kanazawa", "kyoto", "osaka"]);

function renderRegionFilterBar() {
  const bar = document.getElementById("regionFilterBar");
  if (!bar) return;

  bar.innerHTML = REGION_FILTERS.map(
    r =>
      `<button class="region-chip ${state.regionFilter === r.key ? "active" : ""}" data-region="${escapeAttr(r.key)}">${escapeHtml(r.label)}</button>`
  ).join("");

  bar.querySelectorAll(".region-chip").forEach(chip => {
    chip.addEventListener("click", () => {
      state.regionFilter = chip.dataset.region;
      saveState();
      renderRegionFilterBar();
      renderMapPins();
    });
  });
}

function renderMapPins() {
  const layer = document.getElementById("mapPinsLayer");
  if (!layer) return;
  layer.innerHTML = "";

  const filtered = JAPAN_SPOTS.filter(s => state.regionFilter === "ALL" || s.region === state.regionFilter);

  filtered.forEach(spot => {
    const isActive = spot.id === state.selectedSpotId;
    const hasStamp = state.stamps.includes(spot.id);
    const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
    g.setAttribute("class", "pin-group");
    g.setAttribute("role", "button");
    g.setAttribute("tabindex", "0");
    g.setAttribute("aria-label", `選擇${spot.name}`);
    g.setAttribute("transform", `translate(${spot.pin.x}, ${spot.pin.y})`);

    if (isActive) {
      const pulse = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      pulse.setAttribute("cx", "0");
      pulse.setAttribute("cy", "-12");
      pulse.setAttribute("r", "16");
      pulse.setAttribute("fill", "#D94E34");
      pulse.setAttribute("class", "pin-pulse");
      g.appendChild(pulse);
    }

    const head = document.createElementNS("http://www.w3.org/2000/svg", "g");
    head.setAttribute("class", "pin-head");
    head.setAttribute("filter", "url(#pinShadow)");

    const drop = document.createElementNS("http://www.w3.org/2000/svg", "path");
    drop.setAttribute("d", "M0 0 C-11 -14 -16 -22 -16 -28 A16 16 0 1 1 16 -28 C16 -22 11 -14 0 0 Z");
    drop.setAttribute("fill", isActive ? "#D94E34" : hasStamp ? "#5A7D53" : "#264653");
    drop.setAttribute("stroke", "#FFFDF8");
    drop.setAttribute("stroke-width", "2.2");
    head.appendChild(drop);

    const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle");
    dot.setAttribute("cx", "0");
    dot.setAttribute("cy", "-28");
    dot.setAttribute("r", "5.5");
    dot.setAttribute("fill", "#FFFDF8");
    head.appendChild(dot);
    g.appendChild(head);

    const shortName = spot.name.split("・")[0];
    const pillWidth = shortName.length * 14 + (hasStamp ? 30 : 20);
    const placeLeft = LEFT_LABEL_SPOTS.has(spot.id);
    const rectX = placeLeft ? -(pillWidth + 14) : 15;
    const textX = rectX + 8;

    const labelBg = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    labelBg.setAttribute("x", String(rectX));
    labelBg.setAttribute("y", "-36");
    labelBg.setAttribute("width", String(pillWidth));
    labelBg.setAttribute("height", "21");
    labelBg.setAttribute("rx", "10.5");
    labelBg.setAttribute("fill", isActive ? "#264653" : "#FFFDF8");
    labelBg.setAttribute("stroke", "#264653");
    labelBg.setAttribute("stroke-width", "1.3");
    g.appendChild(labelBg);

    const labelText = document.createElementNS("http://www.w3.org/2000/svg", "text");
    labelText.setAttribute("x", String(textX));
    labelText.setAttribute("y", "-22");
    labelText.setAttribute("font-size", "12");
    labelText.setAttribute("font-weight", "800");
    labelText.setAttribute("fill", isActive ? "#FFFDF8" : "#264653");
    labelText.textContent = (hasStamp ? "💮" : "") + shortName;
    g.appendChild(labelText);

    const selectSpot = () => activateSpotById(spot.id, true);

    g.addEventListener("click", selectSpot);
    g.addEventListener("keydown", e => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        selectSpot();
      }
    });

    layer.appendChild(g);
  });
}

// ============================================================================
// 右側學習工作室渲染
// ============================================================================
function renderStudio() {
  const spot = getCurrentSpot();
  document.getElementById("currentSeasonBadge").textContent = spot.seasonBadge;
  document.getElementById("activeSpotHint").textContent = `目前選擇：${spot.name}`;
  document.getElementById("spotRegionBadge").textContent = spot.region;
  document.getElementById("spotAirportBadge").textContent = `✈️ ${spot.airport}`;
  document.getElementById("spotSpecialtyBadge").textContent = spot.specialty;
  document.getElementById("spotNameTitle").textContent = spot.name;
  document.getElementById("spotDesc").textContent = spot.desc;

  const stampEl = document.getElementById("goshuinBadge");
  const earned = state.stamps.includes(spot.id);
  stampEl.className = "goshuin-stamp" + (earned ? " earned" : "");
  stampEl.textContent = earned ? "💮 御朱印已入手" : "💮 未取得印章";

  document.querySelectorAll(".jlpt-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.level === state.level);
  });

  document.querySelectorAll(".mode-tab").forEach(tab => {
    tab.classList.toggle("active", tab.dataset.mode === state.mode);
  });

  const container = document.getElementById("learningContent");
  const levelData = spot.levels[state.level] || spot.levels.N5;

  if (state.mode === "senses") {
    renderSensesMode(container, spot);
  } else if (state.mode === "vocab") {
    renderVocabMode(container, spot, levelData.vocab || []);
  } else if (state.mode === "grammar") {
    renderGrammarMode(container, levelData.grammar || []);
  } else if (state.mode === "dialogue") {
    renderDialogueMode(container, spot, levelData.dialogue);
  }
}

function renderSensesMode(container, spot) {
  const s = spot.senses;
  const items = [
    { badge: "👁️ 視覺", zh: s.visual.zh, jp: s.visual.jp, canAudio: false },
    { badge: "👂 聽覺", zh: s.auditory.zh, jp: s.auditory.jp, canAudio: true, soundType: s.auditory.soundType },
    { badge: "👃 嗅覺", zh: s.olfactory.zh, jp: s.olfactory.jp, canAudio: false },
    { badge: "👅 味覺", zh: s.gustatory.zh, jp: s.gustatory.jp, canAudio: false },
    { badge: "✋ 觸覺", zh: s.tactile.zh, jp: s.tactile.jp, canAudio: false }
  ];

  container.innerHTML = `<div class="senses-grid">${items
    .map(
      it => `
      <div class="sense-card">
        <div class="sense-top">
          <span class="sense-badge">${it.badge}</span>
          <div style="display:flex; gap:5px;">
            ${
              it.canAudio
                ? `<button class="btn btn-sm btn-indigo sense-fx-btn" data-fx="${escapeAttr(it.soundType)}" data-jp="${escapeAttr(it.jp)}">🔊 音效＋日語</button>`
                : `<button class="btn btn-sm btn-outline sense-jp-btn" data-jp="${escapeAttr(it.jp)}">🔊 日語</button>`
            }
          </div>
        </div>
        <div class="sense-jp">${autoRubyHtml(it.jp)}</div>
        <p class="sense-text">${escapeHtml(it.zh)}</p>
      </div>
    `
    )
    .join("")}</div>`;

  // iOS Safari 需在點擊事件內同步觸發 speakJapanese
  container.querySelectorAll(".sense-fx-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      playAmbientSound(btn.dataset.fx);
      speakJapanese(btn.dataset.jp, null, showToast);
      addXp(5, "體驗聽覺臨場感");
    });
  });

  container.querySelectorAll(".sense-jp-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      speakJapanese(btn.dataset.jp, null, showToast);
    });
  });
}

function renderVocabMode(container, spot, vocabList) {
  if (!vocabList.length) {
    container.innerHTML = "<p>此等級尚無詞彙資料。</p>";
    return;
  }

  container.innerHTML = `<div class="vocab-list">${vocabList
    .map(v => {
      const key = `${spot.id}:${state.level}:${v.word}`;
      const isStarred = state.stars.includes(key);
      const isWeak = state.weak.includes(key);

      return `
        <div class="vocab-card">
          <div class="vocab-head">
            <div>
              <span class="vocab-kanji"><ruby>${escapeHtml(v.word)}<rt>${escapeHtml(v.kana)}</rt></ruby></span>
              <span class="vocab-kana">【${escapeHtml(v.kana)}】</span>
              ${isWeak ? `<span style="margin-left:6px; font-size:0.72rem; background:#FEE4E2; color:#B42318; padding:2px 6px; border-radius:6px; font-weight:700;">待加強</span>` : ""}
            </div>
            <button class="icon-btn-star ${isStarred ? "active" : ""}" data-star-key="${escapeAttr(key)}" title="收藏單字">${isStarred ? "★" : "☆"}</button>
          </div>
          <div class="vocab-meaning">${escapeHtml(v.meaning)}</div>
          <div class="vocab-ex">
            <div class="vocab-ex-jp">${autoRubyHtml(v.exJp)}</div>
            <div style="color:var(--text-muted);">${escapeHtml(v.exZh)}</div>
          </div>
          <div class="vocab-actions">
            <button class="btn btn-sm btn-indigo" data-speak="${escapeAttr(v.kana || v.word)}" data-rate="0.95">🔊 發音</button>
            <button class="btn btn-sm btn-matcha" data-speak="${escapeAttr(v.kana || v.word)}" data-rate="0.7">🐢 慢速</button>
            <button class="btn btn-sm btn-outline" data-speak="${escapeAttr(v.exJp)}" data-rate="0.92">💬 例句</button>
            <button class="btn btn-sm btn-primary" data-mic-jp="${escapeAttr(v.word)}" data-mic-kana="${escapeAttr(v.kana)}" data-mic-zh="${escapeAttr(v.meaning)}" data-mic-key="${escapeAttr(key)}">🎤 跟讀</button>
          </div>
        </div>
      `;
    })
    .join("")}</div>`;

  container.querySelectorAll("[data-speak]").forEach(btn => {
    btn.addEventListener("click", () => {
      speakJapanese(btn.dataset.speak, parseFloat(btn.dataset.rate), showToast);
    });
  });

  container.querySelectorAll("[data-star-key]").forEach(btn => {
    btn.addEventListener("click", () => {
      const k = btn.dataset.starKey;
      if (state.stars.includes(k)) {
        state.stars = state.stars.filter(x => x !== k);
        showToast("已取消收藏");
      } else {
        state.stars.push(k);
        addXp(5, "收藏單字");
      }
      saveState();
      renderStudio();
    });
  });

  container.querySelectorAll("[data-mic-jp]").forEach(btn => {
    btn.addEventListener("click", () => {
      openSpeakingModal({
        jp: btn.dataset.micJp,
        kana: btn.dataset.micKana,
        zh: btn.dataset.micZh,
        vocabKey: btn.dataset.micKey
      });
    });
  });
}

function renderGrammarMode(container, grammarList) {
  if (!grammarList.length) {
    container.innerHTML = "<p>此等級尚無文法資料。</p>";
    return;
  }

  container.innerHTML = grammarList
    .map(
      g => `
      <div class="grammar-card">
        <div class="grammar-pattern">${escapeHtml(g.pattern)}</div>
        <div class="grammar-note">${escapeHtml(g.note)}</div>
        <div class="vocab-ex">
          <div class="vocab-ex-jp">${autoRubyHtml(g.exJp)}</div>
          <div style="color:var(--text-muted);">${escapeHtml(g.exZh)}</div>
        </div>
        <div class="vocab-actions" style="margin-top:8px;">
          <button class="btn btn-sm btn-indigo" data-speak="${escapeAttr(g.exJp)}" data-rate="0.92">🔊 聽例句</button>
          <button class="btn btn-sm btn-matcha" data-speak="${escapeAttr(g.exJp)}" data-rate="0.7">🐢 慢速跟讀</button>
          <button class="btn btn-sm btn-primary" data-mic-jp="${escapeAttr(g.exJp)}" data-mic-kana="${escapeAttr(g.pattern)}" data-mic-zh="${escapeAttr(g.exZh)}" data-mic-key="">🎤 句型跟讀</button>
        </div>
      </div>
    `
    )
    .join("");

  container.querySelectorAll("[data-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakJapanese(btn.dataset.speak, parseFloat(btn.dataset.rate), showToast));
  });

  container.querySelectorAll("[data-mic-jp]").forEach(btn => {
    btn.addEventListener("click", () => {
      openSpeakingModal({
        jp: btn.dataset.micJp,
        kana: btn.dataset.micKana,
        zh: btn.dataset.micZh,
        vocabKey: ""
      });
    });
  });
}

function renderDialogueMode(container, spot, dialogue) {
  if (!dialogue) {
    container.innerHTML = "<p>此等級尚無會話資料。</p>";
    return;
  }

  container.innerHTML = `
    <div class="dialogue-box">
      <div class="npc-bubble">
        <div class="npc-speaker">🗣️ ${escapeHtml(dialogue.speaker)}（${escapeHtml(spot.name)}・${escapeHtml(state.level)}）</div>
        <div class="npc-jp">${autoRubyHtml(dialogue.jp)}</div>
        <div class="npc-zh">${escapeHtml(dialogue.zh)}</div>
        <div style="display:flex; gap:6px; margin-top:8px;">
          <button class="btn btn-sm btn-indigo" id="btnPlayNpc">🔊 聽對方台詞</button>
          <button class="btn btn-sm btn-matcha" id="btnPlayNpcSlow">🐢 慢速</button>
        </div>
      </div>

      <div style="font-size:0.8rem; font-weight:700; color:var(--indigo-ink); margin-bottom:6px;">選擇您的日語回應：</div>
      <div class="choice-list">
        ${dialogue.choices
          .map(
            (c, idx) => `
          <div class="choice-item">
            <button class="choice-select-btn" data-cidx="${idx}">
              <span class="choice-jp">${autoRubyHtml(c.jp)}</span>
              <span class="choice-zh">${escapeHtml(c.zh)}</span>
            </button>
            <button class="btn btn-sm btn-outline" data-speak="${escapeAttr(c.jp)}" data-rate="0.92" aria-label="朗讀選項">🔊</button>
            <button class="btn btn-sm btn-primary" data-mic-jp="${escapeAttr(c.jp)}" data-mic-kana="" data-mic-zh="${escapeAttr(c.zh)}" data-mic-key="" aria-label="跟讀選項">🎤</button>
          </div>
        `
          )
          .join("")}
      </div>

      <div class="feedback-banner" id="dialogueFeedback"></div>
    </div>
  `;

  document.getElementById("btnPlayNpc").addEventListener("click", () => speakJapanese(dialogue.jp, 0.92, showToast));
  document.getElementById("btnPlayNpcSlow").addEventListener("click", () => speakSlow(dialogue.jp, showToast));

  container.querySelectorAll("[data-speak]").forEach(btn => {
    btn.addEventListener("click", () => speakJapanese(btn.dataset.speak, parseFloat(btn.dataset.rate), showToast));
  });

  container.querySelectorAll("[data-mic-jp]").forEach(btn => {
    btn.addEventListener("click", () => {
      openSpeakingModal({
        jp: btn.dataset.micJp,
        kana: btn.dataset.micKana,
        zh: btn.dataset.micZh,
        vocabKey: ""
      });
    });
  });

  container.querySelectorAll(".choice-select-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      const c = dialogue.choices[parseInt(btn.dataset.cidx, 10)];
      const fb = document.getElementById("dialogueFeedback");
      speakJapanese(c.jp, 0.92, showToast);
      fb.className = "feedback-banner show " + (c.ok ? "good" : "try");
      if (c.ok) {
        playFeedbackTone("ok");
        fb.innerHTML = `<strong>✅ 自然的日語回應！</strong><br/>對方回覆：「${escapeHtml(c.reply)}」`;
        addXp(15, "完成情境會話回應");
        historyController?.recordEvent({
          icon: "💬",
          category: "情境會話",
          detail: `完成「${spot.name.split("・")[0]}・${state.level}」會話`,
          xp: 15,
          statKey: "dialogueSolved"
        });
        if (!state.stamps.includes(spot.id)) {
          state.stamps.push(spot.id);
          saveState();
          renderMapPins();
          renderStudio();
          showToast(`💮 獲得「${spot.name.split("・")[0]}」御朱印！`);
        }
      } else {
        playFeedbackTone("err");
        fb.innerHTML = `<strong>💡 再試試看！</strong><br/>${escapeHtml(c.reply)}`;
      }
    });
  });
}

// ============================================================================
// 開口跟讀評分視窗
// ============================================================================
function getSpeakDemoText(item) {
  if (item.speakText) return item.speakText;
  if (item.vocabKey && item.kana) return item.kana;
  return item.jp;
}

function openSpeakingModal(item) {
  activeSpeakItem = item;
  document.getElementById("speakTargetJp").textContent = item.jp;
  document.getElementById("speakTargetKana").textContent = item.kana ? `【${item.kana}】` : "";
  document.getElementById("speakTargetZh").textContent = item.zh;
  document.getElementById("speakResultBox").style.display = "none";
  document.getElementById("micStatusText").textContent = "點擊麥克風開始開口說日語（ja-JP）";
  openModalById("speakModal");
  speakJapanese(getSpeakDemoText(item), 0.88, showToast);
}

function handleStartMic() {
  const statusEl = document.getElementById("micStatusText");
  const micBtn = document.getElementById("btnMicRecord");

  startRecognitionSession({
    onUnsupported: () => {
      statusEl.textContent = "此瀏覽器未開放即時麥克風辨識，已切換為「聽音跟讀自我檢核」";
      const resBox = document.getElementById("speakResultBox");
      resBox.style.display = "block";
      document.getElementById("speakScoreBadge").textContent = "練習模式";
      document.getElementById("speakRecognizedText").textContent = "請先播放示範音檔並大聲跟讀";
      document.getElementById("speakDiffView").innerHTML = `<span class="diff-char-ok">${escapeHtml(activeSpeakItem.jp)}</span>`;
      document.getElementById("speakFeedbackNote").textContent = "完成跟讀後已為您紀錄練習進度！";
      addXp(8, "完成跟讀練習");
    },
    onStart: () => {
      micBtn.classList.add("listening");
      statusEl.textContent = "聆聽中（ja-JP）… 請清楚說出日語";
    },
    onResult: spokenText => {
      const { score, html } = computeCharSimilarity(activeSpeakItem.jp, spokenText, activeSpeakItem.kana);
      const resBox = document.getElementById("speakResultBox");
      resBox.style.display = "block";
      document.getElementById("speakScoreBadge").textContent = `${score}%`;
      document.getElementById("speakRecognizedText").textContent = spokenText || "（空白）";
      document.getElementById("speakDiffView").innerHTML = html;

      const noteEl = document.getElementById("speakFeedbackNote");
      if (score >= 85) {
        playFeedbackTone("ok");
        noteEl.style.color = "#236B28";
        noteEl.textContent = "🎉 發音非常清晰精準！已獲得 +10 XP";
        if (activeSpeakItem.vocabKey && state.weak.includes(activeSpeakItem.vocabKey)) {
          state.weak = state.weak.filter(k => k !== activeSpeakItem.vocabKey);
          saveState();
          renderStudio();
        }
        addXp(10, "日語跟讀達標");
        historyController?.recordEvent({
          icon: "🎤",
          category: "開口跟讀",
          detail: `跟讀「${activeSpeakItem.jp.slice(0, 14)}」得分 ${score}%`,
          xp: 10,
          statKey: "speakPracticed"
        });
      } else {
        playFeedbackTone("err");
        noteEl.style.color = "#B42318";
        noteEl.textContent = "💪 差一點就達標了！建議點「🐢 慢速跟讀」再試一次，此詞彙已加入待加強複習。";
        if (activeSpeakItem.vocabKey && !state.weak.includes(activeSpeakItem.vocabKey)) {
          state.weak.push(activeSpeakItem.vocabKey);
          saveState();
          renderStudio();
        }
      }
    },
    onError: errCode => {
      micBtn.classList.remove("listening");
      statusEl.textContent = `辨識提示（${errCode}）：可先聽慢速示範後再試一次`;
    },
    onEnd: () => {
      micBtn.classList.remove("listening");
    }
  });
}

// ============================================================================
// 事件綁定與 PWA Service Worker 註冊
// ============================================================================
function activateSpotById(spotId, syncGlobe = true) {
  const spot = JAPAN_SPOTS.find(s => s.id === spotId);
  if (!spot) return;
  state.selectedSpotId = spot.id;
  saveState();
  renderMapPins();
  renderStudio();
  if (syncGlobe && globeController) {
    globeController.focusSpot(spot.id);
  }
  if (cesiumActive && cesiumController) {
    cesiumController.flyToSpot(spot.id);
  }
  if (dioramaController) {
    dioramaController.refreshSpot();
  }
  if (current3dTheme !== spot.seasonKey) {
    buildParticles(spot.seasonKey);
  }
  playAmbientSound(spot.senses.auditory.soundType || "wind_snow");
  showToast(`已切換至「${spot.name}」`);
}

function setStageView(view) {
  currentStageView = view;
  const globeStage = document.getElementById("globeStage");
  const dioramaStage = document.getElementById("dioramaStage");
  const mapStage = document.getElementById("mapStage");
  document.querySelectorAll("#stageViewSwitcher .stage-switch-btn").forEach(btn => {
    btn.classList.toggle("active", btn.dataset.stage === view);
  });
  if (globeStage) globeStage.style.display = view === "globe" ? "block" : "none";
  if (dioramaStage) dioramaStage.style.display = view === "diorama" ? "block" : "none";
  if (mapStage) mapStage.style.display = view === "map" ? "block" : "none";
  if (globeController) {
    globeController.setVisible(view === "globe" && !cesiumActive);
  }
  if (dioramaController) {
    dioramaController.setVisible(view === "diorama");
  }
}

function bindCoreEvents() {
  document.querySelectorAll("#stageViewSwitcher .stage-switch-btn").forEach(btn => {
    btn.addEventListener("click", () => setStageView(btn.dataset.stage));
  });

  document.getElementById("btnGlobeFocusJapan")?.addEventListener("click", () => {
    globeController?.resetToJapan();
    showToast("🌍 已撥動地球儀，感受慣性自轉與晝夜掃過！");
  });

  document.getElementById("btnGlobeZoomIn")?.addEventListener("click", () => {
    globeController?.zoomIn();
  });

  document.getElementById("btnGlobeZoomOut")?.addEventListener("click", () => {
    globeController?.zoomOut();
  });

  document.getElementById("btnGlobeZoomJapan")?.addEventListener("click", () => {
    globeController?.focusJapanClose();
    document.getElementById("btnGlobeAutoRotate")?.classList.remove("active");
    showToast("🇯🇵 已貼近日本列島，可用雙指或滾輪自由縮放細節！");
  });

  document.getElementById("btnGlobeSpaceMode")?.addEventListener("click", e => {
    const on = globeController?.toggleSpaceMode();
    e.currentTarget.classList.toggle("active", Boolean(on));
  });

  document.getElementById("btnGlobeAutoRotate")?.addEventListener("click", e => {
    const on = globeController?.toggleAutoRotate();
    e.currentTarget.classList.toggle("active", Boolean(on));
  });

  document.getElementById("btnGlobeCinemaFx")?.addEventListener("click", e => {
    const on = globeController?.toggleCinemaFx();
    e.currentTarget.classList.toggle("active", Boolean(on));
  });

  document.getElementById("btnDioramaReset")?.addEventListener("click", () => {
    dioramaController?.resetPanorama();
  });

  document.getElementById("btnDioramaMotion")?.addEventListener("click", e => {
    const running = dioramaController?.toggleMotion();
    e.currentTarget.classList.toggle("active", Boolean(running));
    e.currentTarget.textContent = running ? "🚅 運轉中" : "⏸️ 已暫停";
  });

  document.getElementById("btnDioramaNight")?.addEventListener("click", e => {
    const isNight = dioramaController?.toggleNightMode();
    e.currentTarget.classList.toggle("active", Boolean(isNight));
    e.currentTarget.textContent = isNight ? "☀️ 日間光線" : "🌙 夜景燈光";
  });

  document.getElementById("btnGlobeCesium")?.addEventListener("click", async e => {
    const btn = e.currentTarget;
    const cesiumContainer = document.getElementById("cesiumContainer");
    const globeCanvas = document.getElementById("globeCanvas");
    const labelsLayer = document.getElementById("globeLabelsLayer");

    if (!cesiumActive) {
      btn.disabled = true;
      btn.textContent = "載入衛星中…";
      if (cesiumContainer) cesiumContainer.style.display = "block";
      const ok = await cesiumController?.ensureInit();
      btn.disabled = false;
      if (ok) {
        cesiumActive = true;
        btn.classList.add("active");
        btn.textContent = "返回黃銅地球儀";
        if (globeCanvas) globeCanvas.style.visibility = "hidden";
        if (labelsLayer) labelsLayer.style.display = "none";
        globeController?.setVisible(false);
        cesiumController?.resize();
      } else {
        if (cesiumContainer) cesiumContainer.style.display = "none";
        btn.textContent = "Cesium 衛星";
      }
    } else {
      cesiumActive = false;
      btn.classList.remove("active");
      btn.textContent = "Cesium 衛星";
      if (cesiumContainer) cesiumContainer.style.display = "none";
      if (globeCanvas) globeCanvas.style.visibility = "visible";
      if (labelsLayer) labelsLayer.style.display = "block";
      globeController?.setVisible(true);
    }
  });
  document.querySelectorAll("#jlptTabs .jlpt-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      state.level = btn.dataset.level;
      saveState();
      renderStudio();
    });
  });

  document.querySelectorAll("#modeTabs .mode-tab").forEach(tab => {
    tab.addEventListener("click", () => {
      state.mode = tab.dataset.mode;
      saveState();
      renderStudio();
    });
  });

  document.getElementById("btnClaimStamp").addEventListener("click", () => {
    const spot = getCurrentSpot();
    if (!state.stamps.includes(spot.id)) {
      state.stamps.push(spot.id);
      playFeedbackTone("ok");
      addXp(20, `取得「${spot.name.split("・")[0]}」御朱印`);
      renderMapPins();
      renderStudio();
    } else {
      showToast("此地區御朱印已入手！");
    }
  });

  // Voice Settings Modal
  const voicePresetSelect = document.getElementById("voicePresetSelect");
  const voiceSelect = document.getElementById("voiceSelect");
  const voiceCountLabel = document.getElementById("voiceCountLabel");
  const voiceHintEl = document.getElementById("voiceCalibrationHint");

  const syncVoiceModalControls = () => {
    if (voicePresetSelect) voicePresetSelect.value = state.voice.preset || "female_guide";
    document.getElementById("rateSlider").value = state.voice.rate;
    document.getElementById("pitchSlider").value = state.voice.pitch;
    document.getElementById("rateValueLabel").textContent = `${Number(state.voice.rate).toFixed(2)}x`;
    document.getElementById("pitchValueLabel").textContent = Number(state.voice.pitch).toFixed(2);
    refreshJapaneseVoices(voiceSelect, voiceCountLabel, voiceHintEl);
  };

  document.getElementById("btnOpenVoice").addEventListener("click", () => {
    syncVoiceModalControls();
    openModalById("voiceModal");
  });

  voicePresetSelect.addEventListener("change", e => {
    const presetKey = e.target.value;
    state.voice.preset = presetKey;
    if (presetKey !== "custom") {
      const resolved = resolveVoiceForPreset(presetKey);
      if (resolved) {
        state.voice.voiceURI = resolved.voiceURI;
        state.voice.voiceName = resolved.voiceName;
        state.voice.rate = resolved.rate;
        state.voice.pitch = resolved.pitch;
      }
    }
    saveState();
    syncVoiceModalControls();
    speakJapanese("こんにちは、和風旅学へようこそ！", null, showToast);
  });

  voiceSelect.addEventListener("change", e => {
    state.voice.preset = "custom";
    state.voice.voiceURI = e.target.value;
    state.voice.voiceName = e.target.selectedOptions?.[0]?.textContent?.split("｜")[0] || e.target.value;
    if (voicePresetSelect) voicePresetSelect.value = "custom";
    saveState();
  });

  document.getElementById("rateSlider").addEventListener("input", e => {
    state.voice.preset = "custom";
    state.voice.rate = parseFloat(e.target.value);
    if (voicePresetSelect) voicePresetSelect.value = "custom";
    document.getElementById("rateValueLabel").textContent = `${state.voice.rate.toFixed(2)}x`;
    saveState();
  });

  document.getElementById("pitchSlider").addEventListener("input", e => {
    state.voice.preset = "custom";
    state.voice.pitch = parseFloat(e.target.value);
    if (voicePresetSelect) voicePresetSelect.value = "custom";
    document.getElementById("pitchValueLabel").textContent = state.voice.pitch.toFixed(2);
    saveState();
  });

  document.getElementById("btnTestVoice").addEventListener("click", () => {
    speakJapanese("こんにちは、旅を始めましょう！", null, showToast);
  });

  document.getElementById("btnResetVoice").addEventListener("click", () => {
    const resolved = resolveVoiceForPreset("female_guide");
    state.voice = {
      preset: "female_guide",
      voiceURI: resolved?.voiceURI || "",
      voiceName: resolved?.voiceName || "",
      rate: resolved?.rate ?? 0.94,
      pitch: resolved?.pitch ?? 1.08
    };
    saveState();
    syncVoiceModalControls();
    showToast("已重設為預設女聲導覽設定");
  });

  // Speaking Modal buttons
  document.getElementById("btnSpeakDemoNormal").addEventListener("click", () => speakJapanese(getSpeakDemoText(activeSpeakItem), 0.92, showToast));
  document.getElementById("btnSpeakDemoSlow").addEventListener("click", () => speakSlow(getSpeakDemoText(activeSpeakItem), showToast));
  document.getElementById("btnMicRecord").addEventListener("click", handleStartMic);

  // Close Modals
  document.querySelectorAll("[data-close]").forEach(btn => {
    btn.addEventListener("click", () => closeModalById(btn.dataset.close));
  });

  document.querySelectorAll(".modal-backdrop").forEach(backdrop => {
    backdrop.addEventListener("click", e => {
      if (e.target === backdrop) closeModalById(backdrop.id);
    });
  });

  // PWA Install Prompt + iOS/Android App Download Modal + Mobile Bottom Dock
  let deferredPrompt = null;
  const isStandalone =
    window.matchMedia?.("(display-mode: standalone)")?.matches ||
    window.navigator.standalone === true;
  const isIos = /iphone|ipad|ipod/i.test(window.navigator.userAgent || "");

  const btnOpenInstallApp = document.getElementById("btnOpenInstallApp");
  const installNativeBox = document.getElementById("installNativeBox");
  const pwaStatusText = document.getElementById("pwaStatusText");

  if (isStandalone && btnOpenInstallApp) {
    btnOpenInstallApp.style.display = "none";
  }

  const triggerNativeInstall = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const res = await deferredPrompt.userChoice;
    deferredPrompt = null;
    document.getElementById("pwaBanner")?.classList.remove("show");
    if (installNativeBox) installNativeBox.style.display = "none";
    if (res?.outcome === "accepted") {
      closeModalById("installAppModal");
      showToast("🎉 正在安裝「和風旅學」到您的手機桌面！");
    }
  };

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredPrompt = e;
    document.getElementById("pwaBanner")?.classList.add("show");
    if (installNativeBox) installNativeBox.style.display = "block";
    if (pwaStatusText) pwaStatusText.textContent = "✅ 您的裝置支援一鍵直接安裝！";
  });

  window.addEventListener("appinstalled", () => {
    document.getElementById("pwaBanner")?.classList.remove("show");
    if (btnOpenInstallApp) btnOpenInstallApp.style.display = "none";
    showToast("🎉 「和風旅學」App 已安裝完成！");
  });

  document.getElementById("btnInstallPwa")?.addEventListener("click", triggerNativeInstall);
  document.getElementById("btnModalInstallNow")?.addEventListener("click", triggerNativeInstall);

  document.getElementById("btnOpenInstallApp")?.addEventListener("click", () => {
    if (installNativeBox) installNativeBox.style.display = deferredPrompt ? "block" : "none";
    const iosBox = document.getElementById("installIosBox");
    const androidBox = document.getElementById("installAndroidBox");
    if (iosBox && androidBox) {
      iosBox.style.borderColor = isIos ? "var(--torii-red)" : "var(--washi-border)";
      androidBox.style.borderColor = !isIos ? "var(--torii-red)" : "var(--washi-border)";
    }
    if (pwaStatusText) {
      pwaStatusText.textContent = isStandalone
        ? "✅ 您目前正以獨立 App 模式使用中"
        : deferredPrompt
          ? "✅ 偵測到支援一鍵直接安裝到手機主畫面！"
          : isIos
            ? "🍎 請依下方 Safari 三步驟加入 iPhone 主畫面"
            : "🤖 請點擊瀏覽器右上角選單選擇「安裝應用程式」";
    }
    openModalById("installAppModal");
  });

  document.getElementById("btnDismissPwa")?.addEventListener("click", () => {
    document.getElementById("pwaBanner")?.classList.remove("show");
  });

  // 手機原生底部導覽列連動
  document.getElementById("dockExplore")?.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  document.getElementById("dockKana")?.addEventListener("click", () => {
    document.getElementById("btnOpenKana")?.click();
  });
  document.getElementById("dockDaily")?.addEventListener("click", () => {
    document.getElementById("btnOpenDaily")?.click();
  });
  document.getElementById("dockQuiz")?.addEventListener("click", () => {
    document.getElementById("btnOpenListening")?.click();
  });
  document.getElementById("dockHistory")?.addEventListener("click", () => {
    document.getElementById("btnOpenHistory")?.click();
  });

  // 支援 PWA App 圖示長按捷徑（#kana / #daily / #quiz）
  const hash = window.location.hash;
  if (hash === "#kana") setTimeout(() => document.getElementById("btnOpenKana")?.click(), 250);
  if (hash === "#daily") setTimeout(() => document.getElementById("btnOpenDaily")?.click(), 250);
  if (hash === "#quiz") setTimeout(() => document.getElementById("btnOpenListening")?.click(), 250);
}

function registerServiceWorker() {
  if ("serviceWorker" in navigator && window.location.protocol.startsWith("http")) {
    navigator.serviceWorker
      .register("./sw.js", { scope: "./" })
      .catch(() => {});
  }
}

// Boot App
document.addEventListener("DOMContentLoaded", () => {
  configureSpeechEngine(() => state.voice);
  unlockAudioOnFirstGesture();
  initVoiceListeners(
    document.getElementById("voiceSelect"),
    document.getElementById("voiceCountLabel"),
    document.getElementById("voiceCalibrationHint")
  );

  historyController = createLearningHistoryController({
    getState: () => state,
    saveState,
    openModalById,
    showToast,
    totalSpotsCount: JAPAN_SPOTS.length,
    resetAllProgress: () => {
      const preservedVoice = { ...state.voice };
      state = cloneDefaultState();
      state.voice = preservedVoice;
      try {
        localStorage.removeItem(LEGACY_STORAGE_KEY);
      } catch (_) {}
      saveState();
      renderRegionFilterBar();
      renderMapPins();
      renderStudio();
      globeController?.focusSpot(state.selectedSpotId);
    }
  });
  historyController.ensureHistory();

  gamesController = createGamesAndReviewController({
    getState: () => state,
    saveState,
    addXp,
    showToast,
    openSpeakingModal,
    closeModalById,
    recordLearningEvent: evt => historyController?.recordEvent(evt),
    onNotebookChanged: () => {
      renderMapPins();
      renderStudio();
    }
  });

  kanaTravelController = createKanaAndTravelController({
    addXp,
    showToast,
    openSpeakingModal,
    openModalById,
    closeModalById,
    recordLearningEvent: evt => historyController?.recordEvent(evt)
  });

  updateHeaderBadges();
  renderRegionFilterBar();
  renderMapPins();
  renderStudio();
  initMapParallax();
  init3DScene();

  globeController = createInteractiveGlobe({
    containerEl: document.getElementById("globeStage"),
    canvasEl: document.getElementById("globeCanvas"),
    labelsLayerEl: document.getElementById("globeLabelsLayer"),
    clockBadgeEl: document.getElementById("globeClockBadge"),
    spots: JAPAN_SPOTS,
    getSelectedSpotId: () => state.selectedSpotId,
    getStamps: () => state.stamps,
    onSelectSpot: spotId => activateSpotById(spotId, false)
  });

  cesiumController = createCesiumGlobeController({
    containerEl: document.getElementById("cesiumContainer"),
    spots: JAPAN_SPOTS,
    getSelectedSpotId: () => state.selectedSpotId,
    onSelectSpot: spotId => activateSpotById(spotId, false),
    showToast
  });

  dioramaController = createJapaneseDiorama({
    containerEl: document.getElementById("dioramaStage"),
    canvasEl: document.getElementById("dioramaCanvas"),
    hudBoxEl: document.getElementById("dioramaHudBox"),
    telemetryEl: document.getElementById("dioramaTelemetry"),
    getCurrentSpot,
    addXp,
    showToast
  });

  if (!globeController) {
    setStageView("map");
  } else {
    globeController.focusSpot(state.selectedSpotId);
  }

  bindCoreEvents();
  gamesController.bindGameAndReviewEvents();
  kanaTravelController.bindEvents();
  historyController.bindEvents();
  registerServiceWorker();
});
