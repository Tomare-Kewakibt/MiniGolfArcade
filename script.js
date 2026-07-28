/**
 * Mini Golf Arcade - Main Script
 * Expert lightweight HTML5 arcade mini golf game
 */

// ==================================================
// SOUND SYSTEM (Web Audio API Synthesizer)
// ==================================================
const soundManager = {
  enabled: true,
  ctx: null,

  init() {
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  toggle() {
    this.enabled = !this.enabled;
    localStorage.setItem('minigolf_sound', this.enabled ? 'on' : 'off');
    return this.enabled;
  },

  playTick() {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(600, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.1);

    gain.gain.setValueAtTime(0.08, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.1);
  },

  playBounce() {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(70, this.ctx.currentTime + 0.15);

    gain.gain.setValueAtTime(0.12, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.15);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.15);
  },

  playPutt() {
    if (!this.enabled) return;
    this.init();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.connect(gain);
    gain.connect(this.ctx.destination);

    osc.type = 'sine';
    osc.frequency.setValueAtTime(180, this.ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(450, this.ctx.currentTime + 0.25);

    gain.gain.setValueAtTime(0.15, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.25);

    osc.start();
    osc.stop(this.ctx.currentTime + 0.25);
  },

  playHoleIn() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const freqs = [261.63, 329.63, 392.00, 523.25]; // C chord

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(f, now + idx * 0.08);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + idx * 0.08 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.08 + 0.4);

      osc.start(now + idx * 0.08);
      osc.stop(now + idx * 0.08 + 0.4);
    });
  },

  playGameOver() {
    if (!this.enabled) return;
    this.init();
    const now = this.ctx.currentTime;
    const freqs = [392.00, 349.23, 311.13, 261.63]; // Descending chord

    freqs.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, now + idx * 0.12);

      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.05, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.6);

      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.6);
    });
  }
};

// ==================================================
// STATE & UI TRANSITION MANAGER
// ==================================================
const AppState = {
  SPLASH: 'SPLASH',
  MENU: 'MENU',
  GAME: 'GAME',
  PAUSED: 'PAUSED',
  ROADMAP: 'ROADMAP',
  SETTINGS: 'SETTINGS',
  GAMEOVER: 'GAMEOVER'
};

let currentAppState = AppState.SPLASH;
let previousStateBeforeSettings = AppState.MENU;
let highScore = localStorage.getItem('minigolf_highscore') || 0;
let activeGameInstance = null;
let finalGameScore = 0;

let currentTheme = localStorage.getItem('minigolf_theme') || 'modern';

function applyTheme() {
  if (currentTheme === 'classic') {
    document.body.classList.add('classic-theme');
  } else {
    document.body.classList.remove('classic-theme');
  }
}
applyTheme(); // Apply initial theme

const screens = {
  splash: document.getElementById('splash-screen'),
  menu: document.getElementById('main-menu'),
  hud: document.getElementById('game-hud'),
  pause: document.getElementById('pause-screen'),
  settings: document.getElementById('settings-screen'),
  roadmap: document.getElementById('roadmap-screen'),
  gameOver: document.getElementById('game-over-screen')
};

function changeState(newState) {
  if (newState === AppState.SETTINGS) {
    previousStateBeforeSettings = currentAppState;
  }
  currentAppState = newState;

  // Deactivate all screens
  Object.values(screens).forEach(screen => {
    screen.classList.remove('active');
  });

  // Destroy previous game run only when returning to Menu, Splash, Roadmap or Gameover
  if (newState !== AppState.GAME && newState !== AppState.PAUSED && newState !== AppState.SETTINGS) {
    if (activeGameInstance) {
      activeGameInstance.destroy();
      activeGameInstance = null;
    }
  }

  switch (newState) {
    case AppState.SPLASH:
      screens.splash.classList.add('active');
      break;
    case AppState.MENU:
      screens.menu.classList.add('active');
      const savedSound = localStorage.getItem('minigolf_sound');
      if (savedSound === 'off') {
        soundManager.enabled = false;
      } else {
        soundManager.enabled = true;
      }
      break;
    case AppState.GAME:
      screens.hud.classList.add('active');
      break;
    case AppState.PAUSED:
      screens.hud.classList.add('active');
      screens.pause.classList.add('active');
      break;
    case AppState.SETTINGS:
      screens.settings.classList.add('active');
      document.getElementById('settings-sound-btn').innerText = soundManager.enabled ? "ON" : "OFF";
      document.getElementById('settings-theme-btn').innerText = currentTheme.toUpperCase();
      break;
    case AppState.ROADMAP:
      screens.roadmap.classList.add('active');
      renderRoadmap();
      break;
    case AppState.GAMEOVER:
      screens.gameOver.classList.add('active');
      document.getElementById('final-score').innerText = finalGameScore;
      highScore = Math.max(highScore, finalGameScore);
      localStorage.setItem('minigolf_highscore', highScore);
      document.getElementById('high-score').innerText = highScore;
      soundManager.playGameOver();
      break;
  }
}

