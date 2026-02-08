const cells = document.querySelectorAll(".cell");
const statusText = document.getElementById("status");
const restartBtn = document.getElementById("restart");
const modeRadios = document.querySelectorAll('input[name="mode"]');
const diffRadios = document.querySelectorAll('input[name="difficulty"]');
const difficultyMenu = document.getElementById("difficulty-settings");
const themeSelect = document.getElementById("theme");

let board = ["", "", "", "", "", "", "", "", ""];
let currentPlayer = "X";
let gameActive = true;
let vsAI = false; 
let difficulty = "hard";

const winCombos = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];


const Sound = {
  ctx: null,
  init() { if(!this.ctx) this.ctx = new (window.AudioContext || window.webkitAudioContext)(); },
  play(f, d, t) {
    this.init();
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = t;
    osc.frequency.setValueAtTime(f, this.ctx.currentTime);
    g.gain.setValueAtTime(0.1, this.ctx.currentTime);
    g.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + d);
    osc.connect(g); g.connect(this.ctx.destination);
    osc.start(); osc.stop(this.ctx.currentTime + d);
  },
  move() { this.play(440, 0.1, 'triangle'); },
  win() { this.play(523, 0.1, 'square'); setTimeout(()=>this.play(783, 0.3, 'square'), 150); },
  draw() { this.play(220, 0.3, 'sawtooth'); }
};

themeSelect.addEventListener("change", (e) => {
  document.documentElement.setAttribute("data-theme", e.target.value);
  localStorage.setItem("ttt-theme", e.target.value);
});

const savedTheme = localStorage.getItem("ttt-theme");
if (savedTheme) {
  themeSelect.value = savedTheme;
  document.documentElement.setAttribute("data-theme", savedTheme);
}

modeRadios.forEach(r => r.addEventListener("change", () => {
  vsAI = r.value === "vs-ai";
  difficultyMenu.style.display = vsAI ? "flex" : "none";
  restartGame();
}));

diffRadios.forEach(r => r.addEventListener("change", () => {
  difficulty = r.value;
  restartGame();
}));

cells.forEach((cell, i) => cell.addEventListener("click", () => {
  if (!gameActive || board[i] !== "") return;
  handleTurn(i);
}));

async function handleTurn(index) {
  makeMove(index, currentPlayer);
  if (vsAI && gameActive && currentPlayer === "O") {
    gameActive = false;
    statusText.textContent = "AI thinking...";
    await new Promise(r => setTimeout(r, 600));
    let move = (difficulty === "easy") ? getRandomMove() : 
               (difficulty === "medium" && Math.random() > 0.5) ? getRandomMove() : 
               getBestMove(board, "O").index;
    makeMove(move, "O");
    gameActive = true;
  }
}

function makeMove(i, p) {
  board[i] = p;
  cells[i].textContent = p;
  cells[i].setAttribute("data-player", p);
  Sound.move();
  if (navigator.vibrate) navigator.vibrate(10);
  checkResult();
}

function checkResult() {
  let win = null;
  for (let c of winCombos) {
    if (board[c[0]] && board[c[0]] === board[c[1]] && board[c[0]] === board[c[2]]) {
      win = c; break;
    }
  }
  if (win) {
    statusText.textContent = `${currentPlayer} Wins!`;
    win.forEach(idx => cells[idx].classList.add("winner"));
    gameActive = false; Sound.win(); return;
  }
  if (!board.includes("")) {
    statusText.textContent = "Draw!"; gameActive = false; Sound.draw(); return;
  }
  currentPlayer = currentPlayer === "X" ? "O" : "X";
  statusText.textContent = (vsAI && currentPlayer === "O") ? "AI Turn" : `Player ${currentPlayer} Turn`;
}

function restartGame() {
  board = ["","","","","","","","",""]; gameActive = true; currentPlayer = "X";
  statusText.textContent = "Player X's turn";
  cells.forEach(c => { c.textContent = ""; c.removeAttribute("data-player"); c.classList.remove("winner"); });
}

function getRandomMove() {
  const avail = board.map((v, i) => v === "" ? i : null).filter(v => v !== null);
  return avail[Math.floor(Math.random() * avail.length)];
}


function getBestMove(bd, p) {
  const winner = checkWinner(bd);
  if (winner === "O") return { score: 10 };
  if (winner === "X") return { score: -10 };
  if (!bd.includes("")) return { score: 0 };
  const moves = [];
  bd.forEach((cell, idx) => {
    if (cell === "") {
      const newBd = [...bd]; newBd[idx] = p;
      const res = getBestMove(newBd, p === "O" ? "X" : "O");
      moves.push({ index: idx, score: res.score });
    }
  });
  let best;
  if (p === "O") {
    let max = -Infinity;
    moves.forEach(m => { if (m.score > max) { max = m.score; best = m; } });
  } else {
    let min = Infinity;
    moves.forEach(m => { if (m.score < min) { min = m.score; best = m; } });
  }
  return best;
}

function checkWinner(bd) {
  for (let c of winCombos) {
    if (bd[c[0]] && bd[c[0]] === bd[c[1]] && bd[c[0]] === bd[c[2]]) return bd[c[0]];
  }
  return null;
}

restartBtn.addEventListener("click", restartGame);