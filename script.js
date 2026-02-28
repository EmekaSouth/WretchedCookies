const NAMES = [
  "Fagbo",
  "Axel",
  "Kekere",
  "Mic-Money",
  "Okoh",
  "South",
  "Mora",
  "Ojay",
];
const COOKIE_EMOJIS = ["🍪", "🥠", "🧁", "🍩", "✨", "💫"];

let score = 0;
let combo = 0;
let bestCombo = 0;
let lastClickTime = 0;
let comboMeterInterval = null;
const COMBO_TIMEOUT = 2000;
const GOLDEN_SWITCH_INTERVAL = 12000;

let highScore = parseInt(localStorage.getItem("wretchedHighScore") || "0", 10);

const audioCtx = new (window.AudioContext || window.webkitAudioContext)();

const BGM_CHORDS = [
  [261.63, 329.63, 392],
  [220, 261.63, 329.63],
  [174.61, 220, 261.63],
  [196, 246.94, 293.66],
];
const BGM_CHORD_DURATION = 4;
const BGM_GAIN = 0.03;
let bgmStarted = false;

function playBgmChord(chordFreqs, startTime, duration) {
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 1200;
  filter.Q.value = 0.5;
  const masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0, startTime);
  masterGain.gain.linearRampToValueAtTime(BGM_GAIN, startTime + 0.8);
  masterGain.gain.setValueAtTime(BGM_GAIN, startTime + duration - 0.8);
  masterGain.gain.linearRampToValueAtTime(0, startTime + duration);
  filter.connect(masterGain);
  masterGain.connect(audioCtx.destination);
  chordFreqs.forEach((f) => {
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc.type = osc2.type = "triangle";
    osc.frequency.setValueAtTime(f, startTime);
    osc2.frequency.setValueAtTime(f * 1.003, startTime);
    osc.connect(filter);
    osc2.connect(filter);
    osc.start(startTime);
    osc2.start(startTime);
    osc.stop(startTime + duration);
    osc2.stop(startTime + duration);
  });
}

function scheduleBgmLoop(startTime = 0) {
  const t = audioCtx.currentTime + startTime;
  BGM_CHORDS.forEach((chord, i) => {
    playBgmChord(chord, t + i * BGM_CHORD_DURATION, BGM_CHORD_DURATION);
  });
  const loopDuration = BGM_CHORDS.length * BGM_CHORD_DURATION;
  setTimeout(
    () => {
      if (bgmStarted) scheduleBgmLoop(0);
    },
    (loopDuration - startTime) * 1000,
  );
}

function startBgm() {
  if (bgmStarted) return;
  bgmStarted = true;
  scheduleBgmLoop(0);
}

function createGainEnvelope(gainNode, t, attack = 0.008, decay = 0.2, peak = 0.06) {
  gainNode.gain.setValueAtTime(0, t);
  gainNode.gain.linearRampToValueAtTime(peak, t + attack);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
}

function playCookieClick() {
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2400;
  osc.type = osc2.type = "triangle";
  osc.frequency.setValueAtTime(480, t);
  osc2.frequency.setValueAtTime(960, t);
  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  createGainEnvelope(gain, t, 0.006, 0.12, 0.05);
  osc.start(t);
  osc2.start(t);
  osc.stop(t + 0.14);
  osc2.stop(t + 0.14);
}

function playComboTick() {
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const osc2 = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 2800;
  osc.type = osc2.type = "triangle";
  osc.frequency.setValueAtTime(420, t);
  osc2.frequency.setValueAtTime(630, t);
  osc.connect(filter);
  osc2.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  createGainEnvelope(gain, t, 0.005, 0.15, 0.055);
  osc.start(t);
  osc2.start(t);
  osc.stop(t + 0.16);
  osc2.stop(t + 0.16);
}

