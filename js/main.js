import { GAME_CONFIG } from './config.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const fpsValueEl = document.getElementById('fpsValue');

const gameState = {
  lastTime: 0,
  elapsedTime: 0,
  isRunning: false,
  keys: new Set(),
};

function initCanvas() {
  const dpr = window.devicePixelRatio || 1;
  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function initInput() {
  window.addEventListener('keydown', (e) => {
    gameState.keys.add(e.code);
  });

  window.addEventListener('keyup', (e) => {
    gameState.keys.delete(e.code);
  });
}

function update(dt) {
  gameState.elapsedTime += dt;
}

function drawGrid() {
  ctx.strokeStyle = GAME_CONFIG.gridColor;
  ctx.lineWidth = 1;

  for (let x = 0; x <= GAME_CONFIG.width; x += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, GAME_CONFIG.height);
    ctx.stroke();
  }

  for (let y = 0; y <= GAME_CONFIG.height; y += GAME_CONFIG.gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(GAME_CONFIG.width, y);
    ctx.stroke();
  }
}

function render() {
  ctx.fillStyle = GAME_CONFIG.backgroundColor;
  ctx.fillRect(0, 0, GAME_CONFIG.width, GAME_CONFIG.height);

  drawGrid();

  ctx.fillStyle = '#38bdf8';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Cryocatoptric — Canvas Initialized', GAME_CONFIG.width / 2, GAME_CONFIG.height / 2);
}

function gameLoop(timestamp) {
  if (!gameState.isRunning) return;

  const rawDt = (timestamp - gameState.lastTime) / 1000;
  const dt = Math.min(rawDt, GAME_CONFIG.maxDeltaTime);
  gameState.lastTime = timestamp;

  if (rawDt > 0 && fpsValueEl) {
    fpsValueEl.textContent = Math.round(1 / rawDt);
  }

  update(dt);
  render();

  requestAnimationFrame(gameLoop);
}

function init() {
  initCanvas();
  initInput();
  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

init();
