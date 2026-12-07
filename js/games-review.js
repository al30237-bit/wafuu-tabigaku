// ============================================================================
// 和風旅學｜js/games-review.js
// 管理：1. 聽音辨字挑戰（一般模式 + 限時挑戰模式）
//      2. 文法句型重組小遊戲
//      3. 錯題／收藏複習本 + JSON 匯出／匯入備份
// ============================================================================

import { JAPAN_SPOTS } from "../data/japan-spots.js";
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

function shuffleArray(arr) {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function createGamesAndReviewController(ctx) {
  const {
    getState,
    saveState,
    addXp,
    showToast,
    openSpeakingModal,
    onNotebookChanged,
    closeModalById,
    recordLearningEvent
  } = ctx;

  // --------------------------------------------------------------------------
  // 1. 聽音辨字挑戰（支援一般 5 題模式 & 限時 60 秒計時挑戰模式）
  // --------------------------------------------------------------------------
  let quizQuestions = [];
  let quizIndex = 0;
  let quizCombo = 0;
  let quizMaxCombo = 0;
  let quizScore = 0;
  let quizCorrectCount = 0;
  let quizMode = "STANDARD"; // "STANDARD" | "TIMED"
  let timedSecondsLeft = 60;
  let timedInterval = null;
  let quizPoolCache = [];

  function stopQuizTimer() {
    if (timedInterval) {
      clearInterval(timedInterval);
      timedInterval = null;
    }
  }

  function buildVocabPool(scope, levelFilter) {
    const state = getState();
    const pool = [];
    JAPAN_SPOTS.forEach(spot => {
      if (scope === "CURRENT" && spot.id !== state.selectedSpotId) return;
      const levels = levelFilter === "ALL" ? ["N5", "N4", "N3", "N2", "N1"] : [levelFilter];
      levels.forEach(lvl => {
        const list = spot.levels?.[lvl]?.vocab || [];
        list.forEach(v => {
          pool.push({
            ...v,
            level: lvl,
            spotName: spot.name,
            key: `${spot.id}:${lvl}:${v.word}`
          });
        });
      });
    });

    if (pool.length < 4) {
      JAPAN_SPOTS.forEach(spot => {
        ["N5", "N4", "N3", "N2", "N1"].forEach(lvl => {
          (spot.levels?.[lvl]?.vocab || []).forEach(v => {
            pool.push({
              ...v,
              level: lvl,
              spotName: spot.name,
              key: `${spot.id}:${lvl}:${v.word}`
            });
          });
        });
      });
    }
    return pool;
  }

  function makeQuestionFromPool(pool, usedWords = new Set()) {
    let candidates = pool.filter(x => !usedWords.has(x.word));
    if (candidates.length === 0) candidates = pool;
    const correctItem = candidates[Math.floor(Math.random() * candidates.length)];
    usedWords.add(correctItem.word);

    const distractors = shuffleArray(pool.filter(x => x.word !== correctItem.word)).slice(0, 3);
    const options = shuffleArray([correctItem, ...distractors]);
    return { correct: correctItem, options };
  }

  function updateTimedUi() {
    const timerBadge = document.getElementById("quizTimerBadge");
    const timerBarWrap = document.getElementById("quizTimerBarWrap");
    const timerBarFill = document.getElementById("quizTimerBarFill");

    if (quizMode === "TIMED") {
      timerBadge.style.display = "inline-flex";
      timerBarWrap.style.display = "block";
      timerBadge.textContent = `⏱️ ${timedSecondsLeft}s`;
      const pct = Math.max(0, Math.min(100, (timedSecondsLeft / 60) * 100));
      timerBarFill.style.width = `${pct}%`;
    } else {
      timerBadge.style.display = "none";
      timerBarWrap.style.display = "none";
    }
  }

  function finishQuiz(reason = "") {
    stopQuizTimer();
    const state = getState();
    let recordNote = "";
    if (quizMode === "TIMED") {
      if (quizScore > (state.bestTimedScore || 0)) {
        state.bestTimedScore = quizScore;
        saveState();
        recordNote = " 🏆 刷新計時模式最高紀錄！";
      } else if (state.bestTimedScore) {
        recordNote = `（歷史最佳：${state.bestTimedScore} 分）`;
      }
    }

    document.getElementById("quizPlayArea").style.display = "none";
    document.getElementById("quizSummaryArea").style.display = "block";
    const modeLabel = quizMode === "TIMED" ? "⚡ 計時挑戰模式" : "🎯 標準 5 題模式";
    document.getElementById("quizSummaryText").textContent =
      `${reason ? reason + "！" : ""}${modeLabel}結束：答對 ${quizCorrectCount} 題、最高 ${quizMaxCombo} Combo、本局得分 ${quizScore} 分${recordNote}。目前總 XP：${state.xp}。`;
  }

  function startListeningQuiz(modeOverride = null) {
    stopQuizTimer();
    const scope = document.getElementById("quizScopeSelect").value;
    const lvl = document.getElementById("quizLevelSelect").value;
    const modeSelect = document.getElementById("quizModeSelect");
    quizMode = modeOverride || (modeSelect ? modeSelect.value : "STANDARD");

    quizPoolCache = buildVocabPool(scope, lvl);
    const usedWords = new Set();

    if (quizMode === "TIMED") {
      quizQuestions = [makeQuestionFromPool(quizPoolCache, usedWords)];
      timedSecondsLeft = 60;
    } else {
      const count = Math.min(5, quizPoolCache.length);
      quizQuestions = [];
      for (let i = 0; i < count; i++) {
        quizQuestions.push(makeQuestionFromPool(quizPoolCache, usedWords));
      }
    }

    quizIndex = 0;
    quizCombo = 0;
    quizMaxCombo = 0;
    quizScore = 0;
    quizCorrectCount = 0;

    document.getElementById("quizSetupArea").style.display = "none";
    document.getElementById("quizSummaryArea").style.display = "none";
    document.getElementById("quizPlayArea").style.display = "block";

    updateTimedUi();
    if (quizMode === "TIMED") {
      timedInterval = setInterval(() => {
        timedSecondsLeft--;
        updateTimedUi();
        if (timedSecondsLeft <= 5 && timedSecondsLeft > 0) {
          playFeedbackTone("tick");
        }
        if (timedSecondsLeft <= 0) {
          finishQuiz("⏱️ 時間到");
        }
      }, 1000);
    }

    renderQuizQuestion();
  }

  function renderQuizQuestion() {
    const q = quizQuestions[quizIndex];
    if (!q) return;

    document.getElementById("quizProgressLabel").textContent =
      quizMode === "TIMED" ? `⚡ 第 ${quizIndex + 1} 題` : `第 ${quizIndex + 1} / ${quizQuestions.length} 題`;
    document.getElementById("quizComboLabel").textContent = `🔥 ${quizCombo} Combo`;
    document.getElementById("quizScoreLabel").textContent = `得分：${quizScore}`;

    const fb = document.getElementById("quizQuestionFeedback");
    fb.style.display = "none";
    document.getElementById("btnNextQuizQuestion").style.display = "none";

    const optsDiv = document.getElementById("quizOptionsContainer");
    optsDiv.innerHTML = q.options
      .map(
        (opt, idx) => `
        <button class="quiz-option-btn" data-oidx="${idx}">
          <div style="font-family:'Shippori Mincho', serif; font-size:1.05rem; font-weight:800; color:var(--indigo-ink);">
            ${escapeHtml(opt.word)} <span style="font-size:0.84rem; color:var(--torii-red);">【${escapeHtml(opt.kana)}】</span>
          </div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:2px;">${escapeHtml(opt.meaning)}（${escapeHtml(opt.level)}）</div>
        </button>
      `
      )
      .join("");

    optsDiv.querySelectorAll(".quiz-option-btn").forEach(btn => {
      btn.addEventListener("click", () => handleQuizAnswer(parseInt(btn.dataset.oidx, 10), btn));
    });

    speakJapanese(q.correct.kana || q.correct.word, 0.92);
  }

  function handleQuizAnswer(chosenIdx, clickedBtn) {
    const q = quizQuestions[quizIndex];
    const chosen = q.options[chosenIdx];
    const isRight = chosen.word === q.correct.word;
    const allBtns = document.querySelectorAll("#quizOptionsContainer .quiz-option-btn");

    allBtns.forEach((b, i) => {
      b.disabled = true;
      if (q.options[i].word === q.correct.word) {
        b.classList.add("correct");
      }
    });

    const fb = document.getElementById("quizQuestionFeedback");
    fb.style.display = "block";
    const state = getState();

    if (isRight) {
      quizCombo++;
      quizMaxCombo = Math.max(quizMaxCombo, quizCombo);
      quizCorrectCount++;
      const earned = (quizMode === "TIMED" ? 12 : 10) + (quizCombo - 1) * 5;
      quizScore += earned;
      clickedBtn.classList.add("correct");
      playFeedbackTone("ok");
      fb.style.background = "var(--matcha-light)";
      fb.style.color = "#1F471A";
      fb.innerHTML = `<strong>✅ 正解！</strong> ${escapeHtml(q.correct.word)}（${escapeHtml(q.correct.kana)}）＝ ${escapeHtml(q.correct.meaning)}（+${earned} XP）`;
      addXp(earned, quizMode === "TIMED" ? "計時聽音答對" : "聽音辨字答對");
      recordLearningEvent?.({
        icon: "🎧",
        category: "聽音辨字",
        detail: `答對「${q.correct.word}（${q.correct.kana}）」`,
        xp: earned,
        statKey: "quizCorrect"
      });
      if (state.history?.stats) state.history.stats.quizTotal++;
    } else {
      quizCombo = 0;
      clickedBtn.classList.add("wrong");
      playFeedbackTone("err");
      fb.style.background = "#FFF0EC";
      fb.style.color = "#8E2412";
      fb.innerHTML = `<strong>❌ 差一點！</strong> 正確答案是 <strong>${escapeHtml(q.correct.word)}</strong>【${escapeHtml(q.correct.kana)}】— ${escapeHtml(q.correct.meaning)}。已自動加入「📖 複習本」。`;
      if (!state.weak.includes(q.correct.key)) {
        state.weak.push(q.correct.key);
      }
      if (state.history?.stats) state.history.stats.quizTotal++;
      saveState();
    }

    document.getElementById("quizComboLabel").textContent = `🔥 ${quizCombo} Combo`;
    document.getElementById("quizScoreLabel").textContent = `得分：${quizScore}`;

    const nextBtn = document.getElementById("btnNextQuizQuestion");
    nextBtn.style.display = "inline-flex";
    if (quizMode === "TIMED") {
      nextBtn.textContent = "下一題 ⚡";
    } else {
      nextBtn.textContent = quizIndex + 1 < quizQuestions.length ? "下一題 →" : "查看成績結算";
    }
  }

  function nextQuizQuestion() {
    if (quizMode === "TIMED") {
      if (timedSecondsLeft <= 0) {
        finishQuiz("⏱️ 時間到");
        return;
      }
      quizQuestions.push(makeQuestionFromPool(quizPoolCache, new Set()));
      quizIndex++;
      renderQuizQuestion();
      return;
    }

    if (quizIndex + 1 < quizQuestions.length) {
      quizIndex++;
      renderQuizQuestion();
    } else {
      finishQuiz();
    }
  }

  function openListeningModal(scopeDefault = "ALL") {
    stopQuizTimer();
    document.getElementById("quizSetupArea").style.display = "block";
    document.getElementById("quizPlayArea").style.display = "none";
    document.getElementById("quizSummaryArea").style.display = "none";
    document.getElementById("quizScopeSelect").value = scopeDefault;
    const state = getState();
    const bestEl = document.getElementById("quizBestTimedLabel");
    if (bestEl) {
      bestEl.textContent = state.bestTimedScore ? `🏆 計時模式最高紀錄：${state.bestTimedScore} 分` : "⚡ 尚無計時模式紀錄，快來挑戰！";
    }
    document.getElementById("listeningModal").classList.add("open");
    document.body.classList.add("modal-open");
  }

  // --------------------------------------------------------------------------
  // 2. 文法句型重組小遊戲（Grammar Sentence Scramble）
  // --------------------------------------------------------------------------
  let scrambleQuestions = [];
  let scrambleIndex = 0;
  let scrambleScore = 0;
  let scrambleSelectedIndices = [];
  let scrambleShuffledChunks = [];
  let scrambleSolved = false;

  function buildGrammarPool(scope, levelFilter) {
    const state = getState();
    const pool = [];
    JAPAN_SPOTS.forEach(spot => {
      if (scope === "CURRENT" && spot.id !== state.selectedSpotId) return;
      const levels = levelFilter === "ALL" ? ["N5", "N4", "N3", "N2", "N1"] : [levelFilter];
      levels.forEach(lvl => {
        (spot.levels?.[lvl]?.grammar || []).forEach(g => {
          if (g.chunks && g.chunks.length >= 2) {
            pool.push({
              ...g,
              level: lvl,
              spotName: spot.name
            });
          }
        });
      });
    });

    if (pool.length < 3) {
      JAPAN_SPOTS.forEach(spot => {
        ["N5", "N4", "N3", "N2", "N1"].forEach(lvl => {
          (spot.levels?.[lvl]?.grammar || []).forEach(g => {
            if (g.chunks && g.chunks.length >= 2) {
              pool.push({ ...g, level: lvl, spotName: spot.name });
            }
          });
        });
      });
    }
    return pool;
  }

  function startScrambleGame() {
    const scope = document.getElementById("scrambleScopeSelect").value;
    const lvl = document.getElementById("scrambleLevelSelect").value;
    const pool = shuffleArray(buildGrammarPool(scope, lvl));

    scrambleQuestions = pool.slice(0, Math.min(5, pool.length));
    scrambleIndex = 0;
    scrambleScore = 0;

    document.getElementById("scrambleSetupArea").style.display = "none";
    document.getElementById("scrambleSummaryArea").style.display = "none";
    document.getElementById("scramblePlayArea").style.display = "block";
    renderScrambleQuestion();
  }

  function renderScrambleQuestion() {
    const q = scrambleQuestions[scrambleIndex];
    if (!q) return;

    scrambleSelectedIndices = [];
    scrambleSolved = false;

    // 確保打亂後的順序與原句不同
    let tiles = q.chunks.map((text, origIdx) => ({ text, origIdx }));
    for (let tries = 0; tries < 6; tries++) {
      tiles = shuffleArray(tiles);
      if (tiles.map(t => t.text).join("") !== q.chunks.join("")) break;
    }
    scrambleShuffledChunks = tiles;

    document.getElementById("scrambleProgressLabel").textContent = `第 ${scrambleIndex + 1} / ${scrambleQuestions.length} 題`;
    document.getElementById("scrambleScoreLabel").textContent = `得分：${scrambleScore}`;
    document.getElementById("scrambleMetaLabel").textContent = `${q.spotName.split("・")[0]}・${q.level}｜句型：${q.pattern}`;
    document.getElementById("scrambleZhPrompt").textContent = q.exZh;
    document.getElementById("scrambleHintNote").textContent = q.note;

    const fb = document.getElementById("scrambleFeedback");
    fb.style.display = "none";
    document.getElementById("btnNextScramble").style.display = "none";
    document.getElementById("btnCheckScramble").disabled = false;

    renderScrambleTiles();
  }

  function renderScrambleTiles() {
    const answerZone = document.getElementById("scrambleAnswerZone");
    const poolZone = document.getElementById("scramblePoolZone");

    if (scrambleSelectedIndices.length === 0) {
      answerZone.innerHTML = `<span class="scramble-answer-placeholder">請依序點擊下方日語語塊，組成正確句子…</span>`;
    } else {
      answerZone.innerHTML = scrambleSelectedIndices
        .map(
          (poolIdx, pos) =>
            `<button class="scramble-tile in-answer" data-remove-pos="${pos}" ${scrambleSolved ? "disabled" : ""}>${escapeHtml(scrambleShuffledChunks[poolIdx].text)}</button>`
        )
        .join("");
    }

    poolZone.innerHTML = scrambleShuffledChunks
      .map((item, idx) => {
        const isUsed = scrambleSelectedIndices.includes(idx);
        return `<button class="scramble-tile ${isUsed ? "used" : ""}" data-pick-idx="${idx}" ${isUsed || scrambleSolved ? "disabled" : ""}>${escapeHtml(item.text)}</button>`;
      })
      .join("");

    answerZone.querySelectorAll("[data-remove-pos]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (scrambleSolved) return;
        const pos = parseInt(btn.dataset.removePos, 10);
        scrambleSelectedIndices.splice(pos, 1);
        renderScrambleTiles();
      });
    });

    poolZone.querySelectorAll("[data-pick-idx]").forEach(btn => {
      btn.addEventListener("click", () => {
        if (scrambleSolved) return;
        const idx = parseInt(btn.dataset.pickIdx, 10);
        if (!scrambleSelectedIndices.includes(idx)) {
          scrambleSelectedIndices.push(idx);
          renderScrambleTiles();
        }
      });
    });
  }

  function checkScrambleAnswer() {
    const q = scrambleQuestions[scrambleIndex];
    if (!q || scrambleSolved) return;

    const assembled = scrambleSelectedIndices.map(i => scrambleShuffledChunks[i].text).join("");
    const target = q.chunks.join("");
    const fb = document.getElementById("scrambleFeedback");
    fb.style.display = "block";

    if (assembled === target) {
      scrambleSolved = true;
      scrambleScore += 20;
      playFeedbackTone("ok");
      speakJapanese(q.exJp, 0.92);
      fb.style.background = "var(--matcha-light)";
      fb.style.color = "#1F471A";
      fb.innerHTML = `<strong>✅ 完美重組！</strong><br/>${escapeHtml(q.exJp)}（+20 XP）`;
      addXp(20, "文法句型重組正確");
      recordLearningEvent?.({
        icon: "🧩",
        category: "句型重組",
        detail: `完成「${q.pattern}」`,
        xp: 20,
        statKey: "scrambleSolved"
      });
      document.getElementById("scrambleScoreLabel").textContent = `得分：${scrambleScore}`;
      document.getElementById("btnCheckScramble").disabled = true;
      const nextBtn = document.getElementById("btnNextScramble");
      nextBtn.style.display = "inline-flex";
      nextBtn.textContent = scrambleIndex + 1 < scrambleQuestions.length ? "下一題 →" : "查看成績結算";
      renderScrambleTiles();
    } else {
      playFeedbackTone("err");
      fb.style.background = "#FFF0EC";
      fb.style.color = "#8E2412";
      fb.innerHTML = `<strong>💡 順序還差一點！</strong><br/>提示：注意句型「${escapeHtml(q.pattern)}」的位置，點選上方已放語塊可退回重排。`;
    }
  }

  function openScrambleModal(scopeDefault = "CURRENT") {
    document.getElementById("scrambleSetupArea").style.display = "block";
    document.getElementById("scramblePlayArea").style.display = "none";
    document.getElementById("scrambleSummaryArea").style.display = "none";
    document.getElementById("scrambleScopeSelect").value = scopeDefault;
    document.getElementById("scrambleModal").classList.add("open");
    document.body.classList.add("modal-open");
  }

  // --------------------------------------------------------------------------
  // 3. 錯題與收藏複習本 + JSON 匯出／匯入備份功能
  // --------------------------------------------------------------------------
  let currentNotebookFilter = "ALL";

  function findVocabByKey(key) {
    const parts = String(key || "").split(":");
    if (parts.length < 3) return null;
    const [spotId, lvl, ...wordParts] = parts;
    const word = wordParts.join(":");
    const spot = JAPAN_SPOTS.find(s => s.id === spotId);
    if (!spot || !spot.levels?.[lvl]) return null;
    const item = (spot.levels[lvl].vocab || []).find(v => v.word === word);
    if (!item) return null;
    return { ...item, spotId, spotName: spot.name, level: lvl, key };
  }

  function renderNotebook() {
    const state = getState();
    const container = document.getElementById("notebookListContainer");
    const allKeys = Array.from(new Set([...state.stars, ...state.weak]));

    const filteredKeys = allKeys.filter(k => {
      if (currentNotebookFilter === "STAR") return state.stars.includes(k);
      if (currentNotebookFilter === "WEAK") return state.weak.includes(k);
      return true;
    });

    if (!filteredKeys.length) {
      container.innerHTML = `
        <div style="text-align:center; padding:24px 12px; color:var(--text-muted); font-size:0.88rem;">
          目前此分類尚無收錄單字。<br/>點擊單字卡右上角「☆」收藏，或在跟讀與聽音辨字中練習即可自動累積！
        </div>
      `;
      return;
    }

    container.innerHTML = filteredKeys
      .map(k => {
        const info = findVocabByKey(k);
        if (!info) return "";
        const isStar = state.stars.includes(k);
        const isWeak = state.weak.includes(k);

        return `
          <div class="vocab-card" style="margin-bottom:8px;">
            <div class="vocab-head">
              <div>
                <span class="vocab-kanji" style="font-size:1.1rem;">${escapeHtml(info.word)}</span>
                <span class="vocab-kana">【${escapeHtml(info.kana)}】</span>
                <span style="font-size:0.74rem; color:var(--text-muted); margin-left:4px;">(${escapeHtml(info.level)}・${escapeHtml(info.spotName.split("・")[0])})</span>
              </div>
              <div style="display:flex; gap:4px; flex-wrap:wrap;">
                ${isWeak ? `<span style="font-size:0.72rem; background:#FEE4E2; color:#B42318; padding:2px 6px; border-radius:6px; font-weight:700;">待加強</span>` : ""}
                ${isStar ? `<span style="font-size:0.72rem; background:#FFF6DC; color:#9E6B00; padding:2px 6px; border-radius:6px; font-weight:700;">★ 收藏</span>` : ""}
              </div>
            </div>
            <div style="font-size:0.86rem; font-weight:700;">${escapeHtml(info.meaning)}</div>
            <div class="vocab-actions">
              <button class="btn btn-sm btn-indigo" data-nb-speak="${escapeAttr(info.kana || info.word)}" data-rate="0.95">🔊 朗讀</button>
              <button class="btn btn-sm btn-matcha" data-nb-speak="${escapeAttr(info.kana || info.word)}" data-rate="0.7">🐢 慢速</button>
              <button class="btn btn-sm btn-primary" data-nb-mic-jp="${escapeAttr(info.word)}" data-nb-mic-kana="${escapeAttr(info.kana)}" data-nb-mic-zh="${escapeAttr(info.meaning)}" data-nb-mic-key="${escapeAttr(k)}">🎤 跟讀</button>
              ${isWeak ? `<button class="btn btn-sm btn-outline" data-nb-clear-weak="${escapeAttr(k)}">✓ 已掌握</button>` : ""}
            </div>
          </div>
        `;
      })
      .join("");

    container.querySelectorAll("[data-nb-speak]").forEach(btn => {
      btn.addEventListener("click", () => speakJapanese(btn.dataset.nbSpeak, parseFloat(btn.dataset.rate)));
    });

    container.querySelectorAll("[data-nb-mic-jp]").forEach(btn => {
      btn.addEventListener("click", () => {
        closeModalById("notebookModal");
        openSpeakingModal({
          jp: btn.dataset.nbMicJp,
          kana: btn.dataset.nbMicKana,
          zh: btn.dataset.nbMicZh,
          vocabKey: btn.dataset.nbMicKey
        });
      });
    });

    container.querySelectorAll("[data-nb-clear-weak]").forEach(btn => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.nbClearWeak;
        const st = getState();
        st.weak = st.weak.filter(x => x !== key);
        saveState();
        renderNotebook();
        if (typeof onNotebookChanged === "function") onNotebookChanged();
        showToast("已標記為已掌握！");
      });
    });
  }

  function exportNotebookJson() {
    const state = getState();
    const payload = {
      app: "wafuu-tabigaku",
      schemaVersion: 2,
      exportedAt: new Date().toISOString(),
      data: {
        xp: state.xp || 0,
        bestTimedScore: state.bestTimedScore || 0,
        stamps: state.stamps || [],
        stars: state.stars || [],
        weak: state.weak || [],
        voice: state.voice || { voiceName: "", rate: 0.92, pitch: 1.0 },
        history: state.history || null
      }
    };

    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: "application/json;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
    const a = document.createElement("a");
    a.href = url;
    a.download = `wafuu-tabigaku-backup-${stamp}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast("已匯出學習進度與錯題本 JSON 備份！");
  }

  function importNotebookJsonFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || ""));
        const src = parsed?.data && typeof parsed.data === "object" ? parsed.data : parsed;
        if (!src || (!Array.isArray(src.stars) && !Array.isArray(src.weak) && !Array.isArray(src.stamps))) {
          showToast("匯入失敗：JSON 檔案格式不符");
          return;
        }

        const state = getState();
        const mergeUnique = (a, b) => Array.from(new Set([...(Array.isArray(a) ? a : []), ...(Array.isArray(b) ? b : [])]));

        state.stars = mergeUnique(state.stars, src.stars);
        state.weak = mergeUnique(state.weak, src.weak);
        state.stamps = mergeUnique(state.stamps, src.stamps);
        if (typeof src.xp === "number" && src.xp > state.xp) state.xp = src.xp;
        if (typeof src.bestTimedScore === "number" && src.bestTimedScore > (state.bestTimedScore || 0)) {
          state.bestTimedScore = src.bestTimedScore;
        }
        if (src.voice && typeof src.voice === "object") {
          state.voice = { ...state.voice, ...src.voice };
        }
        if (src.history && typeof src.history === "object") {
          state.history = src.history;
        }

        saveState();
        renderNotebook();
        if (typeof onNotebookChanged === "function") onNotebookChanged();
        showToast(`匯入成功！已合併 ${state.stars.length} 收藏、${state.weak.length} 錯題與 ${state.stamps.length} 印章`);
      } catch (err) {
        showToast("匯入失敗：無法解析 JSON 內容");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function openNotebookModal() {
    currentNotebookFilter = "ALL";
    document.querySelectorAll("#notebookModal .region-chip").forEach(c => {
      c.classList.toggle("active", c.dataset.nbfilter === "ALL");
    });
    renderNotebook();
    document.getElementById("notebookModal").classList.add("open");
    document.body.classList.add("modal-open");
  }

  // --------------------------------------------------------------------------
  // 4. Bind All Modal Events for Games & Review
  // --------------------------------------------------------------------------
  function bindGameAndReviewEvents() {
    // Listening Quiz
    document.getElementById("btnOpenListening").addEventListener("click", () => openListeningModal("ALL"));
    document.getElementById("btnSpotListening").addEventListener("click", () => openListeningModal("CURRENT"));
    document.getElementById("btnStartQuiz").addEventListener("click", () => startListeningQuiz());
    document.getElementById("btnPlayQuizAgain").addEventListener("click", () => startListeningQuiz(quizMode));
    document.getElementById("btnNextQuizQuestion").addEventListener("click", nextQuizQuestion);

    document.getElementById("btnQuizReplayNormal").addEventListener("click", () => {
      if (quizQuestions[quizIndex]) speakJapanese(quizQuestions[quizIndex].correct.kana || quizQuestions[quizIndex].correct.word, 0.92);
    });
    document.getElementById("btnQuizReplaySlow").addEventListener("click", () => {
      if (quizQuestions[quizIndex]) speakSlow(quizQuestions[quizIndex].correct.kana || quizQuestions[quizIndex].correct.word);
    });

    // Grammar Scramble
    document.getElementById("btnOpenScramble").addEventListener("click", () => openScrambleModal("ALL"));
    document.getElementById("btnSpotScramble").addEventListener("click", () => openScrambleModal("CURRENT"));
    document.getElementById("btnStartScramble").addEventListener("click", startScrambleGame);
    document.getElementById("btnPlayScrambleAgain").addEventListener("click", startScrambleGame);
    document.getElementById("btnClearScramble").addEventListener("click", () => {
      if (scrambleSolved) return;
      scrambleSelectedIndices = [];
      renderScrambleTiles();
    });
    document.getElementById("btnScrambleListenHint").addEventListener("click", () => {
      if (scrambleQuestions[scrambleIndex]) {
        speakSlow(scrambleQuestions[scrambleIndex].exJp);
      }
    });
    document.getElementById("btnCheckScramble").addEventListener("click", checkScrambleAnswer);
    document.getElementById("btnNextScramble").addEventListener("click", () => {
      if (scrambleIndex + 1 < scrambleQuestions.length) {
        scrambleIndex++;
        renderScrambleQuestion();
      } else {
        document.getElementById("scramblePlayArea").style.display = "none";
        document.getElementById("scrambleSummaryArea").style.display = "block";
        document.getElementById("scrambleSummaryText").textContent =
          `文法句型重組完成！本次共獲得 ${scrambleScore} 分，總 XP：${getState().xp}。`;
      }
    });

    // Notebook & JSON Backup
    document.getElementById("btnOpenNotebook").addEventListener("click", openNotebookModal);
    document.querySelectorAll("#notebookModal .region-chip").forEach(chip => {
      chip.addEventListener("click", () => {
        document.querySelectorAll("#notebookModal .region-chip").forEach(c => c.classList.remove("active"));
        chip.classList.add("active");
        currentNotebookFilter = chip.dataset.nbfilter;
        renderNotebook();
      });
    });

    document.getElementById("btnExportBackup").addEventListener("click", exportNotebookJson);
    const fileInput = document.getElementById("backupFileInput");
    document.getElementById("btnImportBackup").addEventListener("click", () => {
      fileInput.value = "";
      fileInput.click();
    });
    fileInput.addEventListener("change", e => {
      const file = e.target.files?.[0];
      if (file) importNotebookJsonFile(file);
    });
  }

  return {
    bindGameAndReviewEvents,
    stopQuizTimer,
    renderNotebook,
    openListeningModal,
    openScrambleModal,
    openNotebookModal
  };
}
