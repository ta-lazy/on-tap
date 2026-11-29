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
  showGrid: false,
  theme: "light"
};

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

// DOM Elements
const elBrandIcon = document.getElementById("brandIcon");
const elBrandTitle = document.getElementById("brandTitle");
const elTotalSubtitle = document.getElementById("totalSubtitle");
const elActiveModeLabel = document.getElementById("activeModeLabel");

const elSubjectLaravelBtn = document.getElementById("subjectLaravelBtn");
const elSubjectLawBtn = document.getElementById("subjectLawBtn");
const elLaravelSubjectBadge = document.getElementById("laravelSubjectBadge");
const elLawSubjectBadge = document.getElementById("lawSubjectBadge");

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

const elViewModeSegmented = document.getElementById("viewModeSegmented");
const elModeSingleBtn = document.getElementById("modeSingleBtn");
const elModeListBtn = document.getElementById("modeListBtn");
const elToggleGridBtn = document.getElementById("toggleGridBtn");
const elShuffleBtn = document.getElementById("shuffleBtn");
const elResetBtn = document.getElementById("resetBtn");
const elThemeBtn = document.getElementById("themeBtn");

const elNavPanel = document.getElementById("navPanel");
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
      lawChapter: state.lawChapter,
      subjects: {
        laravel: serializeSubjectState(state.subjects.laravel),
        law: serializeSubjectState(state.subjects.law)
      },
      mode: state.mode,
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
      if (["all", "dansu", "hanhchinh", "hinhsu", "tf", "discussion"].includes(savedV3.lawChapter)) {
        state.lawChapter = savedV3.lawChapter;
      }
      if (savedV3.subjects) {
        hydrateSubjectState(state.subjects.laravel, savedV3.subjects.laravel, SUBJECTS.laravel.ids);
        hydrateSubjectState(state.subjects.law, savedV3.subjects.law, SUBJECTS.law.ids);
      }
      if (savedV3.mode === "single" || savedV3.mode === "list") {
        state.mode = savedV3.mode;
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
      const hay = (q.question + " " + q.options.join(" ") + extra).toLowerCase();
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

  elLawChaptersBar.classList.toggle("hidden", !isLaw);
  document.querySelectorAll(".chapter-pill").forEach((pill) => {
    pill.classList.toggle("active", pill.dataset.chapter === state.lawChapter);
  });

  const inDisc = isDiscussionView();
  elStudyModeSwitcher.classList.toggle("hidden", inDisc);
  elViewModeSegmented.classList.toggle("hidden", inDisc);
  elToggleGridBtn.classList.toggle("hidden", inDisc);
  elResetBtn.classList.toggle("hidden", inDisc);
  if (inDisc) {
    elNavPanel.classList.add("hidden");
    elShuffleBtn.classList.add("hidden");
  } else {
    elNavPanel.classList.toggle("hidden", !state.showGrid);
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

  // Hộp giải thích sau khi chọn
  const exp = document.createElement("div");
  exp.className = "explanation";
  if (isLocked) {
    const isRight = chosen === q.answer;
    exp.classList.add("show", isRight ? "exp-correct" : "exp-wrong");
    exp.innerHTML = buildExplanationHtml(q, isRight);
  }
  card.appendChild(exp);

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

  updateStatsUI();
  if (state.showGrid) renderQuestionGrid();
}

// Cuộn mượt tới đúng thẻ câu hỏi (tự động trừ chiều cao thanh header dính)
function scrollToQuestionCard(qid) {
  const card = qid !== undefined
    ? elQuizRoot.querySelector('[data-qid="' + qid + '"]')
    : elQuizRoot.querySelector(".question-card");
  if (!card) return;

  const headerEl = document.querySelector(".sticky-header");
  const headerHeight = headerEl ? headerEl.getBoundingClientRect().height : 0;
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
  elSingleNav.classList.add("hidden");
  elListPagination.classList.add("hidden");
  elKbdHint.classList.add("hidden");
  elQuizRoot.innerHTML = "";

  const toolbar = document.createElement("div");
  toolbar.className = "discussion-toolbar";
  toolbar.innerHTML =
    '<div style="font-size:13.5px;font-weight:700;color:var(--text);">💬 13 Câu hỏi thảo luận &amp; tình huống (Dân sự · Hành chính · Hình sự)</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">' +
      '<input id="discSearchInput" class="search-input" type="search" placeholder="Tìm tình huống thảo luận..." value="' + escapeHtml(state.discussionSearch) + '" />' +
      '<button id="toggleAllGuidesBtn" class="btn btn-primary" type="button">' + (state.discussionOpenAll ? "Ẩn tất cả gợi ý" : "Hiện tất cả gợi ý") + "</button>" +
    "</div>";
  elQuizRoot.appendChild(toolbar);

  const kw = state.discussionSearch.trim().toLowerCase();
  const items = LAW_DISCUSSIONS.filter((d) => {
    if (!kw) return true;
    return (d.question + " " + d.guide + " " + d.chapterLabel).toLowerCase().includes(kw);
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

      const toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn";
      toggleBtn.textContent = state.discussionOpenAll ? "▲ Ẩn gợi ý trả lời" : "▼ Xem gợi ý trả lời";

      const guideDiv = document.createElement("div");
      guideDiv.className = "discussion-guide" + (state.discussionOpenAll ? " show" : "");
      guideDiv.textContent = d.guide;

      toggleBtn.addEventListener("click", () => {
        const isShown = guideDiv.classList.toggle("show");
        toggleBtn.textContent = isShown ? "▲ Ẩn gợi ý trả lời" : "▼ Xem gợi ý trả lời";
      });

      card.append(toggleBtn, guideDiv);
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

// Vẽ khu vực câu hỏi chính
function renderQuiz() {
  if (isDiscussionView()) {
    renderDiscussionView();
    return;
  }

  const session = getSession();
  const filtered = getFilteredQuestions();
  const scopeTotal = computeStats(undefined, state.activeSubject, true).total;
  elQuizRoot.innerHTML = "";

  if (filtered.length === 0) {
    elQuizRoot.innerHTML =
      '<div class="empty-state"><strong>Không tìm thấy câu hỏi nào.</strong><br/>Thử đổi bộ lọc hoặc xóa từ khóa tìm kiếm.</div>';
    elSingleNav.classList.add("hidden");
    elListPagination.classList.add("hidden");
    elKbdHint.classList.add("hidden");
    if (state.showGrid) renderQuestionGrid();
    return;
  }

  if (state.mode === "single") {
    if (session.currentIndex >= filtered.length) session.currentIndex = filtered.length - 1;
    if (session.currentIndex < 0) session.currentIndex = 0;

    const entry = filtered[session.currentIndex];
    elQuizRoot.appendChild(createQuestionCard(entry, scopeTotal));

    elSingleNav.classList.remove("hidden");
    elListPagination.classList.add("hidden");
    elKbdHint.classList.remove("hidden");

    elPrevBtn.disabled = session.currentIndex <= 0;
    elNextBtn.disabled = session.currentIndex >= filtered.length - 1;
    elSingleCounter.textContent = "Đang xem " + (session.currentIndex + 1) + " / " + filtered.length;
  } else {
    elSingleNav.classList.add("hidden");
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
}

// Đồng bộ nút chế độ hiển thị
function syncModeButtons() {
  elModeSingleBtn.classList.toggle("active", state.mode === "single");
  elModeListBtn.classList.toggle("active", state.mode === "list");
}

function resetFilterUI() {
  state.filter = "all";
  state.search = "";
  elSearchInput.value = "";
  document.querySelectorAll(".filter-pill").forEach((p) => {
    p.classList.toggle("active", p.dataset.filter === "all");
  });
}

// Chuyển đổi môn ôn tập: Laravel / Pháp luật
function switchSubject(newSubject) {
  if (state.activeSubject === newSubject) return;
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

document.querySelectorAll(".chapter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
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
  if (isDiscussionView()) return;
  state.showGrid = !state.showGrid;
  elNavPanel.classList.toggle("hidden", !state.showGrid);
  if (state.showGrid) renderQuestionGrid();
});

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

elPrevBtn.addEventListener("click", () => {
  const session = getSession();
  if (session.currentIndex > 0) {
    session.currentIndex--;
    saveState();
    renderQuiz();
  }
});

elNextBtn.addEventListener("click", () => {
  const session = getSession();
  const filtered = getFilteredQuestions();
  if (session.currentIndex < filtered.length - 1) {
    session.currentIndex++;
    saveState();
    renderQuiz();
  }
});

document.querySelectorAll(".filter-pill").forEach((pill) => {
  pill.addEventListener("click", () => {
    const session = getSession();
    state.filter = pill.dataset.filter;
    session.currentIndex = 0;
    session.listPage = 1;
    document.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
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
  if (isDiscussionView()) return;
  if (document.activeElement && (document.activeElement.tagName === "INPUT" || document.activeElement.tagName === "TEXTAREA")) return;
  if (state.mode !== "single") return;

  if (e.key === "ArrowLeft") {
    elPrevBtn.click();
  } else if (e.key === "ArrowRight") {
    elNextBtn.click();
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
updateStatsUI();
renderQuiz();
