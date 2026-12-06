// ============================================================================
// 和風旅學｜js/kana-travel.js
// 管理：1. 五十音平假名／片假名互動發音表、聽音／平片轉換測驗、觸控手寫臨摹畫布
//      2. 6 大日本旅遊實戰對話（正常／慢速發音＋開口跟讀評分）
// ============================================================================

import { KANA_ROWS, FLAT_KANA_LIST, TRAVEL_SCENARIOS } from "../data/kana-travel.js";
import { speakJapanese, speakSlow, playFeedbackTone } from "./speech-engine.js";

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

function shuffle(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createKanaAndTravelController({
  addXp,
  showToast,
  openSpeakingModal,
  openModalById,
  closeModalById
}) {
  // --------------------------------------------------------------------------
  // 1. 五十音（平假名・片假名）練習模組
  // --------------------------------------------------------------------------
  let kanaTab = "chart"; // "chart" | "quiz" | "write"
  let kanaScriptMode = "both"; // "hira" | "kata" | "both"
  let kanaQuizMode = "listen_hira"; // "listen_hira" | "listen_kata" | "hira_to_kata" | "kana_to_romaji"
  let kanaQuizCurrent = null;
  let kanaQuizCombo = 0;
  let kanaWriteIndex = 0;
  let kanaWriteScript = "hira"; // "hira" | "kata"

  function renderKanaModalBody() {
    document.querySelectorAll("#kanaModeTabs .mode-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.kanatab === kanaTab);
    });

    const chartView = document.getElementById("kanaChartView");
    const quizView = document.getElementById("kanaQuizView");
    const writeView = document.getElementById("kanaWriteView");

    chartView.style.display = kanaTab === "chart" ? "block" : "none";
    quizView.style.display = kanaTab === "quiz" ? "block" : "none";
    writeView.style.display = kanaTab === "write" ? "block" : "none";

    if (kanaTab === "chart") renderKanaChart();
    if (kanaTab === "quiz") nextKanaQuizQuestion();
    if (kanaTab === "write") renderKanaWritePad();
  }

  function renderKanaChart() {
    document.querySelectorAll("#kanaScriptFilter .region-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.script === kanaScriptMode);
    });

    const gridEl = document.getElementById("kanaChartGrid");
    gridEl.innerHTML = KANA_ROWS.map(row => {
      const cells = row.items
        .map(item => {
          if (!item) return `<div class="kana-cell empty" aria-hidden="true"></div>`;
          const primary = kanaScriptMode === "kata" ? item.kata : item.hira;
          const secondary = kanaScriptMode === "both" ? item.kata : "";
          return `
            <button type="button" class="kana-cell" data-kana-speak="${escapeAttr(item.hira)}" data-kana-word="${escapeAttr(item.word)}" data-kana-zh="${escapeAttr(item.zh)}" data-kana-romaji="${escapeAttr(item.romaji)}" data-kana-hira="${escapeAttr(item.hira)}" data-kana-kata="${escapeAttr(item.kata)}">
              <span class="kana-main">${escapeHtml(primary)}${secondary ? `<small class="kana-pair">${escapeHtml(secondary)}</small>` : ""}</span>
              <span class="kana-romaji">${escapeHtml(item.romaji)}</span>
            </button>
          `;
        })
        .join("");

      return `
        <div class="kana-row">
          <div class="kana-row-label">${escapeHtml(row.row)}</div>
          <div class="kana-row-cells">${cells}</div>
        </div>
      `;
    }).join("");

    gridEl.querySelectorAll(".kana-cell[data-kana-speak]").forEach(btn => {
      btn.addEventListener("click", () => {
        const hira = btn.dataset.kanaHira;
        const kata = btn.dataset.kanaKata;
        const romaji = btn.dataset.kanaRomaji;
        const word = btn.dataset.kanaWord;
        const zh = btn.dataset.kanaZh;

        speakJapanese(hira, 0.85, showToast);
        const detail = document.getElementById("kanaSelectedDetail");
        detail.innerHTML = `
          <div>
            <strong style="font-family:'Shippori Mincho',serif; font-size:1.15rem; color:var(--indigo-ink);">${escapeHtml(hira)} ／ ${escapeHtml(kata)}</strong>
            <span style="color:var(--torii-red); font-weight:800; margin-left:6px;">(${escapeHtml(romaji)})</span>
            <span style="font-size:0.84rem; color:var(--text-muted); margin-left:8px;">例字：${escapeHtml(word)} — ${escapeHtml(zh)}</span>
          </div>
          <button type="button" class="btn btn-sm btn-matcha" id="btnSpeakKanaWord">🔊 讀例字</button>
        `;
        document.getElementById("btnSpeakKanaWord")?.addEventListener("click", () => {
          speakJapanese(word.split("（")[0], 0.88, showToast);
        });
      });
    });
  }

  function nextKanaQuizQuestion() {
    const modeSelect = document.getElementById("kanaQuizModeSelect");
    kanaQuizMode = modeSelect ? modeSelect.value : "listen_hira";

    const correct = FLAT_KANA_LIST[Math.floor(Math.random() * FLAT_KANA_LIST.length)];
    const distractors = shuffle(FLAT_KANA_LIST.filter(k => k.romaji !== correct.romaji)).slice(0, 3);
    const options = shuffle([correct, ...distractors]);
    kanaQuizCurrent = { correct, options };

    const promptEl = document.getElementById("kanaQuizPrompt");
    const subEl = document.getElementById("kanaQuizSub");
    const fbEl = document.getElementById("kanaQuizFeedback");
    fbEl.style.display = "none";
    document.getElementById("kanaQuizCombo").textContent = `🔥 ${kanaQuizCombo} Combo`;

    if (kanaQuizMode === "listen_hira") {
      promptEl.textContent = "🔊 聽發音選平假名";
      subEl.textContent = "點擊下方播放鍵可重聽發音";
      speakJapanese(correct.hira, 0.85);
    } else if (kanaQuizMode === "listen_kata") {
      promptEl.textContent = "🔊 聽發音選片假名";
      subEl.textContent = "點擊下方播放鍵可重聽發音";
      speakJapanese(correct.kata, 0.85);
    } else if (kanaQuizMode === "hira_to_kata") {
      promptEl.textContent = correct.hira;
      subEl.textContent = `選出「${correct.hira}（${correct.romaji}）」對應的片假名`;
      speakJapanese(correct.hira, 0.85);
    } else {
      promptEl.textContent = `${correct.hira} ／ ${correct.kata}`;
      subEl.textContent = "選出正確的羅馬拼音讀音";
    }

    const optsEl = document.getElementById("kanaQuizOptions");
    optsEl.innerHTML = options
      .map((opt, idx) => {
        let label = opt.hira;
        if (kanaQuizMode === "listen_kata" || kanaQuizMode === "hira_to_kata") label = opt.kata;
        if (kanaQuizMode === "kana_to_romaji") label = opt.romaji;
        return `<button type="button" class="kana-quiz-opt" data-kidx="${idx}">${escapeHtml(label)}</button>`;
      })
      .join("");

    optsEl.querySelectorAll(".kana-quiz-opt").forEach(btn => {
      btn.addEventListener("click", () => {
        const chosen = options[parseInt(btn.dataset.kidx, 10)];
        const isRight = chosen.romaji === correct.romaji;
        optsEl.querySelectorAll(".kana-quiz-opt").forEach((b, i) => {
          b.disabled = true;
          if (options[i].romaji === correct.romaji) b.classList.add("correct");
        });
        fbEl.style.display = "block";
        if (isRight) {
          kanaQuizCombo++;
          playFeedbackTone("ok");
          fbEl.style.background = "var(--matcha-light)";
          fbEl.style.color = "#1F471A";
          fbEl.innerHTML = `<strong>✅ 正解！</strong> ${escapeHtml(correct.hira)} ／ ${escapeHtml(correct.kata)}（${escapeHtml(correct.romaji)}）— ${escapeHtml(correct.word)}（+5 XP）`;
          addXp(5, "五十音辨識正確");
        } else {
          kanaQuizCombo = 0;
          btn.classList.add("wrong");
          playFeedbackTone("err");
          fbEl.style.background = "#FFF0EC";
          fbEl.style.color = "#8E2412";
          fbEl.innerHTML = `<strong>❌ 正確答案：</strong> ${escapeHtml(correct.hira)} ／ ${escapeHtml(correct.kata)}（${escapeHtml(correct.romaji)}）`;
        }
        document.getElementById("kanaQuizCombo").textContent = `🔥 ${kanaQuizCombo} Combo`;
        speakJapanese(correct.hira, 0.85);
      });
    });
  }

  // 觸控手寫臨摹畫布
  let writeCanvasBound = false;
  let isDrawing = false;

  function renderKanaWritePad() {
    const item = FLAT_KANA_LIST[kanaWriteIndex % FLAT_KANA_LIST.length];
    const glyph = kanaWriteScript === "kata" ? item.kata : item.hira;

    document.getElementById("kanaWriteGhost").textContent = glyph;
    document.getElementById("kanaWriteInfo").textContent =
      `${item.hira} ／ ${item.kata}（${item.romaji}）｜例字：${item.word} ${item.zh}`;
    document.getElementById("btnToggleWriteScript").textContent =
      kanaWriteScript === "hira" ? "切換為片假名" : "切換為平假名";

    clearWriteCanvas();

    if (!writeCanvasBound) {
      const canvas = document.getElementById("kanaWriteCanvas");
      const ctx = canvas.getContext("2d");

      const getPos = e => {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        const scaleY = canvas.height / rect.height;
        return {
          x: (e.clientX - rect.left) * scaleX,
          y: (e.clientY - rect.top) * scaleY
        };
      };

      canvas.addEventListener("pointerdown", e => {
        e.preventDefault();
        isDrawing = true;
        canvas.setPointerCapture?.(e.pointerId);
        const { x, y } = getPos(e);
        ctx.strokeStyle = "#1F3B47";
        ctx.lineWidth = 10;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
        ctx.beginPath();
        ctx.moveTo(x, y);
      });

      canvas.addEventListener("pointermove", e => {
        if (!isDrawing) return;
        e.preventDefault();
        const { x, y } = getPos(e);
        ctx.lineTo(x, y);
        ctx.stroke();
      });

      const endDraw = () => {
        isDrawing = false;
      };
      canvas.addEventListener("pointerup", endDraw);
      canvas.addEventListener("pointercancel", endDraw);
      writeCanvasBound = true;
    }
  }

  function clearWriteCanvas() {
    const canvas = document.getElementById("kanaWriteCanvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  // --------------------------------------------------------------------------
  // 2. 實用日本旅遊對話模組（6 大情境）
  // --------------------------------------------------------------------------
  let activeTravelId = TRAVEL_SCENARIOS[0].id;

  function renderTravelModal() {
    const tabsEl = document.getElementById("travelScenarioTabs");
    tabsEl.innerHTML = TRAVEL_SCENARIOS.map(
      sc => `
        <button type="button" class="region-chip ${sc.id === activeTravelId ? "active" : ""}" data-travel-id="${escapeAttr(sc.id)}">
          ${sc.icon} ${escapeHtml(sc.title)}
        </button>
      `
    ).join("");

    tabsEl.querySelectorAll("[data-travel-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        activeTravelId = btn.dataset.travelId;
        renderTravelModal();
      });
    });

    const scenario = TRAVEL_SCENARIOS.find(s => s.id === activeTravelId) || TRAVEL_SCENARIOS[0];
    document.getElementById("travelScenarioSubtitle").textContent = `${scenario.icon} ${scenario.title} — ${scenario.subtitle}`;

    const listEl = document.getElementById("travelPhraseList");
    listEl.innerHTML = scenario.phrases
      .map(
        p => `
        <div class="travel-phrase-card">
          <div class="travel-phrase-top">
            <span class="sense-badge">${escapeHtml(p.role)}</span>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              <button type="button" class="btn btn-sm btn-indigo" data-tr-speak="${escapeAttr(p.jp)}">🔊 朗讀</button>
              <button type="button" class="btn btn-sm btn-matcha" data-tr-slow="${escapeAttr(p.jp)}">🐢 慢速</button>
              <button type="button" class="btn btn-sm btn-primary" data-tr-mic-jp="${escapeAttr(p.jp)}" data-tr-mic-kana="${escapeAttr(p.kana)}" data-tr-mic-zh="${escapeAttr(p.zh)}">🎤 跟讀</button>
            </div>
          </div>
          <div class="travel-jp">${escapeHtml(p.jp)}</div>
          <div class="travel-kana">${escapeHtml(p.kana)}</div>
          <div class="travel-romaji">${escapeHtml(p.romaji)}</div>
          <div class="travel-zh">${escapeHtml(p.zh)}</div>
        </div>
      `
      )
      .join("");

    listEl.querySelectorAll("[data-tr-speak]").forEach(btn => {
      btn.addEventListener("click", () => speakJapanese(btn.dataset.trSpeak, null, showToast));
    });
    listEl.querySelectorAll("[data-tr-slow]").forEach(btn => {
      btn.addEventListener("click", () => speakSlow(btn.dataset.trSlow, showToast));
    });
    listEl.querySelectorAll("[data-tr-mic-jp]").forEach(btn => {
      btn.addEventListener("click", () => {
        closeModalById("travelModal");
        openSpeakingModal({
          jp: btn.dataset.trMicJp,
          kana: btn.dataset.trMicKana,
          zh: btn.dataset.trMicZh,
          vocabKey: ""
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // 3. 事件綁定
  // --------------------------------------------------------------------------
  function bindEvents() {
    // 開啟五十音 Modal
    document.getElementById("btnOpenKana").addEventListener("click", () => {
      kanaTab = "chart";
      renderKanaModalBody();
      openModalById("kanaModal");
    });

    document.querySelectorAll("#kanaModeTabs .mode-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        kanaTab = btn.dataset.kanatab;
        renderKanaModalBody();
      });
    });

    document.querySelectorAll("#kanaScriptFilter .region-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        kanaScriptMode = chip.dataset.script;
        renderKanaChart();
      });
    });

    document.getElementById("kanaQuizModeSelect").addEventListener("change", nextKanaQuizQuestion);
    document.getElementById("btnKanaQuizReplay").addEventListener("click", () => {
      if (kanaQuizCurrent) speakJapanese(kanaQuizCurrent.correct.hira, 0.82, showToast);
    });
    document.getElementById("btnKanaQuizNext").addEventListener("click", nextKanaQuizQuestion);

    document.getElementById("btnClearWrite").addEventListener("click", clearWriteCanvas);
    document.getElementById("btnSpeakWriteKana").addEventListener("click", () => {
      const item = FLAT_KANA_LIST[kanaWriteIndex % FLAT_KANA_LIST.length];
      speakJapanese(item.hira, 0.82, showToast);
    });
    document.getElementById("btnToggleWriteScript").addEventListener("click", () => {
      kanaWriteScript = kanaWriteScript === "hira" ? "kata" : "hira";
      renderKanaWritePad();
    });
    document.getElementById("btnPrevWriteKana").addEventListener("click", () => {
      kanaWriteIndex = (kanaWriteIndex - 1 + FLAT_KANA_LIST.length) % FLAT_KANA_LIST.length;
      renderKanaWritePad();
    });
    document.getElementById("btnNextWriteKana").addEventListener("click", () => {
      kanaWriteIndex = (kanaWriteIndex + 1) % FLAT_KANA_LIST.length;
      renderKanaWritePad();
    });

    // 開啟旅遊對話 Modal
    document.getElementById("btnOpenTravel").addEventListener("click", () => {
      renderTravelModal();
      openModalById("travelModal");
    });
  }

  return {
    bindEvents
  };
}
