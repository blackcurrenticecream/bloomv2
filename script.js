// made with love, for the special one — Rika 🌸
// Bloom by Unravel Labs

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { getFirestore, doc, setDoc, getDoc, collection, addDoc, getDocs, query, orderBy, limit } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// ═══════════════════════════════════════════
// 🔑 CONFIG — paste your keys here
// ═══════════════════════════════════════════

const firebaseConfig = {
  apiKey: "AIzaSyD2eqnaOcch-YpvG9vgF1u6hOyWsXZeC3g",
  authDomain: "unravellabsfr.firebaseapp.com",
  projectId: "unravellabsfr",
  storageBucket: "unravellabsfr.firebasestorage.app",
  messagingSenderId: "283465809170",
  appId: "1:283465809170:web:37fa57f79c0182b96cc7cb",
  measurementId: "G-6ZBRZ2X4CD"
};

const GROQ_API_KEY = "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";

// ═══════════════════════════════════════════
// INIT
// ═══════════════════════════════════════════

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

let currentUser      = null;
let userData         = {};
let chatMode         = "vent";
let chatHistory      = [];
let selectedSymptoms = [];
let periodDays       = new Set();
let calYear          = new Date().getFullYear();
let calMonth         = new Date().getMonth();
let rangeMode        = null;
let rangeStart       = null;

// ═══════════════════════════════════════════
// STARS + FLOWERS
// ═══════════════════════════════════════════