function playComboChime(freqs, noteDuration = 0.3) {
  const t = audioCtx.currentTime;
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 3200;
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  const totalDuration = 0.06 * (freqs.length - 1) + noteDuration;
  createGainEnvelope(gain, t, 0.01, totalDuration, 0.07);
  freqs.forEach((f, i) => {
    const osc = audioCtx.createOscillator();
    const osc2 = audioCtx.createOscillator();
    osc.type = osc2.type = "triangle";
    osc.frequency.setValueAtTime(f, t);
    osc2.frequency.setValueAtTime(f * 1.005, t);
    osc.connect(filter);
    osc2.connect(filter);
    const start = t + i * 0.06;
    osc.start(start);
    osc2.start(start);
    osc.stop(start + noteDuration);
    osc2.stop(start + noteDuration);
  });
}

function playCriticalChime() {
  playComboChime([523, 659, 784, 1047], 0.4);
}

function playComboExpireSound() {
  const t = audioCtx.currentTime;
  const osc = audioCtx.createOscillator();
  const gain = audioCtx.createGain();
  const filter = audioCtx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 800;
  osc.type = "triangle";
  osc.frequency.setValueAtTime(180, t);
  osc.frequency.exponentialRampToValueAtTime(120, t + 0.12);
  osc.connect(filter);
  filter.connect(gain);
  gain.connect(audioCtx.destination);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(0.04, t + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
  osc.start(t);
  osc.stop(t + 0.2);
}

function addVfx(el, duration) {
  if (vfxLayer) vfxLayer.appendChild(el);
  setTimeout(() => el.remove(), duration);
}

function spawnVfx(x, y, type) {
  const cx = window.innerWidth / 2;
  const cy = window.innerHeight / 2;
  const ox = x ?? cx;
  const oy = y ?? cy;

  if (type === "critical") {
    const flash = document.createElement("div");
    flash.className = "vfx-critical-flash";
    addVfx(flash, 500);
    for (let i = 0; i < 8; i++) {
      const ray = document.createElement("div");
      ray.className = "vfx-critical-ray";
      ray.style.setProperty("--r", (i * 45) + "deg");
      addVfx(ray, 600);
    }
    const burst = document.createElement("div");
    burst.className = "vfx-critical-burst";
    burst.style.left = ox + "px";
    burst.style.top = oy + "px";
    addVfx(burst, 700);
  }

  if (type === "golden") {
    for (let i = 0; i < 8; i++) {
      const angle = (i * 45) * (Math.PI / 180);
      const dist = 80;
      const s = document.createElement("div");
      s.className = "vfx-golden-sparkle";
      s.style.left = ox + "px";
      s.style.top = oy + "px";
      s.style.setProperty("--gx", Math.cos(angle) * dist + "px");
      s.style.setProperty("--gy", Math.sin(angle) * dist + "px");
      s.style.setProperty("--delay", (i * 0.03) + "s");
      addVfx(s, 800);
    }
  }

  if (type === "combo-tier") {
    const ring = document.createElement("div");
    ring.className = "vfx-tier-ring";
    ring.style.left = ox + "px";
    ring.style.top = oy + "px";
    addVfx(ring, 900);
  }

  if (type === "high-score") {
    const confetti = document.createElement("div");
    confetti.className = "vfx-highscore-confetti";
    for (let i = 0; i < 20; i++) {
      const c = document.createElement("span");
      c.className = "vfx-confetti-dot";
      c.style.setProperty("--i", i);
      c.style.background = ["#ff69b4", "#ffd700", "#ff1493", "#00ff7f", "#ffa07a"][i % 5];
      confetti.appendChild(c);
    }
    addVfx(confetti, 2000);
    const text = document.createElement("div");
    text.className = "vfx-highscore-text";
    text.textContent = "NEW HIGH SCORE!";
    addVfx(text, 1500);
  }

  if (type === "best-combo") {
    const badge = document.createElement("div");
    badge.className = "vfx-best-combo-badge";
    badge.textContent = "NEW BEST!";
    addVfx(badge, 1200);
  }
}

function spawnComboEndVfx(lostCombo) {
  const rect = comboMeterWrap.getBoundingClientRect();
  const originX = rect.left + rect.width / 2;
  const originY = rect.top + rect.height / 2;

  const flash = document.createElement("div");
  flash.className = "vfx-combo-end-flash";
  addVfx(flash, 600);

  const text = document.createElement("div");
  text.className = "vfx-combo-lost-text";
  text.textContent = `x${lostCombo} Combo Lost!`;
  addVfx(text, 1200);

  const emojis = ["🍪", "🥠", "🍩", "🧁", "✨", "💫"];
  for (let i = 0; i < 12; i++) {
    const p = document.createElement("div");
    p.className = "vfx-burst-particle";
    p.textContent = emojis[i % emojis.length];
    p.style.left = originX + "px";
    p.style.top = originY + "px";
    const angle = (Math.PI * 2 * i) / 12 + Math.random() * 0.5;
    const dist = 80 + Math.random() * 120;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 80;
    p.style.setProperty("--dx", dx + "px");
    p.style.setProperty("--dy", dy + "px");
    p.style.setProperty("--rot", (Math.random() - 0.5) * 360 + "deg");
    addVfx(p, 1000);
  }

  for (let i = 0; i < 15; i++) {
    const c = document.createElement("div");
    c.className = "vfx-burst-crumb";
    c.style.left = originX + "px";
    c.style.top = originY + "px";
    const angle = Math.random() * Math.PI * 2;
    const dist = 60 + Math.random() * 100;
    const dx = Math.cos(angle) * dist;
    const dy = Math.sin(angle) * dist - 60;
    c.style.setProperty("--dx", dx + "px");
    c.style.setProperty("--dy", dy + "px");
    c.style.setProperty("--rot", (Math.random() - 0.5) * 180 + "deg");
    addVfx(c, 900);
  }
}

const namesContainer = document.getElementById("namesContainer");
const particlesContainer = document.getElementById("particlesContainer");
const scoreEl = document.getElementById("score");
const comboEl = document.getElementById("combo");
const bestComboEl = document.getElementById("bestCombo");
const highScoreEl = document.getElementById("highScore");
const comboMeterWrap = document.getElementById("comboMeterWrap");
const comboMeterBar = document.getElementById("comboMeterBar");
const achievementPopup = document.getElementById("achievementPopup");
const gameContainer = document.getElementById("gameContainer");
const scoreBoard = document.querySelector(".score-board");
const floatingDecor = document.getElementById("floatingDecor");
const vfxLayer = document.getElementById("vfxLayer");

["🍪", "🥠", "🍩", "🧁"].forEach((e) => {
  const s = document.createElement("span");
  s.textContent = e;
  floatingDecor.appendChild(s);
});

const nameElements = [];
const PADDING = 20;
let goldenIndex = 0;

function updateComboMeter() {
  if (combo < 2) {
    comboMeterWrap.classList.remove("active");
    stopComboMeterLoop();
    return;
  }
  comboMeterWrap.classList.add("active");
  const elapsed = Date.now() - lastClickTime;
  const remaining = Math.max(0, 1 - elapsed / COMBO_TIMEOUT);
  comboMeterBar.style.transform = `scaleX(${remaining})`;
  if (remaining <= 0) {
    const lostCombo = combo;
    if (combo >= 3) playComboExpireSound();
    if (combo >= 2) spawnComboEndVfx(lostCombo);
    combo = 0;
    comboEl.textContent = "";
    comboEl.style.opacity = "0";
    scoreBoard?.classList.remove("combo-boost");
    stopComboMeterLoop();
  }
}

function startComboMeterLoop() {
  if (comboMeterInterval) return;
  comboMeterInterval = setInterval(updateComboMeter, 50);
}

function stopComboMeterLoop() {
  clearInterval(comboMeterInterval);
  comboMeterInterval = null;
  comboMeterWrap.classList.remove("active");
}

NAMES.forEach((name, i) => {
  const el = document.createElement("div");
  el.className = "name-tag";
  el.textContent = name;
  el.dataset.index = i;
  namesContainer.appendChild(el);
  const rect = el.getBoundingClientRect();
  const maxX = Math.max(0, window.innerWidth - rect.width - PADDING * 2);
  const maxY = Math.max(0, window.innerHeight - rect.height - PADDING * 2);
  const startX = PADDING + Math.random() * maxX;
  const startY = PADDING + Math.random() * maxY;
  el.style.setProperty("--x", startX + "px");
  el.style.setProperty("--y", startY + "px");
  nameElements.push({
    el,
    vx: (Math.random() - 0.5) * 1.2,
    vy: (Math.random() - 0.5) * 1.2,
    width: rect.width,
    height: rect.height,
    x: startX,
    y: startY,
  });
});

function pickGoldenCookie() {
  nameElements.forEach((obj) => obj.el.classList.remove("golden"));
  goldenIndex = Math.floor(Math.random() * NAMES.length);
  nameElements[goldenIndex].el.classList.add("golden");
}
pickGoldenCookie();
setInterval(pickGoldenCookie, GOLDEN_SWITCH_INTERVAL);

function animate() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  for (let i = 0; i < nameElements.length; i++) {
    const obj = nameElements[i];
    const { el } = obj;
    let x = obj.x;
    let y = obj.y;
    let vx = obj.vx;
    let vy = obj.vy;
    const width = obj.width;
    const height = obj.height;
    x += vx;
    y += vy;
    if (x < PADDING) {
      x = PADDING;
      vx = Math.abs(vx) * 0.98;
    }
    if (x + width > w - PADDING) {
      x = w - width - PADDING;
      vx = -Math.abs(vx) * 0.98;
    }
    if (y < PADDING) {
      y = PADDING;
      vy = Math.abs(vy) * 0.98;
    }
    if (y + height > h - PADDING) {
      y = h - height - PADDING;
      vy = -Math.abs(vy) * 0.98;
    }
    obj.x = x;
    obj.y = y;
    obj.vx = vx;
    obj.vy = vy;
    el.style.setProperty("--x", x + "px");
    el.style.setProperty("--y", y + "px");
  }
  requestAnimationFrame(animate);
}

