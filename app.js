/*
  Quiz App - Single-file JS
  Keys:
    USER_KEY: saved user {name,email}
    ATTEMPTS_KEY: array of attempts {ts, score, withinRange:boolean}
    LAST_PROGRESS_KEY: saved in-progress answers and remainingSeconds
*/

const QUIZ_START = new Date("2025-09-15T00:00:00");
const QUIZ_END = new Date("2025-09-25T23:59:59");
const MAX_ATTEMPTS = 10;
const QUIZ_TIME_SECONDS = 20 * 60; // 20 minutes

const sampleQuestions = [
  { id: 1, q: "What is 2+2?", choices: ["3", "4", "5", "6"], a: 1 },
  {
    id: 2,
    q: "Which keyword declare variable in JS?",
    choices: [
      "var",
      "int",
      "string",
      "def",
    ],
    a: 0,
  },
  {
    id: 3,
    q: "JSON stands for?",
    choices: ["Java Source Object Notation", "JavaScript Object Notation", "JavaScript Order Number", "None"],
    a: 1,
  },
  {
    id: 4,
    q: "Which method adds item to end of array?",
    choices: ["push()", "pop()", "shift()", "unshift()"],
    a: 0,
  },
  {
    id: 5,
    q: "Which Object gives browser info?",
    choices: ["window", "navigator", "document", "location"],
    a: 1,
  },
  {
    id: 6,
    q: "Which method converts string to uppercase?",
    choices: ["toLowerCase()", "toUpperCase()", "charAt()", "slice()"],
    a: 1,
  },
  {
    id: 7,
    q: "Which method gives current date?",
    choices: ["Date.now()", "new Date()", "Math.random()", "Number()"],
    a: 1,
  },
  {
    id: 8,
    q: "Which operator checks both value & type?",
    choices: [
      "==",
      "=",
      "===",
      "!==",
    ],
    a: 2,
  },
  {
    id: 9,
    q: "DOM stands for?",
    choices: ["Document Object Model", "Data Object Method", "Desktop Object Manager", "None"],
    a: 0,
  },
  {
    id: 10,
    q: "Which event fires when button clicked?",
    choices: ["onload", "onchange", "onclick", "onsubmit"],
    a: 2,
  },
];

// DOM
const loginScreen = document.getElementById("login-screen");
const quizScreen = document.getElementById("quiz-screen");
const resultScreen = document.getElementById("result-screen");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const userNameSpan = document.getElementById("user-name");
const questionsDiv = document.getElementById("questions");
const timerSpan = document.getElementById("timer");
const submitBtn = document.getElementById("submitBtn");
const scoreText = document.getElementById("score-text");
const attemptText = document.getElementById("attempt-text");
const attemptInfo = document.getElementById("attempt-info");
const retryBtn = document.getElementById("retryBtn");
const backLoginBtn = document.getElementById("backLoginBtn");
const daterangeText = document.getElementById("daterange-text");
const blockedMsg = document.getElementById("blocked-msg");

daterangeText.textContent = `${formatDate(QUIZ_START)} to ${formatDate(
  QUIZ_END
)}`;

// State
let remainingSeconds = QUIZ_TIME_SECONDS;
let timerInterval = null;

// Storage keys
const USER_KEY = "quiz_user";
const ATTEMPTS_KEY = "quiz_attempts";
const LAST_PROGRESS_KEY = "quiz_progress";

// Helpers
function formatDate(d) {
  return d.toISOString().slice(0, 10);
}
function now() {
  return new Date();
}

function saveUser(user) {
  localStorage.setItem(USER_KEY, JSON.stringify(user));
}
function loadUser() {
  const v = localStorage.getItem(USER_KEY);
  return v ? JSON.parse(v) : null;
}

function loadAttempts() {
  const v = localStorage.getItem(ATTEMPTS_KEY);
  return v ? JSON.parse(v) : [];
}
function saveAttempts(arr) {
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(arr));
}

function saveProgress(obj) {
  localStorage.setItem(LAST_PROGRESS_KEY, JSON.stringify(obj));
}
function loadProgress() {
  const v = localStorage.getItem(LAST_PROGRESS_KEY);
  return v ? JSON.parse(v) : null;
}
function clearAll() {
  localStorage.removeItem(USER_KEY);
  localStorage.removeItem(ATTEMPTS_KEY);
  localStorage.removeItem(LAST_PROGRESS_KEY);
}

// UI
function show(el) {
  el.classList.remove("hidden");
}
function hide(el) {
  el.classList.add("hidden");
}

// Login flow
loginBtn.addEventListener("click", () => {
  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  blockedMsg.textContent = "";
  if (!name || !email) {
    alert("Please enter name and email");
    return;
  }
  const attempts = loadAttempts();
  // count attempts between start & end
  const within = attempts.filter((a) => {
    const t = new Date(a.ts);
    return t >= QUIZ_START && t <= QUIZ_END;
  });
  if (within.length >= MAX_ATTEMPTS) {
    blockedMsg.textContent =
      "আপনি ম্যাক্সিমাম চেষ্ঠা (10) পৌঁছেছেন। আর কোইরবার পারবেন না।";
    return;
  }
  // allow login
  const user = { name, email };
  saveUser(user);
  startQuiz();
});

logoutBtn.addEventListener("click", () => {
  if (!confirm("Logout and clear all saved data?")) return;
  clearAll();
  location.reload();
});

