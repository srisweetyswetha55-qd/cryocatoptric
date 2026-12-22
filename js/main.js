import { GAME_CONFIG } from './config.js';
import { createEnvironment, renderEnvironment } from './environment.js';
import { isSoundEnabled, toggleSound, playClick, playStart } from './audio.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const fpsValueEl = document.getElementById('fpsValue');
const hudHintEl = document.getElementById('hudHint');
const mainMenuEl = document.getElementById('mainMenu');
const instructionsModalEl = document.getElementById('instructionsModal');
const startGameBtn = document.getElementById('startGameBtn');
const instructionsBtn = document.getElementById('instructionsBtn');
const closeInstructionsBtn = document.getElementById('closeInstructionsBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');

const gameState = {
  lastTime: 0,
  elapsedTime: 0,
  isRunning: false,
  mode: 'menu',
  keys: new Set(),
  environment: null,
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
  renderEnvironment(ctx, gameState.environment, gameState.elapsedTime);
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

function initMenu() {
  startGameBtn?.addEventListener('click', () => {
    playStart();
    gameState.mode = 'playing';
    mainMenuEl?.classList.add('hidden');
    if (hudHintEl) {
      hudHintEl.textContent = 'SYSTEM ACTIVE // SIMULATION RUNNING';
    }
  });

  instructionsBtn?.addEventListener('click', () => {
    playClick();
    mainMenuEl?.classList.add('hidden');
    instructionsModalEl?.classList.remove('hidden');
  });

  closeInstructionsBtn?.addEventListener('click', () => {
    playClick();
    instructionsModalEl?.classList.add('hidden');
    mainMenuEl?.classList.remove('hidden');
  });

  soundToggleBtn?.addEventListener('click', () => {
    const enabled = toggleSound();
    soundToggleBtn.textContent = enabled ? 'Sound: ON' : 'Sound: OFF';
    soundToggleBtn.setAttribute('aria-pressed', String(enabled));
  });
}

function init() {
  initCanvas();
  initInput();
  initMenu();
  gameState.environment = createEnvironment(GAME_CONFIG.width, GAME_CONFIG.height);
  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

init();
