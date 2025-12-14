const board = document.getElementById("board");
const difficultyEl = document.getElementById("difficulty");
const btnNew = document.getElementById("btnNew");
const btnReveal = document.getElementById("btnReveal");

const timeEl = document.getElementById("time");
const movesEl = document.getElementById("moves");
const comboEl = document.getElementById("combo");
const scoreEl = document.getElementById("score");
const bestEl = document.getElementById("best");
const badgeEl = document.getElementById("badge");

const soundEl = document.getElementById("sound");
const hintEl = document.getElementById("hint");

const loaderEl = document.getElementById("loader");

const modal = document.getElementById("modal");
const btnClose = document.getElementById("btnClose");
const btnAgain = document.getElementById("btnAgain");
const btnCopy = document.getElementById("btnCopy");
const resultText = document.getElementById("resultText");

const btnPause = document.getElementById("btnPause");
const pauseText = document.getElementById("pauseText");
const pauseOverlay = document.getElementById("pauseOverlay");

const DIFF = {
  easy:   { cols: 4, rows: 3 },
  normal: { cols: 4, rows: 4 },
  hard:   { cols: 6, rows: 4 },
  extreme:{ cols: 6, rows: 6 }
};

const CARD_LIBRARY = [
  { id:"fox",   name:"Fuchs",    symbol:"🦊", img:"assets/img/fox.png" },
  { id:"panda", name:"Panda",    symbol:"🐼", img:"assets/img/panda.png" },
  { id:"tiger", name:"Tiger",    symbol:"🐯", img:"assets/img/tiger.png" },
  { id:"lion",  name:"Löwe",     symbol:"🦁", img:"assets/img/lion.png" },
  { id:"frog",  name:"Frosch",   symbol:"🐸", img:"assets/img/frog.png" },
  { id:"owl",   name:"Eule",     symbol:"🦉", img:"assets/img/owl.png" },
  { id:"space", name:"Space",    symbol:"🚀", img:"assets/img/rocket.png" },
  { id:"game",  name:"Gaming",   symbol:"🎮", img:"assets/img/game.png" },
  { id:"music", name:"Music",    symbol:"🎧", img:"assets/img/music.png" },
  { id:"car",   name:"Auto",     symbol:"🏎️", img:"assets/img/car.png" },
  { id:"camera",name:"Kamera",   symbol:"📸", img:"assets/img/camera.png" },
  { id:"brain", name:"Brain",    symbol:"🧠", img:"assets/img/brain.png" },
  { id:"diamond",name:"Diamant", symbol:"💎", img:"assets/img/diamond.png" },
  { id:"pizza", name:"Pizza",    symbol:"🍕", img:"assets/img/pizza.png" },
  { id:"sushi", name:"Sushi",    symbol:"🍣", img:"assets/img/sushi.png" },
  { id:"ball",  name:"Ball",     symbol:"⚽", img:"assets/img/ball.png" },
  { id:"robot", name:"Robot",    symbol:"🤖", img:"assets/img/robot.png" },
  { id:"dragon",name:"Drache",   symbol:"🐲", img:"assets/img/dragon.png" },
];

let state = null;

function setBadge(text){ badgeEl.textContent = text; }

function showLoader(show){
  loaderEl.classList.toggle("show", !!show);
}