// Start quiz UI
function startQuiz() {
  const user = loadUser();
  if (!user) return;
  // display
  userNameSpan.textContent = `${user.name} (${user.email})`;
  const attempts = loadAttempts();
  attemptInfo.textContent = `Attempt ${attempts.length + 1}/${MAX_ATTEMPTS}`;
  renderQuestions();
  show(quizScreen);
  hide(loginScreen);
  hide(resultScreen);
  // load progress if any
  const prog = loadProgress();
  if (prog && prog.remainingSeconds) remainingSeconds = prog.remainingSeconds;
  else remainingSeconds = QUIZ_TIME_SECONDS;
  startTimer();
}

// Render questions and restore saved answers
function renderQuestions() {
  questionsDiv.innerHTML = "";
  const prog = loadProgress();
  const answers = prog && prog.answers ? prog.answers : {};
  sampleQuestions.forEach((q, idx) => {
    const div = document.createElement("div");
    div.className = "question";
    div.innerHTML = `<div class="q-title">${idx + 1}. ${q.q}</div>
      <div class="options" id="q-${q.id}"></div>`;
    const opts = div.querySelector(".options");
    q.choices.forEach((c, i) => {
      const id = `q${q.id}_opt${i}`;
      const checked = answers[q.id] === i ? "checked" : "";
      const label = document.createElement("label");
      label.innerHTML = `<input type="radio" name="q${q.id}" value="${i}" ${checked}/> ${c}`;
      opts.appendChild(label);
    });
    questionsDiv.appendChild(div);
  });

  // save answers on change
  questionsDiv.querySelectorAll("input[type=radio]").forEach((r) => {
    r.addEventListener("change", () => {
      const ansNodes = document.querySelectorAll("[name^='q']");
      const obj = {};
      ansNodes.forEach((n) => {
        if (n.checked)
          obj[parseInt(n.name.replace("q", ""))] = parseInt(n.value);
      });
      saveProgress({ answers: obj, remainingSeconds });
    });
  });
}

// Timer
function startTimer() {
  updateTimerDisplay();
  if (timerInterval) clearInterval(timerInterval);
  timerInterval = setInterval(() => {
    remainingSeconds--;
    saveProgress({ answers: collectAnswers(), remainingSeconds });
    if (remainingSeconds <= 0) {
      clearInterval(timerInterval);
      alert("Time is up! Submitting quiz...");
      submitQuiz();
    }
    updateTimerDisplay();
  }, 1000);
}
function updateTimerDisplay() {
  const mm = String(Math.floor(remainingSeconds / 60)).padStart(2, "0");
  const ss = String(remainingSeconds % 60).padStart(2, "0");
  timerSpan.textContent = `${mm}:${ss}`;
}

// Collect answers
function collectAnswers() {
  const nodes = document.querySelectorAll("[name^='q']");
  const obj = {};
  nodes.forEach((n) => {
    if (n.checked) obj[parseInt(n.name.replace("q", ""))] = parseInt(n.value);
  });
  return obj;
}

// Submit
submitBtn.addEventListener("click", () => {
  if (!confirm("আপনি কি সাবমিট করতে চান?")) return;
  submitQuiz();
});

function submitQuiz() {
  if (timerInterval) clearInterval(timerInterval);
  const answers = collectAnswers();
  let correct = 0;
  sampleQuestions.forEach((q) => {
    if (answers[q.id] === q.a) correct++;
  });
  let score = Math.round((correct / sampleQuestions.length) * 100);
  const nowDate = now();
  const withinRange = nowDate >= QUIZ_START && nowDate <= QUIZ_END;
  if (!withinRange) {
    // deduct 50% of marks
    score = Math.round(score / 2);
  }
  // save attempt
  const attempts = loadAttempts();
  const attemptObj = { ts: nowDate.toISOString(), score, withinRange };
  attempts.push(attemptObj);
  saveAttempts(attempts);
  // clear progress for next attempt
  localStorage.removeItem(LAST_PROGRESS_KEY);
  // show result
  showResult(score, attempts.length);
}

function showResult(score, attemptNumber) {
  scoreText.textContent = `Your score: ${score}%`;
  attemptText.textContent = `Attempt ${attemptNumber}/${MAX_ATTEMPTS}`;
  hide(quizScreen);
  show(resultScreen);
}

// Retry - allow if attempts < MAX
retryBtn.addEventListener("click", () => {
  const attempts = loadAttempts();
  if (attempts.length >= MAX_ATTEMPTS) {
    alert("আপনি 10 চেষ্ঠা করে ফেলেছেন, আর করতে পারবেন না😊");
    return;
  }
  // reset timer & render
  remainingSeconds = QUIZ_TIME_SECONDS;
  startQuiz();
});

// Back to login (does not clear data)
backLoginBtn.addEventListener("click", () => {
  hide(resultScreen);
  show(loginScreen);
});

// Auto-restore logged-in user when page loads
window.addEventListener("load", () => {
  const user = loadUser();
  if (user) {
    // but check if user has exceeded attempts in date range -> block
    const attempts = loadAttempts();
    const within = attempts.filter((a) => {
      const t = new Date(a.ts);
      return t >= QUIZ_START && t <= QUIZ_END;
    });
    if (within.length >= MAX_ATTEMPTS) {
      blockedMsg.textContent =
        "আপনি ম্যাক্সিমাম চেষ্ঠা (10) পৌঁছেছেন। আর করতে পারবেন না😊";
      // still show login but disabled
    } else {
      // auto start
      nameInput.value = user.name;
      emailInput.value = user.email;
      startQuiz();
    }
  }
});
