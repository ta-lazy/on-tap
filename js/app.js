const LEGACY_STORAGE_KEY = "laravel_quiz_state_v2";
const STORAGE_KEY = "quiz_hub_state_v3";
const LIST_PAGE_SIZE = 20;
const LETTERS = ["A", "B", "C", "D"];

const SUBJECTS = {
  laravel: {
    key: "laravel",
    name: "Laravel",
    title: "Trắc Nghiệm Ôn Tập Laravel",
    pageTitle: "Ôn Tập Trắc Nghiệm Laravel (" + ORIGINAL_QUESTIONS.length + " Câu Hỏi)",
    icon: "L",
    placeholder: "Tìm từ khóa (vd: Policy, Route, Blade)...",
    questions: ORIGINAL_QUESTIONS,
    ids: ORIGINAL_QUESTIONS.map((q) => q.id),
    byId: new Map(ORIGINAL_QUESTIONS.map((q) => [q.id, q]))
  },
  law: {
    key: "law",
    name: "Pháp luật",
    title: "Ôn Tập Pháp Luật Đại Cương",
    pageTitle: "Ôn Tập Pháp Luật (" + LAW_QUESTIONS.length + " Trắc Nghiệm & " + LAW_DISCUSSIONS.length + " Thảo Luận)",
    icon: "⚖",
    placeholder: "Tìm từ khóa (vd: Dân sự, Hành chính, Hình sự, Điều 12)...",
    questions: LAW_QUESTIONS,
    ids: LAW_QUESTIONS.map((q) => q.id),
    byId: new Map(LAW_QUESTIONS.map((q) => [q.id, q]))
  }
};

// Thuật toán Fisher-Yates xáo trộn mảng
function fisherYatesShuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = a[i];
    a[i] = a[j];
    a[j] = tmp;
  }
  return a;
}

function createSubjectState(ids) {
  return {
    studyMode: "sequential", // "sequential" | "random"
    sessions: {
      sequential: {
        order: ids.slice(),
        answers: {},
        currentIndex: 0,
        listPage: 1
      },
      random: {
        order: fisherYatesShuffle(ids),
        answers: {},
        currentIndex: 0,
        listPage: 1
      }
    }
  };
}

// Trạng thái ứng dụng (2 môn độc lập: Laravel & Pháp luật)
let state = {
  activeSubject: "laravel", // "laravel" | "law"
  laravelTab: "bank",       // "bank" | "theory" | "mock"
  lawChapter: "all",        // "all" | "dansu" | "hanhchinh" | "hinhsu" | "tf" | "discussion"
  subjects: {
    laravel: createSubjectState(SUBJECTS.laravel.ids),
    law: createSubjectState(SUBJECTS.law.ids)
  },
  mode: "single",    // "single" | "list"
  filter: "all",     // "all" | "unanswered" | "wrong" | "correct"
  search: "",
  discussionSearch: "",
  discussionOpenAll: false,
  theorySearch: "",
  theoryFilter: "all",      // "all" | "unstudied" | "studied"
  theoryOpenAll: false,
  theoryStudied: {},
  activeMockExamId: null,   // null | "sample-original" | "mock-1".."mock-5" | "mock-random"
  mockProgress: {},
  randomMockConfig: null,
  showGrid: false,
  alwaysShowTips: false,
  theme: "light"
};

const THEORY_BY_ID = new Map(LARAVEL_THEORY_EXAMS.map((t) => [t.id, t]));
const MOCK_BY_ID = new Map(LARAVEL_MOCK_EXAMS.map((m) => [m.id, m]));
let theoryOpenedIds = new Set();
let theoryTipsOpenedIds = new Set();
let mockTimerInterval = null;
let mockTimerRunning = false;
let mockShowEssaySolutions = false;

function getMcqTip(q, subjectKey) {
  if (!q) return "";
  if (q.tip) return q.tip;
  if (typeof MEMORY_TIPS === "undefined" || !MEMORY_TIPS) return "";
  const sid = String(q.id);
  if (sid.startsWith("sample_")) {
    return (MEMORY_TIPS.sample && MEMORY_TIPS.sample[sid]) || "";
  }
  const sub = subjectKey || state.activeSubject;
  if (sub === "law") {
    return (MEMORY_TIPS.law && MEMORY_TIPS.law[sid]) || "";
  }
  const bankKey = String(q.bankId || q.id);
  return (MEMORY_TIPS.laravel && MEMORY_TIPS.laravel[bankKey]) || "";
}

function getDiscussionTip(d) {
  if (!d) return "";
  if (d.tip) return d.tip;
  if (typeof MEMORY_TIPS === "undefined" || !MEMORY_TIPS || !MEMORY_TIPS.lawDiscussions) return "";
  return MEMORY_TIPS.lawDiscussions[String(d.id)] || "";
}

function getTheoryItemTip(examId, subKey) {
  if (typeof MEMORY_TIPS === "undefined" || !MEMORY_TIPS || !MEMORY_TIPS.laravelTheory) return "";
  const examTips = MEMORY_TIPS.laravelTheory[String(examId)];
  return (examTips && examTips[subKey]) || "";
}