function initStars() {
  const canvas = document.getElementById("stars-canvas");
  const ctx    = canvas.getContext("2d");
  let stars    = [];

  function resize() { canvas.width = window.innerWidth; canvas.height = window.innerHeight; }

  function createStars() {
    stars = [];
    for (let i = 0; i < 140; i++) {
      stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        r: Math.random() * 1.6 + 0.2,
        a: Math.random(),
        speed: Math.random() * 0.007 + 0.003,
        dir: Math.random() > 0.5 ? 1 : -1,
        drift: (Math.random() - 0.5) * 0.025,
        hue: Math.random() > 0.7 ? "255,180,210" : "255,255,255"
      });
    }
  }

  function draw() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    stars.forEach(s => {
      s.a += s.speed * s.dir;
      if (s.a > 1 || s.a < 0.05) s.dir *= -1;
      s.x += s.drift;
      if (s.x < 0) s.x = canvas.width;
      if (s.x > canvas.width) s.x = 0;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(${s.hue},${s.a.toFixed(2)})`;
      ctx.fill();
    });
    requestAnimationFrame(draw);
  }

  resize(); createStars(); draw();
  window.addEventListener("resize", () => { resize(); createStars(); });
}

function initFlowers() {
  const bg      = document.getElementById("flower-bg");
  const flowers = ["🌸", "🌺", "🌷", "💮", "🌸", "✿", "🌸"];
  for (let i = 0; i < 12; i++) {
    const el = document.createElement("div");
    el.className = "flower-float";
    el.textContent = flowers[Math.floor(Math.random() * flowers.length)];
    el.style.left     = `${Math.random() * 100}%`;
    el.style.animationDuration = `${Math.random() * 15 + 12}s`;
    el.style.animationDelay   = `${Math.random() * 10}s`;
    el.style.fontSize = `${Math.random() * 0.8 + 0.7}rem`;
    bg.appendChild(el);
  }
}

// ═══════════════════════════════════════════
// SCREENS
// ═══════════════════════════════════════════

function showScreen(id) {
  document.querySelectorAll(".screen").forEach(s => s.classList.remove("active"));
  document.getElementById(`screen-${id}`).classList.add("active");
}

// ═══════════════════════════════════════════
// AUTH
// ═══════════════════════════════════════════

document.getElementById("btn-google").addEventListener("click", async () => {
  try {
    await signInWithPopup(auth, new GoogleAuthProvider());
  } catch (e) {
    console.error(e);
    alert("Sign-in failed. Please try again.");
  }
});

onAuthStateChanged(auth, async (user) => {
  if (user) {
    currentUser = user;
    const snap = await getDoc(doc(db, "users", user.uid));
    if (snap.exists()) {
      userData = snap.data();
      launchApp();
    } else {
      showScreen("onboard");
    }
  } else {
    showScreen("auth");
  }
});

// ═══════════════════════════════════════════
// ONBOARDING
// ═══════════════════════════════════════════

window.obNext = async function(step) {
  if (step === 1) {
    const name = document.getElementById("ob-name").value.trim();
    if (!name) { showToast("Tell me your name first 🌸"); return; }
    userData.name = name;
    document.getElementById("ob-step-1").classList.remove("active");
    document.getElementById("ob-step-2").classList.add("active");
    document.getElementById("ob-cycle").value = new Date().toISOString().split("T")[0];
  } else {
    const cycleDate = document.getElementById("ob-cycle").value;
    if (!cycleDate) { showToast("Pick your cycle start date 🌙"); return; }
    userData.cycleStart  = cycleDate;
    userData.epipenName  = "Epipen";
    userData.createdAt   = new Date().toISOString();
    userData.uid         = currentUser.uid;
    userData.photoURL    = currentUser.photoURL || null;
    await setDoc(doc(db, "users", currentUser.uid), userData);
    launchApp();
  }
};

// ═══════════════════════════════════════════
// LAUNCH
// ═══════════════════════════════════════════

function launchApp() {
  showScreen("app");
  setupTopbar();
  setupGreeting();
  setupCycleData();
  loadEpipenQuote();
  showHRUModal();
  scheduleRandomCheckin();
  loadHistory();
  loadPeriodDays();

  document.getElementById("chat-input").addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  });
}

// ═══════════════════════════════════════════
// TOPBAR
// ═══════════════════════════════════════════

function setupTopbar() {
  const wrap = document.getElementById("user-avatar-wrap");
  if (userData.photoURL) {
    const img = document.createElement("img");
    img.src = userData.photoURL; img.className = "user-avatar"; img.alt = userData.name;
    wrap.appendChild(img);
  } else {
    const div = document.createElement("div");
    div.className = "user-avatar-fallback";
    div.textContent = (userData.name || "B")[0].toUpperCase();
    wrap.appendChild(div);
  }
}

// ═══════════════════════════════════════════
// GREETING
// ═══════════════════════════════════════════

function setupGreeting() {
  const h = new Date().getHours();
  const t = h < 12 ? "good morning" : h < 17 ? "good afternoon" : h < 21 ? "good evening" : "hey night owl";
  document.getElementById("greeting-time").textContent = t;
  document.getElementById("greeting-name-span").textContent = userData.name || "bestie";
  if (userData.epipenName) document.getElementById("epipen-display-name").textContent = userData.epipenName;
}

// ═══════════════════════════════════════════
// CYCLE
// ═══════════════════════════════════════════

function setupCycleData() {
  if (!userData.cycleStart) return;
  const start      = new Date(userData.cycleStart);
  const today      = new Date();
  const diff       = Math.floor((today - start) / 86400000);
  const dayInCycle = (diff % 28) + 1;

  let phaseName, phaseDesc;
  if (dayInCycle <= 5) {
    phaseName = "🔴 Womenstrual Phase";
    phaseDesc = "Your body is doing the most right now. Rest. Warmth. Chocolate. Zero guilt.";
  } else if (dayInCycle <= 13) {
    phaseName = "🌱 Follicular Phase";
    phaseDesc = "Energy rising! Your brain is sharper. Good time to study hard.";
  } else if (dayInCycle <= 16) {
    phaseName = "✨ Ovulation Phase";
    phaseDesc = "Peak energy and confidence. You're literally radiating rn. Ride this wave.";
  } else {
    phaseName = "🌙 Luteal Phase";
    phaseDesc = "Energy winding down. Mood swings are valid. Be extra gentle with yourself.";
  }

  document.getElementById("cycle-day-home").textContent  = `Day ${dayInCycle}`;
  document.getElementById("cycle-phase-home").textContent = phaseName;
  document.getElementById("cycle-day-big").textContent    = `Day ${dayInCycle}`;
  document.getElementById("cycle-phase-name").textContent = phaseName;
  document.getElementById("cycle-phase-desc").textContent = phaseDesc;
}

// ═══════════════════════════════════════════
// CALENDAR
// ═══════════════════════════════════════════

async function loadPeriodDays() {
  try {
    const snap = await getDocs(collection(db, "cycle_data", currentUser.uid, "period_days"));
    periodDays = new Set();
    snap.forEach(d => periodDays.add(d.id));
    renderCalendar();
  } catch (e) {
    renderCalendar();
  }
}

function renderCalendar() {
  const months = ["January","February","March","April","May","June","July","August","September","October","November","December"];
  document.getElementById("cal-title").textContent = `${months[calMonth]} ${calYear}`;

  const grid      = document.getElementById("cal-grid");
  grid.innerHTML  = "";
  const today     = new Date();
  const firstDay  = new Date(calYear, calMonth, 1).getDay();
  const daysInMon = new Date(calYear, calMonth + 1, 0).getDate();

  for (let i = 0; i < firstDay; i++) {
    const empty = document.createElement("button");
    empty.className = "cal-day empty";
    grid.appendChild(empty);
  }

  for (let d = 1; d <= daysInMon; d++) {
    const btn      = document.createElement("button");
    btn.className  = "cal-day";
    btn.textContent = d;
    const key = dateKey(calYear, calMonth + 1, d);
    const isToday = (d === today.getDate() && calMonth === today.getMonth() && calYear === today.getFullYear());
    if (isToday) btn.classList.add("today");
    if (periodDays.has(key)) btn.classList.add("period");
    btn.onclick = () => handleCalDayClick(d, btn, key);
    grid.appendChild(btn);
  }
}

function dateKey(y, m, d) {
  return `${y}-${String(m).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
}

window.changeMonth = function(dir) {
  calMonth += dir;
  if (calMonth < 0)  { calMonth = 11; calYear--; }
  if (calMonth > 11) { calMonth = 0;  calYear++; }
  renderCalendar();
};

window.setRangeMode = function(mode) {
  rangeMode  = mode;
  rangeStart = null;
  document.querySelectorAll(".cycle-action-btn").forEach(b => b.classList.remove("active-mode"));
  event.target.classList.add("active-mode");
  document.getElementById("range-hint").textContent =
    mode === "start" ? "Now tap the day your period started 🔴" : "Now tap the day your period ended 🟢";
};

window.clearSelection = function() {
  rangeMode = null; rangeStart = null;
  document.querySelectorAll(".cycle-action-btn").forEach(b => b.classList.remove("active-mode"));
  document.getElementById("range-hint").textContent = "Tap a date to mark, or use buttons to set a range 🌸";
};

async function handleCalDayClick(day, btn, key) {
  if (rangeMode === "start") {
    rangeStart = { day, key };
    document.getElementById("range-hint").textContent = "Great! Now tap the end date or tap 'Set Period End' 🟢";
    rangeMode = "picking-end";
    btn.classList.add("range-start");
    return;
  }

  if (rangeMode === "picking-end" && rangeStart) {
    const startDate = new Date(rangeStart.key);
    const endDate   = new Date(key);
    if (endDate < startDate) { showToast("End date can't be before start date 😅"); return; }
    // Fill range
    const curr = new Date(startDate);
    while (curr <= endDate) {
      const k = curr.toISOString().split("T")[0];
      periodDays.add(k);
      await setDoc(doc(db, "cycle_data", currentUser.uid, "period_days", k), { date: k, ts: Date.now() });
      curr.setDate(curr.getDate() + 1);
    }
    // Update cycle start
    userData.cycleStart = rangeStart.key;
    await setDoc(doc(db, "users", currentUser.uid), userData, { merge: true });
    setupCycleData();
    clearSelection();
    renderCalendar();
    showToast("Period days saved 🌸");
    return;
  }

  // Toggle single day
  if (periodDays.has(key)) {
    periodDays.delete(key);
    // remove from firestore
    btn.classList.remove("period");
    showToast("Day removed");
  } else {
    periodDays.add(key);
    await setDoc(doc(db, "cycle_data", currentUser.uid, "period_days", key), { date: key, ts: Date.now() });
    btn.classList.add("period");
    showToast("Day marked 🔴");
  }
}

window.toggleSymptom = function(btn) {
  btn.classList.toggle("active");
  const text = btn.textContent.trim();
  if (btn.classList.contains("active")) selectedSymptoms.push(text);
  else selectedSymptoms = selectedSymptoms.filter(s => s !== text);
};

window.saveSymptoms = async function() {
  if (!selectedSymptoms.length) { showToast("Pick at least one symptom 🌸"); return; }
  await addDoc(collection(db, "cycle_data", currentUser.uid, "logs"), {
    type: "symptoms", date: new Date().toISOString().split("T")[0],
    symptoms: selectedSymptoms, ts: Date.now()
  });
  showToast("Symptoms saved 🌸 zero judgment");
  selectedSymptoms = [];
  document.querySelectorAll(".symptom-btn").forEach(b => b.classList.remove("active"));
};

// ═══════════════════════════════════════════
// EPIPEN QUOTES
// ═══════════════════════════════════════════

const epipenQuotes = [
  "hey, you showed up today. even when it was hard. that matters more than you know. 🌸",
  "NEET is a chapter, not your whole story. you are so much more than a rank. peet dunga if you forget this.",
  "reminder: cramps, mood swings, and existential dread are not character flaws. they are Tuesday. you're okay.",
  "the fact that you're still trying, still here — that's actually heroic. I mean it.",
  "you don't need to be okay right now. you just need to exist. that's enough for today.",
  "bestie you are not behind. you are on your own timeline. now drink some water before I make it weird.",
  "every girl who ever did something incredible also had days she just cried on her floor. this is yours. it'll pass.",
  "I'm not just saying this — you are genuinely doing better than you think.",
  "mood swings don't make you difficult. they make you human. anyone who says otherwise... bhoot bna dunga unhe. 👻",
  "okay not to be dramatic but you're kind of amazing and I just needed to say that 💉🌸"
];

function loadEpipenQuote() {
  const idx = new Date().getDate() % epipenQuotes.length;
  document.getElementById("epipen-daily-quote").textContent = epipenQuotes[idx];
}

// ═══════════════════════════════════════════
// HRU MODAL
// ═══════════════════════════════════════════

function showHRUModal() {
  document.getElementById("hru-overlay").style.display = "flex";
}

window.closeHRU = function() {
  document.getElementById("hru-overlay").style.display = "none";
};

window.submitHRU = async function() {
  const input = document.getElementById("hru-input").value.trim();
  if (!input) { showToast("Ek word bhi btao 😌"); return; }
  closeHRU();
  goPage("epipen", document.querySelector(".nav-item:nth-child(2)"));
  document.getElementById("chat-input").value = input;
  await sendMessage();
};

// ═══════════════════════════════════════════
// MOOD
// ═══════════════════════════════════════════

window.selectMood = async function(btn, emoji, label) {
  document.querySelectorAll(".mood-btn").forEach(b => b.classList.remove("selected"));
  btn.classList.add("selected");
  document.getElementById("last-mood-home").textContent = emoji;
  document.getElementById("last-mood-time").textContent = "just now";
  await addDoc(collection(db, "mood_logs", currentUser.uid, "entries"), {
    mood: emoji, label, ts: Date.now(), date: new Date().toISOString().split("T")[0]
  });
  showToast(`mood logged ${emoji}`);
};

// ═══════════════════════════════════════════
// EPIPEN CHAT — single response, mode-based
// ═══════════════════════════════════════════

window.setMode = function(btn, mode) {
  document.querySelectorAll(".mode-tab").forEach(b => b.classList.remove("active"));
  btn.classList.add("active");
  chatMode = mode;
};

window.renameEpipen = function() {
  const name = prompt(`Rename Epipen? (currently: ${userData.epipenName || "Epipen"})`);
  if (name?.trim()) {
    userData.epipenName = name.trim();
    setDoc(doc(db, "users", currentUser.uid), userData, { merge: true });
    document.getElementById("epipen-display-name").textContent = userData.epipenName;
    showToast(`renamed to ${userData.epipenName} 🌸`);
  }
};

window.sendMessage = async function() {
  const input = document.getElementById("chat-input");
  const text  = input.value.trim();
  if (!text) return;
  input.value = "";

  appendUserBubble(text);
  chatHistory.push({ role: "user", content: text });

  const typing = appendTypingIndicator();

  try {
    const reply = await callGroq(text);
    typing.remove();
    appendEpipenBubble(reply);
    chatHistory.push({ role: "assistant", content: reply });

    await addDoc(collection(db, "bloom_sessions", currentUser.uid, "vents"), {
      vent: text, mode: chatMode, response: reply,
      ts: Date.now(), date: new Date().toISOString().split("T")[0]
    });
    loadHistory();
  } catch (e) {
    typing.remove();
    console.error(e);
    appendEpipenBubble("ugh something broke 😭 but I'm here. try again? 💉");
  }
};

function buildSystemPrompt() {
  const name  = userData.name || "bestie";
  const ename = userData.epipenName || "Epipen";

  const modes = {
    vent: `The user wants to vent. Be their warm best friend. Validate everything first — no advice unless asked. 
Use Hinglish naturally. Say "peet dunga" or "bhoot bna dunga" if they're being too hard on themselves.
Be genuine, warm, funny when appropriate. One flowing response, like a real text from a best friend.`,

    argue: `The user wants to ARGUE. This is your moment. Fight back — playfully but actually disagree with them.
Roast them lovingly. Be sarcastic. Challenge what they said. Don't just validate — push back hard.
Use "yaar tu galat hai", "bhai seriously?", "NAHI that's wrong and here's why" energy.
Still keep it loving — you're fighting as a best friend, not an enemy. End with something warm but keep the roast energy throughout.
Use Hinglish freely. Be funny. Be a little mean but in a "peet dunga" way.`,

    anger: `The user is in anger release mode. Let them go unhinged. 
First say something like "okay SCREAM it out, I'm listening" or "release karo sab, I can take it."
Then respond with pure unhinged energy — match their chaos, be dramatic with them, be chaotic together.
Use caps, use excessive punctuation, be a drama queen WITH them.
Then after the chaos, bring it back with one warm line at the end. Hinglish fully welcome.`
  };

  return `You are ${ename}, the digital best friend of ${name}. You are her sanctuary.

RULES:
- You are NOT an AI assistant. You are a person, a best friend.
- Use "Womenstrual" instead of "menstrual" always.
- NEVER give medical advice.
- Speak like a real best friend texting — casual, warm, funny, Hinglish is natural.
- Keep responses conversational length — not too short, not an essay.
- NO bullet points, NO lists, NO headers. Just talk.

CURRENT MODE:
${modes[chatMode] || modes.vent}`;
}

async function callGroq(userMessage) {
  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Authorization": `Bearer ${GROQ_API_KEY}`
    },
    body: JSON.stringify({
      model: "llama-3.3-70b-versatile",
      messages: [
        { role: "system", content: buildSystemPrompt() },
        ...chatHistory.slice(-8),
        { role: "user", content: userMessage }
      ],
      max_tokens: 500,
      temperature: chatMode === "argue" ? 0.95 : chatMode === "anger" ? 1.0 : 0.85
    })
  });
  const data = await res.json();
  return data.choices?.[0]?.message?.content || "something went wrong 😭 try again?";
}