function spawnParticles(x, y, count = 6, isGolden = false) {
  const size = isGolden ? "26px" : "20px";
  for (let i = 0; i < count; i++) {
    const p = document.createElement("div");
    p.className = "cookie-particle";
    p.textContent = COOKIE_EMOJIS[Math.floor(Math.random() * COOKIE_EMOJIS.length)];
    p.style.left = x + "px";
    p.style.top = y + "px";
    p.style.setProperty("--size", size);
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5;
    const dist = 40 + Math.random() * 60;
    p.style.setProperty("--tx", Math.cos(angle) * dist + "px");
    p.style.setProperty("--ty", Math.sin(angle) * dist + "px");
    particlesContainer.appendChild(p);
    setTimeout(() => p.remove(), 900);
  }
}

function showScorePopup(x, y, text, isCritical = false) {
  const pop = document.createElement("div");
  pop.className = "score-popup" + (isCritical ? " critical" : "");
  pop.textContent = text;
  pop.style.left = x + "px";
  pop.style.top = y + "px";
  particlesContainer.appendChild(pop);
  setTimeout(() => pop.remove(), 700);
}

function showAchievement(text) {
  achievementPopup.textContent = text;
  achievementPopup.classList.remove("show");
  void achievementPopup.offsetWidth;
  achievementPopup.classList.add("show");
  setTimeout(() => achievementPopup.classList.remove("show"), 700);
}