function formatTipTextHtml(tipText) {
  return escapeHtml(tipText)
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    .replace(/`([^`]+)`/g, '<code class="tip-inline-code">$1</code>');
}

function buildTipBoxHtml(tipText, label) {
  return '<span class="memory-tip-label">🧠 ' + escapeHtml(label || "Mẹo nhớ nhanh:") + "</span> " + formatTipTextHtml(tipText);
}

function getSubjectMeta(subjectKey) {
  return SUBJECTS[subjectKey || state.activeSubject];
}

function getSubjectState(subjectKey) {
  return state.subjects[subjectKey || state.activeSubject];
}

function getSession(studyModeKey, subjectKey) {
  const subState = getSubjectState(subjectKey);
  return subState.sessions[studyModeKey || subState.studyMode];
}

function isDiscussionView() {
  return state.activeSubject === "law" && state.lawChapter === "discussion";
}

function isTheoryView() {
  return state.activeSubject === "laravel" && state.laravelTab === "theory";
}

function isMockView() {
  return state.activeSubject === "laravel" && state.laravelTab === "mock";
}

function isSpecialView() {
  return isDiscussionView() || isTheoryView() || isMockView();
}

// DOM Elements
const elBrandIcon = document.getElementById("brandIcon");
const elBrandTitle = document.getElementById("brandTitle");
const elTotalSubtitle = document.getElementById("totalSubtitle");
const elActiveModeLabel = document.getElementById("activeModeLabel");

const elSubjectLaravelBtn = document.getElementById("subjectLaravelBtn");
const elSubjectLawBtn = document.getElementById("subjectLawBtn");
const elLaravelSubjectBadge = document.getElementById("laravelSubjectBadge");
const elLawSubjectBadge = document.getElementById("lawSubjectBadge");

const elLaravelTabsBar = document.getElementById("laravelTabsBar");
const elLawChaptersBar = document.getElementById("lawChaptersBar");
const elStudyModeSwitcher = document.getElementById("studyModeSwitcher");
const elStudySequentialBtn = document.getElementById("studySequentialBtn");
const elStudyRandomBtn = document.getElementById("studyRandomBtn");
const elSeqProgressBadge = document.getElementById("seqProgressBadge");
const elRandProgressBadge = document.getElementById("randProgressBadge");

const elStatCorrect = document.getElementById("statCorrect");
const elStatWrong = document.getElementById("statWrong");
const elStatDone = document.getElementById("statDone");
const elStatTotal = document.getElementById("statTotal");
const elStatPercent = document.getElementById("statPercent");
const elBarCorrect = document.getElementById("barCorrect");
const elBarWrong = document.getElementById("barWrong");

const elHeaderToolbar = document.getElementById("headerToolbar");
const elViewModeSegmented = document.getElementById("viewModeSegmented");
const elModeSingleBtn = document.getElementById("modeSingleBtn");
const elModeListBtn = document.getElementById("modeListBtn");
const elToggleGridBtn = document.getElementById("toggleGridBtn");
const elToggleTipsBtn = document.getElementById("toggleTipsBtn");
const elShuffleBtn = document.getElementById("shuffleBtn");
const elResetBtn = document.getElementById("resetBtn");
const elThemeBtn = document.getElementById("themeBtn");
const elThemeColorMeta = document.getElementById("themeColorMeta");

const elMockStickyBar = document.getElementById("mockStickyBar");
const elMockStickyTimer = document.getElementById("mockStickyTimer");
const elMockStickyProgress = document.getElementById("mockStickyProgress");
const elMockStickyNavBtn = document.getElementById("mockStickyNavBtn");
const elMockStickySubmitBtn = document.getElementById("mockStickySubmitBtn");

const elNavPanel = document.getElementById("navPanel");
const elCloseNavPanelBtn = document.getElementById("closeNavPanelBtn");
const elQuestionGrid = document.getElementById("questionGrid");
const elSearchInput = document.getElementById("searchInput");
const elCntAll = document.getElementById("cntAll");
const elCntUnanswered = document.getElementById("cntUnanswered");
const elCntWrong = document.getElementById("cntWrong");
const elCntCorrect = document.getElementById("cntCorrect");

const elQuizRoot = document.getElementById("quizRoot");
const elSingleNav = document.getElementById("singleNav");
const elPrevBtn = document.getElementById("prevBtn");
const elNextBtn = document.getElementById("nextBtn");
const elSingleCounter = document.getElementById("singleCounter");
const elListPagination = document.getElementById("listPagination");
const elKbdHint = document.getElementById("kbdHint");
const elScrollTopBtn = document.getElementById("scrollTopBtn");
const elToast = document.getElementById("toast");

let toastTimer = null;
function showToast(msg) {
  elToast.textContent = msg;
  elToast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => elToast.classList.remove("show"), 2300);
}

function serializeSubjectState(subState) {
  return {
    studyMode: subState.studyMode,
    sessions: {
      sequential: {
        answers: subState.sessions.sequential.answers,
        currentIndex: subState.sessions.sequential.currentIndex,
        listPage: subState.sessions.sequential.listPage
      },
      random: {
        order: subState.sessions.random.order,
        answers: subState.sessions.random.answers,
        currentIndex: subState.sessions.random.currentIndex,
        listPage: subState.sessions.random.listPage
      }
    }
  };
}

function hydrateSubjectState(targetSubState, savedSub, allIds) {
  if (!savedSub || typeof savedSub !== "object") return;
  const validIds = new Set(allIds);
  if (savedSub.studyMode === "sequential" || savedSub.studyMode === "random") {
    targetSubState.studyMode = savedSub.studyMode;
  }
  if (savedSub.sessions && savedSub.sessions.sequential) {
    const s = savedSub.sessions.sequential;
    if (s.answers && typeof s.answers === "object") targetSubState.sessions.sequential.answers = s.answers;
    if (typeof s.currentIndex === "number") {
      targetSubState.sessions.sequential.currentIndex = Math.max(0, Math.min(s.currentIndex, allIds.length - 1));
    }
    if (typeof s.listPage === "number" && s.listPage >= 1) {
      targetSubState.sessions.sequential.listPage = s.listPage;
    }
  }
  if (savedSub.sessions && savedSub.sessions.random) {
    const r = savedSub.sessions.random;
    if (Array.isArray(r.order) && r.order.length === allIds.length && r.order.every((id) => validIds.has(id))) {
      targetSubState.sessions.random.order = r.order;
    }
    if (r.answers && typeof r.answers === "object") targetSubState.sessions.random.answers = r.answers;
    if (typeof r.currentIndex === "number") {
      targetSubState.sessions.random.currentIndex = Math.max(0, Math.min(r.currentIndex, allIds.length - 1));
    }
    if (typeof r.listPage === "number" && r.listPage >= 1) {
      targetSubState.sessions.random.listPage = r.listPage;
    }
  }
}

// Lưu / tải trạng thái cả 2 môn vào localStorage (tương thích ngược dữ liệu Laravel cũ)
function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      activeSubject: state.activeSubject,
      laravelTab: state.laravelTab,
      lawChapter: state.lawChapter,
      subjects: {
        laravel: serializeSubjectState(state.subjects.laravel),
        law: serializeSubjectState(state.subjects.law)
      },
      theoryStudied: state.theoryStudied,
      activeMockExamId: state.activeMockExamId,
      mockProgress: state.mockProgress,
      randomMockConfig: state.randomMockConfig,
      mode: state.mode,
      alwaysShowTips: state.alwaysShowTips,
      theme: state.theme
    }));
  } catch (e) {
    // Bỏ qua nếu trình duyệt chặn storage
  }
}

function loadState() {
  try {
    const savedV3 = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (savedV3) {
      if (savedV3.activeSubject === "laravel" || savedV3.activeSubject === "law") {
        state.activeSubject = savedV3.activeSubject;
      }
      if (["bank", "theory", "mock"].includes(savedV3.laravelTab)) {
        state.laravelTab = savedV3.laravelTab;
      }
      if (["all", "dansu", "hanhchinh", "hinhsu", "tf", "discussion"].includes(savedV3.lawChapter)) {
        state.lawChapter = savedV3.lawChapter;
      }
      if (savedV3.subjects) {
        hydrateSubjectState(state.subjects.laravel, savedV3.subjects.laravel, SUBJECTS.laravel.ids);
        hydrateSubjectState(state.subjects.law, savedV3.subjects.law, SUBJECTS.law.ids);
      }
      if (savedV3.theoryStudied && typeof savedV3.theoryStudied === "object") {
        state.theoryStudied = savedV3.theoryStudied;
      }
      if (savedV3.mockProgress && typeof savedV3.mockProgress === "object") {
        state.mockProgress = savedV3.mockProgress;
      }
      if (savedV3.randomMockConfig && Array.isArray(savedV3.randomMockConfig.bankQuestionIds)) {
        state.randomMockConfig = savedV3.randomMockConfig;
      }
      if (typeof savedV3.activeMockExamId === "string" && (MOCK_BY_ID.has(savedV3.activeMockExamId) || (savedV3.activeMockExamId === "mock-random" && state.randomMockConfig))) {
        state.activeMockExamId = savedV3.activeMockExamId;
      }
      if (savedV3.mode === "single" || savedV3.mode === "list") {
        state.mode = savedV3.mode;
      }
      if (typeof savedV3.alwaysShowTips === "boolean") {
        state.alwaysShowTips = savedV3.alwaysShowTips;
      }
      if (savedV3.theme === "dark" || savedV3.theme === "light") {
        state.theme = savedV3.theme;
      }
      return;
    }

    // Di chuyển tự động tiến độ Laravel cũ (nếu có)
    const legacy = JSON.parse(localStorage.getItem(LEGACY_STORAGE_KEY));
    if (legacy) {
      hydrateSubjectState(state.subjects.laravel, legacy, SUBJECTS.laravel.ids);
      if (legacy.mode === "single" || legacy.mode === "list") state.mode = legacy.mode;
      if (legacy.theme === "dark" || legacy.theme === "light") state.theme = legacy.theme;
    }
  } catch (e) {
    // Bỏ qua lỗi dữ liệu cũ
  }
}

function matchesLawChapter(q) {
  if (state.activeSubject !== "law") return true;
  if (state.lawChapter === "all") return true;
  if (state.lawChapter === "tf") return q.type === "tf";
  return q.chapter === state.lawChapter;
}

// Lấy danh sách câu hỏi theo môn + chương + mục hiện tại + bộ lọc + tìm kiếm
function getFilteredQuestions() {
  const subMeta = getSubjectMeta();
  const session = getSession();
  const keyword = state.search.trim().toLowerCase();
  const result = [];
  let chapterSeqNum = 0;

  for (let idx = 0; idx < session.order.length; idx++) {
    const id = session.order[idx];
    const q = subMeta.byId.get(id);
    if (!q || !matchesLawChapter(q)) continue;
    chapterSeqNum++;

    const chosen = session.answers[id];
    const isAnswered = chosen !== undefined;
    const isCorrect = isAnswered && chosen === q.answer;

    if (state.filter === "unanswered" && isAnswered) continue;
    if (state.filter === "correct" && !isCorrect) continue;
    if (state.filter === "wrong" && (!isAnswered || isCorrect)) continue;

    if (keyword) {
      const extra = q.chapterLabel ? " " + q.chapterLabel : "";
      const tipStr = getMcqTip(q, state.activeSubject);
      const hay = (q.question + " " + q.options.join(" ") + extra + (tipStr ? " " + tipStr : "")).toLowerCase();
      if (!hay.includes(keyword)) continue;
    }

    result.push({ displayNum: chapterSeqNum, q });
  }
  return result;
}

// Tính thống kê cho 1 môn + 1 mục (có xét phạm vi chương đang chọn nếu đang ở Pháp luật)
function computeStats(studyModeKey, subjectKey, respectChapter) {
  const subKey = subjectKey || state.activeSubject;
  const subMeta = getSubjectMeta(subKey);
  const session = getSession(studyModeKey, subKey);
  let correct = 0;
  let wrong = 0;
  let total = 0;

  for (const q of subMeta.questions) {
    if (respectChapter && subKey === "law" && state.lawChapter !== "all" && state.lawChapter !== "discussion") {
      if (state.lawChapter === "tf" && q.type !== "tf") continue;
      if (state.lawChapter !== "tf" && q.chapter !== state.lawChapter) continue;
    }
    total++;
    const chosen = session.answers[q.id];
    if (chosen !== undefined) {
      if (chosen === q.answer) correct++;
      else wrong++;
    }
  }
  const done = correct + wrong;
  return { correct, wrong, done, total };
}

function updateStatsUI() {
  const subKey = state.activeSubject;
  const activeStats = computeStats(undefined, subKey, true);
  const seqStats = computeStats("sequential", subKey, true);
  const randStats = computeStats("random", subKey, true);

  // Cập nhật badge tổng của 2 môn trên Subject Switcher
  const laravelSeq = computeStats("sequential", "laravel", false);
  const laravelRand = computeStats("random", "laravel", false);
  const laravelBestDone = Math.max(laravelSeq.done, laravelRand.done);
  elLaravelSubjectBadge.textContent = laravelBestDone + "/" + SUBJECTS.laravel.questions.length;

  const lawSeq = computeStats("sequential", "law", false);
  const lawRand = computeStats("random", "law", false);
  const lawBestDone = Math.max(lawSeq.done, lawRand.done);
  elLawSubjectBadge.textContent = lawBestDone + "/" + SUBJECTS.law.questions.length;

  // Nếu đang ở mục 25 đề lý thuyết Laravel -> hiển thị tiến độ đã ôn trên thanh header
  if (isTheoryView()) {
    const total = LARAVEL_THEORY_EXAMS.length;
    const studied = LARAVEL_THEORY_EXAMS.filter((t) => state.theoryStudied[t.id]).length;
    elTotalSubtitle.textContent = total + " đề";
    elStatCorrect.textContent = studied;
    elStatWrong.textContent = 0;
    elStatDone.textContent = studied;
    elStatTotal.textContent = total;
    const rawPct = total ? (studied / total) * 100 : 0;
    elStatPercent.textContent = studied === 0 ? "0%" : Math.round(rawPct) + "%";
    elBarCorrect.style.width = rawPct + "%";
    elBarWrong.style.width = "0%";
    return;
  }

  // Nếu đang ở mục Thi thử Laravel -> hiển thị tiến độ bài thi thử
  if (isMockView()) {
    if (state.activeMockExamId) {
      const resolved = resolveMockExam(state.activeMockExamId);
      const prog = getMockProgress(state.activeMockExamId);
      const total = resolved ? resolved.mcqs.length : 30;
      let done = 0;
      let correct = 0;
      let wrong = 0;
      if (resolved) {
        resolved.mcqs.forEach((q, idx) => {
          const chosen = prog.answers[idx];
          if (chosen !== undefined) {
            done++;
            if (prog.submitted) {
              if (chosen === q.answer) correct++;
              else wrong++;
            }
          }
        });
      }
      elTotalSubtitle.textContent = total + " TN + 2 TL";
      elStatCorrect.textContent = prog.submitted ? correct : 0;
      elStatWrong.textContent = prog.submitted ? wrong : 0;
      elStatDone.textContent = done;
      elStatTotal.textContent = total;
      const rawPct = total ? (done / total) * 100 : 0;
      elStatPercent.textContent = done === 0 ? "0%" : Math.round(rawPct) + "%";
      if (prog.submitted) {
        elBarCorrect.style.width = (total ? (correct / total) * 100 : 0) + "%";
        elBarWrong.style.width = (total ? (wrong / total) * 100 : 0) + "%";
      } else {
        elBarCorrect.style.width = rawPct + "%";
        elBarWrong.style.width = "0%";
      }
    } else {
      const totalExams = LARAVEL_MOCK_EXAMS.length;
      const completed = LARAVEL_MOCK_EXAMS.filter((m) => state.mockProgress[m.id] && state.mockProgress[m.id].bestScore !== null && state.mockProgress[m.id].bestScore !== undefined).length;
      elTotalSubtitle.textContent = totalExams + "+ đề";
      elStatCorrect.textContent = completed;
      elStatWrong.textContent = 0;
      elStatDone.textContent = completed;
      elStatTotal.textContent = totalExams;
      const rawPct = totalExams ? (completed / totalExams) * 100 : 0;
      elStatPercent.textContent = completed === 0 ? "0%" : Math.round(rawPct) + "%";
      elBarCorrect.style.width = rawPct + "%";
      elBarWrong.style.width = "0%";
    }
    return;
  }

  const { correct, wrong, done, total } = activeStats;
  elTotalSubtitle.textContent = isDiscussionView() ? LAW_DISCUSSIONS.length : total;
  elStatCorrect.textContent = correct;
  elStatWrong.textContent = wrong;
  elStatDone.textContent = done;
  elStatTotal.textContent = total;
  const rawPct = total ? (done / total) * 100 : 0;
  const pctText = done === 0 ? "0%" : rawPct < 1 ? rawPct.toFixed(1) + "%" : Math.round(rawPct) + "%";
  elStatPercent.textContent = pctText;

  elBarCorrect.style.width = (total ? (correct / total) * 100 : 0) + "%";
  elBarWrong.style.width = (total ? (wrong / total) * 100 : 0) + "%";

  elCntAll.textContent = total;
  elCntUnanswered.textContent = total - done;
  elCntCorrect.textContent = correct;
  elCntWrong.textContent = wrong;

  elSeqProgressBadge.textContent = seqStats.done + "/" + seqStats.total;
  elRandProgressBadge.textContent = randStats.done + "/" + randStats.total;
}

function syncSubjectUI() {
  const isLaw = state.activeSubject === "law";
  const subMeta = getSubjectMeta();

  document.title = subMeta.pageTitle;
  elBrandIcon.textContent = subMeta.icon;
  elBrandIcon.classList.toggle("is-law", isLaw);
  elBrandTitle.textContent = subMeta.title;
  elSearchInput.placeholder = subMeta.placeholder;

  elSubjectLaravelBtn.classList.toggle("active", !isLaw);
  elSubjectLaravelBtn.setAttribute("aria-selected", String(!isLaw));
  elSubjectLawBtn.classList.toggle("active", isLaw);
  elSubjectLawBtn.setAttribute("aria-selected", String(isLaw));

  elLaravelTabsBar.classList.toggle("hidden", isLaw);
  document.querySelectorAll(".laravel-tab-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.ltab === state.laravelTab);
  });

  elLawChaptersBar.classList.toggle("hidden", !isLaw);
  document.querySelectorAll(".chapter-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.chapter === state.lawChapter);
  });

  const inSpecial = isSpecialView();
  if (elHeaderToolbar) elHeaderToolbar.classList.toggle("hidden", inSpecial);
  elStudyModeSwitcher.classList.toggle("hidden", inSpecial);
  elViewModeSegmented.classList.toggle("hidden", inSpecial);
  elToggleGridBtn.classList.toggle("hidden", inSpecial);
  if (elToggleTipsBtn) elToggleTipsBtn.classList.toggle("hidden", inSpecial);
  elResetBtn.classList.toggle("hidden", inSpecial);
  if (inSpecial) {
    elNavPanel.classList.add("hidden");
    elShuffleBtn.classList.add("hidden");
  } else {
    elNavPanel.classList.toggle("hidden", !state.showGrid);
  }
  syncMockStickyBar();
}

function setSingleNavVisible(visible) {
  elSingleNav.classList.toggle("hidden", !visible);
  document.body.classList.toggle("has-single-nav", Boolean(visible));
}

function syncMockStickyBar() {
  if (!elMockStickyBar) return;
  const active = isMockView() && Boolean(state.activeMockExamId);
  elMockStickyBar.classList.toggle("hidden", !active);
  if (!active) return;

  const resolved = resolveMockExam(state.activeMockExamId);
  const prog = getMockProgress(state.activeMockExamId);
  const total = resolved ? resolved.mcqs.length : 30;
  const answered = Object.keys(prog.answers || {}).length;

  if (elMockStickyTimer) {
    elMockStickyTimer.textContent = "⏱️ " + formatTimer(prog.remainingSeconds);
    elMockStickyTimer.classList.toggle("is-warning", prog.remainingSeconds <= 600 && !prog.submitted);
  }
  if (elMockStickyProgress) {
    elMockStickyProgress.textContent = prog.submitted ? "Đã nộp bài" : answered + "/" + total + " câu";
  }
  if (elMockStickySubmitBtn) {
    elMockStickySubmitBtn.classList.toggle("hidden", Boolean(prog.submitted));
  }
}

function syncStudyModeUI() {
  const subState = getSubjectState();
  const isSeq = subState.studyMode === "sequential";
  elStudySequentialBtn.classList.toggle("active", isSeq);
  elStudySequentialBtn.setAttribute("aria-selected", String(isSeq));
  elStudyRandomBtn.classList.toggle("active", !isSeq);
  elStudyRandomBtn.setAttribute("aria-selected", String(!isSeq));

  if (isDiscussionView()) {
    elActiveModeLabel.textContent = "Mục: Câu hỏi thảo luận Pháp luật";
    elShuffleBtn.classList.add("hidden");
  } else if (isTheoryView()) {
    elActiveModeLabel.textContent = "Mục: 25 Đề ôn tập lý thuyết Laravel";
    elShuffleBtn.classList.add("hidden");
  } else if (isMockView()) {
    elActiveModeLabel.textContent = state.activeMockExamId
      ? "Mục: Đang làm bài thi thử 90 phút"
      : "Mục: Thi thử Laravel (90 phút)";
    elShuffleBtn.classList.add("hidden");
  } else {
    elActiveModeLabel.textContent = isSeq ? "Chế độ: Theo thứ tự" : "Chế độ: Ngẫu nhiên câu";
    elShuffleBtn.classList.toggle("hidden", isSeq);
  }
}

// Escape HTML an toàn
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

// Định dạng nội dung câu hỏi (tách khối code nếu có xuống dòng)
function formatQuestionHtml(text) {
  if (!text.includes("\n")) {
    return escapeHtml(text);
  }
  const lines = text.split("\n");
  const firstLine = lines[0];
  const codeLines = lines.slice(1).join("\n");
  return escapeHtml(firstLine) + '<code class="q-code">' + escapeHtml(codeLines) + "</code>";
}

// Tạo phần tử thẻ câu hỏi
function createQuestionCard(entry, totalInScope) {
  const subState = getSubjectState();
  const session = getSession();
  const { displayNum, q } = entry;
  const chosen = session.answers[q.id];
  const isLocked = chosen !== undefined;

  const card = document.createElement("article");
  card.className = "question-card";
  card.dataset.qid = q.id;

  const meta = document.createElement("div");
  meta.className = "question-meta";

  let subTag = "";
  if (state.activeSubject === "law") {
    subTag = "Câu " + q.origNum + " · Trang sách " + q.page + " (PDF #" + q.pdfPage + ")";
  } else {
    subTag =
      subState.studyMode === "random"
        ? "Câu gốc #" + q.id + " · Trang PDF #" + q.page
        : "Trang gốc PDF #" + q.page;
  }

  const chapterChip = q.chapterLabel
    ? '<span class="q-chapter-chip">' + escapeHtml(q.chapterLabel) + "</span>"
    : "";

  meta.innerHTML =
    '<div class="q-meta-left">' +
      '<span class="q-badge">Câu ' + displayNum + " / " + totalInScope + "</span>" +
      chapterChip +
    "</div>" +
    '<span class="q-page-tag">' + escapeHtml(subTag) + "</span>";
  card.appendChild(meta);

  const qText = document.createElement("div");
  qText.className = "q-text";
  qText.innerHTML = formatQuestionHtml(q.question);
  card.appendChild(qText);

  const optsWrap = document.createElement("div");
  optsWrap.className = "options-list";

  q.options.forEach((optText, optIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "option-btn";
    btn.disabled = isLocked;

    let statusSymbol = "";
    if (isLocked) {
      if (optIdx === q.answer) {
        btn.classList.add("is-correct");
        statusSymbol = "✓";
      } else if (optIdx === chosen && chosen !== q.answer) {
        btn.classList.add("is-wrong");
        statusSymbol = "✗";
      } else {
        btn.classList.add("is-dimmed");
      }
    }

    btn.innerHTML =
      '<span class="option-letter">' + LETTERS[optIdx] + "</span>" +
      '<span class="option-text">' + escapeHtml(optText) + "</span>" +
      '<span class="option-status" aria-hidden="true">' + statusSymbol + "</span>";

    btn.addEventListener("click", () => handleSelectOption(q.id, optIdx, card));
    optsWrap.appendChild(btn);
  });

  card.appendChild(optsWrap);

  const tipText = getMcqTip(q, state.activeSubject);

  // Nút xem mẹo nhớ nhanh (ẩn khi đã trả lời hoặc đang bật chế độ luôn hiện mẹo)
  if (tipText) {
    const tipActionRow = document.createElement("div");
    tipActionRow.className = "tip-action-row" + (isLocked || state.alwaysShowTips ? " hidden" : "");

    const tipBtn = document.createElement("button");
    tipBtn.type = "button";
    tipBtn.className = "btn btn-tip-inline";
    tipBtn.textContent = "🧠 Xem mẹo nhớ";
    tipActionRow.appendChild(tipBtn);
    card.appendChild(tipActionRow);

    // Hộp giải thích sau khi chọn
    const exp = document.createElement("div");
    exp.className = "explanation";
    if (isLocked) {
      const isRight = chosen === q.answer;
      exp.classList.add("show", isRight ? "exp-correct" : "exp-wrong");
      exp.innerHTML = buildExplanationHtml(q, isRight);
    }
    card.appendChild(exp);

    // Hộp mẹo học thuộc nhanh
    const tipBox = document.createElement("div");
    tipBox.className = "memory-tip-box" + (isLocked || state.alwaysShowTips ? " show" : "");
    tipBox.innerHTML = buildTipBoxHtml(tipText);
    card.appendChild(tipBox);

    tipBtn.addEventListener("click", () => {
      const shown = tipBox.classList.toggle("show");
      tipBtn.classList.toggle("active", shown);
      tipBtn.textContent = shown ? "▲ Ẩn mẹo nhớ" : "🧠 Xem mẹo nhớ";
    });
  } else {
    // Hộp giải thích sau khi chọn
    const exp = document.createElement("div");
    exp.className = "explanation";
    if (isLocked) {
      const isRight = chosen === q.answer;
      exp.classList.add("show", isRight ? "exp-correct" : "exp-wrong");
      exp.innerHTML = buildExplanationHtml(q, isRight);
    }
    card.appendChild(exp);
  }

  return card;
}

function buildExplanationHtml(q, isRight) {
  let verdict;
  if (isRight) {
    verdict = "✓ Chính xác!";
  } else if (q.type === "tf") {
    verdict = "✗ Chưa đúng — Đáp án đúng là: " + escapeHtml(q.options[q.answer]) + ".";
  } else {
    verdict = "✗ Chưa đúng — Đáp án đúng là " + LETTERS[q.answer] + ".";
  }
  const detail = q.explanation ? " " + escapeHtml(q.explanation) : "";
  return "<strong>" + verdict + "</strong>" + detail;
}

// Xử lý chấm điểm tức thì & khóa câu hỏi
function handleSelectOption(qid, selectedIdx, cardEl) {
  const subMeta = getSubjectMeta();
  const session = getSession();
  if (session.answers[qid] !== undefined) return;

  const q = subMeta.byId.get(qid);
  session.answers[qid] = selectedIdx;
  saveState();

  const buttons = cardEl.querySelectorAll(".option-btn");
  buttons.forEach((btn, idx) => {
    btn.disabled = true;
    const statusEl = btn.querySelector(".option-status");
    if (idx === q.answer) {
      btn.classList.add("is-correct");
      statusEl.textContent = "✓";
    } else if (idx === selectedIdx && selectedIdx !== q.answer) {
      btn.classList.add("is-wrong");
      statusEl.textContent = "✗";
    } else {
      btn.classList.add("is-dimmed");
    }
  });

  const exp = cardEl.querySelector(".explanation");
  const isRight = selectedIdx === q.answer;
  exp.classList.add("show", isRight ? "exp-correct" : "exp-wrong");
  exp.innerHTML = buildExplanationHtml(q, isRight);

  const tipActionRow = cardEl.querySelector(".tip-action-row");
  if (tipActionRow) tipActionRow.classList.add("hidden");
  const tipBox = cardEl.querySelector(".memory-tip-box");
  if (tipBox) tipBox.classList.add("show");

  updateStatsUI();
  if (state.showGrid) renderQuestionGrid();
}

// Chỉ trừ chiều cao header khi header thực sự đang ghim (sticky/fixed)
function getStickyHeaderOffset() {
  const headerEl = document.querySelector(".sticky-header");
  if (!headerEl) return 0;
  const position = window.getComputedStyle(headerEl).position;
  if (position !== "sticky" && position !== "fixed") return 0;
  return headerEl.getBoundingClientRect().height;
}

// Cuộn mượt tới đúng thẻ câu hỏi (tự động trừ chiều cao thanh header nếu đang ghim)
function scrollToQuestionCard(qid) {
  const card = qid !== undefined
    ? elQuizRoot.querySelector('[data-qid="' + qid + '"]')
    : elQuizRoot.querySelector(".question-card");
  if (!card) return;

  const headerHeight = getStickyHeaderOffset();
  const cardTop = card.getBoundingClientRect().top + window.scrollY;
  const targetY = Math.max(0, cardTop - headerHeight - 14);
  window.scrollTo({ top: targetY, behavior: "smooth" });

  card.classList.remove("is-jump-target");
  void card.offsetWidth;
  card.classList.add("is-jump-target");
  setTimeout(() => card.classList.remove("is-jump-target"), 1100);
}

// Vẽ lưới mục lục chọn nhanh câu hỏi
function renderQuestionGrid() {
  const session = getSession();
  const filtered = getFilteredQuestions();
  const prevScrollTop = elQuestionGrid.scrollTop;
  elQuestionGrid.innerHTML = "";
  if (filtered.length === 0) {
    elQuestionGrid.innerHTML = '<div style="grid-column:1/-1;color:var(--text-muted);font-size:13px;padding:8px 0;">Không có câu hỏi nào phù hợp bộ lọc.</div>';
    return;
  }

  const frag = document.createDocumentFragment();
  filtered.forEach((entry, fIdx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "q-dot";
    btn.textContent = entry.displayNum;

    const chosen = session.answers[entry.q.id];
    if (chosen !== undefined) {
      btn.classList.add(chosen === entry.q.answer ? "correct" : "wrong");
    }
    if (state.mode === "single" && fIdx === session.currentIndex) {
      btn.classList.add("current");
    }

    btn.addEventListener("click", () => {
      if (window.innerWidth <= 640 && state.showGrid) {
        state.showGrid = false;
        elNavPanel.classList.add("hidden");
      }
      if (state.mode === "single") {
        session.currentIndex = fIdx;
        saveState();
        renderQuiz();
        requestAnimationFrame(() => scrollToQuestionCard(entry.q.id));
      } else {
        const targetPage = Math.floor(fIdx / LIST_PAGE_SIZE) + 1;
        session.listPage = targetPage;
        saveState();
        renderQuiz();
        requestAnimationFrame(() => scrollToQuestionCard(entry.q.id));
      }
    });
    frag.appendChild(btn);
  });
  elQuestionGrid.appendChild(frag);
  elQuestionGrid.scrollTop = prevScrollTop;
}

// Vẽ phân trang cho chế độ Danh sách
function renderListPagination(totalItems) {
  const session = getSession();
  const totalPages = Math.max(1, Math.ceil(totalItems / LIST_PAGE_SIZE));
  if (session.listPage > totalPages) session.listPage = totalPages;

  elListPagination.innerHTML = "";
  if (totalPages <= 1) {
    elListPagination.classList.add("hidden");
    return;
  }
  elListPagination.classList.remove("hidden");

  const prev = document.createElement("button");
  prev.className = "btn";
  prev.textContent = "← Trang trước";
  prev.disabled = session.listPage <= 1;
  prev.addEventListener("click", () => {
    session.listPage--;
    saveState();
    renderQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  const info = document.createElement("span");
  info.className = "nav-center-info";
  info.textContent = "Trang " + session.listPage + " / " + totalPages + " (" + totalItems + " câu)";

  const next = document.createElement("button");
  next.className = "btn btn-primary";
  next.textContent = "Trang sau →";
  next.disabled = session.listPage >= totalPages;
  next.addEventListener("click", () => {
    session.listPage++;
    saveState();
    renderQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });

  elListPagination.append(prev, info, next);
}

// Vẽ mục Câu hỏi thảo luận môn Pháp luật (13 câu)
function renderDiscussionView() {
  setSingleNavVisible(false);
  elListPagination.classList.add("hidden");
  elKbdHint.classList.add("hidden");
  syncMockStickyBar();
  elQuizRoot.innerHTML = "";

  const toolbar = document.createElement("div");
  toolbar.className = "discussion-toolbar";
  toolbar.innerHTML =
    '<div style="font-size:13.5px;font-weight:700;color:var(--text);">💬 13 Câu hỏi thảo luận &amp; tình huống (Dân sự · Hành chính · Hình sự)</div>' +
    '<div class="discussion-toolbar-controls">' +
      '<input id="discSearchInput" class="search-input" type="search" placeholder="Tìm tình huống thảo luận..." value="' + escapeHtml(state.discussionSearch) + '" />' +
      '<button id="toggleAllGuidesBtn" class="btn btn-primary" type="button">' + (state.discussionOpenAll ? "Ẩn tất cả gợi ý" : "Hiện tất cả gợi ý") + "</button>" +
    "</div>";
  elQuizRoot.appendChild(toolbar);

  const kw = state.discussionSearch.trim().toLowerCase();
  const items = LAW_DISCUSSIONS.filter((d) => {
    if (!kw) return true;
    const tipStr = getDiscussionTip(d);
    return (d.question + " " + d.guide + " " + d.chapterLabel + (tipStr ? " " + tipStr : "")).toLowerCase().includes(kw);
  });

  if (items.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<strong>Không tìm thấy câu hỏi thảo luận phù hợp.</strong>";
    elQuizRoot.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    items.forEach((d) => {
      const card = document.createElement("article");
      card.className = "discussion-card";

      const meta = document.createElement("div");
      meta.className = "question-meta";
      meta.innerHTML =
        '<div class="q-meta-left">' +
          '<span class="q-badge">Thảo luận #' + d.id + "</span>" +
          '<span class="q-chapter-chip">' + escapeHtml(d.chapterLabel) + " · Câu " + d.num + "</span>" +
        "</div>" +
        '<span class="q-page-tag">Trang sách ' + d.page + " (PDF #" + d.pdfPage + ")</span>";
      card.appendChild(meta);

      const qDiv = document.createElement("div");
      qDiv.className = "discussion-question";
      qDiv.textContent = d.question;
      card.appendChild(qDiv);

      const actionsRow = document.createElement("div");
      actionsRow.className = "discussion-actions";

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn";
      toggleBtn.textContent = state.discussionOpenAll ? "▲ Ẩn gợi ý trả lời" : "▼ Xem gợi ý trả lời";
      actionsRow.appendChild(toggleBtn);

      const tipText = getDiscussionTip(d);
      let tipBtn = null;
      let tipBox = null;
      if (tipText) {
        tipBtn = document.createElement("button");
        tipBtn.type = "button";
        tipBtn.className = "btn btn-tip-inline" + (state.discussionOpenAll ? " active" : "");
        tipBtn.textContent = state.discussionOpenAll ? "▲ Ẩn mẹo nhớ" : "🧠 Mẹo nhớ ý chính";
        actionsRow.appendChild(tipBtn);

        tipBox = document.createElement("div");
        tipBox.className = "memory-tip-box" + (state.discussionOpenAll ? " show" : "");
        tipBox.innerHTML = buildTipBoxHtml(tipText, "Mẹo nhớ ý chính:");

        tipBtn.addEventListener("click", () => {
          const isShown = tipBox.classList.toggle("show");
          tipBtn.classList.toggle("active", isShown);
          tipBtn.textContent = isShown ? "▲ Ẩn mẹo nhớ" : "🧠 Mẹo nhớ ý chính";
        });
      }

      const guideDiv = document.createElement("div");
      guideDiv.className = "discussion-guide" + (state.discussionOpenAll ? " show" : "");
      guideDiv.textContent = d.guide;

      toggleBtn.addEventListener("click", () => {
        const isShown = guideDiv.classList.toggle("show");
        toggleBtn.textContent = isShown ? "▲ Ẩn gợi ý trả lời" : "▼ Xem gợi ý trả lời";
        if (isShown && tipBox && tipBtn) {
          tipBox.classList.add("show");
          tipBtn.classList.add("active");
          tipBtn.textContent = "▲ Ẩn mẹo nhớ";
        }
      });

      card.appendChild(actionsRow);
      if (tipBox) card.appendChild(tipBox);
      card.appendChild(guideDiv);
      frag.appendChild(card);
    });
    elQuizRoot.appendChild(frag);
  }

  const discSearch = document.getElementById("discSearchInput");
  discSearch.addEventListener("input", (e) => {
    state.discussionSearch = e.target.value;
    renderDiscussionView();
    const nextInput = document.getElementById("discSearchInput");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    }
  });

  document.getElementById("toggleAllGuidesBtn").addEventListener("click", () => {
    state.discussionOpenAll = !state.discussionOpenAll;
    renderDiscussionView();
  });
}

// =========================================================================
// MỤC 25 ĐỀ ÔN TẬP LÝ THUYẾT LARAVEL (THI VIẾT)
// =========================================================================
function scrollToElement(el) {
  if (!el) return;
  const headerHeight = getStickyHeaderOffset();
  const top = el.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top: Math.max(0, top - headerHeight - 14), behavior: "smooth" });
  el.classList.remove("is-jump-target");
  void el.offsetWidth;
  el.classList.add("is-jump-target");
  setTimeout(() => el.classList.remove("is-jump-target"), 1100);
}

function renderLaravelTheoryView() {
  stopMockTimer();
  setSingleNavVisible(false);
  elListPagination.classList.add("hidden");
  elKbdHint.classList.add("hidden");
  syncMockStickyBar();
  elQuizRoot.innerHTML = "";

  const totalCount = LARAVEL_THEORY_EXAMS.length;
  const studiedCount = LARAVEL_THEORY_EXAMS.filter((t) => state.theoryStudied[t.id]).length;
  const unstudiedCount = totalCount - studiedCount;

  const toolbar = document.createElement("div");
  toolbar.className = "theory-toolbar";
  toolbar.innerHTML =
    '<div class="theory-toolbar-row">' +
      '<div style="font-size:14px;font-weight:800;color:var(--text);">✍️ 25 Đề Ôn Tập Thi Viết Lý Thuyết Laravel (Đã ôn: ' + studiedCount + "/" + totalCount + ")</div>" +
      '<div class="theory-toolbar-controls">' +
        '<input id="theorySearchInput" class="search-input" type="search" placeholder="Tìm chủ đề, từ khóa (vd: Policy, Sanctum, Transaction)..." value="' + escapeHtml(state.theorySearch) + '" />' +
        '<button id="toggleAllTheoryBtn" class="btn btn-primary" type="button">' + (state.theoryOpenAll ? "▲ Ẩn tất cả lời giải" : "▼ Hiện tất cả lời giải") + "</button>" +
      "</div>" +
    "</div>" +
    '<div class="theory-toolbar-row">' +
      '<div class="filter-pills">' +
        '<button class="filter-pill' + (state.theoryFilter === "all" ? " active" : "") + '" data-tfilter="all" type="button">Tất cả (' + totalCount + ")</button>" +
        '<button class="filter-pill' + (state.theoryFilter === "unstudied" ? " active" : "") + '" data-tfilter="unstudied" type="button">Chưa ôn (' + unstudiedCount + ")</button>" +
        '<button class="filter-pill' + (state.theoryFilter === "studied" ? " active" : "") + '" data-tfilter="studied" type="button">Đã ôn (' + studiedCount + ")</button>" +
      "</div>" +
      '<span style="font-size:12px;color:var(--text-muted);">Chọn nhanh số đề bên dưới để nhảy tới đề tương ứng</span>' +
    "</div>" +
    '<div class="theory-quick-grid" id="theoryQuickGrid"></div>';
  elQuizRoot.appendChild(toolbar);

  const quickGrid = toolbar.querySelector("#theoryQuickGrid");
  LARAVEL_THEORY_EXAMS.forEach((exam) => {
    const jbtn = document.createElement("button");
    jbtn.type = "button";
    jbtn.className = "theory-jump-btn" + (state.theoryStudied[exam.id] ? " is-done" : "");
    jbtn.textContent = exam.id;
    jbtn.title = "Đề " + exam.id + ": " + exam.title;
    jbtn.addEventListener("click", () => {
      const target = document.getElementById("theory-exam-" + exam.id);
      if (target) {
        scrollToElement(target);
      } else {
        state.theoryFilter = "all";
        state.theorySearch = "";
        renderLaravelTheoryView();
        requestAnimationFrame(() => scrollToElement(document.getElementById("theory-exam-" + exam.id)));
      }
    });
    quickGrid.appendChild(jbtn);
  });

  const kw = state.theorySearch.trim().toLowerCase();
  const filtered = LARAVEL_THEORY_EXAMS.filter((exam) => {
    const isStudied = Boolean(state.theoryStudied[exam.id]);
    if (state.theoryFilter === "studied" && !isStudied) return false;
    if (state.theoryFilter === "unstudied" && isStudied) return false;
    if (!kw) return true;
    const hay = (
      "đề " + exam.id + " " +
      exam.title + " " +
      exam.tags.join(" ") + " " +
      exam.parts.map((p) => p.items.map((it) => it.prompt + " " + it.solutionNote + " " + it.solutionCode + " " + getTheoryItemTip(exam.id, p.num + it.label)).join(" ")).join(" ")
    ).toLowerCase();
    return hay.includes(kw);
  });

  if (filtered.length === 0) {
    const empty = document.createElement("div");
    empty.className = "empty-state";
    empty.innerHTML = "<strong>Không tìm thấy đề ôn tập phù hợp.</strong><br/>Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm.";
    elQuizRoot.appendChild(empty);
  } else {
    const frag = document.createDocumentFragment();
    filtered.forEach((exam) => {
      const isStudied = Boolean(state.theoryStudied[exam.id]);
      const isOpen = state.theoryOpenAll || theoryOpenedIds.has(exam.id);
      const isTipsOpen = isOpen || theoryTipsOpenedIds.has(exam.id);

      const card = document.createElement("article");
      card.className = "theory-card" + (isStudied ? " is-studied" : "");
      card.id = "theory-exam-" + exam.id;

      const meta = document.createElement("div");
      meta.className = "question-meta";
      meta.innerHTML =
        '<div class="q-meta-left">' +
          '<span class="q-badge">ĐỀ ÔN TẬP SỐ ' + exam.id + "</span>" +
          '<span class="q-page-tag">Trang PDF #' + exam.page + " · 2 câu (4 ý)</span>" +
        "</div>";

      const studiedBtn = document.createElement("button");
      studiedBtn.type = "button";
      studiedBtn.className = "btn btn-studied" + (isStudied ? " active" : "");
      studiedBtn.textContent = isStudied ? "✓ Đã ôn xong" : "○ Đánh dấu đã ôn";
      studiedBtn.addEventListener("click", () => {
        if (state.theoryStudied[exam.id]) delete state.theoryStudied[exam.id];
        else state.theoryStudied[exam.id] = true;
        saveState();
        updateStatsUI();
        renderLaravelTheoryView();
      });
      meta.appendChild(studiedBtn);
      card.appendChild(meta);

      const titleEl = document.createElement("div");
      titleEl.className = "theory-title";
      titleEl.textContent = exam.title;
      card.appendChild(titleEl);

      const tagsEl = document.createElement("div");
      tagsEl.className = "theory-tags";
      exam.tags.forEach((tag) => {
        const sp = document.createElement("span");
        sp.className = "theory-tag";
        sp.textContent = tag;
        tagsEl.appendChild(sp);
      });
      card.appendChild(tagsEl);

      const solutionWraps = [];
      const tipBoxes = [];
      exam.parts.forEach((part) => {
        const partBox = document.createElement("div");
        partBox.className = "theory-part";

        const heading = document.createElement("div");
        heading.className = "theory-part-heading";
        heading.textContent = "Câu " + part.num + ":";
        partBox.appendChild(heading);

        part.items.forEach((item) => {
          const subKey = part.num + item.label;
          const itemDiv = document.createElement("div");
          itemDiv.className = "theory-item";

          const promptDiv = document.createElement("div");
          promptDiv.className = "theory-item-prompt";
          promptDiv.innerHTML = "<strong>" + escapeHtml(item.label) + ".</strong> " + escapeHtml(item.prompt);
          itemDiv.appendChild(promptDiv);

          const tipText = getTheoryItemTip(exam.id, subKey);
          if (tipText) {
            const tipBox = document.createElement("div");
            tipBox.className = "memory-tip-box theory-tip-box" + (isTipsOpen ? " show" : "");
            tipBox.innerHTML = buildTipBoxHtml(tipText, "Mẹo nhớ ý " + subKey + ":");
            tipBoxes.push(tipBox);
            itemDiv.appendChild(tipBox);
          }

          const solWrap = document.createElement("div");
          solWrap.className = "theory-solution-wrap" + (isOpen ? " show" : "");
          solWrap.innerHTML =
            '<div class="theory-solution-note"><strong>💡 Gợi ý ý ' + subKey + ":</strong> " + escapeHtml(item.solutionNote) + "</div>" +
            '<code class="q-code">' + escapeHtml(item.solutionCode) + "</code>";
          solutionWraps.push(solWrap);
          itemDiv.appendChild(solWrap);

          partBox.appendChild(itemDiv);
        });

        card.appendChild(partBox);
      });

      const actions = document.createElement("div");
      actions.className = "theory-card-actions";

      const leftActions = document.createElement("div");
      leftActions.className = "theory-left-actions";

      const toggleSolBtn = document.createElement("button");
      toggleSolBtn.type = "button";
      toggleSolBtn.className = "btn";
      toggleSolBtn.textContent = isOpen ? "▲ Ẩn lời giải mẫu" : "▼ Xem lời giải mẫu (Câu 1 & 2)";

      let toggleTipBtn = null;
      if (tipBoxes.length > 0) {
        toggleTipBtn = document.createElement("button");
        toggleTipBtn.type = "button";
        toggleTipBtn.className = "btn btn-tip-inline" + (isTipsOpen ? " active" : "");
        toggleTipBtn.textContent = isTipsOpen ? "▲ Ẩn mẹo nhớ" : "🧠 Xem mẹo nhớ nhanh";
        toggleTipBtn.addEventListener("click", () => {
          const currentlyShown = tipBoxes[0] && tipBoxes[0].classList.contains("show");
          if (currentlyShown) {
            theoryTipsOpenedIds.delete(exam.id);
            tipBoxes.forEach((b) => b.classList.remove("show"));
            toggleTipBtn.classList.remove("active");
            toggleTipBtn.textContent = "🧠 Xem mẹo nhớ nhanh";
          } else {
            theoryTipsOpenedIds.add(exam.id);
            tipBoxes.forEach((b) => b.classList.add("show"));
            toggleTipBtn.classList.add("active");
            toggleTipBtn.textContent = "▲ Ẩn mẹo nhớ";
          }
        });
      }

      toggleSolBtn.addEventListener("click", () => {
        const currentlyOpen = solutionWraps[0] && solutionWraps[0].classList.contains("show");
        if (currentlyOpen) {
          if (state.theoryOpenAll) {
            state.theoryOpenAll = false;
            const toggleAllBtn = document.getElementById("toggleAllTheoryBtn");
            if (toggleAllBtn) toggleAllBtn.textContent = "▼ Hiện tất cả lời giải";
          }
          theoryOpenedIds.delete(exam.id);
          solutionWraps.forEach((w) => w.classList.remove("show"));
          toggleSolBtn.textContent = "▼ Xem lời giải mẫu (Câu 1 & 2)";
        } else {
          theoryOpenedIds.add(exam.id);
          solutionWraps.forEach((w) => w.classList.add("show"));
          toggleSolBtn.textContent = "▲ Ẩn lời giải mẫu";
          if (tipBoxes.length > 0 && toggleTipBtn) {
            theoryTipsOpenedIds.add(exam.id);
            tipBoxes.forEach((b) => b.classList.add("show"));
            toggleTipBtn.classList.add("active");
            toggleTipBtn.textContent = "▲ Ẩn mẹo nhớ";
          }
        }
      });

      leftActions.appendChild(toggleSolBtn);
      if (toggleTipBtn) leftActions.appendChild(toggleTipBtn);
      actions.appendChild(leftActions);
      card.appendChild(actions);

      frag.appendChild(card);
    });
    elQuizRoot.appendChild(frag);
  }

  const searchEl = document.getElementById("theorySearchInput");
  searchEl.addEventListener("input", (e) => {
    state.theorySearch = e.target.value;
    renderLaravelTheoryView();
    const nextInput = document.getElementById("theorySearchInput");
    if (nextInput) {
      nextInput.focus();
      nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
    }
  });

  document.getElementById("toggleAllTheoryBtn").addEventListener("click", () => {
    state.theoryOpenAll = !state.theoryOpenAll;
    theoryOpenedIds = state.theoryOpenAll ? new Set(LARAVEL_THEORY_EXAMS.map((t) => t.id)) : new Set();
    theoryTipsOpenedIds = state.theoryOpenAll ? new Set(LARAVEL_THEORY_EXAMS.map((t) => t.id)) : new Set();
    renderLaravelTheoryView();
  });

  toolbar.querySelectorAll("[data-tfilter]").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.theoryFilter = btn.dataset.tfilter;
      renderLaravelTheoryView();
    });
  });
}

// =========================================================================
// MỤC THI THỬ LARAVEL 90 PHÚT (ĐỀ MẪU GỐC + 5 ĐỀ NGÂN HÀNG + NGẪU NHIÊN)
// =========================================================================
const RANDOM_MOCK_BUCKETS = [
  [101, 160, 4], [161, 200, 3], [201, 260, 4], [261, 300, 3],
  [301, 360, 4], [361, 420, 3], [421, 460, 3], [461, 484, 2],
  [72, 100, 2],  [1, 71, 2]
];

function generateRandomMockConfig() {
  const bankQuestionIds = [];
  RANDOM_MOCK_BUCKETS.forEach(([lo, hi, cnt]) => {
    const pool = [];
    for (let id = lo; id <= hi; id++) {
      if (SUBJECTS.laravel.byId.has(id)) pool.push(id);
    }
    const picked = fisherYatesShuffle(pool).slice(0, cnt);
    bankQuestionIds.push(...picked);
  });
  const randomTheory = LARAVEL_THEORY_EXAMS[Math.floor(Math.random() * LARAVEL_THEORY_EXAMS.length)];
  return {
    bankQuestionIds: fisherYatesShuffle(bankQuestionIds),
    theoryExamId: randomTheory.id,
    generatedAt: new Date().toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })
  };
}

function resolveMockExam(examId) {
  if (examId === "mock-random") {
    if (!state.randomMockConfig) {
      state.randomMockConfig = generateRandomMockConfig();
    }
    const cfg = state.randomMockConfig;
    const mcqs = cfg.bankQuestionIds
      .map((id, idx) => {
        const src = SUBJECTS.laravel.byId.get(id);
        return src ? { ...src, num: idx + 1, bankId: src.id } : null;
      })
      .filter(Boolean);
    const theoryExam = THEORY_BY_ID.get(cfg.theoryExamId) || LARAVEL_THEORY_EXAMS[0];
    return {
      id: "mock-random",
      code: "ĐỀ NGẪU NHIÊN",
      isOfficialSample: false,
      isRandom: true,
      title: "Đề Thi Thử Ngẫu Nhiên — Ngân Hàng Laravel",
      subtitle: "Tạo lúc " + cfg.generatedAt + " · 30 câu phân tầng 10 chuyên đề + Tự luận Đề " + theoryExam.id,
      durationMinutes: 90,
      mcqs,
      theoryExam
    };
  }

  const def = MOCK_BY_ID.get(examId);
  if (!def) return null;
  let mcqs;
  if (def.mcqQuestions) {
    mcqs = def.mcqQuestions.map((q, idx) => ({ ...q, num: idx + 1 }));
  } else {
    mcqs = def.bankQuestionIds
      .map((id, idx) => {
        const src = SUBJECTS.laravel.byId.get(id);
        return src ? { ...src, num: idx + 1, bankId: src.id } : null;
      })
      .filter(Boolean);
  }
  const theoryExam = THEORY_BY_ID.get(def.theoryExamId) || LARAVEL_THEORY_EXAMS[0];
  return {
    ...def,
    isRandom: false,
    mcqs,
    theoryExam
  };
}

function getMockProgress(examId) {
  if (!state.mockProgress[examId]) {
    state.mockProgress[examId] = {
      answers: {},
      submitted: false,
      remainingSeconds: 90 * 60,
      essayDrafts: {},
      essayGrades: {},
      bestScore: null
    };
  }
  return state.mockProgress[examId];
}

function formatTimer(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return String(mins).padStart(2, "0") + ":" + String(secs).padStart(2, "0");
}

function computeMockScores(resolved, prog) {
  let correct = 0;
  let answered = 0;
  resolved.mcqs.forEach((q, idx) => {
    const chosen = prog.answers[idx];
    if (chosen !== undefined) {
      answered++;
      if (chosen === q.answer) correct++;
    }
  });
  const mcqScore = Math.round(correct * 0.2 * 10) / 10; // 30 * 0.2 = 6.0
  const essayKeys = ["1a", "1b", "2a", "2b"];
  let essayScore = 0;
  let essayGradedCount = 0;
  essayKeys.forEach((k) => {
    if (typeof prog.essayGrades[k] === "number") {
      essayScore += prog.essayGrades[k];
      essayGradedCount++;
    }
  });
  essayScore = Math.round(essayScore * 10) / 10;
  const totalScore = Math.round((mcqScore + essayScore) * 10) / 10;
  return { correct, answered, wrong: answered - correct, mcqScore, essayScore, essayGradedCount, totalScore };
}

function getRankLabel(totalScore) {
  if (totalScore >= 9.0) return "Xuất sắc";
  if (totalScore >= 8.0) return "Giỏi";
  if (totalScore >= 6.5) return "Khá";
  if (totalScore >= 5.0) return "Trung bình";
  return "Cần ôn thêm";
}

function stopMockTimer() {
  if (mockTimerInterval) {
    clearInterval(mockTimerInterval);
    mockTimerInterval = null;
  }
  mockTimerRunning = false;
}

function startMockTimer(examId) {
  stopMockTimer();
  const prog = getMockProgress(examId);
  if (prog.submitted || prog.remainingSeconds <= 0) return;

  mockTimerRunning = true;
  mockTimerInterval = setInterval(() => {
    if (!isMockView() || state.activeMockExamId !== examId) {
      stopMockTimer();
      return;
    }
    const p = getMockProgress(examId);
    if (p.submitted) {
      stopMockTimer();
      return;
    }
    p.remainingSeconds = Math.max(0, p.remainingSeconds - 1);
    const timerText = document.getElementById("mockTimerText");
    const timerBox = document.getElementById("mockTimerBox");
    const formatted = formatTimer(p.remainingSeconds);
    const isWarn = p.remainingSeconds <= 600;
    if (timerText) timerText.textContent = formatted;
    if (timerBox) timerBox.classList.toggle("is-warning", isWarn);
    if (elMockStickyTimer) {
      elMockStickyTimer.textContent = "⏱️ " + formatted;
      elMockStickyTimer.classList.toggle("is-warning", isWarn);
    }

    if (p.remainingSeconds % 5 === 0) saveState();
    if (p.remainingSeconds <= 0) {
      stopMockTimer();
      submitMockExam(examId, true);
    }
  }, 1000);
}

function submitMockExam(examId, isAutoTimeout) {
  const resolved = resolveMockExam(examId);
  if (!resolved) return;
  const prog = getMockProgress(examId);
  prog.submitted = true;
  mockShowEssaySolutions = true;
  stopMockTimer();

  const scores = computeMockScores(resolved, prog);
  if (prog.bestScore === null || prog.bestScore === undefined || scores.totalScore > prog.bestScore) {
    prog.bestScore = scores.totalScore;
  }
  saveState();
  updateStatsUI();
  renderLaravelMockView();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(
    isAutoTimeout
      ? "⏰ Hết giờ 90 phút! Đã tự động nộp bài — Trắc nghiệm: " + scores.mcqScore.toFixed(1) + "/6.0 điểm"
      : "✅ Đã nộp bài! Trắc nghiệm: " + scores.correct + "/30 (" + scores.mcqScore.toFixed(1) + "/6.0đ). Hãy đối chiếu đáp án tự luận bên dưới!"
  );
}

function renderLaravelMockView() {
  setSingleNavVisible(false);
  elListPagination.classList.add("hidden");
  elKbdHint.classList.add("hidden");
  elQuizRoot.innerHTML = "";

  if (!state.activeMockExamId) {
    stopMockTimer();
    syncMockStickyBar();
    renderMockSelectorGrid();
    return;
  }

  const resolved = resolveMockExam(state.activeMockExamId);
  if (!resolved) {
    state.activeMockExamId = null;
    syncMockStickyBar();
    renderMockSelectorGrid();
    return;
  }
  syncMockStickyBar();
  renderMockExamRunner(resolved);
}

function renderMockSelectorGrid() {
  const intro = document.createElement("div");
  intro.className = "mock-intro-banner";
  intro.innerHTML =
    '<div>' +
      '<div style="font-size:15.5px;font-weight:800;color:var(--text);">⏱️ Thi Thử Kết Thúc Môn Laravel Framework (90 phút)</div>' +
      '<div style="font-size:13px;color:var(--text-muted);margin-top:3px;">Cấu trúc chuẩn: <strong>30 câu trắc nghiệm (6.0 điểm)</strong> + <strong>2 câu tự luận (4.0 điểm)</strong> = <strong>10.0 điểm</strong>. Làm bài giống thi thật, nộp bài để chấm điểm &amp; xem lời giải chi tiết.</div>' +
    "</div>";

  const quickRandBtn = document.createElement("button");
  quickRandBtn.type = "button";
  quickRandBtn.className = "btn btn-primary";
  quickRandBtn.textContent = "🎲 Tạo đề thi thử ngẫu nhiên";
  quickRandBtn.addEventListener("click", () => {
    state.randomMockConfig = generateRandomMockConfig();
    state.mockProgress["mock-random"] = {
      answers: {},
      submitted: false,
      remainingSeconds: 90 * 60,
      essayDrafts: {},
      essayGrades: {},
      bestScore: state.mockProgress["mock-random"] ? state.mockProgress["mock-random"].bestScore : null
    };
    state.activeMockExamId = "mock-random";
    mockShowEssaySolutions = false;
    saveState();
    syncStudyModeUI();
    updateStatsUI();
    renderLaravelMockView();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("🎲 Đã tạo đề thi thử ngẫu nhiên mới từ ngân hàng 484 câu!");
  });
  intro.appendChild(quickRandBtn);
  elQuizRoot.appendChild(intro);

  const grid = document.createElement("div");
  grid.className = "mock-selector-grid";

  // 1. Đề mẫu gốc + 5 đề thi thử cố định
  LARAVEL_MOCK_EXAMS.forEach((exam) => {
    const prog = state.mockProgress[exam.id];
    const answered = prog ? Object.keys(prog.answers || {}).length : 0;
    const hasBest = prog && prog.bestScore !== null && prog.bestScore !== undefined;
    let statusText = "Chưa làm";
    if (prog && prog.submitted) {
      const resolved = resolveMockExam(exam.id);
      const sc = computeMockScores(resolved, prog);
      statusText = "Đã nộp · " + sc.totalScore.toFixed(1) + "/10đ";
    } else if (answered > 0) {
      statusText = "Đang làm (" + answered + "/30)";
    } else if (hasBest) {
      statusText = "Cao nhất: " + prog.bestScore.toFixed(1) + "/10đ";
    }

    const card = document.createElement("button");
    card.type = "button";
    card.className = "mock-exam-card" + (exam.isOfficialSample ? " is-official" : "");
    card.innerHTML =
      '<div>' +
        '<div class="mock-card-top">' +
          '<span class="mock-code-badge">' + (exam.isOfficialSample ? "⭐ " : "") + escapeHtml(exam.code) + "</span>" +
          '<span class="mock-score-pill' + (hasBest || (prog && prog.submitted) ? " has-score" : "") + '">' + escapeHtml(statusText) + "</span>" +
        "</div>" +
        '<div class="mock-card-title" style="margin-top:10px;">' + escapeHtml(exam.title) + "</div>" +
        '<div class="mock-card-sub" style="margin-top:6px;">' + escapeHtml(exam.subtitle) + "</div>" +
      "</div>" +
      '<div class="mock-card-meta">' +
        '<span>⏱️ ' + exam.durationMinutes + " phút · 30 TN + 2 TL</span>" +
        '<span style="color:var(--primary);">Vào thi →</span>' +
      "</div>";

    card.addEventListener("click", () => {
      state.activeMockExamId = exam.id;
      mockShowEssaySolutions = Boolean(prog && prog.submitted);
      saveState();
      syncStudyModeUI();
      updateStatsUI();
      renderLaravelMockView();
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
    grid.appendChild(card);
  });

  // 2. Thẻ Đề thi thử ngẫu nhiên
  const randProg = state.mockProgress["mock-random"];
  const randStatus = state.randomMockConfig
    ? (randProg && randProg.submitted ? "Đã nộp · Tiếp tục / Tạo mới" : "Đang mở (" + Object.keys((randProg && randProg.answers) || {}).length + "/30)")
    : "Không giới hạn đề";

  const randCard = document.createElement("button");
  randCard.type = "button";
  randCard.className = "mock-exam-card is-random-gen";
  randCard.innerHTML =
    '<div>' +
      '<div class="mock-card-top">' +
        '<span class="mock-code-badge">🎲 NGẪU NHIÊN</span>' +
        '<span class="mock-score-pill">' + escapeHtml(randStatus) + "</span>" +
      "</div>" +
      '<div class="mock-card-title" style="margin-top:10px;">Đề Thi Thử Ngẫu Nhiên Từ Ngân Hàng</div>' +
      '<div class="mock-card-sub" style="margin-top:6px;">Rút ngẫu nhiên phân tầng 30 câu từ ngân hàng 484 câu Laravel + 1 đề tự luận ngẫu nhiên trong bộ 25 đề.</div>' +
    "</div>" +
    '<div class="mock-card-meta">' +
      '<span>⏱️ 90 phút · Sinh đề mới bất kỳ lúc nào</span>' +
      '<span style="color:#0284c7;">Mở đề →</span>' +
    "</div>";

  randCard.addEventListener("click", () => {
    if (!state.randomMockConfig) {
      state.randomMockConfig = generateRandomMockConfig();
    }
    state.activeMockExamId = "mock-random";
    mockShowEssaySolutions = Boolean(randProg && randProg.submitted);
    saveState();
    syncStudyModeUI();
    updateStatsUI();
    renderLaravelMockView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  grid.appendChild(randCard);

  elQuizRoot.appendChild(grid);
}

function renderMockExamRunner(resolved) {
  const prog = getMockProgress(resolved.id);
  const scores = computeMockScores(resolved, prog);

  if (!prog.submitted && !mockTimerRunning && prog.remainingSeconds > 0) {
    startMockTimer(resolved.id);
  }

  // 1. Header điều khiển bài thi thử
  const header = document.createElement("div");
  header.className = "mock-runner-header";

  const topRow = document.createElement("div");
  topRow.className = "mock-runner-top";
  topRow.innerHTML =
    '<div>' +
      '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px;">' +
        '<span class="mock-code-badge">' + (resolved.isOfficialSample ? "⭐ " : "") + escapeHtml(resolved.code) + "</span>" +
        '<span style="font-size:12px;color:var(--text-muted);font-weight:600;">30 câu trắc nghiệm (6đ) + 2 câu tự luận (4đ)</span>' +
      "</div>" +
      '<div style="font-size:17px;font-weight:800;color:var(--text);">' + escapeHtml(resolved.title) + "</div>" +
      '<div style="font-size:12.5px;color:var(--text-muted);margin-top:2px;">' + escapeHtml(resolved.subtitle) + "</div>" +
    "</div>" +
    '<div id="mockTimerBox" class="mock-timer-box' + (prog.remainingSeconds <= 600 && !prog.submitted ? " is-warning" : "") + '">' +
      '<span>⏱️</span><span id="mockTimerText">' + formatTimer(prog.remainingSeconds) + "</span>" +
    "</div>";
  header.appendChild(topRow);

  const controls = document.createElement("div");
  controls.className = "mock-runner-controls";

  const leftBtns = document.createElement("div");
  leftBtns.className = "mock-runner-btn-group";

  const backBtn = document.createElement("button");
  backBtn.type = "button";
  backBtn.className = "btn";
  backBtn.textContent = "← Danh sách đề";
  backBtn.addEventListener("click", () => {
    stopMockTimer();
    state.activeMockExamId = null;
    saveState();
    syncStudyModeUI();
    updateStatsUI();
    renderLaravelMockView();
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
  leftBtns.appendChild(backBtn);

  if (!prog.submitted) {
    const pauseBtn = document.createElement("button");
    pauseBtn.type = "button";
    pauseBtn.className = "btn";
    pauseBtn.textContent = mockTimerRunning ? "⏸ Tạm dừng giờ" : "▶ Tiếp tục tính giờ";
    pauseBtn.addEventListener("click", () => {
      if (mockTimerRunning) {
        stopMockTimer();
        pauseBtn.textContent = "▶ Tiếp tục tính giờ";
        showToast("⏸ Đã tạm dừng đồng hồ thi thử.");
      } else {
        startMockTimer(resolved.id);
        pauseBtn.textContent = "⏸ Tạm dừng giờ";
        showToast("▶ Đã tiếp tục tính giờ.");
      }
    });
    leftBtns.appendChild(pauseBtn);
  }

  if (resolved.isRandom) {
    const regenBtn = document.createElement("button");
    regenBtn.type = "button";
    regenBtn.className = "btn btn-warning";
    regenBtn.textContent = "🎲 Sinh đề ngẫu nhiên mới";
    regenBtn.addEventListener("click", () => {
      if (Object.keys(prog.answers).length > 0 && !prog.submitted && !confirm("Sinh đề thi thử ngẫu nhiên mới sẽ xóa bài đang làm hiện tại. Tiếp tục?")) {
        return;
      }
      stopMockTimer();
      state.randomMockConfig = generateRandomMockConfig();
      state.mockProgress["mock-random"] = {
        answers: {},
        submitted: false,
        remainingSeconds: 90 * 60,
        essayDrafts: {},
        essayGrades: {},
        bestScore: prog.bestScore
      };
      mockShowEssaySolutions = false;
      saveState();
      updateStatsUI();
      renderLaravelMockView();
      window.scrollTo({ top: 0, behavior: "smooth" });
      showToast("🎲 Đã sinh đề thi thử ngẫu nhiên mới!");
    });
    leftBtns.appendChild(regenBtn);
  }

  const rightBtns = document.createElement("div");
  rightBtns.className = "mock-runner-btn-group";

  if (!prog.submitted) {
    const submitBtn = document.createElement("button");
    submitBtn.type = "button";
    submitBtn.className = "btn btn-primary";
    submitBtn.textContent = "✅ Nộp bài & Chấm điểm";
    submitBtn.addEventListener("click", () => {
      const answeredCount = Object.keys(prog.answers).length;
      if (answeredCount < resolved.mcqs.length) {
        const ok = confirm("Bạn mới chọn " + answeredCount + "/" + resolved.mcqs.length + " câu trắc nghiệm. Bạn có chắc muốn nộp bài ngay bây giờ?");
        if (!ok) return;
      }
      submitMockExam(resolved.id, false);
    });
    rightBtns.appendChild(submitBtn);
  }

  const retakeBtn = document.createElement("button");
  retakeBtn.type = "button";
  retakeBtn.className = "btn btn-danger";
  retakeBtn.textContent = "↺ Làm lại đề này";
  retakeBtn.addEventListener("click", () => {
    if (!confirm("Làm lại '" + resolved.code + "' từ đầu (xóa đáp án đã chọn và đặt lại đồng hồ 90 phút)?")) return;
    stopMockTimer();
    state.mockProgress[resolved.id] = {
      answers: {},
      submitted: false,
      remainingSeconds: resolved.durationMinutes * 60,
      essayDrafts: {},
      essayGrades: {},
      bestScore: prog.bestScore
    };
    mockShowEssaySolutions = false;
    saveState();
    updateStatsUI();
    renderLaravelMockView();
    window.scrollTo({ top: 0, behavior: "smooth" });
    showToast("↺ Đã đặt lại " + resolved.code + " về 90:00!");
  });
  rightBtns.appendChild(retakeBtn);

  controls.append(leftBtns, rightBtns);
  header.appendChild(controls);
  elQuizRoot.appendChild(header);

  // 2. Bảng kết quả sau khi nộp bài
  if (prog.submitted) {
    const elapsedSec = Math.max(0, resolved.durationMinutes * 60 - prog.remainingSeconds);
    const resultBox = document.createElement("div");
    resultBox.className = "mock-result-banner";
    resultBox.id = "mockResultBanner";
    resultBox.innerHTML =
      '<div class="mock-result-header">' +
        '<div style="font-size:16px;font-weight:800;color:var(--text);">🎯 Kết Quả Bài Thi — ' + escapeHtml(resolved.code) + "</div>" +
        '<span class="q-badge">Xếp loại: <span id="mockRankText">' + getRankLabel(scores.totalScore) + "</span> · Thời gian dùng: " + formatTimer(elapsedSec) + "</span>" +
      "</div>" +
      '<div class="mock-result-grid">' +
        '<div class="mock-result-stat"><div class="mock-result-stat-label">Trắc nghiệm (6.0đ)</div><div class="mock-result-stat-val">' + scores.mcqScore.toFixed(1) + ' / 6.0</div><div style="font-size:11.5px;color:var(--text-muted);">Đúng ' + scores.correct + "/30 câu</div></div>" +
        '<div class="mock-result-stat"><div class="mock-result-stat-label">Tự luận tự chấm (4.0đ)</div><div class="mock-result-stat-val" id="mockEssayScoreVal">' + scores.essayScore.toFixed(1) + ' / 4.0</div><div style="font-size:11.5px;color:var(--text-muted);" id="mockEssayGradedHint">' + (scores.essayGradedCount === 4 ? "Đã chấm đủ 4 ý" : "Chấm thêm ở Phần II bên dưới") + "</div></div>" +
        '<div class="mock-result-stat"><div class="mock-result-stat-label">Tổng điểm (10.0đ)</div><div class="mock-result-stat-val is-total" id="mockTotalScoreVal">' + scores.totalScore.toFixed(1) + ' / 10.0</div><div style="font-size:11.5px;color:var(--text-muted);">0.2đ/câu TN + tự luận</div></div>' +
      "</div>";
    elQuizRoot.appendChild(resultBox);
  }

  // 3. Phiếu chuyển nhanh 30 câu trắc nghiệm + 2 câu tự luận
  const navPanel = document.createElement("div");
  navPanel.className = "mock-nav-panel";
  navPanel.id = "mockNavPanel";
  navPanel.innerHTML =
    '<div class="mock-nav-header">' +
      '<span>📌 Bảng điều hướng nhanh (<span id="mockAnsweredCount">' + scores.answered + "</span>/30 câu đã chọn)</span>" +
      '<span>Nhấn số câu để nhảy nhanh</span>' +
    "</div>" +
    '<div class="mock-nav-grid" id="mockNavGrid"></div>';
  elQuizRoot.appendChild(navPanel);

  const navGrid = navPanel.querySelector("#mockNavGrid");
  const navDots = [];
  resolved.mcqs.forEach((q, idx) => {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "q-dot";
    dot.textContent = idx + 1;
    const chosen = prog.answers[idx];
    if (prog.submitted) {
      if (chosen !== undefined) dot.classList.add(chosen === q.answer ? "correct" : "wrong");
      else dot.classList.add("wrong");
    } else if (chosen !== undefined) {
      dot.classList.add("selected");
    }
    dot.addEventListener("click", () => {
      scrollToElement(document.getElementById("mock-mcq-" + idx));
    });
    navDots.push(dot);
    navGrid.appendChild(dot);
  });

  [1, 2].forEach((pNum) => {
    const tlDot = document.createElement("button");
    tlDot.type = "button";
    tlDot.className = "q-dot";
    tlDot.style.fontWeight = "800";
    tlDot.textContent = "TL" + pNum;
    tlDot.title = "Nhảy tới Phần II — Tự luận Câu " + pNum;
    tlDot.addEventListener("click", () => {
      scrollToElement(document.getElementById("mock-essay-part-" + pNum));
    });
    navGrid.appendChild(tlDot);
  });

  // 4. PHẦN I: TRẮC NGHIỆM (6 ĐIỂM — 30 CÂU)
  const sec1 = document.createElement("div");
  sec1.className = "mock-section-heading";
  sec1.innerHTML =
    '<span>I. Phần Trắc Nghiệm (6.0 điểm — 30 câu)</span>' +
    '<span style="font-size:12.5px;font-weight:600;color:var(--text-muted);">0.2 điểm / câu · ' + (prog.submitted ? "Đúng " + scores.correct + "/30" : "Có thể đổi đáp án trước khi nộp bài") + "</span>";
  elQuizRoot.appendChild(sec1);

  const mcqFrag = document.createDocumentFragment();
  resolved.mcqs.forEach((q, idx) => {
    const chosen = prog.answers[idx];
    const card = document.createElement("article");
    card.className = "question-card";
    card.id = "mock-mcq-" + idx;

    const meta = document.createElement("div");
    meta.className = "question-meta";
    const rightTag = resolved.isOfficialSample
      ? "Đề mẫu gốc · Câu " + (idx + 1)
      : "Ngân hàng Laravel · Câu gốc #" + q.bankId;
    meta.innerHTML =
      '<div class="q-meta-left"><span class="q-badge">Câu ' + (idx + 1) + " / 30</span></div>" +
      '<span class="q-page-tag">' + escapeHtml(rightTag) + "</span>";
    card.appendChild(meta);

    const qText = document.createElement("div");
    qText.className = "q-text";
    qText.innerHTML = formatQuestionHtml(q.question);
    card.appendChild(qText);

    const optsWrap = document.createElement("div");
    optsWrap.className = "options-list";

    const optionButtons = [];
    q.options.forEach((optText, optIdx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "option-btn";
      btn.disabled = prog.submitted;

      let statusSymbol = "";
      if (prog.submitted) {
        if (optIdx === q.answer) {
          btn.classList.add("is-correct");
          statusSymbol = "✓";
        } else if (optIdx === chosen && chosen !== q.answer) {
          btn.classList.add("is-wrong");
          statusSymbol = "✗";
        } else {
          btn.classList.add("is-dimmed");
        }
      } else if (optIdx === chosen) {
        btn.classList.add("is-selected");
      }

      btn.innerHTML =
        '<span class="option-letter">' + LETTERS[optIdx] + "</span>" +
        '<span class="option-text">' + escapeHtml(optText) + "</span>" +
        '<span class="option-status" aria-hidden="true">' + statusSymbol + "</span>";

      btn.addEventListener("click", () => {
        if (prog.submitted) return;
        prog.answers[idx] = optIdx;
        optionButtons.forEach((b, bIdx) => b.classList.toggle("is-selected", bIdx === optIdx));
        if (navDots[idx]) navDots[idx].classList.add("selected");
        const cntEl = document.getElementById("mockAnsweredCount");
        if (cntEl) cntEl.textContent = Object.keys(prog.answers).length;
        saveState();
        updateStatsUI();
        syncMockStickyBar();
      });

      optionButtons.push(btn);
      optsWrap.appendChild(btn);
    });
    card.appendChild(optsWrap);

    if (prog.submitted) {
      const exp = document.createElement("div");
      exp.className = "explanation show " + (chosen === q.answer ? "exp-correct" : "exp-wrong");
      if (chosen === undefined) {
        exp.innerHTML = "<strong>✗ Bạn chưa chọn đáp án — Đáp án đúng là " + LETTERS[q.answer] + ".</strong> " + escapeHtml(q.explanation || "");
      } else {
        exp.innerHTML = buildExplanationHtml(q, chosen === q.answer);
      }
      card.appendChild(exp);

      const mockTip = getMcqTip(q, "laravel");
      if (mockTip) {
        const tipBox = document.createElement("div");
        tipBox.className = "memory-tip-box show";
        tipBox.innerHTML = buildTipBoxHtml(mockTip);
        card.appendChild(tipBox);
      }
    }

    mcqFrag.appendChild(card);
  });
  elQuizRoot.appendChild(mcqFrag);

  // 5. PHẦN II: TỰ LUẬN (4 ĐIỂM — 2 CÂU)
  const theoryExam = resolved.theoryExam;
  const sec2 = document.createElement("div");
  sec2.className = "mock-section-heading is-essay";
  sec2.innerHTML =
    '<span>II. Phần Tự Luận (4.0 điểm — 2 câu · Đề lý thuyết số ' + theoryExam.id + ")</span>";

  const toggleEssaySolBtn = document.createElement("button");
  toggleEssaySolBtn.type = "button";
  toggleEssaySolBtn.className = "btn";
  toggleEssaySolBtn.textContent = mockShowEssaySolutions ? "▲ Ẩn đáp án mẫu tự luận" : "👁️ Xem đáp án mẫu tự luận";
  toggleEssaySolBtn.addEventListener("click", () => {
    mockShowEssaySolutions = !mockShowEssaySolutions;
    renderLaravelMockView();
  });
  sec2.appendChild(toggleEssaySolBtn);
  elQuizRoot.appendChild(sec2);

  const essayCard = document.createElement("article");
  essayCard.className = "theory-card";
  essayCard.innerHTML =
    '<div class="question-meta">' +
      '<div class="q-meta-left"><span class="q-badge">1. Đề thi tự luận</span></div>' +
      '<span class="q-page-tag">Mỗi câu 2.0 điểm (1.0 điểm / ý)</span>' +
    "</div>" +
    '<div class="theory-title">' + escapeHtml(theoryExam.title) + "</div>";

  theoryExam.parts.forEach((part) => {
    const partBox = document.createElement("div");
    partBox.className = "theory-part";
    partBox.id = "mock-essay-part-" + part.num;

    const heading = document.createElement("div");
    heading.className = "theory-part-heading";
    heading.textContent = "Câu " + part.num + ": (" + part.points + " điểm)";
    partBox.appendChild(heading);

    part.items.forEach((item) => {
      const subKey = part.num + item.label;
      const itemDiv = document.createElement("div");
      itemDiv.className = "theory-item";
      itemDiv.style.marginBottom = "14px";

      const promptDiv = document.createElement("div");
      promptDiv.className = "theory-item-prompt";
      promptDiv.innerHTML = "<strong>" + escapeHtml(item.label) + ".</strong> " + escapeHtml(item.prompt);
      itemDiv.appendChild(promptDiv);

      const textarea = document.createElement("textarea");
      textarea.className = "mock-essay-textarea";
      textarea.placeholder = "Nhập đoạn mã Laravel / lời giải nháp cho Câu " + part.num + item.label + " (tự động lưu)...";
      textarea.value = prog.essayDrafts[subKey] || "";
      textarea.addEventListener("input", (e) => {
        prog.essayDrafts[subKey] = e.target.value;
        saveState();
      });
      itemDiv.appendChild(textarea);

      if (mockShowEssaySolutions || prog.submitted) {
        const solWrap = document.createElement("div");
        solWrap.className = "theory-solution-wrap show";
        const essayTip = getTheoryItemTip(theoryExam.id, subKey);
        const essayTipHtml = essayTip
          ? '<div class="memory-tip-box theory-tip-box show">' + buildTipBoxHtml(essayTip, "Mẹo nhớ khung code:") + "</div>"
          : "";
        solWrap.innerHTML =
          '<div class="theory-solution-note"><strong>💡 Đáp án mẫu Câu ' + subKey + ":</strong> " + escapeHtml(item.solutionNote) + "</div>" +
          essayTipHtml +
          '<code class="q-code">' + escapeHtml(item.solutionCode) + "</code>";
        itemDiv.appendChild(solWrap);

        // Thanh tự chấm điểm cho ý tự luận (0đ / 0.5đ / 1.0đ)
        const gradeRow = document.createElement("div");
        gradeRow.className = "essay-self-grade";
        gradeRow.innerHTML = "<span>Tự chấm điểm ý " + subKey + ":</span>";
        [0, 0.5, 1].forEach((val) => {
          const gBtn = document.createElement("button");
          gBtn.type = "button";
          gBtn.className = "grade-chip" + (prog.essayGrades[subKey] === val ? " active" : "");
          gBtn.textContent = val + " điểm";
          gBtn.addEventListener("click", () => {
            prog.essayGrades[subKey] = val;
            gradeRow.querySelectorAll(".grade-chip").forEach((c) => c.classList.remove("active"));
            gBtn.classList.add("active");
            const nextScores = computeMockScores(resolved, prog);
            if (prog.submitted && (prog.bestScore === null || prog.bestScore === undefined || nextScores.totalScore > prog.bestScore)) {
              prog.bestScore = nextScores.totalScore;
            }
            saveState();
            const esVal = document.getElementById("mockEssayScoreVal");
            const totVal = document.getElementById("mockTotalScoreVal");
            const rankEl = document.getElementById("mockRankText");
            const hintEl = document.getElementById("mockEssayGradedHint");
            if (esVal) esVal.textContent = nextScores.essayScore.toFixed(1) + " / 4.0";
            if (totVal) totVal.textContent = nextScores.totalScore.toFixed(1) + " / 10.0";
            if (rankEl) rankEl.textContent = getRankLabel(nextScores.totalScore);
            if (hintEl) hintEl.textContent = nextScores.essayGradedCount === 4 ? "Đã chấm đủ 4 ý" : "Đã chấm " + nextScores.essayGradedCount + "/4 ý";
          });
          gradeRow.appendChild(gBtn);
        });
        itemDiv.appendChild(gradeRow);
      }

      partBox.appendChild(itemDiv);
    });

    essayCard.appendChild(partBox);
  });

  if (!prog.submitted) {
    const bottomSubmitWrap = document.createElement("div");
    bottomSubmitWrap.className = "mock-bottom-submit";
    const bottomSubmit = document.createElement("button");
    bottomSubmit.type = "button";
    bottomSubmit.className = "btn btn-primary";
    bottomSubmit.textContent = "✅ Hoàn thành & Nộp bài thi thử";
    bottomSubmit.addEventListener("click", () => {
      const answeredCount = Object.keys(prog.answers).length;
      if (answeredCount < resolved.mcqs.length) {
        const ok = confirm("Bạn mới chọn " + answeredCount + "/" + resolved.mcqs.length + " câu trắc nghiệm. Bạn có chắc muốn nộp bài?");
        if (!ok) return;
      }
      submitMockExam(resolved.id, false);
    });
    bottomSubmitWrap.appendChild(bottomSubmit);
    essayCard.appendChild(bottomSubmitWrap);
  }

  elQuizRoot.appendChild(essayCard);
}

// Vẽ khu vực câu hỏi chính
function renderQuiz() {
  if (isDiscussionView()) {
    stopMockTimer();
    renderDiscussionView();
    return;
  }
  if (isTheoryView()) {
    renderLaravelTheoryView();
    return;
  }
  if (isMockView()) {
    renderLaravelMockView();
    return;
  }
  stopMockTimer();

  const session = getSession();
  const filtered = getFilteredQuestions();
  const scopeTotal = computeStats(undefined, state.activeSubject, true).total;
  elQuizRoot.innerHTML = "";

  if (filtered.length === 0) {
    elQuizRoot.innerHTML =
      '<div class="empty-state"><strong>Không tìm thấy câu hỏi nào.</strong><br/>Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm.</div>';
    setSingleNavVisible(false);
    elListPagination.classList.add("hidden");
    elKbdHint.classList.add("hidden");
    syncMockStickyBar();
    if (state.showGrid) renderQuestionGrid();
    return;
  }

  syncMockStickyBar();

  if (state.mode === "single") {
    if (session.currentIndex >= filtered.length) session.currentIndex = filtered.length - 1;
    if (session.currentIndex < 0) session.currentIndex = 0;

    const entry = filtered[session.currentIndex];
    elQuizRoot.appendChild(createQuestionCard(entry, scopeTotal));

    setSingleNavVisible(true);
    elListPagination.classList.add("hidden");
    elKbdHint.classList.remove("hidden");

    elPrevBtn.disabled = session.currentIndex <= 0;
    elNextBtn.disabled = session.currentIndex >= filtered.length - 1;
    elSingleCounter.innerHTML = '<span class="hide-xs">Đang xem </span>' + (session.currentIndex + 1) + " / " + filtered.length;
  } else {
    setSingleNavVisible(false);
    elKbdHint.classList.add("hidden");

    const totalPages = Math.max(1, Math.ceil(filtered.length / LIST_PAGE_SIZE));
    if (session.listPage > totalPages) session.listPage = totalPages;

    const start = (session.listPage - 1) * LIST_PAGE_SIZE;
    const slice = filtered.slice(start, start + LIST_PAGE_SIZE);
    const frag = document.createDocumentFragment();
    slice.forEach((entry) => frag.appendChild(createQuestionCard(entry, scopeTotal)));
    elQuizRoot.appendChild(frag);

    renderListPagination(filtered.length);
  }

  if (state.showGrid) renderQuestionGrid();
}

// Áp dụng theme sáng/tối
function applyTheme() {
  document.documentElement.setAttribute("data-theme", state.theme);
  elThemeBtn.textContent = state.theme === "dark" ? "☀️" : "🌙";
  if (elThemeColorMeta) {
    elThemeColorMeta.setAttribute("content", state.theme === "dark" ? "#111827" : "#ffffff");
  }
}

// Đồng bộ nút chế độ hiển thị
function syncModeButtons() {
  elModeSingleBtn.classList.toggle("active", state.mode === "single");
  elModeListBtn.classList.toggle("active", state.mode === "list");
}

// Đồng bộ nút Bật/Tắt chế độ luôn hiện mẹo học thuộc nhanh
function syncTipsToggleUI() {
  if (!elToggleTipsBtn) return;
  elToggleTipsBtn.classList.toggle("active", state.alwaysShowTips);
  elToggleTipsBtn.textContent = state.alwaysShowTips ? "🧠 Mẹo nhớ: Bật" : "🧠 Mẹo nhớ: Tắt";
}

function resetFilterUI() {
  state.filter = "all";
  state.search = "";
  elSearchInput.value = "";
  elNavPanel.querySelectorAll(".filter-pill").forEach((p) => {
    p.classList.toggle("active", p.dataset.filter === "all");
  });
}

// Chuyển đổi môn ôn tập: Laravel / Pháp luật
function switchSubject(newSubject) {
  if (state.activeSubject === newSubject) return;
  stopMockTimer();
  state.activeSubject = newSubject;
  resetFilterUI();
  syncSubjectUI();
  syncStudyModeUI();
  saveState();
  updateStatsUI();
  renderQuiz();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast(
    newSubject === "law"
      ? "⚖ Đã chuyển sang mục: Ôn tập Pháp luật"
      : "L Đã chuyển sang mục: Ôn tập Laravel"
  );
}

// Chuyển đổi giữa 2 mục: Theo thứ tự / Ngẫu nhiên câu
function switchStudyMode(newMode) {
  const subState = getSubjectState();
  if (subState.studyMode === newMode) return;
  subState.studyMode = newMode;
  resetFilterUI();
  syncStudyModeUI();
  saveState();
  updateStatsUI();
  renderQuiz();
  showToast(
    newMode === "sequential"
      ? "📋 Đã chuyển sang mục: Ôn theo thứ tự"
      : "🔀 Đã chuyển sang mục: Ngẫu nhiên câu"
  );
}

// =========================================================================
// SỰ KIỆN TƯƠNG TÁC
// =========================================================================
elSubjectLaravelBtn.addEventListener("click", () => switchSubject("laravel"));
elSubjectLawBtn.addEventListener("click", () => switchSubject("law"));

document.querySelectorAll(".laravel-tab-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    if (window.innerWidth <= 640 && pill.scrollIntoView) {
      pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    const tab = pill.dataset.ltab;
    if (state.laravelTab === tab) {
      // Nếu đang trong 1 bài thi thử và bấm lại tab Thi thử -> quay về danh sách đề
      if (tab === "mock" && state.activeMockExamId) {
        stopMockTimer();
        state.activeMockExamId = null;
        saveState();
        syncStudyModeUI();
        updateStatsUI();
        renderQuiz();
      }
      return;
    }
    stopMockTimer();
    state.laravelTab = tab;
    resetFilterUI();
    syncSubjectUI();
    syncStudyModeUI();
    saveState();
    updateStatsUI();
    renderQuiz();
    window.scrollTo({ top: 0, behavior: "smooth" });
    const tabNames = {
      bank: "📚 Ngân hàng 484 câu trắc nghiệm Laravel",
      theory: "✍️ 25 Đề ôn tập lý thuyết Laravel",
      mock: "⏱️ Thi thử Laravel (Đề mẫu gốc & Ngân hàng)"
    };
    showToast("Đã chuyển sang: " + (tabNames[tab] || tab));
  });
});

document.querySelectorAll(".chapter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    if (window.innerWidth <= 640 && pill.scrollIntoView) {
      pill.scrollIntoView({ behavior: "smooth", inline: "center", block: "nearest" });
    }
    const ch = pill.dataset.chapter;
    if (state.lawChapter === ch) return;
    state.lawChapter = ch;
    const session = getSession();
    session.currentIndex = 0;
    session.listPage = 1;
    resetFilterUI();
    syncSubjectUI();
    syncStudyModeUI();
    saveState();
    updateStatsUI();
    renderQuiz();
  });
});

elStudySequentialBtn.addEventListener("click", () => switchStudyMode("sequential"));
elStudyRandomBtn.addEventListener("click", () => switchStudyMode("random"));

elModeSingleBtn.addEventListener("click", () => {
  if (state.mode === "single") return;
  state.mode = "single";
  syncModeButtons();
  saveState();
  renderQuiz();
});

elModeListBtn.addEventListener("click", () => {
  if (state.mode === "list") return;
  const session = getSession();
  state.mode = "list";
  session.listPage = Math.floor(session.currentIndex / LIST_PAGE_SIZE) + 1;
  syncModeButtons();
  saveState();
  renderQuiz();
});

elToggleGridBtn.addEventListener("click", () => {
  if (isSpecialView()) return;
  state.showGrid = !state.showGrid;
  elNavPanel.classList.toggle("hidden", !state.showGrid);
  if (state.showGrid) {
    renderQuestionGrid();
    if (window.innerWidth <= 640) {
      requestAnimationFrame(() => scrollToElement(elNavPanel));
    }
  }
});

if (elCloseNavPanelBtn) {
  elCloseNavPanelBtn.addEventListener("click", () => {
    state.showGrid = false;
    elNavPanel.classList.add("hidden");
  });
}

if (elToggleTipsBtn) {
  elToggleTipsBtn.addEventListener("click", () => {
    if (isSpecialView()) return;
    state.alwaysShowTips = !state.alwaysShowTips;
    syncTipsToggleUI();
    saveState();
    renderQuiz();
    showToast(
      state.alwaysShowTips
        ? "🧠 Đã bật chế độ luôn hiện mẹo học thuộc nhanh!"
        : "🧠 Đã tắt tự hiện mẹo (vẫn tự hiện sau khi chọn đáp án hoặc bấm Xem mẹo)."
    );
  });
}

// Nút Trộn câu ngẫu nhiên (chỉ áp dụng cho môn đang mở)
elShuffleBtn.addEventListener("click", () => {
  const subMeta = getSubjectMeta();
  const subState = getSubjectState();
  const randSession = subState.sessions.random;
  const hasProgress = Object.keys(randSession.answers).length > 0;
  if (hasProgress && !confirm("Trộn lại ngẫu nhiên toàn bộ câu hỏi môn " + subMeta.name + " ở mục Ngẫu nhiên sẽ xóa kết quả của mục này về 0 (tiến độ các mục khác vẫn giữ nguyên). Tiếp tục?")) {
    return;
  }
  subState.studyMode = "random";
  randSession.order = fisherYatesShuffle(subMeta.ids);
  randSession.answers = {};
  randSession.currentIndex = 0;
  randSession.listPage = 1;
  resetFilterUI();
  syncStudyModeUI();
  saveState();
  updateStatsUI();
  renderQuiz();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast("🔀 Đã trộn đề ngẫu nhiên môn " + subMeta.name + " (" + subMeta.questions.length + " câu) và reset về 0!");
});

// Nút Làm lại từ đầu (chỉ xóa lựa chọn của môn & mục đang chọn)
elResetBtn.addEventListener("click", () => {
  const subMeta = getSubjectMeta();
  const subState = getSubjectState();
  const session = getSession();
  const modeName = subState.studyMode === "sequential" ? "Theo thứ tự" : "Ngẫu nhiên câu";
  const hasProgress = Object.keys(session.answers).length > 0;
  if (hasProgress && !confirm("Xóa toàn bộ các đáp án đã chọn trong môn '" + subMeta.name + " — " + modeName + "' và tính lại điểm từ 0?")) {
    return;
  }
  session.answers = {};
  session.currentIndex = 0;
  session.listPage = 1;
  resetFilterUI();
  saveState();
  updateStatsUI();
  renderQuiz();
  window.scrollTo({ top: 0, behavior: "smooth" });
  showToast("↺ Đã đặt lại '" + subMeta.name + " — " + modeName + "' về 0!");
});

elThemeBtn.addEventListener("click", () => {
  state.theme = state.theme === "dark" ? "light" : "dark";
  applyTheme();
  saveState();
});

function scrollSingleCardTopIfMobile() {
  if (window.innerWidth > 640) return;
  const card = elQuizRoot.querySelector(".question-card");
  if (!card) return;
  const headerHeight = getStickyHeaderOffset();
  const rect = card.getBoundingClientRect();
  if (rect.top < headerHeight + 8 || rect.top > window.innerHeight * 0.45) {
    const targetY = Math.max(0, rect.top + window.scrollY - headerHeight - 10);
    window.scrollTo({ top: targetY, behavior: "smooth" });
  }
}

elPrevBtn.addEventListener("click", () => {
  const session = getSession();
  if (session.currentIndex > 0) {
    session.currentIndex--;
    saveState();
    renderQuiz();
    scrollSingleCardTopIfMobile();
  }
});

elNextBtn.addEventListener("click", () => {
  const session = getSession();
  const filtered = getFilteredQuestions();
  if (session.currentIndex < filtered.length - 1) {
    session.currentIndex++;
    saveState();
    renderQuiz();
    scrollSingleCardTopIfMobile();
  }
});

if (elMockStickyNavBtn) {
  elMockStickyNavBtn.addEventListener("click", () => {
    const target = document.getElementById("mockNavPanel");
    if (target) scrollToElement(target);
  });
}

if (elMockStickySubmitBtn) {
  elMockStickySubmitBtn.addEventListener("click", () => {
    if (!isMockView() || !state.activeMockExamId) return;
    const resolved = resolveMockExam(state.activeMockExamId);
    if (!resolved) return;
    const prog = getMockProgress(resolved.id);
    if (prog.submitted) return;
    const answeredCount = Object.keys(prog.answers).length;
    if (answeredCount < resolved.mcqs.length) {
      const ok = confirm("Bạn mới chọn " + answeredCount + "/" + resolved.mcqs.length + " câu trắc nghiệm. Bạn có chắc muốn nộp bài ngay bây giờ?");
      if (!ok) return;
    }
    submitMockExam(resolved.id, false);
  });
}

// Nút nổi cuộn lên đầu trang cho di động & danh sách dài
if (elScrollTopBtn) {
  let scrollTick = false;
  window.addEventListener("scroll", () => {
    if (scrollTick) return;
    scrollTick = true;
    requestAnimationFrame(() => {
      elScrollTopBtn.classList.toggle("show", window.scrollY > 420);
      scrollTick = false;
    });
  }, { passive: true });

  elScrollTopBtn.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  });
}

// Hỗ trợ vuốt ngang trái/phải để chuyển câu ở chế độ Từng câu trên điện thoại
(function initMobileSwipeNavigation() {
  let startX = 0;
  let startY = 0;
  let startTime = 0;
  let tracking = false;

  elQuizRoot.addEventListener("touchstart", (e) => {
    if (isSpecialView() || state.mode !== "single") return;
    if (e.touches.length !== 1) return;
    const target = e.target;
    if (target && target.closest && target.closest(".q-code, input, textarea, select")) return;
    const t = e.touches[0];
    startX = t.clientX;
    startY = t.clientY;
    startTime = Date.now();
    tracking = true;
  }, { passive: true });

  elQuizRoot.addEventListener("touchend", (e) => {
    if (!tracking || e.changedTouches.length !== 1) return;
    tracking = false;
    const t = e.changedTouches[0];
    const dx = t.clientX - startX;
    const dy = t.clientY - startY;
    const elapsed = Date.now() - startTime;
    if (elapsed > 600) return;
    if (Math.abs(dx) < 65 || Math.abs(dx) < Math.abs(dy) * 1.6) return;

    if (dx < 0 && !elNextBtn.disabled) {
      elNextBtn.click();
    } else if (dx > 0 && !elPrevBtn.disabled) {
      elPrevBtn.click();
    }
  }, { passive: true });
})();

elNavPanel.querySelectorAll(".filter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    const session = getSession();
    state.filter = pill.dataset.filter;
    session.currentIndex = 0;
    session.listPage = 1;
    elNavPanel.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
    pill.classList.add("active");
    renderQuiz();
  });
});

elSearchInput.addEventListener("input", (e) => {
  const session = getSession();
  state.search = e.target.value;
  session.currentIndex = 0;
  session.listPage = 1;
  renderQuiz();
});

// Hỗ trợ phím tắt tiện lợi ở chế độ Từng câu
document.addEventListener("keydown", (e) => {
  if (isSpecialView()) return;
  if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) return;
  if (state.mode !== "single") return;

  if (e.key === "ArrowLeft") {
    elPrevBtn.click();
  } else if (e.key === "ArrowRight") {
    elNextBtn.click();
  } else if (e.key.toLowerCase() === "m") {
    const card = elQuizRoot.querySelector(".question-card");
    if (card) {
      const tipBtn = card.querySelector(".btn-tip-inline");
      const tipRow = card.querySelector(".tip-action-row");
      if (tipBtn && tipRow && !tipRow.classList.contains("hidden")) {
        tipBtn.click();
      }
    }
  } else {
    const keyMap = { "1": 0, "2": 1, "3": 2, "4": 3, a: 0, b: 1, c: 2, d: 3 };
    const optIdx = keyMap[e.key.toLowerCase()];
    if (optIdx !== undefined) {
      const card = elQuizRoot.querySelector(".question-card");
      if (card) {
        const btns = card.querySelectorAll(".option-btn");
        if (btns[optIdx] && !btns[optIdx].disabled) {
          btns[optIdx].click();
        }
      }
    }
  }
});

// Khởi tạo ứng dụng
loadState();
applyTheme();
syncSubjectUI();
syncStudyModeUI();
syncModeButtons();
syncTipsToggleUI();
updateStatsUI();
renderQuiz();
