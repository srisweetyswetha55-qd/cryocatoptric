import { GAME_CONFIG } from './config.js';
import { createEnvironment, renderEnvironment } from './environment.js';
import { createReflector, updateReflector, renderReflector, adjustAperture, aimReflectorAt } from './reflector.js';
import { createFrostValve, initFrostValveInput, updateFrostValve, renderFrostValve } from './frostValve.js';
import { createSolarEmitter, traceBeam, renderBeam } from './beam.js';
import { createReceiver, updateReceivers, renderReceivers } from './receiver.js';
import { createBarriers, getActiveBarrierPhase, renderBarriers, PHASE_STYLES } from './barrier.js';
import { createFractures, updateFractures, renderFractures } from './fractures.js';
import { loadLevel, LEVELS } from './levels.js';
import { updateTelemetry } from './telemetry.js';
import { toggleSound, playClick, playStart, playReflectorHum, playWarning, playVictory } from './audio.js';
import { GAME_STATES, STATE_LABELS } from './state.js';

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const fpsValueEl = document.getElementById('fpsValue');
const levelValueEl = document.getElementById('levelValue');
const powerValueEl = document.getElementById('powerValue');
const coreTempValueEl = document.getElementById('coreTempValue');
const barrierPhaseValueEl = document.getElementById('barrierPhaseValue');
const objectiveValueEl = document.getElementById('objectiveValue');
const hudHintEl = document.getElementById('hudHint');

const mainMenuEl = document.getElementById('mainMenu');
const instructionsModalEl = document.getElementById('instructionsModal');
const pauseMenuEl = document.getElementById('pauseMenu');
const levelTransitionOverlayEl = document.getElementById('levelTransitionOverlay');
const transitionTitleEl = document.getElementById('transitionTitle');
const gameOverOverlayEl = document.getElementById('gameOverOverlay');
const victoryOverlayEl = document.getElementById('victoryOverlay');

const startGameBtn = document.getElementById('startGameBtn');
const instructionsBtn = document.getElementById('instructionsBtn');
const closeInstructionsBtn = document.getElementById('closeInstructionsBtn');
const soundToggleBtn = document.getElementById('soundToggleBtn');
const resumeGameBtn = document.getElementById('resumeGameBtn');
const restartFromPauseBtn = document.getElementById('restartFromPauseBtn');
const menuFromPauseBtn = document.getElementById('menuFromPauseBtn');
const retryGameBtn = document.getElementById('retryGameBtn');
const menuFromGameOverBtn = document.getElementById('menuFromGameOverBtn');
const playAgainBtn = document.getElementById('playAgainBtn');
const menuFromVictoryBtn = document.getElementById('menuFromVictoryBtn');

const gameState = {
  lastTime: 0,
  elapsedTime: 0,
  isRunning: false,
  mode: GAME_STATES.MENU,
  level: 1,
  power: 100,
  coreTemp: -196,
  totalEnergy: 0,
  barrierPhase: 'RED',
  barriers: [],
  fractures: [],
  objective: 'Initialize cryo-optics simulation',
  transitionTimer: null,
  keys: new Set(),
  environment: null,
  reflector: null,
  frostValve: null,
  emitter: null,
  beamSegments: [],
  receivers: [],
};

const stateOverlays = {
  [GAME_STATES.MENU]: mainMenuEl,
  [GAME_STATES.PAUSED]: pauseMenuEl,
  [GAME_STATES.LEVEL_TRANSITION]: levelTransitionOverlayEl,
  [GAME_STATES.GAME_OVER]: gameOverOverlayEl,
  [GAME_STATES.VICTORY]: victoryOverlayEl,
};

function setGameState(nextState) {
  if (gameState.transitionTimer) {
    clearTimeout(gameState.transitionTimer);
    gameState.transitionTimer = null;
  }

  gameState.mode = nextState;
  instructionsModalEl?.classList.add('hidden');

  Object.entries(stateOverlays).forEach(([state, el]) => {
    if (!el) return;
    el.classList.toggle('hidden', state !== nextState);
  });

  if (hudHintEl) {
    hudHintEl.textContent = STATE_LABELS[nextState] || '';
  }

  if (nextState === GAME_STATES.LEVEL_TRANSITION) {
    if (transitionTitleEl) {
      transitionTitleEl.textContent = `ENTERING SECTOR 0${gameState.level}`;
    }
    gameState.transitionTimer = setTimeout(() => {
      setGameState(GAME_STATES.PLAYING);
    }, 1600);
  }
}

function initCanvas() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = GAME_CONFIG.width * dpr;
  canvas.height = GAME_CONFIG.height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function getCanvasCoords(e) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = GAME_CONFIG.width / rect.width;
  const scaleY = GAME_CONFIG.height / rect.height;
  return {
    x: (e.clientX - rect.left) * scaleX,
    y: (e.clientY - rect.top) * scaleY,
  };
}