function renderRoadmap() {
  const container = document.getElementById('roadmap-container');
  const capacityEl = document.getElementById('roadmap-capacity');
  
  // Load saved progress
  const unlockedLevel = parseInt(localStorage.getItem('minigolf_unlocked_level')) || 1;
  const currentMaxStrokes = parseInt(localStorage.getItem('minigolf_max_strokes')) || 3;
  const savedScore = parseInt(localStorage.getItem('minigolf_accumulated_score')) || 0;
  
  capacityEl.innerText = currentMaxStrokes;
  container.innerHTML = '';
  
  const totalLevels = 100;
  let activeNodeElement = null;

  const tiers = [
    { start: 1, end: 19, name: "TIER 1: BEGINNER GREENS", tag: "STATIONARY & SLIDERS" },
    { start: 20, end: 49, name: "TIER 2: PENALTY HAZARDS", tag: "-1 STROKE & ORIGIN TRAPS" },
    { start: 50, end: 74, name: "TIER 3: DYNAMIC SHIFTING HOLE", tag: "SHIFT HOLE & -5 TRIALS" },
    { start: 75, end: 100, name: "TIER 4: MOVING TARGET HOLE", tag: "MOVING HOLE & -10 REGRESS" }
  ];

  tiers.forEach(tier => {
    // Tier Header
    const header = document.createElement('div');
    header.className = 'roadmap-tier-header';
    header.innerHTML = `<span>${tier.name}</span><span class="roadmap-tier-tag">${tier.tag}</span>`;
    container.appendChild(header);

    // Tier Grid
    const grid = document.createElement('div');
    grid.className = 'roadmap-grid';

    for (let i = tier.start; i <= tier.end; i++) {
      const node = document.createElement('div');
      node.className = 'roadmap-node';
      
      const isUnlocked = i <= unlockedLevel;
      const isActive = i === unlockedLevel;
      
      if (isUnlocked) {
        node.classList.add('unlocked');
        if (isActive) {
          node.classList.add('active-node');
          activeNodeElement = node;
        }
      }
      
      const numSpan = document.createElement('span');
      numSpan.className = 'roadmap-node-num';
      numSpan.innerText = i;
      node.appendChild(numSpan);
      
      const statusSpan = document.createElement('span');
      statusSpan.className = 'roadmap-node-status';
      
      if (isActive) {
        statusSpan.innerText = 'PLAY';
      } else if (isUnlocked) {
        statusSpan.innerText = 'CLEAR';
      } else {
        statusSpan.innerText = '🔒';
      }
      node.appendChild(statusSpan);
      
      if (isUnlocked) {
        node.addEventListener('click', () => {
          soundManager.playTick();
          changeState(AppState.GAME);
          activeGameInstance = createGame(i, savedScore, currentMaxStrokes);
        });
      }
      
      grid.appendChild(node);
    }

    container.appendChild(grid);
  });

  // Auto-scroll to active node
  if (activeNodeElement) {
    setTimeout(() => {
      activeNodeElement.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  }
}

// Initial Loading Setup
window.addEventListener('DOMContentLoaded', () => {
  // Splash stay for 2.5 seconds, then transition
  setTimeout(() => {
    if (currentAppState === AppState.SPLASH) {
      changeState(AppState.MENU);
    }
  }, 2500);

  // Setup main menu actions
  document.getElementById('new-game-btn').addEventListener('click', () => {
    soundManager.playTick();
    // Reset saved values to default for new game
    localStorage.setItem('minigolf_unlocked_level', '1');
    localStorage.setItem('minigolf_accumulated_score', '0');
    localStorage.setItem('minigolf_max_strokes', '3');
    changeState(AppState.GAME);
    activeGameInstance = createGame(1, 0, 3);
  });

  document.getElementById('resume-menu-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.ROADMAP);
  });

  document.getElementById('settings-menu-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.SETTINGS);
  });

  document.getElementById('pause-settings-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.SETTINGS);
  });

  document.getElementById('settings-sound-btn').addEventListener('click', () => {
    const enabled = soundManager.toggle();
    document.getElementById('settings-sound-btn').innerText = enabled ? "ON" : "OFF";
    soundManager.playTick();
  });

  document.getElementById('settings-theme-btn').addEventListener('click', () => {
    currentTheme = currentTheme === 'modern' ? 'classic' : 'modern';
    localStorage.setItem('minigolf_theme', currentTheme);
    document.getElementById('settings-theme-btn').innerText = currentTheme.toUpperCase();
    applyTheme();
    soundManager.playTick();
  });

  document.getElementById('settings-back-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(previousStateBeforeSettings);
  });

  document.getElementById('roadmap-back-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.MENU);
  });

  // Setup pause action buttons
  document.getElementById('pause-hud-btn').addEventListener('click', () => {
    if (currentAppState === AppState.GAME && activeGameInstance) {
      soundManager.playTick();
      activeGameInstance.pause();
      changeState(AppState.PAUSED);
    }
  });

  document.getElementById('resume-play-btn').addEventListener('click', () => {
    if (currentAppState === AppState.PAUSED && activeGameInstance) {
      soundManager.playTick();
      activeGameInstance.resume();
      changeState(AppState.GAME);
    }
  });

  document.getElementById('restart-level-btn').addEventListener('click', () => {
    if (currentAppState === AppState.PAUSED && activeGameInstance) {
      soundManager.playTick();
      activeGameInstance.restartLevel();
      changeState(AppState.GAME);
    }
  });

  document.getElementById('quit-to-menu-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.MENU);
  });

  // Setup gameover actions
  document.getElementById('restart-btn').addEventListener('click', () => {
    soundManager.playTick();
    localStorage.setItem('minigolf_unlocked_level', '1');
    localStorage.setItem('minigolf_accumulated_score', '0');
    localStorage.setItem('minigolf_max_strokes', '3');
    changeState(AppState.GAME);
    activeGameInstance = createGame(1, 0, 3);
  });

  document.getElementById('back-to-menu-btn').addEventListener('click', () => {
    soundManager.playTick();
    changeState(AppState.MENU);
  });
});

