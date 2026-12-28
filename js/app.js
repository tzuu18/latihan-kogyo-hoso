import { loadPrefs, savePrefs } from "./storage.js";
import { fetchPackIndex, fetchQuestions, shuffleArray } from "./loader.js";

const el = {
  packSelect: document.getElementById("pack-select"),
  btnShuffle: document.getElementById("btn-shuffle"),
  btnReset: document.getElementById("btn-reset"),
  toggleReading: document.getElementById("toggle-reading"),
  toggleTranslation: document.getElementById("toggle-translation"),
  toggleExplanation: document.getElementById("toggle-explanation"),
  progressText: document.getElementById("progress-text"),
  scoreText: document.getElementById("score-text"),
  progressFill: document.getElementById("progress-fill"),
  quizView: document.getElementById("quiz-view"),
  summaryView: document.getElementById("summary-view"),
  categoryBadge: document.getElementById("category-badge"),
  qId: document.getElementById("q-id"),
  statement: document.getElementById("statement"),
  reading: document.getElementById("reading"),
  translationBox: document.getElementById("translation-box"),
  translationText: document.getElementById("translation-text"),
  translationNote: document.getElementById("translation-note"),
  imageSlot: document.getElementById("image-slot"),
  questionImage: document.getElementById("question-image"),
  imageCaption: document.getElementById("image-caption"),
  btnTrue: document.getElementById("btn-true"),
  btnFalse: document.getElementById("btn-false"),
  feedback: document.getElementById("feedback"),
  feedbackTitle: document.getElementById("feedback-title"),
  feedbackDesc: document.getElementById("feedback-desc"),
  btnPrev: document.getElementById("btn-prev"),
  btnNext: document.getElementById("btn-next"),
  finalScore: document.getElementById("final-score"),
  finalPercent: document.getElementById("final-percent"),
  btnReview: document.getElementById("btn-review"),
};

const state = {
  prefs: loadPrefs(),
  packs: [],
  activePack: null,
  rawQuestions: [],
  questions: [],
  index: 0,
  answers: {}, // questionId -> { chosen: boolean, isCorrect: boolean }
  finished: false,
};

function syncPrefsToUI() {
  el.toggleReading.checked = state.prefs.reading;
  el.toggleTranslation.checked = state.prefs.translation;
  el.toggleExplanation.checked = state.prefs.explanation;
  el.btnShuffle.textContent = `Acak: ${state.prefs.shuffle ? "ON" : "OFF"}`;
}

function rebuildQuestionOrder() {
  state.questions = state.prefs.shuffle
    ? shuffleArray(state.rawQuestions)
    : [...state.rawQuestions];
  state.index = 0;
  state.answers = {};
  state.finished = false;
}

function getScore() {
  return Object.values(state.answers).filter((a) => a.isCorrect).length;
}

function renderProgress() {
  const total = state.questions.length;
  const current = total ? Math.min(state.index + 1, total) : 0;
  const answeredCount = Object.keys(state.answers).length;
  el.progressText.textContent = `Soal ${current} / ${total}`;
  el.scoreText.textContent = `Skor: ${getScore()} (Terjawab ${answeredCount})`;
  el.progressFill.style.width = total ? `${(answeredCount / total) * 100}%` : "0%";
}

function renderImage(q) {
  if (!q.has_image && !q.image_src) {
    el.imageSlot.classList.add("hidden");
    el.questionImage.removeAttribute("src");
    return;
  }

  el.imageSlot.classList.remove("hidden");
  el.imageCaption.textContent = q.image_ref || "Gambar pendukung soal";

  if (q.image_src) {
    el.questionImage.classList.remove("hidden");
    el.questionImage.alt = q.image_ref || `Gambar soal ${q.id}`;
    el.questionImage.onerror = () => {
      el.questionImage.classList.add("hidden");
    };
    el.questionImage.src = q.image_src;
  } else {
    el.questionImage.classList.add("hidden");
  }
}