function formatTime(sec){
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(1,"0")}:${String(s).padStart(2,"0")}`;
}

function beep(type="click"){
  if(!soundEl.checked) return;
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.connect(g); g.connect(ctx.destination);

  const now = ctx.currentTime;
  const map = {
    click:  { f: 520, d: .06 },
    good:   { f: 760, d: .08 },
    bad:    { f: 190, d: .10 },
    win:    { f: 980, d: .16 }
  };
  const { f, d } = map[type] || map.click;

  o.type = "sine";
  o.frequency.setValueAtTime(f, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.exponentialRampToValueAtTime(0.12, now + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, now + d);

  o.start(now);
  o.stop(now + d + 0.02);
}

function shuffle(arr){
  for(let i = arr.length - 1; i > 0; i--){
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function pickPairs(pairCount){
  const base = shuffle([...CARD_LIBRARY]).slice(0, pairCount);
  const doubled = base.flatMap(c => ([
    { ...c, uid: crypto.randomUUID() },
    { ...c, uid: crypto.randomUUID() }
  ]));
  return shuffle(doubled);
}

function calcScore(match, combo, timeSec, moves){
  const base = match ? 120 : 0;
  const comboBonus = match ? Math.floor(35 * Math.min(combo, 10)) : 0;
  const timePenalty = Math.floor(timeSec * 0.6);
  const movePenalty = Math.floor(moves * 1.2);
  return Math.max(0, base + comboBonus - timePenalty - movePenalty);
}

function bestKey(diff){ return `mc_best_${diff}`; }

function loadBest(diff){
  const raw = localStorage.getItem(bestKey(diff));
  if(!raw) return null;
  try{ return JSON.parse(raw); } catch { return null; }
}

function saveBest(diff, data){
  localStorage.setItem(bestKey(diff), JSON.stringify(data));
}

function renderBest(){
  const diff = state.diff;
  const b = loadBest(diff);
  if(!b){
    bestEl.textContent = "—";
    return;
  }
  bestEl.textContent = `Zeit: ${b.time} • Züge: ${b.moves} • Punkte: ${b.score}`;
}

function setGrid(cols, rows){
  board.style.gridTemplateColumns = `repeat(${cols}, minmax(70px, 1fr))`;
  const total = cols * rows;
  const h = total >= 36 ? 80 : total >= 24 ? 90 : 96;
  document.documentElement.style.setProperty("--cardH", `${h}px`);
}

function createCard(cardData){
  const btn = document.createElement("button");
  btn.className = "card";
  btn.type = "button";
  btn.setAttribute("data-id", cardData.id);
  btn.setAttribute("data-uid", cardData.uid);
  btn.setAttribute("aria-label", `Karte: ${cardData.name}`);

  const front = document.createElement("div");
  front.className = "face front";
  front.innerHTML = `
    <div class="frontCenter">
      <img src="assets/img/jupiter.png" alt="Jupiter" class="cardFrontIcon">
    </div>
  `;

  const back = document.createElement("div");
  back.className = "face back";
  back.innerHTML = `
    <div class="backCenter">
      <img src="${cardData.img}" alt="${cardData.id}" class="cardLogo">
    </div>
  `;

  btn.appendChild(front);
  btn.appendChild(back);

  btn.addEventListener("click", () => onFlip(btn));
  return btn;
}

function startTimer(){
  stopTimer();
  state.timer = setInterval(() => {
    state.time++;
    timeEl.textContent = formatTime(state.time);
    if(state.time === 10) setBadge("Tipp: Combo bringt mehr Punkte.");
  }, 1000);
}

function stopTimer(){
  if(state?.timer){
    clearInterval(state.timer);
    state.timer = null;
  }
}

function resetHUD(){
  timeEl.textContent = "00:00";
  movesEl.textContent = "0";
  comboEl.textContent = "x1";
  scoreEl.textContent = "0";
  setBadge("Bereit.");
}

function lockBoard(lock){
  state.locked = !!lock;
}

function flipVisual(el, flipped){
  el.classList.toggle("flipped", !!flipped);
}

function turnIntoXCard(cardEl){
  const backCenter = cardEl.querySelector(".backCenter");
  if(!backCenter) return;

  backCenter.innerHTML = `<div class="xCard">✕</div>`;
  cardEl.classList.add("matched");
  cardEl.disabled = true;
}

function markWrong(a,b){
  a.classList.add("wrong");
  b.classList.add("wrong");
  setTimeout(() => {
    a.classList.remove("wrong");
    b.classList.remove("wrong");
  }, 360);
}

async function preloadImages(cards){
  const urls = cards.map(c => c.img).filter(Boolean);
  if(urls.length === 0) return;
  showLoader(true);

  await Promise.allSettled(
    urls.map(url => new Promise((res) => {
      const img = new Image();
      img.onload = () => res(true);
      img.onerror = () => res(false);
      img.src = url;
    }))
  );

  showLoader(false);
}

function newGame(){
  const diff = difficultyEl.value;
  const { cols, rows } = DIFF[diff];
  const total = cols * rows;
  const pairs = total / 2;

  state = {
    diff,
    cols, rows,
    total, pairs,
    time: 0,
    moves: 0,
    score: 0,
    combo: 1,
    matched: 0,
    first: null,
    second: null,
    locked: false,
    timer: null,
    hintUsed: false,
    revealCooldown: false,
    paused: false
  };

  resetHUD();
  renderBest();
  setGrid(cols, rows);

  board.innerHTML = "";

  pauseOverlay.classList.remove("show");
  pauseOverlay.setAttribute("aria-hidden", "true");
  pauseText.textContent = "Pause";

  const cards = pickPairs(pairs);
  state.cards = cards;

  preloadImages(cards).then(() => {
    cards.forEach(c => board.appendChild(createCard(c)));
    setBadge("Los geht’s!");
    setTimeout(() => setBadge("Finde die Paare."), 900);
  });

  startTimer();
}

function revealAll(ms = 900){
  if(state.revealCooldown) return;
  state.revealCooldown = true;
  setBadge("Kurz gezeigt… merken!");

  const all = [...board.querySelectorAll(".card")];
  all.forEach(c => flipVisual(c, true));

  setTimeout(() => {
    all.forEach(c => {
      if(!c.classList.contains("matched")) flipVisual(c, false);
    });
    setBadge("Weiter!");
    setTimeout(() => { state.revealCooldown = false; }, 900);
  }, ms);
}

function onFlip(cardEl){
  if(!state || state.locked) return;
  if(state.paused) return;

  if(cardEl.classList.contains("matched")) return;
  if(cardEl.classList.contains("flipped")) return;

  if(hintEl.checked && !state.hintUsed){
    state.hintUsed = true;
    hintEl.checked = false;
    revealAll(650);
  }

  beep("click");
  flipVisual(cardEl, true);

  if(!state.first){
    state.first = cardEl;
    return;
  }

  state.second = cardEl;
  state.moves++;
  movesEl.textContent = String(state.moves);

  const a = state.first;
  const b = state.second;

  const aId = a.getAttribute("data-id");
  const bId = b.getAttribute("data-id");

  lockBoard(true);

  if(aId === bId){
    beep("good");

    turnIntoXCard(a);
    turnIntoXCard(b);

    state.matched++;
    state.combo = Math.min(12, state.combo + 1);
    comboEl.textContent = `x${state.combo}`;

    const add = calcScore(true, state.combo, state.time, state.moves);
    state.score += add;
    scoreEl.textContent = String(state.score);

    setBadge(`Treffer! +${add} Punkte`);

    state.first = null;
    state.second = null;
    lockBoard(false);

    if(state.matched === state.pairs){
      onWin();
    }
  } else {
    beep("bad");
    state.combo = 1;
    comboEl.textContent = "x1";
    setBadge("Nicht gleich…");

    markWrong(a,b);

    setTimeout(() => {
      flipVisual(a, false);
      flipVisual(b, false);
      state.first = null;
      state.second = null;
      lockBoard(false);
    }, 720);
  }
}

function onWin(){
  stopTimer();
  beep("win");

  const t = formatTime(state.time);
  const result = `Zeit: ${t} • Züge: ${state.moves} • Punkte: ${state.score}`;
  resultText.textContent = result;

  const old = loadBest(state.diff);
  const better = (!old)
    || (state.score > old.score)
    || (state.score === old.score && state.time < old.timeSec);

  if(better){
    saveBest(state.diff, { time: t, timeSec: state.time, moves: state.moves, score: state.score });
  }
  renderBest();

  modal.classList.add("show");
  modal.setAttribute("aria-hidden", "false");
  setBadge("Perfekt! 🎉");
}

function closeModal(){
  modal.classList.remove("show");
  modal.setAttribute("aria-hidden", "true");
}

function togglePause(){
  if(!state) return;
  if(modal.classList.contains("show")) return;

  state.paused = !state.paused;

  if(state.paused){
    stopTimer();
    pauseOverlay.classList.add("show");
    pauseOverlay.setAttribute("aria-hidden", "false");
    pauseText.textContent = "Continue";
    setBadge("Pausiert.");
  } else {
    startTimer();
    pauseOverlay.classList.remove("show");
    pauseOverlay.setAttribute("aria-hidden", "true");
    pauseText.textContent = "Pause";
    setBadge("Weiter!");
  }
}

btnPause.addEventListener("click", togglePause);

pauseOverlay.addEventListener("click", () => {
  if(state?.paused) togglePause();
});

btnNew.addEventListener("click", () => newGame());
btnReveal.addEventListener("click", () => revealAll(900));

btnClose.addEventListener("click", closeModal);
btnAgain.addEventListener("click", () => { closeModal(); newGame(); });

btnCopy.addEventListener("click", async () => {
  const t = resultText.textContent || "";
  try{
    await navigator.clipboard.writeText(`Memory Cards – ${t}`);
    setBadge("Ergebnis kopiert ✅");
  }catch{
    setBadge("Kopieren nicht möglich.");
  }
});

difficultyEl.addEventListener("change", () => newGame());

newGame();