function screenShake() {
  gameContainer.classList.remove("shake");
  void gameContainer.offsetWidth;
  gameContainer.classList.add("shake");
  setTimeout(() => gameContainer.classList.remove("shake"), 300);
}

const COMBO_TIERS = [
  { min: 15, msg: "LEGENDARY!", sound: [880, 1100, 1320] },
  { min: 10, msg: "AMAZING!", sound: [659, 784, 1047] },
  { min: 5, msg: "GREAT!", sound: [523, 659, 784] },
  { min: 3, msg: "NICE!", sound: [440, 523] },
];

function getComboTier(c) {
  return COMBO_TIERS.find((t) => c >= t.min) || null;
}

function updateScore() {
  const now = Date.now();
  if (now - lastClickTime > COMBO_TIMEOUT) {
    if (combo > 1) stopComboMeterLoop();
    combo = 0;
  }
  lastClickTime = now;
  combo++;
  const prevBest = bestCombo;
  bestCombo = Math.max(bestCombo, combo);
  const points = combo;
  score += points;
  const prevHigh = highScore;
  if (score > highScore) {
    highScore = score;
    localStorage.setItem("wretchedHighScore", String(highScore));
  }
  scoreEl.textContent = score;
  bestComboEl.textContent = `Best: ${bestCombo}`;
  highScoreEl.textContent = `Hi: ${highScore}`;
  if (combo > 1) {
    comboEl.textContent = `x${combo} 🔥`;
    comboEl.style.opacity = "1";
    if (combo >= 5) scoreBoard?.classList.add("combo-boost");
    startComboMeterLoop();
  } else {
    scoreBoard?.classList.remove("combo-boost");
    comboEl.textContent = "";
    comboEl.style.opacity = "0";
  }
  return { newHighScore: score > prevHigh, newBestCombo: combo > prevBest && prevBest > 0 };
}

