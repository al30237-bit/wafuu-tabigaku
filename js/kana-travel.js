// ============================================================================
// 和風旅學｜js/kana-travel.js
// 管理：1. 完整 104 音五十音（清音 46・濁音 20・半濁音 5・拗音 33）表、測驗、手寫畫布
//      2. 6 大旅遊實戰對話 ＋ 17 大日常生活用語會話（全漢字 <ruby> 拼音＋驗證假名朗讀）
// ============================================================================

import { KANA_GROUPS, ALL_KANA_LIST, TRAVEL_SCENARIOS } from "../data/kana-travel.js";
import { DAILY_LIFE_SCENARIOS } from "../data/daily-life.js";
import { speakJapanese, speakSlow, playFeedbackTone } from "./speech-engine.js";
import { renderRubyHtml, rubyToKana, rubyToKanji } from "./ruby-utils.js";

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
  closeModalById,
  recordLearningEvent
}) {
  // --------------------------------------------------------------------------
  // 1. 完整 104 音五十音（清音・濁音・半濁音・拗音）練習模組
  // --------------------------------------------------------------------------
  let kanaTab = "chart"; // "chart" | "quiz" | "write"
  let kanaGroupKey = "seion"; // "seion" | "dakuon" | "handakuon" | "yoon"
  let kanaScriptMode = "both"; // "both" | "hira" | "kata"
  let kanaQuizGroup = "ALL"; // "ALL" | "seion" | "dakuon" | "handakuon" | "yoon"
  let kanaQuizMode = "listen_hira";
  let kanaQuizCurrent = null;
  let kanaQuizCombo = 0;
  let kanaWriteIndex = 0;
  let kanaWriteScript = "hira";

  function getGroupKanaList(groupKey) {
    if (groupKey === "ALL") return ALL_KANA_LIST;
    return ALL_KANA_LIST.filter(k => k.groupId === groupKey);
  }

  function renderKanaModalBody() {
    document.querySelectorAll("#kanaModeTabs .mode-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.kanatab === kanaTab);
    });

    document.getElementById("kanaChartView").style.display = kanaTab === "chart" ? "block" : "none";
    document.getElementById("kanaQuizView").style.display = kanaTab === "quiz" ? "block" : "none";
    document.getElementById("kanaWriteView").style.display = kanaTab === "write" ? "block" : "none";

    if (kanaTab === "chart") renderKanaChart();
    if (kanaTab === "quiz") nextKanaQuizQuestion();
    if (kanaTab === "write") renderKanaWritePad();
  }

  function renderKanaChart() {
    document.querySelectorAll("#kanaGroupTabs .region-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.kanagroup === kanaGroupKey);
    });
    document.querySelectorAll("#kanaScriptFilter .region-chip").forEach(chip => {
      chip.classList.toggle("active", chip.dataset.script === kanaScriptMode);
    });

    const group = KANA_GROUPS[kanaGroupKey] || KANA_GROUPS.seion;
    const gridEl = document.getElementById("kanaChartGrid");

    gridEl.innerHTML = group.rows
      .map(row => {
        const cells = row.items
          .map(item => {
            if (!item) return `<div class="kana-cell empty" aria-hidden="true"></div>`;
            const primary = kanaScriptMode === "kata" ? item.kata : item.hira;
            const secondary = kanaScriptMode === "both" ? item.kata : "";
            const speakText = item.speak || item.hira;
            return `
              <button type="button" class="kana-cell ${group.cols === 3 ? "yoon-cell" : ""}"
                data-kana-speak="${escapeAttr(speakText)}"
                data-kana-word="${escapeAttr(item.word)}"
                data-kana-zh="${escapeAttr(item.zh)}"
                data-kana-romaji="${escapeAttr(item.romaji)}"
                data-kana-hira="${escapeAttr(item.hira)}"
                data-kana-kata="${escapeAttr(item.kata)}">
                <span class="kana-main">${escapeHtml(primary)}${secondary ? `<small class="kana-pair">${escapeHtml(secondary)}</small>` : ""}</span>
                <span class="kana-romaji">${escapeHtml(item.romaji)}</span>
              </button>
            `;
          })
          .join("");

        return `
          <div class="kana-row">
            <div class="kana-row-label">${escapeHtml(row.row)}</div>
            <div class="kana-row-cells" style="grid-template-columns: repeat(${group.cols}, 1fr);">${cells}</div>
          </div>
        `;
      })
      .join("");

    gridEl.querySelectorAll(".kana-cell[data-kana-speak]").forEach(btn => {
      btn.addEventListener("click", () => {
        const hira = btn.dataset.kanaHira;
        const kata = btn.dataset.kanaKata;
        const romaji = btn.dataset.kanaRomaji;
        const wordRuby = btn.dataset.kanaWord;
        const zh = btn.dataset.kanaZh;
        const speakText = btn.dataset.kanaSpeak;

        speakJapanese(speakText, 0.84, showToast);
        recordLearningEvent?.({
          icon: "あ",
          category: "五十音",
          detail: `練習「${hira}／${kata}（${romaji}）」`,
          statKey: "kanaPracticed"
        });

        const detail = document.getElementById("kanaSelectedDetail");
        detail.innerHTML = `
          <div>
            <strong style="font-family:'Shippori Mincho',serif; font-size:1.15rem; color:var(--indigo-ink);">${escapeHtml(hira)} ／ ${escapeHtml(kata)}</strong>
            <span style="color:var(--torii-red); font-weight:800; margin-left:6px;">(${escapeHtml(romaji)})</span>
            <span style="font-size:0.86rem; color:var(--text-main); margin-left:8px;">例字：${renderRubyHtml(wordRuby)} — ${escapeHtml(zh)}</span>
          </div>
          <button type="button" class="btn btn-sm btn-matcha" id="btnSpeakKanaWord">🔊 讀例字</button>
        `;
        document.getElementById("btnSpeakKanaWord")?.addEventListener("click", () => {
          speakJapanese(rubyToKana(wordRuby), 0.88, showToast);
        });
      });
    });
  }

  function nextKanaQuizQuestion() {
    const modeSelect = document.getElementById("kanaQuizModeSelect");
    const groupSelect = document.getElementById("kanaQuizGroupSelect");
    kanaQuizMode = modeSelect ? modeSelect.value : "listen_hira";
    kanaQuizGroup = groupSelect ? groupSelect.value : "ALL";

    const pool = getGroupKanaList(kanaQuizGroup);
    const correct = pool[Math.floor(Math.random() * pool.length)];
    const distractors = shuffle(pool.filter(k => k.hira !== correct.hira)).slice(0, 3);
    const options = shuffle([correct, ...distractors]);
    kanaQuizCurrent = { correct, options };

    const promptEl = document.getElementById("kanaQuizPrompt");
    const subEl = document.getElementById("kanaQuizSub");
    const fbEl = document.getElementById("kanaQuizFeedback");
    fbEl.style.display = "none";
    document.getElementById("kanaQuizCombo").textContent = `🔥 ${kanaQuizCombo} Combo`;

    const speakReading = correct.speak || correct.hira;
    if (kanaQuizMode === "listen_hira") {
      promptEl.textContent = "🔊 聽發音選平假名";
      subEl.textContent = "點擊下方播放鍵可重聽發音";
      speakJapanese(speakReading, 0.84);
    } else if (kanaQuizMode === "listen_kata") {
      promptEl.textContent = "🔊 聽發音選片假名";
      subEl.textContent = "點擊下方播放鍵可重聽發音";
      speakJapanese(speakReading, 0.84);
    } else if (kanaQuizMode === "hira_to_kata") {
      promptEl.textContent = correct.hira;
      subEl.textContent = `選出「${correct.hira}（${correct.romaji}）」對應的片假名`;
      speakJapanese(speakReading, 0.84);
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
        const isRight = chosen.hira === correct.hira;
        optsEl.querySelectorAll(".kana-quiz-opt").forEach((b, i) => {
          b.disabled = true;
          if (options[i].hira === correct.hira) b.classList.add("correct");
        });
        fbEl.style.display = "block";
        if (isRight) {
          kanaQuizCombo++;
          playFeedbackTone("ok");
          fbEl.style.background = "var(--matcha-light)";
          fbEl.style.color = "#1F471A";
          fbEl.innerHTML = `<strong>✅ 正解！</strong> ${escapeHtml(correct.hira)} ／ ${escapeHtml(correct.kata)}（${escapeHtml(correct.romaji)}）— ${renderRubyHtml(correct.word)}（+5 XP）`;
          addXp(5, "五十音辨識正確");
          recordLearningEvent?.({
            icon: "🎯",
            category: "五十音測驗",
            detail: `答對「${correct.hira}／${correct.kata}（${correct.romaji}）」`,
            xp: 5,
            statKey: "kanaPracticed"
          });
        } else {
          kanaQuizCombo = 0;
          btn.classList.add("wrong");
          playFeedbackTone("err");
          fbEl.style.background = "#FFF0EC";
          fbEl.style.color = "#8E2412";
          fbEl.innerHTML = `<strong>❌ 正確答案：</strong> ${escapeHtml(correct.hira)} ／ ${escapeHtml(correct.kata)}（${escapeHtml(correct.romaji)}）`;
        }
        document.getElementById("kanaQuizCombo").textContent = `🔥 ${kanaQuizCombo} Combo`;
        speakJapanese(correct.speak || correct.hira, 0.84);
      });
    });
  }

  // 觸控手寫臨摹畫布（支援清音、濁音、半濁音、拗音）
  let writeCanvasBound = false;
  let isDrawing = false;

  function renderKanaWritePad() {
    const pool = getGroupKanaList(kanaGroupKey);
    const item = pool[kanaWriteIndex % pool.length] || ALL_KANA_LIST[0];
    const glyph = kanaWriteScript === "kata" ? item.kata : item.hira;

    const ghostEl = document.getElementById("kanaWriteGhost");
    ghostEl.textContent = glyph;
    ghostEl.style.fontSize = glyph.length > 1 ? "6.6rem" : "10.2rem";

    document.getElementById("kanaWriteInfo").innerHTML =
      `${escapeHtml(item.hira)} ／ ${escapeHtml(item.kata)}（${escapeHtml(item.romaji)}）｜例字：${renderRubyHtml(item.word)} ${escapeHtml(item.zh)}`;
    document.getElementById("btnToggleWriteScript").textContent =
      kanaWriteScript === "hira" ? "切換為片假名" : "切換為平假名";

    clearWriteCanvas();

    if (!writeCanvasBound) {
      const canvas = document.getElementById("kanaWriteCanvas");
      const ctx = canvas.getContext("2d");

      const getPos = e => {
        const rect = canvas.getBoundingClientRect();
        return {
          x: (e.clientX - rect.left) * (canvas.width / rect.width),
          y: (e.clientY - rect.top) * (canvas.height / rect.height)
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
    canvas.getContext("2d").clearRect(0, 0, canvas.width, canvas.height);
  }

  // --------------------------------------------------------------------------
  // 2. 實用旅遊對話（6 大情境）＋ 日常生活用語會話（17 大主題）
  // --------------------------------------------------------------------------
  let convSection = "daily"; // "daily" | "travel"
  let activeTravelId = TRAVEL_SCENARIOS[0].id;
  let activeDailyId = DAILY_LIFE_SCENARIOS[0].id;

  function renderConversationModal() {
    document.querySelectorAll("#convSectionTabs .mode-tab").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.convsec === convSection);
    });

    const list = convSection === "daily" ? DAILY_LIFE_SCENARIOS : TRAVEL_SCENARIOS;
    const activeId = convSection === "daily" ? activeDailyId : activeTravelId;

    const tabsEl = document.getElementById("travelScenarioTabs");
    tabsEl.innerHTML = list
      .map(
        sc => `
        <button type="button" class="region-chip ${sc.id === activeId ? "active" : ""}" data-sc-id="${escapeAttr(sc.id)}">
          ${sc.icon} ${escapeHtml(sc.title)}
        </button>
      `
      )
      .join("");

    tabsEl.querySelectorAll("[data-sc-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (convSection === "daily") activeDailyId = btn.dataset.scId;
        else activeTravelId = btn.dataset.scId;
        renderConversationModal();
      });
    });

    const scenario = list.find(s => s.id === activeId) || list[0];
    document.getElementById("travelScenarioSubtitle").textContent = `${scenario.icon} ${scenario.title} — ${scenario.subtitle}`;

    const listEl = document.getElementById("travelPhraseList");
    listEl.innerHTML = scenario.phrases
      .map(p => {
        const kanaPure = rubyToKana(p.ruby);
        const kanjiPure = rubyToKanji(p.ruby);
        return `
          <div class="travel-phrase-card">
            <div class="travel-phrase-top">
              <span class="sense-badge">${escapeHtml(p.role)}</span>
              <div style="display:flex; gap:6px; flex-wrap:wrap;">
                <button type="button" class="btn btn-sm btn-indigo" data-tr-speak="${escapeAttr(kanaPure)}" data-tr-title="${escapeAttr(scenario.title)}">🔊 朗讀</button>
                <button type="button" class="btn btn-sm btn-matcha" data-tr-slow="${escapeAttr(kanaPure)}" data-tr-title="${escapeAttr(scenario.title)}">🐢 慢速</button>
                <button type="button" class="btn btn-sm btn-primary" data-tr-mic-jp="${escapeAttr(kanjiPure)}" data-tr-mic-kana="${escapeAttr(kanaPure)}" data-tr-mic-zh="${escapeAttr(p.zh)}">🎤 跟讀</button>
              </div>
            </div>
            <div class="travel-jp ruby-text">${renderRubyHtml(p.ruby)}</div>
            <div class="travel-kana">${escapeHtml(kanaPure)}</div>
            <div class="travel-romaji">${escapeHtml(p.romaji)}</div>
            <div class="travel-zh">${escapeHtml(p.zh)}</div>
          </div>
        `;
      })
      .join("");

    const logConv = (title, isSlow) => {
      recordLearningEvent?.({
        icon: convSection === "daily" ? "🏠" : "🧳",
        category: convSection === "daily" ? "日常用語" : "旅遊對話",
        detail: `${title}${isSlow ? "（慢速跟聽）" : "（朗讀練習）"}`,
        statKey: convSection === "daily" ? "dailyPracticed" : "travelPracticed"
      });
    };

    listEl.querySelectorAll("[data-tr-speak]").forEach(btn => {
      btn.addEventListener("click", () => {
        speakJapanese(btn.dataset.trSpeak, null, showToast);
        logConv(btn.dataset.trTitle, false);
      });
    });
    listEl.querySelectorAll("[data-tr-slow]").forEach(btn => {
      btn.addEventListener("click", () => {
        speakSlow(btn.dataset.trSlow, showToast);
        logConv(btn.dataset.trTitle, true);
      });
    });
    listEl.querySelectorAll("[data-tr-mic-jp]").forEach(btn => {
      btn.addEventListener("click", () => {
        closeModalById("travelModal");
        openSpeakingModal({
          jp: btn.dataset.trMicJp,
          kana: btn.dataset.trMicKana,
          zh: btn.dataset.trMicZh,
          vocabKey: "",
          speakText: btn.dataset.trMicKana
        });
      });
    });
  }

  // --------------------------------------------------------------------------
  // 3. 事件綁定
  // --------------------------------------------------------------------------
  function bindEvents() {
    document.getElementById("btnOpenKana")?.addEventListener("click", () => {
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

    document.querySelectorAll("#kanaGroupTabs .region-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        kanaGroupKey = chip.dataset.kanagroup;
        kanaWriteIndex = 0;
        renderKanaChart();
      });
    });

    document.querySelectorAll("#kanaScriptFilter .region-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        kanaScriptMode = chip.dataset.script;
        renderKanaChart();
      });
    });

    document.getElementById("kanaQuizModeSelect")?.addEventListener("change", nextKanaQuizQuestion);
    document.getElementById("kanaQuizGroupSelect")?.addEventListener("change", nextKanaQuizQuestion);
    document.getElementById("btnKanaQuizReplay")?.addEventListener("click", () => {
      if (kanaQuizCurrent) speakJapanese(kanaQuizCurrent.correct.speak || kanaQuizCurrent.correct.hira, 0.82, showToast);
    });
    document.getElementById("btnKanaQuizNext")?.addEventListener("click", nextKanaQuizQuestion);

    document.getElementById("btnClearWrite")?.addEventListener("click", clearWriteCanvas);
    document.getElementById("btnSpeakWriteKana")?.addEventListener("click", () => {
      const pool = getGroupKanaList(kanaGroupKey);
      const item = pool[kanaWriteIndex % pool.length];
      if (item) speakJapanese(item.speak || item.hira, 0.82, showToast);
    });
    document.getElementById("btnToggleWriteScript")?.addEventListener("click", () => {
      kanaWriteScript = kanaWriteScript === "hira" ? "kata" : "hira";
      renderKanaWritePad();
    });
    document.getElementById("btnPrevWriteKana")?.addEventListener("click", () => {
      const pool = getGroupKanaList(kanaGroupKey);
      kanaWriteIndex = (kanaWriteIndex - 1 + pool.length) % pool.length;
      renderKanaWritePad();
    });
    document.getElementById("btnNextWriteKana")?.addEventListener("click", () => {
      const pool = getGroupKanaList(kanaGroupKey);
      kanaWriteIndex = (kanaWriteIndex + 1) % pool.length;
      renderKanaWritePad();
    });

    // 日常用語 & 旅遊對話入口
    document.getElementById("btnOpenDaily")?.addEventListener("click", () => {
      convSection = "daily";
      renderConversationModal();
      openModalById("travelModal");
    });

    document.getElementById("btnOpenTravel")?.addEventListener("click", () => {
      convSection = "travel";
      renderConversationModal();
      openModalById("travelModal");
    });

    document.querySelectorAll("#convSectionTabs .mode-tab").forEach(btn => {
      btn.addEventListener("click", () => {
        convSection = btn.dataset.convsec;
        renderConversationModal();
      });
    });
  }

  return {
    bindEvents
  };
}