function initInput() {
  let isMouseAiming = false;

  window.addEventListener('keydown', (e) => {
    gameState.keys.add(e.code);
    if (e.code === 'Escape' || e.code === 'KeyP') {
      if (gameState.mode === GAME_STATES.PLAYING) {
        playClick();
        setGameState(GAME_STATES.PAUSED);
      } else if (gameState.mode === GAME_STATES.PAUSED) {
        playClick();
        setGameState(GAME_STATES.PLAYING);
      }
    } else if (e.code === 'Enter' || e.code === 'Space') {
      if (gameState.mode === GAME_STATES.MENU) {
        playStart();
        gameState.level = 1;
        setGameState(GAME_STATES.PLAYING);
      } else if (gameState.mode === GAME_STATES.GAME_OVER || gameState.mode === GAME_STATES.VICTORY) {
        playStart();
        setGameState(GAME_STATES.PLAYING);
      }
    }
  });

  window.addEventListener('keyup', (e) => {
    gameState.keys.delete(e.code);
  });

  canvas.addEventListener('mousedown', (e) => {
    if (gameState.mode !== GAME_STATES.PLAYING || !gameState.reflector) return;
    isMouseAiming = true;
    const { x, y } = getCanvasCoords(e);
    aimReflectorAt(gameState.reflector, x, y);
  });

  window.addEventListener('mousemove', (e) => {
    if (!isMouseAiming || gameState.mode !== GAME_STATES.PLAYING || !gameState.reflector) return;
    const { x, y } = getCanvasCoords(e);
    aimReflectorAt(gameState.reflector, x, y);
  });

  window.addEventListener('mouseup', () => {
    isMouseAiming = false;
  });

  canvas.addEventListener(
    'wheel',
    (e) => {
      if (gameState.mode !== GAME_STATES.PLAYING || !gameState.reflector) return;
      e.preventDefault();
      adjustAperture(gameState.reflector, e.deltaY < 0 ? 3 : -3);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (gameState.mode !== GAME_STATES.PLAYING || !gameState.reflector || !e.touches[0]) return;
      e.preventDefault();
      const { x, y } = getCanvasCoords(e.touches[0]);
      aimReflectorAt(gameState.reflector, x, y);
    },
    { passive: false }
  );

  canvas.addEventListener(
    'touchmove',
    (e) => {
      if (gameState.mode !== GAME_STATES.PLAYING || !gameState.reflector || !e.touches[0]) return;
      e.preventDefault();
      const { x, y } = getCanvasCoords(e.touches[0]);
      aimReflectorAt(gameState.reflector, x, y);
    },
    { passive: false }
  );
}

let hudTimer = 0;

function updateHud(dt = 0) {
  hudTimer += dt;
  if (dt > 0 && hudTimer < 0.1) return;
  hudTimer = 0;

  if (levelValueEl) {
    levelValueEl.textContent = String(gameState.level).padStart(2, '0');
  }
  if (powerValueEl) {
    powerValueEl.textContent = `${Math.max(0, Math.round(gameState.power))}%`;
  }
  if (coreTempValueEl) {
    coreTempValueEl.textContent = `${Math.round(gameState.coreTemp)}°C`;
  }
  if (barrierPhaseValueEl) {
    barrierPhaseValueEl.textContent = gameState.barrierPhase;
    barrierPhaseValueEl.style.color = PHASE_STYLES[gameState.barrierPhase]?.color || '#e2e8f0';
  }
  if (objectiveValueEl) {
    objectiveValueEl.textContent = `OBJ: ${gameState.objective}`;
  }
}