const CRITICAL_CHANCE = 0.08;

nameElements.forEach(({ el }) => {
  el.addEventListener("click", () => {
    if (audioCtx.state === "suspended") {
      audioCtx.resume().then(() => startBgm());
    } else if (!bgmStarted) {
      startBgm();
    }
    const obj = nameElements[parseInt(el.dataset.index)];
    const x = obj.x + obj.width / 2;
    const y = obj.y + obj.height / 2;
    const isGolden = el.classList.contains("golden");
    const isCritical = Math.random() < CRITICAL_CHANCE;
    el.classList.remove("just-clicked");
    void el.offsetWidth;
    el.classList.add("just-clicked");
    setTimeout(() => el.classList.remove("just-clicked"), 400);
    const { newHighScore, newBestCombo } = updateScore();
    let points = combo;
    if (isCritical) {
      score += combo * 2;
      points = combo * 3;
    }
    if (isGolden) {
      score += isCritical ? combo * 3 : combo;
      points = isCritical ? combo * 6 : combo * 2;
    }
    let displayPoints = `+${points}`;
    if (isCritical) displayPoints += " CRIT!";
    if (isGolden) displayPoints += " ✨";
    showScorePopup(x, y - 20, displayPoints, isCritical);
    spawnParticles(x, y, isCritical || isGolden ? 8 : 6, isGolden || isCritical);
    if (isCritical) {
      playCriticalChime();
      showAchievement("CRITICAL!");
      spawnVfx(x, y, "critical");
    } else {
      const tier = getComboTier(combo);
      if (tier) {
        playComboChime(tier.sound);
        showAchievement(`${tier.msg} x${combo}`);
        if (combo >= 5) screenShake();
        spawnVfx(x, y, "combo-tier");
      } else if (combo >= 2) {
        playComboTick();
      } else {
        playCookieClick();
      }
    }
    if (isGolden) spawnVfx(x, y, "golden");
    if (newHighScore) spawnVfx(null, null, "high-score");
    if (newBestCombo) spawnVfx(null, null, "best-combo");
    obj.vx += (Math.random() - 0.5) * 2;
    obj.vy += (Math.random() - 0.5) * 2;
  });
});

window.addEventListener("resize", () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  nameElements.forEach((obj) => {
    let x = Math.max(PADDING, Math.min(w - obj.width - PADDING, obj.x));
    let y = Math.max(PADDING, Math.min(h - obj.height - PADDING, obj.y));
    obj.x = x;
    obj.y = y;
    obj.el.style.setProperty("--x", x + "px");
    obj.el.style.setProperty("--y", y + "px");
  });
});

bestComboEl.textContent = `Best: ${bestCombo}`;
highScoreEl.textContent = `Hi: ${highScore}`;

requestAnimationFrame(animate);