// ==================================================
// GAME ENGINE CONTAINER
// ==================================================
function createGame(startLevel = 1, startScore = 0, startMaxStrokes = 3) {

  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');

  // Virtual size coordinates to align across high/low resolution mobile devices
  const V_WIDTH = 450;
  const V_HEIGHT = 800;

  // DOM elements
  const hudScore = document.getElementById('hud-score');
  const hudLevel = document.getElementById('hud-level');
  const hudStrokes = document.getElementById('hud-strokes');

  // Core level values
  let score = startScore;
  let level = startLevel;
  let maxStrokes = startMaxStrokes;
  let strokes = maxStrokes;

  // Ball properties
  const ball = {
    x: V_WIDTH / 2,
    y: V_HEIGHT - 120,
    vx: 0,
    vy: 0,
    radius: 11,
    color: '#00f0ff',
    isAiming: false,
    isSinking: false,
    sinkTimer: 0,
    sinkDuration: 22
  };

  // Hole properties
  const hole = {
    x: V_WIDTH / 2,
    y: 150,
    radius: 19,
    pulse: 0
  };

  let obstacles = [];

  // Slingshot & Aiming variables
  let aimingTriggered = false;
  let isDragging = false;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragCurrentX = 0;
  let dragCurrentY = 0;
  let lastAimAngle = -Math.PI / 2;
  let wasMovingLastFrame = false;

  // Smooth visual state of the golf club
  const club = {
    x: V_WIDTH / 2,
    y: V_HEIGHT - 120 + 20,
    angle: -Math.PI / 4,
    dist: 30,
    isDeparted: false,
    anchorX: V_WIDTH / 2,
    anchorY: V_HEIGHT - 120,
    anchorAngle: -Math.PI / 4,
    anchorDist: 30
  };

  // Resize handler
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function handleResize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    scale = Math.min(canvas.width / V_WIDTH, canvas.height / V_HEIGHT);
    offsetX = (canvas.width - V_WIDTH * scale) / 2;
    offsetY = (canvas.height - V_HEIGHT * scale) / 2;
  }

  window.addEventListener('resize', handleResize);
  handleResize();

  // Helper wall and hazard builders
  function addWall(x, y, w, h) {
    return { type: 'wall', x, y, w, h, vx: 0, vy: 0, minX: 0, maxX: 0, isMoving: false, cooldown: 0 };
  }

  function addMovingWall(x, y, w, h, vx, vy, minX, maxX) {
    return { type: 'wall', x, y, w, h, vx, vy, minX, maxX, isMoving: true, cooldown: 0 };
  }

  function addPenaltyTrap(x, y, w, h, penaltyType = 'stroke') {
    return { type: penaltyType, x, y, w, h, vx: 0, vy: 0, minX: 0, maxX: 0, isMoving: false, cooldown: 0 };
  }

  function addMovingPenaltyTrap(x, y, w, h, vx, vy, minX, maxX, penaltyType = 'stroke') {
    return { type: penaltyType, x, y, w, h, vx, vy, minX, maxX, isMoving: true, cooldown: 0 };
  }

  // Deterministic procedural level obstacle builder (Levels 1 - 100)
  function buildLevelObstacles(lvl) {
    const list = [];
    if (lvl === 1) {
      // Clear open green
    } else if (lvl === 2) {
      list.push(addWall(V_WIDTH / 2 - 80, V_HEIGHT / 2 - 10, 160, 20));
    } else if (lvl === 3) {
      list.push(addMovingWall(30, V_HEIGHT / 2 - 10, 120, 20, 2.2, 0, 30, V_WIDTH - 150));
    } else if (lvl === 4) {
      list.push(addWall(0, V_HEIGHT / 2 - 30, 160, 20));
      list.push(addWall(V_WIDTH - 160, V_HEIGHT / 2 - 30, 160, 20));
    } else if (lvl === 5) {
      list.push(addWall(V_WIDTH / 2 - 40, V_HEIGHT / 2 - 40, 80, 80));
      list.push(addMovingWall(30, V_HEIGHT / 2 - 140, 90, 18, 2.8, 0, 30, V_WIDTH - 120));
    } else {
      // Deterministic layout generator based on level number
      const numRows = Math.min(5, 2 + Math.floor((lvl - 5) / 18));
      for (let i = 0; i < numRows; i++) {
        const rowY = 210 + i * 90;
        
        // Simple deterministic pseudo-random seed
        const seed = lvl * 173 + i * 37;
        const p1 = Math.abs(Math.sin(seed * 0.1));
        const p2 = Math.abs(Math.sin(seed * 0.2));
        const p3 = Math.abs(Math.sin(seed * 0.3));

        const w = 70 + Math.floor(p2 * 60);
        const speed = 1.8 + (lvl * 0.03) + p3 * 1.5;
        const dir = (i % 2 === 0) ? 1 : -1;

        if (lvl >= 20 && lvl < 50) {
          // Tier 2: Introduces Red Stroke Traps (-1 stroke) & Blue Origin Traps
          if (p1 < 0.35) {
            list.push(addPenaltyTrap(V_WIDTH / 2 - w / 2, rowY, w, 22, 'stroke'));
          } else if (p1 < 0.60) {
            list.push(addPenaltyTrap(V_WIDTH / 2 - w / 2, rowY, w, 22, 'origin'));
          } else {
            list.push(addMovingWall(V_WIDTH / 2 - w / 2, rowY, w, 20, speed * dir, 0, 25, V_WIDTH - w - 25));
          }
        } else if (lvl >= 50 && lvl < 75) {
          // Tier 3: Introduces Purple Capacity Traps (-5 trials) & Regress Traps
          if (p1 < 0.28) {
            list.push(addMovingPenaltyTrap(25, rowY, w, 22, speed * dir, 0, 25, V_WIDTH - w - 25, 'stroke'));
          } else if (p1 < 0.52) {
            list.push(addPenaltyTrap(V_WIDTH / 2 - w / 2, rowY, w, 22, 'capacity'));
          } else if (p1 < 0.72) {
            list.push(addPenaltyTrap(V_WIDTH / 2 - w / 2, rowY, w, 22, 'origin'));
          } else {
            list.push(addMovingWall(V_WIDTH / 2 - w / 2, rowY, w, 20, speed * dir, 0, 25, V_WIDTH - w - 25));
          }
        } else if (lvl >= 75) {
          // Tier 4: Moving target hole + high density hazards
          if (p1 < 0.30) {
            list.push(addMovingPenaltyTrap(25, rowY, w, 22, speed * dir, 0, 25, V_WIDTH - w - 25, 'capacity'));
          } else if (p1 < 0.60) {
            list.push(addMovingPenaltyTrap(25, rowY, w, 22, speed * dir * -1, 0, 25, V_WIDTH - w - 25, 'regress'));
          } else if (p1 < 0.80) {
            list.push(addPenaltyTrap(V_WIDTH / 2 - w / 2, rowY, w, 22, 'origin'));
          } else {
            list.push(addMovingWall(V_WIDTH / 2 - w / 2, rowY, w, 20, speed * dir, 0, 25, V_WIDTH - w - 25));
          }
        } else {
          // Tier 1 (levels 6 - 19)
          list.push(addMovingWall(V_WIDTH / 2 - w / 2, rowY, w, 20, speed * dir, 0, 25, V_WIDTH - w - 25));
        }
      }

      if (lvl >= 8 && lvl < 75) {
        // Front guardian wall
        list.push(addWall(V_WIDTH / 2 - 30, hole.y + 45, 60, 16));
      }
    }
    return list;
  }

  // Generate layouts
  function generateLevel() {
    ball.x = V_WIDTH / 2;
    ball.y = V_HEIGHT - 120;
    ball.vx = 0;
    ball.vy = 0;
    ball.isAiming = false;
    ball.isSinking = false;
    ball.sinkTimer = 0;

    // Reset club state
    club.isDeparted = false;
    club.angle = -Math.PI / 4;
    club.dist = ball.radius + 18;
    club.x = ball.x - Math.cos(club.angle) * club.dist;
    club.y = ball.y - Math.sin(club.angle) * club.dist;
    club.anchorX = ball.x;
    club.anchorY = ball.y;
    club.anchorAngle = club.angle;
    club.anchorDist = club.dist;
    aimingTriggered = false;

    // Reposition hole in upper layout area
    hole.x = 90 + Math.random() * (V_WIDTH - 180);
    hole.y = 100 + Math.random() * 120;
    hole.isMoving = (level >= 75);

    obstacles = buildLevelObstacles(level);

    // Refresh metrics on screen
    hudScore.innerText = score;
    hudLevel.innerText = level;
    hudStrokes.innerText = strokes;
  }

  // Translates touch/pointer positions to virtual coordinate bounds
  function getVirtualCoords(e) {
    let clientX, clientY;
    if (e.touches && e.touches.length > 0) {
      clientX = e.touches[0].clientX;
      clientY = e.touches[0].clientY;
    } else {
      clientX = e.clientX;
      clientY = e.clientY;
    }
    return {
      x: (clientX - offsetX) / scale,
      y: (clientY - offsetY) / scale
    };
  }

  function handleStart(coords) {
    if (ball.vx !== 0 || ball.vy !== 0 || ball.isSinking) return;

    // Controlling area is the bottom half of the virtual screen (coords.y >= V_HEIGHT / 2)
    if (coords.y >= V_HEIGHT / 2) {
      soundManager.playTick();
      isDragging = true;
      aimingTriggered = true;
      ball.isAiming = true;
      dragStartX = coords.x;
      dragStartY = coords.y;
      dragCurrentX = coords.x;
      dragCurrentY = coords.y;
    }
  }

  function handleMove(coords) {
    if (!isDragging) return;
    dragCurrentX = coords.x;
    dragCurrentY = coords.y;
  }

  function handleEnd() {
    if (!isDragging) return;
    isDragging = false;
    ball.isAiming = false;
    aimingTriggered = false;

    // Slingshot vector starts at drag starting point and extends to current position
    const dx = dragStartX - dragCurrentX;
    const dy = dragStartY - dragCurrentY;
    const dist = Math.hypot(dx, dy);

    if (dist > 10) {
      const angle = Math.atan2(dy, dx);

      // Freeze golf stick at launch impact position (perpendicular right angle right behind ball)
      club.anchorX = ball.x;
      club.anchorY = ball.y;
      club.anchorAngle = angle + Math.PI / 2;
      club.anchorDist = ball.radius + 12;
      club.isDeparted = true;

      // Launch ball!
      const maxDrag = 150;
      const pct = Math.min(dist, maxDrag) / maxDrag;
      const maxSpeed = 16.5;
      const speed = pct * maxSpeed;

      ball.vx = Math.cos(angle) * speed;
      ball.vy = Math.sin(angle) * speed;

      strokes--;
      hudStrokes.innerText = strokes;

      soundManager.playPutt();
    }
  }

  // Touch listener maps
  function onTouchStart(e) { handleStart(getVirtualCoords(e)); }
  function onTouchMove(e) {
    if (e.cancelable) e.preventDefault();
    handleMove(getVirtualCoords(e));
  }
  function onTouchEnd(e) { handleEnd(); }

  // Mouse fallback listener maps
  function onMouseDown(e) { handleStart(getVirtualCoords(e)); }
  function onMouseMove(e) { handleMove(getVirtualCoords(e)); }
  function onMouseUp(e) { handleEnd(); }

  // Keyboard testing mechanics
  let activeKeys = {};
  function onKeyDown(e) {
    activeKeys[e.key] = true;
    if (e.key === ' ' && ball.vx === 0 && ball.vy === 0 && !ball.isSinking) {
      let kx = 0, ky = 0;
      if (activeKeys['ArrowLeft'] || activeKeys['a']) kx = -1;
      if (activeKeys['ArrowRight'] || activeKeys['d']) kx = 1;
      if (activeKeys['ArrowUp'] || activeKeys['w']) ky = -1;
      if (activeKeys['ArrowDown'] || activeKeys['s']) ky = 1;

      if (kx !== 0 || ky !== 0) {
        const angle = Math.atan2(ky, kx);
        ball.vx = Math.cos(angle) * 11;
        ball.vy = Math.sin(angle) * 11;
        strokes--;
        hudStrokes.innerText = strokes;
        soundManager.playPutt();
      }
    }
  }
  function onKeyUp(e) { activeKeys[e.key] = false; }

  // Register Event Listeners
  canvas.addEventListener('touchstart', onTouchStart, { passive: false });
  canvas.addEventListener('touchmove', onTouchMove, { passive: false });
  canvas.addEventListener('touchend', onTouchEnd);
  canvas.addEventListener('mousedown', onMouseDown);
  canvas.addEventListener('mousemove', onMouseMove);
  canvas.addEventListener('mouseup', onMouseUp);
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);

  // Field boundary limits
  const wallL = 20;
  const wallR = V_WIDTH - 20;
  const wallT = 20;
  const wallB = V_HEIGHT - 20;

  // Init Level
  generateLevel();

  let isPlaying = true;
  let loopId = null;

  // Floating notifications list
  let notifications = [];

  // Main Loop
  function tick() {
    if (!isPlaying) return;

    // Increment hole animations & handle moving hole (Level 75+)
    hole.pulse = (hole.pulse + 0.05) % (Math.PI * 2);
    if (hole.isMoving) {
      hole.x = V_WIDTH / 2 + Math.sin(Date.now() * 0.002) * 115;
      hole.y = 120 + Math.cos(Date.now() * 0.0016) * 25;
    }

    // Update notifications
    notifications.forEach(n => {
      n.life--;
    });
    notifications = notifications.filter(n => n.life > 0);

    // Update moving obstacles and cooldowns
    obstacles.forEach(obs => {
      if (obs.cooldown > 0) obs.cooldown--;
      if (obs.isMoving) {
        obs.x += obs.vx;
        obs.y += obs.vy;

        if (obs.x < obs.minX) {
          obs.x = obs.minX;
          obs.vx *= -1;
        } else if (obs.x > obs.maxX) {
          obs.x = obs.maxX;
          obs.vx *= -1;
        }
      }
    });

    // Check sinking physics sequence
    if (ball.isSinking) {
      ball.sinkTimer++;
      const lerp = 0.16;
      ball.x += (hole.x - ball.x) * lerp;
      ball.y += (hole.y - ball.y) * lerp;
      ball.vx *= 0.5;
      ball.vy *= 0.5;

      if (ball.sinkTimer >= ball.sinkDuration) {
        const strokesUsed = maxStrokes - strokes;
        if (strokesUsed === 1) {
          maxStrokes++;
          notifications.push({
            text: "HOLE IN ONE!",
            color: "#00ff66",
            y: V_HEIGHT / 2 - 40,
            life: 80,
            scale: 1.3
          });
          notifications.push({
            text: "+1 TRIAL CAPACITY",
            color: "#00f0ff",
            y: V_HEIGHT / 2 + 10,
            life: 80,
            scale: 1.0
          });
        }

        level++;
        score += 100 + Math.max(0, strokes * 25);
        strokes = maxStrokes;

        // Persist progress for roadmap and resume options
        const unlockedLevel = Math.max(parseInt(localStorage.getItem('minigolf_unlocked_level')) || 1, level);
        localStorage.setItem('minigolf_unlocked_level', unlockedLevel.toString());
        localStorage.setItem('minigolf_accumulated_score', score.toString());
        localStorage.setItem('minigolf_max_strokes', maxStrokes.toString());

        soundManager.playHoleIn();
        generateLevel();
      }
      return;
    }

    // Move ball
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Apply friction
    ball.vx *= 0.982;
    ball.vy *= 0.982;

    const isBallMoving = (Math.abs(ball.vx) > 0.02 || Math.abs(ball.vy) > 0.02);

    // Dynamic Hole Repositioning after each shot/trial for middle levels (50 - 74)
    if (wasMovingLastFrame && !isBallMoving && !ball.isSinking) {
      if (level >= 50 && level < 75 && strokes > 0) {
        hole.x = 90 + Math.random() * (V_WIDTH - 180);
        hole.y = 80 + Math.random() * 120;
        notifications.push({
          text: "HOLE REPOSITIONED!",
          color: "#00f0ff",
          y: V_HEIGHT / 2 - 30,
          life: 60,
          scale: 1.0
        });
        soundManager.playBounce();
      }
    }
    wasMovingLastFrame = isBallMoving;

    // Check rest speed
    if (Math.hypot(ball.vx, ball.vy) < 0.16) {
      ball.vx = 0;
      ball.vy = 0;

      // Fail check
      if (strokes <= 0 && !ball.isSinking) {
        if (level >= 75) {
          // Reset trial capacity to initial state (3 trials), reset game 10+ levels back
          maxStrokes = 3;
          level = Math.max(1, level - 10);
          strokes = maxStrokes;
          localStorage.setItem('minigolf_unlocked_level', level.toString());
          localStorage.setItem('minigolf_max_strokes', maxStrokes.toString());
          generateLevel();
          notifications.push({
            text: "CRITICAL FAIL: -10 LEVELS!",
            color: "#ff0055",
            y: V_HEIGHT / 2 - 20,
            life: 90,
            scale: 1.2
          });
          notifications.push({
            text: "TRIALS RESET TO 3",
            color: "#00f0ff",
            y: V_HEIGHT / 2 + 15,
            life: 90,
            scale: 1.0
          });
          soundManager.playGameOver();
        } else if (level >= 50) {
          // Regress game a few levels (-3), decrease trial capacity
          maxStrokes = Math.max(1, maxStrokes - 2);
          level = Math.max(1, level - 3);
          strokes = maxStrokes;
          localStorage.setItem('minigolf_unlocked_level', level.toString());
          localStorage.setItem('minigolf_max_strokes', maxStrokes.toString());
          generateLevel();
          notifications.push({
            text: "FAIL: -3 LEVELS!",
            color: "#ff0055",
            y: V_HEIGHT / 2 - 10,
            life: 80,
            scale: 1.1
          });
          soundManager.playGameOver();
        } else {
          terminateGame();
        }
        return;
      }
    }

    // Field Wall colliders
    if (ball.x - ball.radius < wallL) {
      ball.x = wallL + ball.radius;
      ball.vx = -ball.vx * 0.84;
      soundManager.playBounce();
    } else if (ball.x + ball.radius > wallR) {
      ball.x = wallR - ball.radius;
      ball.vx = -ball.vx * 0.84;
      soundManager.playBounce();
    }

    if (ball.y - ball.radius < wallT) {
      ball.y = wallT + ball.radius;
      ball.vy = -ball.vy * 0.84;
      soundManager.playBounce();
    } else if (ball.y + ball.radius > wallB) {
      ball.y = wallB - ball.radius;
      ball.vy = -ball.vy * 0.84;
      soundManager.playBounce();
    }

    // Rectangular obstacles colliders
    obstacles.forEach(obs => {
      const closeX = Math.max(obs.x, Math.min(ball.x, obs.x + obs.w));
      const closeY = Math.max(obs.y, Math.min(ball.y, obs.y + obs.h));

      const dx = ball.x - closeX;
      const dy = ball.y - closeY;
      const dist = Math.hypot(dx, dy);

      if (dist < ball.radius) {
        const penetration = ball.radius - dist;
        let normX = 0;
        let normY = 0;

        if (dist === 0) {
          // Push out directly on narrow axis
          const leftD = ball.x - obs.x;
          const rightD = (obs.x + obs.w) - ball.x;
          const topD = ball.y - obs.y;
          const botD = (obs.y + obs.h) - ball.y;

          const shortest = Math.min(leftD, rightD, topD, botD);
          if (shortest === leftD) { ball.x -= ball.radius; normX = -1; }
          else if (shortest === rightD) { ball.x += ball.radius; normX = 1; }
          else if (shortest === topD) { ball.y -= ball.radius; normY = -1; }
          else { ball.y += ball.radius; normY = 1; }
        } else {
          normX = dx / dist;
          normY = dy / dist;

          ball.x += normX * penetration;
          ball.y += normY * penetration;
        }

        // Handle Hazard Penalties
        if (obs.cooldown <= 0 && obs.type !== 'wall') {
          obs.cooldown = 25; // 25 frames delay
          if (obs.type === 'stroke') {
            strokes = Math.max(0, strokes - 1);
            hudStrokes.innerText = strokes;
            notifications.push({ text: "-1 STROKE PENALTY!", color: "#ff0055", y: ball.y - 30, life: 60, scale: 0.9 });
            soundManager.playBounce();
          } else if (obs.type === 'origin') {
            ball.x = V_WIDTH / 2;
            ball.y = V_HEIGHT - 120;
            ball.vx = 0;
            ball.vy = 0;
            notifications.push({ text: "RETURN TO ORIGIN!", color: "#00f0ff", y: ball.y - 30, life: 60, scale: 0.9 });
            soundManager.playBounce();
            return;
          } else if (obs.type === 'capacity') {
            maxStrokes = Math.max(1, maxStrokes - 5);
            strokes = Math.min(strokes, maxStrokes);
            hudStrokes.innerText = strokes;
            localStorage.setItem('minigolf_max_strokes', maxStrokes.toString());
            notifications.push({ text: "CAPACITY -5 TRIALS!", color: "#9d00ff", y: ball.y - 30, life: 70, scale: 1.0 });
            soundManager.playBounce();
          } else if (obs.type === 'regress') {
            level = Math.max(1, level - 3);
            strokes = maxStrokes;
            localStorage.setItem('minigolf_unlocked_level', level.toString());
            generateLevel();
            notifications.push({ text: "LEVEL REGRESSED -3!", color: "#ff0033", y: V_HEIGHT / 2, life: 80, scale: 1.1 });
            soundManager.playBounce();
            return;
          }
        }

        // Reflect ball velocity and bounce
        const dot = ball.vx * normX + ball.vy * normY;
        ball.vx = (ball.vx - 2 * dot * normX) * 0.82;
        ball.vy = (ball.vy - 2 * dot * normY) * 0.82;

        if (obs.isMoving) {
          ball.vx += obs.vx * 0.25;
          ball.vy += obs.vy * 0.25;

          // Sandwich/squeeze detection
          const margin = 3;
          const isNearWallL = (ball.x - ball.radius <= wallL + margin);
          const isNearWallR = (ball.x + ball.radius >= wallR - margin);
          const isNearWallT = (ball.y - ball.radius <= wallT + margin);
          const isNearWallB = (ball.y + ball.radius >= wallB - margin);

          let isNearOtherObs = false;
          let otherObs = null;
          for (let other of obstacles) {
            if (other === obs) continue;
            const cX = Math.max(other.x, Math.min(ball.x, other.x + other.w));
            const cY = Math.max(other.y, Math.min(ball.y, other.y + other.h));
            const d = Math.hypot(ball.x - cX, ball.y - cY);
            if (d < ball.radius + margin) {
              isNearOtherObs = true;
              otherObs = other;
              break;
            }
          }

          if (isNearWallL || isNearWallR || isNearWallT || isNearWallB || isNearOtherObs) {
            const isHorizontalSqueeze = Math.abs(obs.vx) >= Math.abs(obs.vy);

            if (isHorizontalSqueeze) {
              const goUp = ball.y < (obs.y + obs.h / 2);
              if (goUp) {
                ball.y = obs.y - ball.radius - 6;
                ball.vy = -6.5;
              } else {
                ball.y = obs.y + obs.h + ball.radius + 6;
                ball.vy = 6.5;
              }
              
              if (isNearWallL) {
                ball.vx = 5;
              } else if (isNearWallR) {
                ball.vx = -5;
              } else if (isNearOtherObs) {
                ball.vx = ball.x < (otherObs.x + otherObs.w / 2) ? -5 : 5;
              }
            } else {
              const goLeft = ball.x < (obs.x + obs.w / 2);
              if (goLeft) {
                ball.x = obs.x - ball.radius - 6;
                ball.vx = -6.5;
              } else {
                ball.x = obs.x + obs.w + ball.radius + 6;
                ball.vx = 6.5;
              }

              if (isNearWallT) {
                ball.vy = 5;
              } else if (isNearWallB) {
                ball.vy = -5;
              } else if (isNearOtherObs) {
                ball.vy = ball.y < (otherObs.y + otherObs.h / 2) ? -5 : 5;
              }
            }
            soundManager.playBounce();
          }
        }

        soundManager.playBounce();
      }
    });

    // Check hole goal capture
    const distToHole = Math.hypot(ball.x - hole.x, ball.y - hole.y);
    if (distToHole < hole.radius - 1) {
      ball.isSinking = true;
      ball.sinkTimer = 0;
      soundManager.playBounce();
    }

    // Update departed state based on ball movement
    if (ball.vx !== 0 || ball.vy !== 0) {
      club.isDeparted = true;
    } else {
      club.isDeparted = false;
    }

    if (club.isDeparted) {
      // Stay completely frozen at the launch position in follow-through pose
      club.angle = club.anchorAngle;
      club.dist = club.anchorDist;
      club.x = club.anchorX - Math.cos(club.anchorAngle) * club.anchorDist;
      club.y = club.anchorY - Math.sin(club.anchorAngle) * club.anchorDist;
    } else {
      let targetAngle = lastAimAngle;
      let targetDist = ball.radius + 18;
      let targetClubX = ball.x - Math.cos(targetAngle) * targetDist;
      let targetClubY = ball.y - Math.sin(targetAngle) * targetDist;

      if (aimingTriggered) {
        if (isDragging) {
          const dx = dragStartX - dragCurrentX;
          const dy = dragStartY - dragCurrentY;
          const dragDist = Math.hypot(dx, dy);
          if (dragDist > 10) {
            const aimAngle = Math.atan2(dy, dx);
            lastAimAngle = aimAngle;

            const maxDrag = 150;
            const powerPct = Math.min(dragDist, maxDrag) / maxDrag;

            // 1. Right angle perpendicular base orientation to aiming dots and opposite line
            const baseRightAngle = aimAngle + Math.PI / 2;

            // 2. Parabolic movement along opposite line (opposite to aiming direction)
            // Quadratic pullback distance along the opposite line
            const backDist = (ball.radius + 12) + powerPct * 18 + (powerPct * powerPct) * 58;

            // Parabolic lateral arc offset as the stick leg swings back
            const lateralArc = (powerPct * powerPct) * 22;

            // Perpendicular unit vector relative to aim direction
            const perpX = -Math.sin(aimAngle);
            const perpY = Math.cos(aimAngle);

            // Handle/head positioned parallel to the ball, moving along opposite line in a parabolic curve
            targetClubX = ball.x - Math.cos(aimAngle) * backDist + perpX * lateralArc;
            targetClubY = ball.y - Math.sin(aimAngle) * backDist + perpY * lateralArc;

            // 3. Pivoting angle starting at right angle and pivoting parabolically with power
            const parabolicPivot = (powerPct * powerPct) * (Math.PI * 0.32);
            targetAngle = baseRightAngle + parabolicPivot;
          }
        } else {
          // Hover parallel behind the ball at right angle to aim direction
          targetAngle = lastAimAngle + Math.PI / 2;
          targetDist = ball.radius + 14 + Math.sin(Date.now() * 0.005) * 1.5;
          targetClubX = ball.x - Math.cos(lastAimAngle) * targetDist;
          targetClubY = ball.y - Math.sin(lastAimAngle) * targetDist;
        }
      } else {
        // Rest nicely at an elegant resting angle on the up-right side of the ball
        targetAngle = -Math.PI / 4;
        targetDist = ball.radius + 18;
        targetClubX = ball.x - Math.cos(targetAngle) * targetDist;
        targetClubY = ball.y - Math.sin(targetAngle) * targetDist;
      }

      // Shortest circular arc interpolation for club angle
      let diff = targetAngle - club.angle;
      while (diff < -Math.PI) diff += Math.PI * 2;
      while (diff > Math.PI) diff -= Math.PI * 2;
      club.angle += diff * 0.22;

      // Smoothly glide the club head (x, y) to its target position
      club.x += (targetClubX - club.x) * 0.20;
      club.y += (targetClubY - club.y) * 0.20;
    }
  }

  // Draw Arena context
  function render() {
    // Backdrop background color
    if (currentTheme === 'classic') {
      ctx.fillStyle = '#143017'; // rich deep clubhouse green
    } else {
      ctx.fillStyle = '#090a0f'; // sleek dark arcade backdrop
    }
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.save();
    ctx.translate(offsetX, offsetY);
    ctx.scale(scale, scale);

    // Outer field zone
    if (currentTheme === 'classic') {
      ctx.fillStyle = '#1e3c1e'; // forest turf
    } else {
      ctx.fillStyle = '#0f111c'; // space metal outer boundaries
    }
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

    // Inner playing turf
    if (currentTheme === 'classic') {
      ctx.fillStyle = '#275227'; // beautiful lush grass color
    } else {
      ctx.fillStyle = '#141829'; // dark arcade playing slate
    }
    ctx.fillRect(wallL, wallT, wallR - wallL, wallB - wallT);

    // Turf Grid styling
    if (currentTheme === 'classic') {
      // Draw premium professional vertical lawn fairway lanes
      const laneWidth = 45;
      for (let x = wallL; x < wallR; x += laneWidth) {
        const idx = Math.floor((x - wallL) / laneWidth);
        ctx.fillStyle = (idx % 2 === 0) ? '#2c5e2c' : '#234a23';
        const w = Math.min(laneWidth, wallR - x);
        ctx.fillRect(x, wallT, w, wallB - wallT);
      }
      
      // Horizontal grid lines overlay
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)';
      ctx.lineWidth = 1;
      const gridGap = 45;
      for (let y = wallT; y < wallB; y += gridGap) {
        ctx.beginPath();
        ctx.moveTo(wallL, y);
        ctx.lineTo(wallR, y);
        ctx.stroke();
      }
    } else {
      // Neon techno grid lines
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.02)';
      ctx.lineWidth = 1;
      const gridGap = 40;
      for (let x = wallL; x < wallR; x += gridGap) {
        ctx.beginPath();
        ctx.moveTo(x, wallT);
        ctx.lineTo(x, wallB);
        ctx.stroke();
      }
      for (let y = wallT; y < wallB; y += gridGap) {
        ctx.beginPath();
        ctx.moveTo(wallL, y);
        ctx.lineTo(wallR, y);
        ctx.stroke();
      }
    }

    // Arena Outer borders
    if (currentTheme === 'classic') {
      // Traditional thick hardwood walls
      ctx.strokeStyle = '#5c3514'; // warm walnut brown
      ctx.lineWidth = 6;
      ctx.strokeRect(wallL - 1, wallT - 1, wallR - wallL + 2, wallB - wallT + 2);

      // Gold brass corner pins
      ctx.fillStyle = '#d4af37';
      const rSize = 10;
      ctx.fillRect(wallL - rSize/2, wallT - rSize/2, rSize, rSize);
      ctx.fillRect(wallR - rSize/2, wallT - rSize/2, rSize, rSize);
      ctx.fillRect(wallL - rSize/2, wallB - rSize/2, rSize, rSize);
      ctx.fillRect(wallR - rSize/2, wallB - rSize/2, rSize, rSize);
    } else {
      ctx.strokeStyle = '#9d00ff';
      ctx.lineWidth = 4;
      ctx.shadowBlur = 8;
      ctx.shadowColor = '#9d00ff';
      ctx.strokeRect(wallL, wallT, wallR - wallL, wallB - wallT);
      ctx.shadowBlur = 0;
    }

    // Target Hole
    const pSize = hole.radius + Math.sin(hole.pulse) * 1.5;
    if (currentTheme === 'classic') {
      // Classic deep metal putting cup with white rim
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.radius + 1.5, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#081208'; // shadow pit
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.radius, 0, Math.PI * 2);
      ctx.fill();

      // Traditional red pin flagstick
      ctx.save();
      ctx.translate(hole.x, hole.y);
      // Pole shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(1.2, 1);
      ctx.lineTo(1.2, -26);
      ctx.stroke();

      // Silver flagpole
      ctx.strokeStyle = '#dedede';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -28);
      ctx.stroke();

      // Triangular red waving flag
      ctx.fillStyle = '#cc3333';
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(13, -22);
      ctx.lineTo(0, -16);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Glow-enhanced cyber hole
      ctx.strokeStyle = '#ff007f';
      ctx.lineWidth = 2;
      ctx.shadowBlur = 10;
      ctx.shadowColor = '#ff007f';
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, pSize + 4, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = '#000000';
      ctx.beginPath();
      ctx.arc(hole.x, hole.y, hole.radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.shadowBlur = 0;
    }

    // Obstacles rendering
    obstacles.forEach(obs => {
      if (obs.type === 'stroke') {
        // Red Spike Penalty Hazard (-1 stroke)
        ctx.fillStyle = '#990022';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#ff0055';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("⚡ -1 STROKE", obs.x + obs.w / 2, obs.y + obs.h / 2);
      } else if (obs.type === 'origin') {
        // Cyber Blue Return to Origin Trap
        ctx.fillStyle = '#004466';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#00f0ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("🌀 ORIGIN WARP", obs.x + obs.w / 2, obs.y + obs.h / 2);
      } else if (obs.type === 'capacity') {
        // Deep Purple Capacity Drain Trap (-5 trials)
        ctx.fillStyle = '#440066';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#9d00ff';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("📉 -5 TRIALS", obs.x + obs.w / 2, obs.y + obs.h / 2);
      } else if (obs.type === 'regress') {
        // Crimson Level Regress Trap (-3 levels)
        ctx.fillStyle = '#660011';
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        ctx.strokeStyle = '#ff0033';
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px "Space Grotesk", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText("⚠️ -3 LVLS", obs.x + obs.w / 2, obs.y + obs.h / 2);
      } else {
        // Standard wall / slider
        if (currentTheme === 'classic') {
          ctx.fillStyle = '#7a4d24';
          ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

          ctx.strokeStyle = '#4d2d14';
          ctx.lineWidth = 3;
          ctx.strokeRect(obs.x, obs.y, obs.w, obs.h);

          ctx.strokeStyle = '#a66a33';
          ctx.lineWidth = 1;
          ctx.strokeRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6);
        } else {
          ctx.fillStyle = '#ff007f';
          ctx.shadowBlur = 6;
          ctx.shadowColor = '#ff007f';
          ctx.fillRect(obs.x, obs.y, obs.w, obs.h);

          ctx.shadowBlur = 0;
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 1;
          ctx.strokeRect(obs.x + 3, obs.y + 3, obs.w - 6, obs.h - 6);
        }
      }
    });

    // Control Zone guide line and hint text when ball is stationary
    if (!isDragging && ball.vx === 0 && ball.vy === 0 && !ball.isSinking) {
      ctx.save();
      const zoneY = V_HEIGHT / 2;
      ctx.strokeStyle = (currentTheme === 'classic') ? 'rgba(212, 175, 55, 0.22)' : 'rgba(0, 240, 255, 0.22)';
      ctx.lineWidth = 1;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(wallL + 10, zoneY);
      ctx.lineTo(wallR - 10, zoneY);
      ctx.stroke();

      ctx.fillStyle = (currentTheme === 'classic') ? 'rgba(212, 175, 55, 0.45)' : 'rgba(0, 240, 255, 0.45)';
      ctx.font = '10px "Inter", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText("▲ PLAYING FIELD  |  ▼ CONTROL ZONE — DRAG TO AIM", V_WIDTH / 2, zoneY + 16);
      ctx.restore();
    }

    // Aim Guide line
    if (ball.isAiming && isDragging) {
      const dx = dragStartX - dragCurrentX;
      const dy = dragStartY - dragCurrentY;
      const dist = Math.hypot(dx, dy);

      if (dist > 10) {
        const angle = Math.atan2(dy, dx);
        const maxLen = 150;
        const length = Math.min(dist, maxLen) * 0.8;

        const guideColor = (currentTheme === 'classic') ? '#e6b800' : '#00ff66';
        ctx.strokeStyle = guideColor;
        ctx.lineWidth = 3;
        ctx.setLineDash([5, 5]);
        
        if (currentTheme !== 'classic') {
          ctx.shadowBlur = 8;
          ctx.shadowColor = guideColor;
        }

        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(ball.x + Math.cos(angle) * length, ball.y + Math.sin(angle) * length);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = guideColor;
        ctx.beginPath();
        ctx.arc(ball.x + Math.cos(angle) * length, ball.y + Math.sin(angle) * length, 4.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Draw backward drag direction reference line
        ctx.strokeStyle = (currentTheme === 'classic') ? 'rgba(0,0,0,0.12)' : 'rgba(255,255,255,0.16)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(ball.x, ball.y);
        ctx.lineTo(ball.x - Math.cos(angle) * length, ball.y - Math.sin(angle) * length);
        ctx.stroke();
      }
    }

    // Golf Ball
    if (!ball.isSinking || ball.sinkTimer < ball.sinkDuration) {
      const ratio = ball.isSinking ? (1 - ball.sinkTimer / ball.sinkDuration) : 1;
      const r = ball.radius * ratio;

      if (currentTheme === 'classic') {
        // Traditional white dimpled golf ball
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
        ctx.fill();

        // Ball bottom border shadow
        ctx.strokeStyle = 'rgba(0, 0, 0, 0.16)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(ball.x + 0.3, ball.y + 0.3, r, 0, Math.PI * 2);
        ctx.stroke();

        // dimple shadows
        ctx.fillStyle = 'rgba(0, 0, 0, 0.08)';
        const dimples = [
          {dx: -3, dy: -3}, {dx: 3, dy: -3},
          {dx: -4, dy: 1}, {dx: 4, dy: 1},
          {dx: -1, dy: 4}, {dx: 1, dy: -5}, {dx: 0, dy: 0}
        ];
        dimples.forEach(d => {
          if (Math.hypot(d.dx, d.dy) < r - 1.5) {
            ctx.beginPath();
            ctx.arc(ball.x + d.dx * ratio, ball.y + d.dy * ratio, 1.2 * ratio, 0, Math.PI * 2);
            ctx.fill();
          }
        });
      } else {
        // Glowing neon core ball
        ctx.fillStyle = '#ffffff';
        ctx.shadowBlur = 10;
        ctx.shadowColor = ball.color;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = 'rgba(0, 0, 0, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(ball.x, ball.y, r * 0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Draw the Golf Club Stick
    if (!ball.isSinking) {
      ctx.save();
      ctx.translate(club.x, club.y);
      ctx.rotate(club.angle);

      // In rotated coordinate system: (0,0) is club head center, extends back to (-70,0)
      if (currentTheme === 'classic') {
        // Classic wood and brass putter
        ctx.strokeStyle = '#d4af37'; // gold brass shaft
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-75, 0);
        ctx.stroke();

        ctx.strokeStyle = '#4d2d14'; // brown leather grip
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(-45, 0);
        ctx.lineTo(-75, 0);
        ctx.stroke();

        ctx.fillStyle = '#d4af37'; // gold end cap
        ctx.beginPath();
        ctx.arc(-75, 0, 2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#8b5a2b'; // deep mahogany wooden head wedge
        ctx.strokeStyle = '#4d2d14';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(-3, -11);
        ctx.lineTo(3, -11);
        ctx.quadraticCurveTo(8, 0, 3, 11);
        ctx.lineTo(-3, 11);
        ctx.quadraticCurveTo(-6, 0, -3, -11);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffe680'; // brass putter contact insert
        ctx.fillRect(1.5, -6, 1.5, 12);
      } else {
        // Futuristic cyber rod
        ctx.shadowBlur = 4;
        ctx.shadowColor = '#00f0ff';
        ctx.strokeStyle = '#e0f7fa'; // chrome shaft
        ctx.lineWidth = 2.8;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-70, 0);
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.strokeStyle = '#12131a'; // carbon grip
        ctx.lineWidth = 3.6;
        ctx.beginPath();
        ctx.moveTo(-40, 0);
        ctx.lineTo(-70, 0);
        ctx.stroke();

        ctx.fillStyle = '#12131a'; // glowing head
        ctx.strokeStyle = '#ff007f'; // neon border
        ctx.lineWidth = 1.8;
        ctx.shadowBlur = 8;
        ctx.shadowColor = '#ff007f';
        ctx.beginPath();
        ctx.moveTo(-2, -9);
        ctx.lineTo(4, -7);
        ctx.lineTo(4, 7);
        ctx.lineTo(-2, 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#ff007f'; // laser contact bead
        ctx.beginPath();
        ctx.arc(1, 0, 2.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    // Render notifications
    notifications.forEach(n => {
      const alpha = Math.min(1, n.life / 20);
      ctx.fillStyle = n.color;
      ctx.shadowBlur = 10;
      ctx.shadowColor = n.color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = `bold ${Math.floor(22 * (n.scale || 1))}px "Space Grotesk"`;
      
      // Draw text with transparency
      ctx.globalAlpha = alpha;
      ctx.fillText(n.text, V_WIDTH / 2, n.y);
      ctx.globalAlpha = 1;
      ctx.shadowBlur = 0;
    });

    ctx.restore();
  }

  function gameLoop() {
    if (!isPlaying) return;
    tick();
    render();
    loopId = requestAnimationFrame(gameLoop);
  }

  function terminateGame() {
    finalGameScore = score;
    isPlaying = false;
    cancelAnimationFrame(loopId);
    changeState(AppState.GAMEOVER);
  }

  loopId = requestAnimationFrame(gameLoop);

  return {
    pause() {
      isPlaying = false;
      cancelAnimationFrame(loopId);
    },
    resume() {
      if (!isPlaying) {
        isPlaying = true;
        loopId = requestAnimationFrame(gameLoop);
      }
    },
    restartLevel() {
      // Re-initialize ball state and restore strokes
      ball.x = V_WIDTH / 2;
      ball.y = V_HEIGHT - 120;
      ball.vx = 0;
      ball.vy = 0;
      ball.isAiming = false;
      ball.isSinking = false;
      ball.sinkTimer = 0;
      
      strokes = maxStrokes;
      hudStrokes.innerText = strokes.toString();
      
      generateLevel();
      
      if (!isPlaying) {
        isPlaying = true;
        loopId = requestAnimationFrame(gameLoop);
      }
    },
    destroy() {
      isPlaying = false;
      cancelAnimationFrame(loopId);

      // Clean event bindings
      canvas.removeEventListener('touchstart', onTouchStart);
      canvas.removeEventListener('touchmove', onTouchMove);
      canvas.removeEventListener('touchend', onTouchEnd);
      canvas.removeEventListener('mousedown', onMouseDown);
      canvas.removeEventListener('mousemove', onMouseMove);
      canvas.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('resize', handleResize);
    }
  };
}
