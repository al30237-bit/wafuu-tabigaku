// ============================================================================
// 和風旅學｜js/learning-history.js
// 學習歷程紀錄與統計（本機永久保留、匯出備份、清除紀錄或全部重置重來）
// ============================================================================

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function createDefaultHistory() {
  return {
    stats: {
      kanaPracticed: 0,
      dailyPracticed: 0,
      travelPracticed: 0,
      speakPracticed: 0,
      quizCorrect: 0,
      quizTotal: 0,
      scrambleSolved: 0,
      dialogueSolved: 0
    },
    daysActive: [],
    logs: []
  };
}

function getTodayKey() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function formatLogTime(isoStr) {
  try {
    const d = new Date(isoStr);
    return new Intl.DateTimeFormat("zh-Hant", {
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false
    }).format(d);
  } catch (_) {
    return "";
  }
}

export function createLearningHistoryController({
  getState,
  saveState,
  resetAllProgress,
  openModalById,
  showToast,
  totalSpotsCount
}) {
  function ensureHistory() {
    const state = getState();
    if (!state.history || typeof state.history !== "object") {
      state.history = createDefaultHistory();
    }
    if (!state.history.stats) {
      state.history.stats = createDefaultHistory().stats;
    }
    if (!Array.isArray(state.history.daysActive)) state.history.daysActive = [];
    if (!Array.isArray(state.history.logs)) state.history.logs = [];
    return state.history;
  }

  function recordEvent({ icon = "✨", category = "學習", detail = "", xp = 0, statKey = null, statInc = 1 }) {
    const hist = ensureHistory();
    const today = getTodayKey();
    if (!hist.daysActive.includes(today)) {
      hist.daysActive.push(today);
    }

    if (statKey && typeof hist.stats[statKey] === "number") {
      hist.stats[statKey] += statInc;
    }

    hist.logs.unshift({
      ts: new Date().toISOString(),
      icon,
      category,
      detail,
      xp
    });
    if (hist.logs.length > 80) {
      hist.logs.length = 80;
    }
    saveState();
  }

  function renderHistoryModal() {
    const state = getState();
    const hist = ensureHistory();
    const st = hist.stats;
    const accuracy = st.quizTotal > 0 ? Math.round((st.quizCorrect / st.quizTotal) * 100) : 0;

    const kpiEl = document.getElementById("historyKpiGrid");
    if (kpiEl) {
      kpiEl.innerHTML = `
        <div class="history-kpi-card">
          <div class="history-kpi-val">✨ ${state.xp || 0}</div>
          <div class="history-kpi-label">累積總 XP</div>
        </div>
        <div class="history-kpi-card">
          <div class="history-kpi-val">💮 ${(state.stamps || []).length}/${totalSpotsCount}</div>
          <div class="history-kpi-label">日本御朱印</div>
        </div>
        <div class="history-kpi-card">
          <div class="history-kpi-val">📅 ${hist.daysActive.length} 天</div>
          <div class="history-kpi-label">累積學習天數</div>
        </div>
        <div class="history-kpi-card">
          <div class="history-kpi-val">🎯 ${accuracy}%</div>
          <div class="history-kpi-label">測驗正確率 (${st.quizCorrect}/${st.quizTotal})</div>
        </div>
      `;
    }

    const breakdownEl = document.getElementById("historyBreakdownBar");
    if (breakdownEl) {
      breakdownEl.innerHTML = `
        <span class="pill-badge">あア 五十音：${st.kanaPracticed} 次</span>
        <span class="pill-badge">🏠 日常用語：${st.dailyPracticed} 次</span>
        <span class="pill-badge">🧳 旅遊對話：${st.travelPracticed} 次</span>
        <span class="pill-badge">🎤 開口跟讀：${st.speakPracticed} 次</span>
        <span class="pill-badge">🧩 句型重組：${st.scrambleSolved} 題</span>
        <span class="pill-badge">💬 情境會話：${st.dialogueSolved} 次</span>
      `;
    }

    const listEl = document.getElementById("historyLogList");
    if (listEl) {
      if (!hist.logs.length) {
        listEl.innerHTML = `
          <div style="text-align:center; padding:22px 12px; color:var(--text-muted); font-size:0.86rem;">
            尚無學習活動紀錄。<br/>點聽五十音、練習日常／旅遊會話、跟讀或挑戰測驗後，系統會自動為您保留每一筆歷程！
          </div>
        `;
      } else {
        listEl.innerHTML = hist.logs
          .map(
            item => `
            <div class="history-log-item">
              <div class="history-log-left">
                <span class="history-log-icon">${escapeHtml(item.icon)}</span>
                <div>
                  <div class="history-log-title"><strong>${escapeHtml(item.category)}</strong>｜${escapeHtml(item.detail)}</div>
                  <div class="history-log-time">${escapeHtml(formatLogTime(item.ts))}</div>
                </div>
              </div>
              ${item.xp > 0 ? `<span class="pill-badge xp">+${item.xp} XP</span>` : ""}
            </div>
          `
          )
          .join("");
      }
    }
  }

  function bindEvents() {
    document.getElementById("btnOpenHistory")?.addEventListener("click", () => {
      renderHistoryModal();
      openModalById("historyModal");
    });

    document.getElementById("btnClearHistoryLogs")?.addEventListener("click", () => {
      const ok = window.confirm("確定要清除「學習活動時間軸與各模組練習次數」嗎？（您的 XP、御朱印、收藏與錯題仍會保留）");
      if (!ok) return;
      const state = getState();
      state.history = createDefaultHistory();
      saveState();
      renderHistoryModal();
      showToast("🧹 已清除學習歷程明細（XP 與印章已保留）");
    });

    document.getElementById("btnResetAllProgress")?.addEventListener("click", () => {
      const ok = window.confirm("⚠️ 確定要「全部清除重來」嗎？\n這將重置您的所有 XP、御朱印、單字收藏、錯題本與學習歷程，無法復原！");
      if (!ok) return;
      resetAllProgress();
      renderHistoryModal();
      showToast("🔄 已全部清除重來，展開全新和風旅學！");
    });
  }

  return {
    ensureHistory,
    recordEvent,
    renderHistoryModal,
    bindEvents
  };
}