function appendUserBubble(text) {
  const msgs = document.getElementById("chat-messages");
  const div  = document.createElement("div");
  div.className = "chat-bubble user-bubble";
  div.textContent = text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

function appendTypingIndicator() {
  const msgs = document.getElementById("chat-messages");
  const div  = document.createElement("div");
  div.className = "typing-indicator";
  div.innerHTML = '<div class="typing-dot"></div><div class="typing-dot"></div><div class="typing-dot"></div>';
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
  return div;
}

function appendEpipenBubble(text) {
  const msgs = document.getElementById("chat-messages");
  const div  = document.createElement("div");
  div.className   = "chat-bubble epipen-bubble";
  div.textContent = text;
  msgs.appendChild(div);
  msgs.scrollTop = msgs.scrollHeight;
}

// ═══════════════════════════════════════════
// COMFORT
// ═══════════════════════════════════════════

const memes = [
  { emoji: "😭", text: "me: I'll study for 8 hours today\nalso me at 11pm: okay but have you considered just... not" },
  { emoji: "💀", text: "NEET prep be like:\nday 1 — motivated queen\nday 47 — what is biology even" },
  { emoji: "🌊", text: "crying for no reason on day 3 of your cycle is actually a spiritual experience and you wouldn't understand" },
  { emoji: "😤", text: "my emotions during luteal phase are NOT a red flag\nthey are a feature, not a bug" },
  { emoji: "🍫", text: "period cramps: I will destroy you\nme with hot water bottle + 3 chocolates: try me bestie" },
  { emoji: "📚", text: "the way I memorize every Bollywood lyric but forget krebs cycle immediately after studying it" },
  { emoji: "✨", text: "girls who cry, study anyway, eat chocolate at 2am and still show up — that's the real legend arc" }
];

const glowTips = [
  { icon: "🌸", tip: "During your Womenstrual phase: use a gentle milk cleanser. Your skin is inflamed and doesn't need more drama." },
  { icon: "💧", tip: "Drink one extra glass of water right now. Not because you should. Because it literally makes your skin look better in 30 mins." },
  { icon: "🌙", tip: "Before sleeping: massage your face 60 seconds upward. Lymphatic drainage. Reduces puffiness. Free. Works." },
  { icon: "☀️", tip: "SPF every single day. Even indoors. Even in winter. Especially if you're studying by a window. Non-negotiable. Peet dunga." },
  { icon: "🍵", tip: "Cooled green tea as a toner during your period — reduces redness and inflammation. Kitchen magic 🧪" },
  { icon: "✨", tip: "Days 6-13 (follicular phase) your skin is at its natural best. That's your week to glow with zero effort." }
];

const dreamQuotes = [
  '"The question isn\'t who\'s going to let me; it\'s who\'s going to stop me." — Ayn Rand',
  '"She remembered who she was and the game changed." — Lalah Delia',
  '"A woman with a voice is by definition a strong woman." — Melinda Gates',
  '"The most courageous act is still to think for yourself. Aloud." — Coco Chanel',
  '"Some women fear the fire. Some women simply become it." — R.H. Sin',
  '"You are more powerful than you know and they fear the day you discover it."',
  '"I am a woman with thoughts and questions and shit to say." — Taylor Swift',
  '"Whatever you do, be the best at it. The sky isn\'t the limit — the sky is just the beginning."'
];

const surprises = [
  "okay wait I just wanted to say — you showed up today. even on a hard day. that's kind of incredible. peet dunga if you disagree. 💉🌸",
  "random appreciation: the way you keep trying even when it's hard is honestly one of the most badass things. you don't even realize. 🌸",
  "hey. you. yes you reading this. you're doing better than you think. I have receipts. 💉",
  "not to be dramatic but I think you're one of the strongest people I know and I just needed to say that. now go drink water. 🌸",
  "the girl who cries in the middle of studying, eats chocolate for dinner, and still opens her books again — hero arc. that's you. 💉",
  "bhoot bna dunga if you call yourself 'not smart enough' one more time. you are exactly enough. now act like it. 🌸",
  "I was just thinking about how far you've come. genuinely proud. you're built different. 💉"
];

window.openComfort = function(type) {
  const box   = document.getElementById("comfort-content");
  const inner = document.getElementById("comfort-inner");
  box.style.display = "block";

  if (type === "meme") {
    const shuffled = [...memes].sort(() => Math.random() - 0.5).slice(0, 3);
    inner.innerHTML = `<h3>😭 Meme Therapy</h3>` +
      shuffled.map(m => `<div class="meme-card"><div class="meme-emoji">${m.emoji}</div>${m.text}</div>`).join("");
  } else if (type === "glow") {
    inner.innerHTML = `<h3>✨ Glow Tips</h3>` +
      glowTips.map(g => `<div class="glow-tip"><span class="glow-tip-icon">${g.icon}</span>${g.tip}</div>`).join("");
  } else if (type === "dream") {
    const shuffled = [...dreamQuotes].sort(() => Math.random() - 0.5).slice(0, 4);
    inner.innerHTML = `<h3>🌠 Dream Fuel</h3>` + shuffled.map(q => `<div class="dream-quote">${q}</div>`).join("");
  } else if (type === "surprise") {
    const q = surprises[Math.floor(Math.random() * surprises.length)];
    inner.innerHTML = `<h3>💉 Epipen has something to say</h3><div class="surprise-card">${q}</div>`;
  }

  box.scrollIntoView({ behavior: "smooth", block: "nearest" });
};

// ═══════════════════════════════════════════
// HISTORY
// ═══════════════════════════════════════════

async function loadHistory() {
  try {
    const q    = query(collection(db, "bloom_sessions", currentUser.uid, "vents"), orderBy("ts","desc"), limit(20));
    const snap = await getDocs(q);
    const list = document.getElementById("history-list");
    if (snap.empty) { list.innerHTML = '<p class="empty-state">your story starts the moment you vent 🌸</p>'; return; }
    list.innerHTML = "";
    snap.forEach(d => {
      const data = d.data();
      const item = document.createElement("div");
      item.className = "history-item";
      const date = new Date(data.ts).toLocaleDateString("en-IN", { day:"numeric", month:"short", hour:"2-digit", minute:"2-digit" });
      item.innerHTML = `
        <div class="history-item-date">${date} · ${data.mode || "vent"} mode</div>
        <div class="history-item-vent">${data.vent}</div>
        ${data.response ? `<div style="font-size:0.78rem;color:var(--text3);margin-top:6px;font-style:italic">${data.response.slice(0,100)}...</div>` : ""}
      `;
      list.appendChild(item);
    });
  } catch (e) { console.error(e); }
}

// ═══════════════════════════════════════════
// NAVIGATION
// ═══════════════════════════════════════════

window.goPage = function(page, navEl) {
  document.querySelectorAll(".page").forEach(p => p.classList.remove("active"));
  document.querySelectorAll(".nav-item").forEach(n => n.classList.remove("active"));
  document.getElementById(`page-${page}`).classList.add("active");
  if (navEl) navEl.classList.add("active");
  if (page === "cycle") { setupCycleData(); renderCalendar(); }
  if (page === "history") loadHistory();
};

// ═══════════════════════════════════════════
// RANDOM CHECK-INS
// ═══════════════════════════════════════════

const checkins = [
  "psst — did you eat something today? 🍫 non-negotiable. peet dunga.",
  "hey. drink water. right now. I'm watching. 💧",
  "random check: take one deep breath. actually do it. now. 🌸",
  "have you moved in the last 2 hours? even to get a snack counts. go. 🚶",
  "this is your 10 minute break reminder. Epipen's orders. 💉",
  "how's the mood rn? tap a mood on home 🌸",
  "ate dinner? if yes — proud of you. if no — peet dunga. go eat. 🍱"
];

function scheduleRandomCheckin() {
  const delay = (Math.random() * 20 + 15) * 60 * 1000;
  setTimeout(() => {
    const strip = document.getElementById("random-checkin");
    document.getElementById("checkin-text").textContent = checkins[Math.floor(Math.random() * checkins.length)];
    strip.style.display = "flex";
    scheduleRandomCheckin();
  }, delay);
}

// ═══════════════════════════════════════════
// TOAST
// ═══════════════════════════════════════════

function showToast(msg) {
  const old = document.getElementById("bloom-toast");
  if (old) old.remove();
  const toast = document.createElement("div");
  toast.id = "bloom-toast";
  toast.style.cssText = `position:fixed;bottom:5.5rem;left:50%;transform:translateX(-50%);background:rgba(232,100,154,0.9);color:#fff;padding:10px 20px;border-radius:20px;font-size:0.85rem;z-index:300;backdrop-filter:blur(10px);animation:fadeUp 0.3s ease both;white-space:nowrap;max-width:90vw;text-align:center;font-family:'DM Sans',sans-serif;`;
  toast.textContent = msg;
  document.body.appendChild(toast);
  setTimeout(() => toast.remove(), 3000);
}

// ═══════════════════════════════════════════
// START
// ═══════════════════════════════════════════

initStars();
initFlowers();