function update(dt) {
  if (gameState.mode === GAME_STATES.PAUSED) return;
  gameState.elapsedTime += dt;

  if (gameState.mode === GAME_STATES.PLAYING) {
    updateReflector(gameState.reflector, gameState.keys, dt);
    if (Math.abs(gameState.reflector.angularVelocity) > 0.25) {
      playReflectorHum();
    }
    updateFrostValve(gameState.frostValve, gameState.keys, gameState.reflector, dt);
    gameState.beamSegments = traceBeam(
      gameState.emitter,
      gameState.reflector,
      {
        minX: 34,
        maxX: GAME_CONFIG.width - 34,
        minY: 34,
        maxY: GAME_CONFIG.height - 34,
      },
      {
        barriers: gameState.barriers,
        activePhase: gameState.barrierPhase,
        fractures: gameState.fractures,
      }
    );
    updateReceivers(gameState.receivers, gameState.beamSegments, dt);

    const activeCount = gameState.receivers.filter((r) => r.isActivated).length;
    const totalCount = gameState.receivers.length;
    if (totalCount > 0 && activeCount === totalCount) {
      if (gameState.level < LEVELS.length) {
        applyLevel(gameState.level + 1);
        setGameState(GAME_STATES.LEVEL_TRANSITION);
      } else {
        playVictory();
        setGameState(GAME_STATES.VICTORY);
      }
      return;
    }

    const { hasWarning, hasCollision } = updateFractures(
      gameState.fractures,
      gameState.reflector,
      {
        minX: 34,
        maxX: GAME_CONFIG.width - 34,
        minY: 34,
        maxY: GAME_CONFIG.height - 34,
      },
      dt
    );
    if (hasCollision) {
      setGameState(GAME_STATES.GAME_OVER);
      return;
    }
    if (hasWarning) {
      playWarning();
    }
    if (hudHintEl) {
      hudHintEl.textContent = hasWarning
        ? 'WARNING // BRITTLE FROST FRACTURE PROXIMITY'
        : STATE_LABELS[GAME_STATES.PLAYING];
    }

    const { isThermalBreach, isPowerDepleted } = updateTelemetry(gameState, dt);
    gameState.barrierPhase = getActiveBarrierPhase(gameState.elapsedTime);
    if (isThermalBreach || isPowerDepleted) {
      setGameState(GAME_STATES.GAME_OVER);
      return;
    }

    gameState.objective =
      gameState.level === 1
        ? `Tutorial Vault: Aim at receiver (${activeCount}/${totalCount})`
        : `Activate solar receivers (${activeCount}/${totalCount})`;
  } else if (gameState.mode === GAME_STATES.MENU) {
    gameState.objective = 'Initialize cryo-optics simulation';
  }

  updateHud(dt);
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
  if (gameState.barriers.length > 0) {
    renderBarriers(ctx, gameState.barriers, gameState.barrierPhase, gameState.elapsedTime);
  }
  if (gameState.fractures.length > 0) {
    renderFractures(ctx, gameState.fractures, gameState.elapsedTime);
  }
  if (gameState.receivers.length > 0) {
    renderReceivers(ctx, gameState.receivers, gameState.elapsedTime);
  }
  if (gameState.beamSegments.length > 0 && gameState.emitter) {
    renderBeam(ctx, gameState.emitter, gameState.beamSegments, gameState.elapsedTime);
  }
  if (gameState.reflector) {
    renderReflector(ctx, gameState.reflector, gameState.elapsedTime);
  }
  if (gameState.frostValve) {
    renderFrostValve(ctx, gameState.frostValve, 86, GAME_CONFIG.height - 86, gameState.elapsedTime);
  }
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
    applyLevel(1);
    setGameState(GAME_STATES.PLAYING);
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

  resumeGameBtn?.addEventListener('click', () => {
    playClick();
    setGameState(GAME_STATES.PLAYING);
  });

  restartFromPauseBtn?.addEventListener('click', () => {
    playStart();
    applyLevel(gameState.level);
    setGameState(GAME_STATES.PLAYING);
  });

  retryGameBtn?.addEventListener('click', () => {
    playStart();
    applyLevel(gameState.level);
    setGameState(GAME_STATES.PLAYING);
  });

  playAgainBtn?.addEventListener('click', () => {
    playStart();
    applyLevel(1);
    setGameState(GAME_STATES.PLAYING);
  });

  [menuFromPauseBtn, menuFromGameOverBtn, menuFromVictoryBtn].forEach((btn) => {
    btn?.addEventListener('click', () => {
      playClick();
      setGameState(GAME_STATES.MENU);
    });
  });
}

function applyLevel(levelNumber) {
  const levelData = loadLevel(levelNumber, GAME_CONFIG.width, GAME_CONFIG.height);
  gameState.level = levelData.id;
  gameState.power = 100;
  gameState.coreTemp = -196;
  gameState.reflector = levelData.reflector;
  gameState.emitter = levelData.emitter;
  gameState.receivers = levelData.receivers;
  gameState.fractures = levelData.fractures;
  if (levelData.barriers) {
    gameState.barriers = levelData.barriers;
  }
  gameState.objective = levelData.objective;
  gameState.beamSegments = traceBeam(
    gameState.emitter,
    gameState.reflector,
    {
      minX: 34,
      maxX: GAME_CONFIG.width - 34,
      minY: 34,
      maxY: GAME_CONFIG.height - 34,
    },
    {
      barriers: gameState.barriers,
      activePhase: gameState.barrierPhase,
      fractures: gameState.fractures,
    }
  );
}

function init() {
  initCanvas();
  initInput();
  initMenu();
  gameState.environment = createEnvironment(GAME_CONFIG.width, GAME_CONFIG.height);
  gameState.barriers = createBarriers(GAME_CONFIG.width, GAME_CONFIG.height);
  gameState.frostValve = createFrostValve();
  initFrostValveInput(gameState.frostValve);
  applyLevel(1);
  setGameState(GAME_STATES.MENU);
  gameState.isRunning = true;
  gameState.lastTime = performance.now();
  requestAnimationFrame(gameLoop);
}

init();