function renderQuestion() {
  if (state.finished) {
    el.quizView.classList.add("hidden");
    el.summaryView.classList.remove("hidden");
    const total = state.questions.length;
    const score = getScore();
    const pct = total ? Math.round((score / total) * 100) : 0;
    el.finalScore.textContent = `${score} / ${total}`;
    el.finalPercent.textContent = `Akurasi: ${pct}%`;
    renderProgress();
    return;
  }

  el.summaryView.classList.add("hidden");
  el.quizView.classList.remove("hidden");

  const q = state.questions[state.index];
  if (!q) {
    el.statement.textContent = "Tidak ada soal pada paket ini.";
    return;
  }

  el.categoryBadge.textContent = state.activePack?.category || state.activePack?.title || "Paket";
  el.qId.textContent = `#${q.id}`;
  el.statement.textContent = q.statement;

  el.reading.textContent = q.reading || "";
  el.reading.classList.toggle("hidden", !state.prefs.reading || !q.reading);

  el.translationText.textContent = q.translation || "";
  if (q.translation_note) {
    el.translationNote.textContent = `Catatan: ${q.translation_note}`;
    el.translationNote.classList.remove("hidden");
  } else {
    el.translationNote.textContent = "";
    el.translationNote.classList.add("hidden");
  }
  el.translationBox.classList.toggle("hidden", !state.prefs.translation || !q.translation);

  renderImage(q);

  const saved = state.answers[q.id];
  const isAnswered = Boolean(saved);
  el.btnTrue.disabled = isAnswered;
  el.btnFalse.disabled = isAnswered;

  if (isAnswered && state.prefs.explanation) {
    el.feedback.classList.remove("hidden", "is-correct", "is-wrong");
    el.feedback.classList.add(saved.isCorrect ? "is-correct" : "is-wrong");
    const keyLabel = q.answer ? "◯ Benar" : "× Salah";
    const pickLabel = saved.chosen ? "◯ Benar" : "× Salah";
    el.feedbackTitle.textContent = saved.isCorrect
      ? `Tepat! Jawaban kamu: ${pickLabel}`
      : `Kurang tepat. Kamu pilih ${pickLabel}, kunci: ${keyLabel}`;
    el.feedbackDesc.textContent = q.explanation || "";
  } else {
    el.feedback.classList.add("hidden");
  }

  el.btnPrev.disabled = state.index === 0;
  const isLast = state.index >= state.questions.length - 1;
  el.btnNext.textContent = isLast ? "Selesai ✓" : "Berikutnya →";

  renderProgress();
}

function submitAnswer(chosen) {
  const q = state.questions[state.index];
  if (!q || state.answers[q.id]) return;

  state.answers[q.id] = {
    chosen,
    isCorrect: chosen === Boolean(q.answer),
  };
  renderQuestion();
}

async function selectPack(packId) {
  const pack = state.packs.find((p) => p.id === packId) || state.packs[0];
  if (!pack) return;

  state.activePack = pack;
  state.prefs.lastPackId = pack.id;
  savePrefs(state.prefs);

  el.statement.textContent = "Memuat soal...";
  el.feedback.classList.add("hidden");

  try {
    state.rawQuestions = await fetchQuestions(pack.file);
    rebuildQuestionOrder();
    renderQuestion();
  } catch (err) {
    el.statement.textContent = err.message;
  }
}

function bindEvents() {
  el.packSelect.addEventListener("change", (e) => selectPack(e.target.value));

  el.btnShuffle.addEventListener("click", () => {
    state.prefs.shuffle = !state.prefs.shuffle;
    savePrefs(state.prefs);
    syncPrefsToUI();
    rebuildQuestionOrder();
    renderQuestion();
  });

  el.btnReset.addEventListener("click", () => {
    rebuildQuestionOrder();
    renderQuestion();
  });

  el.btnReview.addEventListener("click", () => {
    state.finished = false;
    state.index = 0;
    renderQuestion();
  });

  for (const [input, key] of [
    [el.toggleReading, "reading"],
    [el.toggleTranslation, "translation"],
    [el.toggleExplanation, "explanation"],
  ]) {
    input.addEventListener("change", () => {
      state.prefs[key] = input.checked;
      savePrefs(state.prefs);
      renderQuestion();
    });
  }

  el.btnTrue.addEventListener("click", () => submitAnswer(true));
  el.btnFalse.addEventListener("click", () => submitAnswer(false));

  el.btnPrev.addEventListener("click", () => {
    if (state.index > 0) {
      state.index -= 1;
      renderQuestion();
    }
  });

  el.btnNext.addEventListener("click", () => {
    if (state.index < state.questions.length - 1) {
      state.index += 1;
    } else {
      state.finished = true;
    }
    renderQuestion();
  });

  document.addEventListener("keydown", (e) => {
    if (state.finished || ["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) {
      return;
    }
    if (e.key === "1") submitAnswer(true);
    if (e.key === "2") submitAnswer(false);
    if (e.key === "ArrowLeft" && state.index > 0) {
      state.index -= 1;
      renderQuestion();
    }
    if (e.key === "ArrowRight" || e.key === "Enter") {
      if (state.index < state.questions.length - 1) {
        state.index += 1;
      } else if (Object.keys(state.answers).length === state.questions.length) {
        state.finished = true;
      }
      renderQuestion();
    }
  });
}

async function init() {
  syncPrefsToUI();
  bindEvents();

  try {
    state.packs = await fetchPackIndex();
    if (!state.packs.length) {
      el.packSelect.innerHTML = `<option value="">Belum ada paket di data/index.json</option>`;
      el.statement.textContent = "Tambahkan paket soal ke data/index.json.";
      return;
    }

    el.packSelect.innerHTML = state.packs
      .map((p) => `<option value="${p.id}">${p.title}</option>`)
      .join("");

    const initialId =
      state.packs.some((p) => p.id === state.prefs.lastPackId)
        ? state.prefs.lastPackId
        : state.packs[0].id;

    el.packSelect.value = initialId;
    await selectPack(initialId);
  } catch (err) {
    el.packSelect.innerHTML = `<option value="">Gagal memuat paket</option>`;
    el.statement.textContent = `${err.message}. Jalankan lewat server lokal atau GitHub Pages (bukan file://).`;
  }
}

init();