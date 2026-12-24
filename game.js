/**
 * DYNOMITE! Deluxe — Unified 800x600 PopCap Hex-Grid Engine
 * Playfield aligned pixel-perfectly between the bamboo totem pillars (x: 206..594).
 */
(function () {
  const CANVAS_W = 800;
  const CANVAS_H = 600;

  // Exact playfield bounds between the two bamboo/stone totem pillars in playfield_bg.jpg
  const PLAY_LEFT = 206;
  const PLAY_RIGHT = 594;
  const PLAY_W = PLAY_RIGHT - PLAY_LEFT; // 388px

  // Classic PopCap Dynomite 8/7 staggered hex grid!
  const COLS_EVEN = 8;
  const COLS_ODD = 7;
  const EGG_R = 23.8;
  const DIAM = EGG_R * 2;               // 47.6px -> 8 * 47.6 = 380.8px inside 388px!
  const ROW_H = EGG_R * Math.sqrt(3);   // ~41.2px
  const ORIGIN_X = PLAY_LEFT + (PLAY_W - COLS_EVEN * DIAM) / 2 + EGG_R;

  const WALL_LEFT = PLAY_LEFT + EGG_R + 1;
  const WALL_RIGHT = PLAY_RIGHT - EGG_R - 1;
  const DANGER_Y = 476;
  const SHOOTER_X = (PLAY_LEFT + PLAY_RIGHT) / 2; // 400
  const SHOOTER_Y = 528;

  const SHOT_SPEED = 780;
  const MIN_ANGLE = -Math.PI + 0.22;
  const MAX_ANGLE = -0.22;

  const stageEl = document.getElementById('popcap-stage');
  const canvas = document.getElementById('game-canvas');
  const audio = new DinoAudio();
  const renderer = new DinoRenderer(canvas, EGG_R, {
    left: PLAY_LEFT,
    right: PLAY_RIGHT,
    top: 0,
    bottom: 510
  });

  // Responsive uniform scaling (fills viewport cleanly on both Desktop and Mobile Portrait!)
  function fitStage() {
    const isMobilePortrait = window.innerWidth <= 700 && window.innerHeight > window.innerWidth * 1.1;
    document.body.classList.toggle('mobile-portrait', isMobilePortrait);

    const vp = stageEl.parentElement;
    const availW = (vp ? vp.clientWidth : window.innerWidth) - 4;
    const availH = (vp ? vp.clientHeight : window.innerHeight - 76) - 4;
    const stageW = isMobilePortrait ? 484 : CANVAS_W;
    const stageH = CANVAS_H;

    const scale = Math.min(availW / stageW, availH / stageH, 1.35);
    stageEl.style.transform = `scale(${Math.max(0.32, scale).toFixed(4)})`;
  }
  window.addEventListener('resize', fitStage);
  window.addEventListener('orientationchange', () => setTimeout(fitStage, 120));
  fitStage();

  // Minimalist HUD elements
  const elScore = document.getElementById('score-val');
  const elHighScore = document.getElementById('highscore-val');
  const elLevel = document.getElementById('level-val');
  const elGoalPill = document.getElementById('goal-pill');
  const elComboPill = document.getElementById('combo-pill');
  const elStompBar = document.getElementById('stomp-bar');
  const elModeCaption = document.getElementById('mode-caption');

  const titleOverlay = document.getElementById('title-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const endOverlay = document.getElementById('end-overlay');
  const elEndBadge = document.getElementById('end-badge');
  const elEndTitle = document.getElementById('end-title');
  const elEndDesc = document.getElementById('end-desc');
  const elEndScore = document.getElementById('end-score');
  const elEndCombo = document.getElementById('end-combo');
  const elEndMemeImg = document.getElementById('end-meme-img');

  const btnPlay = document.getElementById('btn-play');
  const btnRestart = document.getElementById('btn-restart');
  const btnMenu = document.getElementById('btn-menu');
  const btnSwap = document.getElementById('btn-swap');
  const btnAim = document.getElementById('btn-aim');
  const btnSound = document.getElementById('btn-sound');
  const btnPause = document.getElementById('btn-pause');
  const btnResume = document.getElementById('btn-resume');
  const btnPauseRestart = document.getElementById('btn-pause-restart');
  const btnHome = document.getElementById('btn-home');
  const btnMusicToggle = document.getElementById('btn-music-toggle');
  const btnSfxToggle = document.getElementById('btn-sfx-toggle');
  const modeBtns = document.querySelectorAll('.seg-btn');

  const MODE_CAPTIONS = {
    endless: 'Bắn vô tận, càng lên cao càng nhiều họa tiết.',
    stomped: 'Dọn sạch bàn trước khi chân vịt khổng lồ đạp xuống.',
    fossil: 'Làm rớt toàn bộ mảnh hóa thạch cổ đại để qua màn.'
  };

  let highScore = Number(localStorage.getItem('dynomite_highscore') || 0);
  elHighScore.textContent = highScore.toLocaleString();

  const state = {
    mode: 'endless',
    phase: 'title',
    score: 0,
    level: 1,
    combo: 0,
    maxCombo: 1,
    aimAngle: -Math.PI / 2,
    aimGuide: true,
    grid: [],
    rowParity: 0,
    ceilingY: 10,
    stompTimer: 0,
    stompInterval: 11,
    currentEgg: null,
    nextEgg: null,
    projectile: null,
    fallingEggs: [],
    particles: [],
    floatingTexts: [],
    flyer: { active: false, x: PLAY_LEFT - 40, y: 240, vx: 82, cooldown: 10 },
    recoil: 0,
    stompFootAnim: 0,
    shakeTime: 0,
    shakeMag: 0,
    celebrateTimer: 0,
    angryTimer: 0,
    missStreak: 0,
    trollTimer: 0,
    trollProgress: 0,
    trollText: '',
    trollKind: 'teeth',
    time: 0,
    fossilsTotal: 0
  };

  // --- HEX GRID HELPERS ---
  function isOddRow(row) {
    return ((row + state.rowParity) & 1) === 1;
  }

  function rowCols(row) {
    return isOddRow(row) ? COLS_ODD : COLS_EVEN;
  }

  function cellToWorld(row, col) {
    const odd = isOddRow(row);
    const x = ORIGIN_X + col * DIAM + (odd ? EGG_R : 0);
    const y = state.ceilingY + EGG_R + row * ROW_H;
    return { x, y };
  }

  function getNeighbors(row, col) {
    const odd = isOddRow(row);
    const deltas = odd
      ? [[-1, 0], [-1, 1], [0, -1], [0, 1], [1, 0], [1, 1]]
      : [[-1, -1], [-1, 0], [0, -1], [0, 1], [1, -1], [1, 0]];
    const res = [];
    for (const [dr, dc] of deltas) {
      const nr = row + dr;
      const nc = col + dc;
      if (nr >= 0 && nr < state.grid.length && nc >= 0 && nc < rowCols(nr)) {
        res.push({ row: nr, col: nc });
      }
    }
    return res;
  }

  function ensureRow(row) {
    while (state.grid.length <= row) {
      state.grid.push(new Array(rowCols(state.grid.length)).fill(null));
    }
  }

  function getActiveColors() {
    const set = new Set();
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const egg = state.grid[r][c];
        if (egg && !egg.special) set.add(egg.color);
      }
    }
    if (set.size === 0) {
      const maxC = Math.min(4 + Math.floor(state.level / 2), EGG_PALETTE.length);
      for (let i = 0; i < maxC; i++) set.add(i);
    }
    return Array.from(set);
  }

  function countEggsOnBoard() {
    let count = 0;
    let fossils = 0;
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const e = state.grid[r][c];
        if (e) {
          count++;
          if (e.special === 'fossil') fossils++;
        }
      }
    }
    return { count, fossils };
  }

  function makeRandomEgg(allowSpecial = true) {
    const colors = getActiveColors();
    if (allowSpecial) {
      const roll = Math.random();
      if (roll < 0.045) return { color: -1, special: 'bomb' };
      if (roll < 0.085) return { color: -1, special: 'wild' };
    }
    const color = colors[Math.floor(Math.random() * colors.length)];
    return { color, special: null };
  }

  // --- GAME SETUP ---
  function startNewGame(mode = state.mode, level = 1, keepScore = false) {
    state.mode = mode;
    state.level = level;
    if (!keepScore) {
      state.score = 0;
      state.maxCombo = 1;
    }
    state.combo = 0;
    state.phase = 'playing';
    state.grid = [];
    state.rowParity = 0;
    state.ceilingY = mode === 'stomped' ? 46 : 10;
    state.projectile = null;
    state.fallingEggs = [];
    state.particles = [];
    state.floatingTexts = [];
    state.recoil = 0;
    state.celebrateTimer = 0;
    state.missStreak = 0;
    state.trollTimer = 0;
    state.trollProgress = 0;
    state.flyer = { active: false, x: PLAY_LEFT - 40, y: 260, vx: 82, cooldown: 9 + Math.random() * 6 };

    const numColors = Math.min(4 + Math.floor((level - 1) / 2), EGG_PALETTE.length);
    const initRows = mode === 'endless' ? 5 : mode === 'stomped' ? Math.min(5 + Math.floor(level / 2), 6) : 5;

    if (mode === 'endless') {
      state.stompInterval = Math.max(6.5, 13 - level * 0.8);
    } else if (mode === 'stomped') {
      state.stompInterval = Math.max(5.5, 11 - level * 0.7);
    } else {
      state.stompInterval = Math.max(8, 14 - level * 0.7);
    }
    state.stompTimer = 0;

    for (let r = 0; r < initRows; r++) {
      ensureRow(r);
      const cols = rowCols(r);
      for (let c = 0; c < cols; c++) {
        if (mode !== 'endless' && r === initRows - 1 && Math.random() < 0.25) {
          state.grid[r][c] = null;
          continue;
        }
        let colIdx = Math.floor(Math.random() * numColors);
        if (c > 0 && state.grid[r][c - 1] && Math.random() < 0.35) {
          colIdx = state.grid[r][c - 1].color;
        }
        state.grid[r][c] = { color: colIdx, special: null };
      }
    }

    state.fossilsTotal = 0;
    if (mode === 'fossil') {
      const targetFossils = Math.min(3 + level, 6);
      let placed = 0;
      let tries = 0;
      while (placed < targetFossils && tries < 80) {
        tries++;
        const r = Math.floor(Math.random() * Math.min(4, initRows - 1));
        const c = Math.floor(Math.random() * rowCols(r));
        if (state.grid[r][c] && state.grid[r][c].special !== 'fossil') {
          state.grid[r][c] = { color: -1, special: 'fossil' };
          placed++;
        }
      }
      state.fossilsTotal = placed;
    }

    state.currentEgg = makeRandomEgg(false);
    state.nextEgg = makeRandomEgg(false);

    titleOverlay.classList.remove('visible');
    pauseOverlay.classList.remove('visible');
    endOverlay.classList.remove('visible');

    updateHUD();
    audio.ensureContext();
    audio.startMusic();
  }

  function updateHUD() {
    elScore.textContent = state.score.toLocaleString();
    if (state.score > highScore) {
      highScore = state.score;
      localStorage.setItem('dynomite_highscore', String(highScore));
    }
    elHighScore.textContent = highScore.toLocaleString();
    elLevel.textContent = state.level;

    if (state.combo > 1) {
      elComboPill.textContent = `x${state.combo}`;
      elComboPill.classList.remove('hidden');
    } else {
      elComboPill.classList.add('hidden');
    }

    if (state.mode === 'endless') {
      elGoalPill.textContent = 'ENDLESS';
    } else if (state.mode === 'stomped') {
      const { count } = countEggsOnBoard();
      elGoalPill.textContent = `${count} TRỨNG`;
    } else {
      const { fossils } = countEggsOnBoard();
      elGoalPill.textContent = `HÓA THẠCH ${state.fossilsTotal - fossils}/${state.fossilsTotal}`;
    }
  }

  // --- AIMING & SHOOTING ---
  function updateAimFromClient(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const mx = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const my = ((clientY - rect.top) / rect.height) * CANVAS_H;

    let ang = Math.atan2(my - SHOOTER_Y, mx - SHOOTER_X);
    if (ang > 0) {
      ang = mx < SHOOTER_X ? MIN_ANGLE : MAX_ANGLE;
    }
    state.aimAngle = Math.max(MIN_ANGLE, Math.min(MAX_ANGLE, ang));
  }

  function fireEgg() {
    if (state.phase !== 'playing' || state.projectile || !state.currentEgg) return;
    audio.ensureContext();
    state.projectile = {
      x: SHOOTER_X,
      y: SHOOTER_Y,
      vx: Math.cos(state.aimAngle) * SHOT_SPEED,
      vy: Math.sin(state.aimAngle) * SHOT_SPEED,
      egg: state.currentEgg
    };
    state.currentEgg = state.nextEgg;
    state.nextEgg = makeRandomEgg(true);
    state.recoil = 1.0;
    state.angryTimer = 0.32;
    audio.playShoot();
  }

  function swapEggs() {
    if (state.phase !== 'playing' || !state.currentEgg || !state.nextEgg) return;
    const tmp = state.currentEgg;
    state.currentEgg = state.nextEgg;
    state.nextEgg = tmp;
    audio.playBounce();
  }

  function computeAimDots() {
    const dots = [];
    let x = SHOOTER_X;
    let y = SHOOTER_Y;
    let dx = Math.cos(state.aimAngle) * 14;
    let dy = Math.sin(state.aimAngle) * 14;
    let bounces = 0;

    for (let i = 0; i < 32; i++) {
      x += dx;
      y += dy;
      if (x < WALL_LEFT) {
        x = WALL_LEFT + (WALL_LEFT - x);
        dx = -dx;
        bounces++;
      } else if (x > WALL_RIGHT) {
        x = WALL_RIGHT - (x - WALL_RIGHT);
        dx = -dx;
        bounces++;
      }
      if (bounces > 1 || y <= state.ceilingY + EGG_R) break;
      if (hitsGridEgg(x, y, EGG_R * 1.72)) {
        dots.push({ x, y });
        break;
      }
      if (i >= 2) dots.push({ x, y });
    }
    return dots;
  }

  function hitsGridEgg(px, py, thresholdDist) {
    const threshSq = thresholdDist * thresholdDist;
    for (let r = 0; r < state.grid.length; r++) {
      const rowArr = state.grid[r];
      for (let c = 0; c < rowArr.length; c++) {
        if (!rowArr[c]) continue;
        const pos = cellToWorld(r, c);
        const dx = px - pos.x;
        const dy = py - pos.y;
        if (dx * dx + dy * dy <= threshSq) return true;
      }
    }
    return false;
  }

  // --- SNAP, MATCH-3+ BFS, AVALANCHE BFS ---
  function snapProjectile(proj) {
    const approxRow = Math.max(0, Math.round((proj.y - (state.ceilingY + EGG_R)) / ROW_H));
    let best = null;
    let bestDistSq = Infinity;

    for (let r = Math.max(0, approxRow - 2); r <= approxRow + 2; r++) {
      ensureRow(r);
      const cols = rowCols(r);
      for (let c = 0; c < cols; c++) {
        if (state.grid[r][c]) continue;
        const pos = cellToWorld(r, c);
        const dx = proj.x - pos.x;
        const dy = proj.y - pos.y;
        const dSq = dx * dx + dy * dy;
        if (dSq < bestDistSq) {
          bestDistSq = dSq;
          best = { row: r, col: c };
        }
      }
    }
    if (!best) return;
    state.grid[best.row][best.col] = proj.egg;
    resolvePlacement(best.row, best.col);
  }

  function resolvePlacement(startRow, startCol) {
    const placed = state.grid[startRow][startCol];
    const centerPos = cellToWorld(startRow, startCol);
    let poppedCells = [];

    if (placed.special === 'bomb') {
      poppedCells = getHexRadiusCells(startRow, startCol, 2);
      audio.playBomb();
      triggerShake(0.3, 8);
      spawnRing(centerPos.x, centerPos.y, '#ff922b', 62);
      spawnRing(centerPos.x, centerPos.y, '#fff3bf', 40);
    } else if (placed.special === 'wild') {
      const neighborColors = new Set();
      for (const n of getNeighbors(startRow, startCol)) {
        const ne = state.grid[n.row][n.col];
        if (ne && !ne.special) neighborColors.add(ne.color);
      }
      const matchedSet = new Set([`${startRow},${startCol}`]);
      for (const colId of neighborColors) {
        const cluster = findColorCluster(startRow, startCol, colId);
        if (cluster.length >= 2) {
          for (const cell of cluster) matchedSet.add(`${cell.row},${cell.col}`);
        }
      }
      if (matchedSet.size >= 3) {
        poppedCells = Array.from(matchedSet).map(k => {
          const [r, c] = k.split(',').map(Number);
          return { row: r, col: c };
        });
      }
    } else {
      const cluster = findColorCluster(startRow, startCol, placed.color);
      if (cluster.length >= 3) poppedCells = cluster;
    }

    if (poppedCells.length > 0) {
      state.missStreak = 0;
      state.trollTimer = 0;
      state.combo++;
      if (state.combo > state.maxCombo) state.maxCombo = state.combo;

      let fossilPopped = 0;
      for (const cell of poppedCells) {
        const egg = state.grid[cell.row][cell.col];
        if (!egg) continue;
        if (egg.special === 'fossil') fossilPopped++;
        const pos = cellToWorld(cell.row, cell.col);
        spawnEggBurst(pos.x, pos.y, egg);
        state.grid[cell.row][cell.col] = null;
      }

      if (placed.special !== 'bomb') audio.playPop(state.combo, poppedCells.length);

      const matchPts = poppedCells.length * 40 * state.combo + fossilPopped * 200;
      state.score += matchPts;
      spawnFloatingText(
        centerPos.x,
        centerPos.y - 10,
        state.combo > 1 ? `+${matchPts} COMBO x${state.combo}!` : `+${matchPts}`,
        state.combo > 1 ? '#ff922b' : '#ffe066',
        state.combo > 1 ? 24 : 20
      );

      const dropped = detachFloatingEggs();
      if (dropped.length > 0) {
        const dropPts = dropped.length * 80 * state.combo;
        state.score += dropPts;
        audio.playDrop(dropped.length);
        state.celebrateTimer = 1.4;
        spawnFloatingText(SHOOTER_X, centerPos.y + 32, `AVALANCHE! +${dropPts}`, '#8ce99a', 25);
        triggerMeme('hype');
      } else if (poppedCells.length >= 5 || state.combo >= 2) {
        state.celebrateTimer = 1.0;
        triggerMeme('hype');
      }

      if (state.mode === 'endless') {
        const targetLevel = 1 + Math.floor(state.score / 1800);
        if (targetLevel > state.level) {
          state.level = targetLevel;
          state.stompInterval = Math.max(6.0, 13 - state.level * 0.8);
          spawnFloatingText(SHOOTER_X, 180, `LEVEL ${state.level}!`, '#ffd43b', 30);
          audio.playMamaBonus();
        }
      }
    } else {
      state.combo = 0;
      state.missStreak++;
      audio.playSnap();
      if (state.missStreak >= 2) {
        triggerMeme('miss');
      }
    }

    while (state.grid.length > 0 && state.grid[state.grid.length - 1].every(e => !e)) {
      state.grid.pop();
    }

    const activeColors = getActiveColors();
    if (state.currentEgg && !state.currentEgg.special && !activeColors.includes(state.currentEgg.color)) {
      state.currentEgg.color = activeColors[Math.floor(Math.random() * activeColors.length)];
    }
    if (state.nextEgg && !state.nextEgg.special && !activeColors.includes(state.nextEgg.color)) {
      state.nextEgg.color = activeColors[Math.floor(Math.random() * activeColors.length)];
    }

    updateHUD();
    checkWinOrLoss();
  }

  function findColorCluster(startRow, startCol, targetColor) {
    const visited = new Set([`${startRow},${startCol}`]);
    const queue = [{ row: startRow, col: startCol }];
    const result = [];
    while (queue.length > 0) {
      const curr = queue.shift();
      result.push(curr);
      for (const n of getNeighbors(curr.row, curr.col)) {
        const key = `${n.row},${n.col}`;
        if (visited.has(key)) continue;
        const egg = state.grid[n.row][n.col];
        if (!egg) continue;
        if (egg.color === targetColor || egg.special === 'wild') {
          visited.add(key);
          queue.push(n);
        }
      }
    }
    return result;
  }

  function getHexRadiusCells(startRow, startCol, maxSteps) {
    const visited = new Set([`${startRow},${startCol}`]);
    const queue = [{ row: startRow, col: startCol, dist: 0 }];
    const result = [];
    while (queue.length > 0) {
      const curr = queue.shift();
      if (state.grid[curr.row]?.[curr.col]) result.push({ row: curr.row, col: curr.col });
      if (curr.dist >= maxSteps) continue;
      for (const n of getNeighbors(curr.row, curr.col)) {
        const key = `${n.row},${n.col}`;
        if (!visited.has(key)) {
          visited.add(key);
          queue.push({ row: n.row, col: n.col, dist: curr.dist + 1 });
        }
      }
    }
    return result;
  }

  function detachFloatingEggs() {
    const anchored = new Set();
    const queue = [];
    if (state.grid.length > 0) {
      for (let c = 0; c < state.grid[0].length; c++) {
        if (state.grid[0][c]) {
          anchored.add(`0,${c}`);
          queue.push({ row: 0, col: c });
        }
      }
    }
    while (queue.length > 0) {
      const curr = queue.shift();
      for (const n of getNeighbors(curr.row, curr.col)) {
        const key = `${n.row},${n.col}`;
        if (!anchored.has(key) && state.grid[n.row][n.col]) {
          anchored.add(key);
          queue.push(n);
        }
      }
    }
    const dropped = [];
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const egg = state.grid[r][c];
        if (egg && !anchored.has(`${r},${c}`)) {
          const pos = cellToWorld(r, c);
          state.fallingEggs.push({
            x: pos.x,
            y: pos.y,
            vx: (Math.random() - 0.5) * 140,
            vy: -120 - Math.random() * 75,
            egg
          });
          dropped.push(egg);
          state.grid[r][c] = null;
        }
      }
    }
    return dropped;
  }

  function triggerMeme(category) {
    const pools = {
      miss: [
        { kind: 'teeth',    text: 'Hụt rồi kìa :))' },
        { kind: 'confused', text: 'Ủa bắn đi đâu zậy?' },
        { kind: 'smug',     text: 'Gà quá bro!' },
        { kind: 'shy',      text: 'Hơi hụt xíu 👉👈' },
        { kind: 'teeth',    text: 'Cười ẻ :))' }
      ],
      hype: [
        { kind: 'chad', text: 'Đỉnh nóc kịch trần!' },
        { kind: 'swag', text: 'Out trình luôn!' },
        { kind: 'smug', text: 'Dễ ợt :))' }
      ],
      danger: [
        { kind: 'cry',  text: 'Cứu tuiii!!' },
        { kind: 'cry',  text: 'Sắp bị đè rồi!!' }
      ],
      gameover: [
        { kind: 'teeth', text: 'Thua rồi nha :))' },
        { kind: 'cry',   text: 'Toang rồi ông giáo!' },
        { kind: 'smug',  text: 'Gà quá bro :))' }
      ]
    };
    const list = pools[category] || pools.miss;
    const pick = list[Math.floor(Math.random() * list.length)];
    state.trollKind = pick.kind;
    state.trollText = pick.text;
    state.trollTimer = category === 'gameover' ? 999 : 2.3;
  }

  function triggerCeilingPressure() {
    audio.playStomp();
    triggerShake(0.24, 6);
    state.stompFootAnim = 1.0;

    if (state.mode === 'endless') {
      state.rowParity = 1 - state.rowParity;
      const newCols = rowCols(0);
      const numColors = Math.min(4 + Math.floor((state.level - 1) / 2), EGG_PALETTE.length);
      const newRow = new Array(newCols).fill(null).map(() => ({
        color: Math.floor(Math.random() * numColors),
        special: null
      }));
      state.grid.unshift(newRow);
    } else {
      state.ceilingY += ROW_H;
    }
    if (getLowestEggY() > DANGER_Y - 110) {
      triggerMeme('danger');
    }
    checkWinOrLoss();
  }

  function checkWinOrLoss() {
    if (state.phase !== 'playing') return;
    const { count, fossils } = countEggsOnBoard();

    if (state.mode === 'stomped' && count === 0) {
      state.phase = 'stageclear';
      state.score += 1000 * state.level;
      audio.playVictory();
      updateHUD();
      spawnFloatingText(SHOOTER_X, 240, `STAGE ${state.level} CLEAR!`, '#8ce99a', 30);
      setTimeout(() => {
        if (state.phase === 'stageclear') startNewGame('stomped', state.level + 1, true);
      }, 1300);
      return;
    }

    if (state.mode === 'fossil' && fossils === 0) {
      state.phase = 'stageclear';
      state.score += 1200 * state.level;
      audio.playVictory();
      updateHUD();
      spawnFloatingText(SHOOTER_X, 240, `FOSSILS FREED!`, '#ffd43b', 28);
      setTimeout(() => {
        if (state.phase === 'stageclear') startNewGame('fossil', state.level + 1, true);
      }, 1300);
      return;
    }

    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        if (!state.grid[r][c]) continue;
        const pos = cellToWorld(r, c);
        if (pos.y + EGG_R >= DANGER_Y) {
          endGame();
          return;
        }
      }
    }
  }

  const MEME_SRC = {
    teeth: 'assets/troll_duck.png',
    chad: 'assets/troll_chad.png',
    confused: 'assets/troll_confused.png',
    smug: 'assets/troll_smug.png',
    shy: 'assets/troll_shy.png',
    cry: 'assets/troll_cry.png',
    swag: 'assets/troll_swag.png'
  };

  const GAMEOVER_TITLES = [
    'Bị đè bẹp dí!',
    'Bể trứng rồi!',
    'Nổ trứng luôn!',
    'Trứng ốp la!',
    'Toang cái ổ rồi!',
    'Dập trứng rồi bro!',
    'Banh chành ổ trứng!',
    'Vỡ mộng trứng vịt!'
  ];

  function endGame() {
    state.phase = 'gameover';
    triggerMeme('gameover');
    audio.stopMusic();
    audio.playGameOver();
    updateHUD();
    elEndBadge.textContent = 'GAME OVER';
    elEndTitle.textContent = GAMEOVER_TITLES[Math.floor(Math.random() * GAMEOVER_TITLES.length)];
    elEndDesc.textContent = state.trollText || 'Thua rồi nha :))';
    if (elEndMemeImg) {
      elEndMemeImg.src = MEME_SRC[state.trollKind] || MEME_SRC.teeth;
    }
    elEndScore.textContent = state.score.toLocaleString();
    elEndCombo.textContent = `x${state.maxCombo}`;
    endOverlay.classList.add('visible');
  }

  // --- VFX ---
  function triggerShake(duration, mag) {
    state.shakeTime = Math.max(state.shakeTime, duration);
    state.shakeMag = Math.max(state.shakeMag, mag);
  }

  function spawnRing(x, y, color, radius) {
    state.particles.push({ type: 'ring', x, y, color, radius, life: 0.28, maxLife: 0.28 });
  }

  function spawnEggBurst(x, y, egg) {
    const pal = egg.color >= 0 ? EGG_PALETTE[egg.color] : { base: '#ffd43b', light: '#fff9db', dark: '#5c3c00' };
    spawnRing(x, y, pal.light, EGG_R * 1.1);
    for (let i = 0; i < 7; i++) {
      const ang = (Math.PI * 2 * i) / 7 + Math.random() * 0.4;
      const spd = 90 + Math.random() * 140;
      state.particles.push({
        type: 'shard',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 14,
        size: 4.5 + Math.random() * 3.5,
        color: i % 2 === 0 ? pal.base : pal.light,
        dark: pal.dark,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65
      });
    }
    for (let i = 0; i < 5; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 40 + Math.random() * 80;
      state.particles.push({
        type: 'spark',
        x, y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 2.5 + Math.random() * 2,
        color: '#fff9db',
        life: 0.3 + Math.random() * 0.2,
        maxLife: 0.5
      });
    }
  }

  function spawnBabyDino(x, y, color) {
    state.particles.push({
      type: 'baby',
      x, y,
      vx: (Math.random() - 0.5) * 70,
      vy: -130 - Math.random() * 50,
      rot: 0,
      color: color || '#69db7c',
      life: 1.0,
      maxLife: 1.0
    });
  }

  function spawnFloatingText(x, y, text, color, size = 22) {
    state.floatingTexts.push({
      x: Math.max(PLAY_LEFT + 75, Math.min(PLAY_RIGHT - 75, x)),
      y,
      text,
      color,
      size,
      life: 1.05,
      maxLife: 1.05
    });
  }

  // --- MAIN LOOP ---
  let lastTs = performance.now();

  function update(dt) {
    state.time += dt;
    if (state.recoil > 0) state.recoil = Math.max(0, state.recoil - dt * 6);
    if (state.stompFootAnim > 0) state.stompFootAnim = Math.max(0, state.stompFootAnim - dt * 1.4);
    if (state.shakeTime > 0) state.shakeTime = Math.max(0, state.shakeTime - dt);
    if (state.celebrateTimer > 0) state.celebrateTimer = Math.max(0, state.celebrateTimer - dt);
    if (state.angryTimer > 0) state.angryTimer = Math.max(0, state.angryTimer - dt);
    if (state.trollTimer > 0 && state.phase !== 'gameover') {
      state.trollTimer = Math.max(0, state.trollTimer - dt);
    }
    const trollTarget = state.trollTimer > 0 ? 1 : 0;
    state.trollProgress += (trollTarget - state.trollProgress) * Math.min(1, dt * 10);

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) { state.particles.splice(i, 1); continue; }
      if (p.type === 'shard') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.rot += p.vrot * dt;
      } else if (p.type === 'baby') {
        p.x += p.vx * dt; p.y += p.vy * dt; p.rot = Math.sin(state.time * 12) * 0.2;
      } else if (p.type === 'spark') {
        p.x += p.vx * dt; p.y += p.vy * dt;
      }
    }

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.life -= dt;
      ft.y -= 42 * dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    for (let i = state.fallingEggs.length - 1; i >= 0; i--) {
      const f = state.fallingEggs[i];
      f.x += f.vx * dt; f.y += f.vy * dt; f.vy += 760 * dt;
      if (f.y >= DANGER_Y + 30) {
        const pal = f.egg.color >= 0 ? EGG_PALETTE[f.egg.color] : { light: '#ffd43b' };
        spawnEggBurst(f.x, f.y, f.egg);
        spawnBabyDino(f.x, f.y - 8, pal.light);
        state.fallingEggs.splice(i, 1);
      }
    }

    if (state.phase !== 'playing') return;

    // Ceiling stomp timer
    state.stompTimer += dt;
    elStompBar.style.width = `${Math.min(100, (state.stompTimer / state.stompInterval) * 100)}%`;
    if (state.stompTimer >= state.stompInterval) {
      state.stompTimer = 0;
      triggerCeilingPressure();
    }

    // Pterodactyl bonus flyer across the central valley sky!
    if (!state.flyer.active) {
      state.flyer.cooldown -= dt;
      if (state.flyer.cooldown <= 0) {
        const fromLeft = Math.random() < 0.5;
        state.flyer.active = true;
        state.flyer.x = fromLeft ? PLAY_LEFT - 30 : PLAY_RIGHT + 30;
        state.flyer.y = DANGER_Y - 120 - Math.random() * 75;
        state.flyer.vx = fromLeft ? 84 : -84;
      }
    } else {
      state.flyer.x += state.flyer.vx * dt;
      if (state.flyer.x < PLAY_LEFT - 50 || state.flyer.x > PLAY_RIGHT + 50) {
        state.flyer.active = false;
        state.flyer.cooldown = 12 + Math.random() * 8;
      }
    }

    // Sub-stepped flying projectile
    if (state.projectile) {
      const proj = state.projectile;
      const steps = 6;
      const subDt = dt / steps;
      for (let s = 0; s < steps; s++) {
        proj.x += proj.vx * subDt;
        proj.y += proj.vy * subDt;

        if (proj.x < WALL_LEFT) {
          proj.x = WALL_LEFT + (WALL_LEFT - proj.x);
          proj.vx = -proj.vx;
          audio.playBounce();
        } else if (proj.x > WALL_RIGHT) {
          proj.x = WALL_RIGHT - (proj.x - WALL_RIGHT);
          proj.vx = -proj.vx;
          audio.playBounce();
        }

        // Pterodactyl bonus hit!
        if (state.flyer.active) {
          const mdx = proj.x - state.flyer.x;
          const mdy = proj.y - state.flyer.y;
          if (mdx * mdx + mdy * mdy < 34 * 34) {
            state.flyer.active = false;
            state.flyer.cooldown = 15 + Math.random() * 8;
            state.score += 500;
            state.celebrateTimer = 1.2;
            audio.playMamaBonus();
            spawnRing(proj.x, proj.y, '#ffd43b', 48);
            spawnFloatingText(proj.x, proj.y - 16, 'BONUS +500!', '#ffe066', 24);
            updateHUD();
          }
        }

        if (proj.y <= state.ceilingY + EGG_R || hitsGridEgg(proj.x, proj.y, EGG_R * 1.72)) {
          state.projectile = null;
          snapProjectile(proj);
          break;
        }
      }
    }
  }

  function getLowestEggY() {
    let maxY = state.ceilingY;
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        if (state.grid[r][c]) {
          const pos = cellToWorld(r, c);
          if (pos.y + EGG_R > maxY) maxY = pos.y + EGG_R;
        }
      }
    }
    return maxY;
  }

  function render() {
    const ctx = renderer.ctx;
    ctx.save();

    if (state.shakeTime > 0) {
      ctx.translate(
        (Math.random() - 0.5) * state.shakeMag * 2,
        (Math.random() - 0.5) * state.shakeMag * 2
      );
    }

    const lowestY = getLowestEggY();
    const dangerRatio = Math.max(0, Math.min(1, (lowestY - 120) / (DANGER_Y - 120)));
    const inDanger = dangerRatio > 0.72;
    audio.setDanger(inDanger && state.phase === 'playing');

    // 1. Full 800x600 PopCap Prehistoric Jungle Playfield & Stone Frame
    renderer.drawSceneBackground(CANVAS_W, CANVAS_H, state.time, dangerRatio);

    // Clip central playfield contents cleanly behind the bamboo pillars
    ctx.save();
    ctx.beginPath();
    ctx.rect(PLAY_LEFT, 0, PLAY_W, CANVAS_H);
    ctx.clip();

    // 2. Pterodactyl bonus flyer in the sunny sky
    renderer.drawPterodactyl(state.flyer, state.time);

    // 3. Aiming guide
    if (state.phase === 'playing' && state.aimGuide && !state.projectile) {
      renderer.drawAimGuide(computeAimDots());
    }

    // 4. Danger vine line
    renderer.drawDangerVine(DANGER_Y, state.time, inDanger);

    // 5. Stone ceiling slab & Giant Mama Duck webbed foot!
    renderer.drawCeiling(state.ceilingY, state.mode, state.stompFootAnim);

    // 6. Grid Eggs
    const aboutToStomp = state.phase === 'playing' && state.stompTimer / state.stompInterval > 0.85;
    for (let r = 0; r < state.grid.length; r++) {
      for (let c = 0; c < state.grid[r].length; c++) {
        const egg = state.grid[r][c];
        if (!egg) continue;
        const pos = cellToWorld(r, c);
        const shakeX = aboutToStomp ? Math.sin(state.time * 48 + r + c) * 1.8 : 0;
        renderer.drawEgg(egg, pos.x, pos.y, state.time, 1.0, shakeX);
      }
    }

    // 7. Falling avalanche eggs
    for (const f of state.fallingEggs) {
      renderer.drawEgg(f.egg, f.x, f.y, state.time, 1.0);
    }

    // 8. Flying projectile
    if (state.projectile) {
      renderer.drawEgg(state.projectile.egg, state.projectile.x, state.projectile.y, state.time, 1.0);
    }

    ctx.restore(); // End playfield clip so slingshot & dinos sit freely on the wood deck

    // 9. Wooden Y-Slingshot & 2 reactive Meme White Ducks on the stone deck
    let dinoMood = 'idle';
    if (state.celebrateTimer > 0) dinoMood = 'celebrate';
    else if (inDanger) dinoMood = 'panic';
    else if (state.angryTimer > 0 || state.stompFootAnim > 0.3) dinoMood = 'angry';

    renderer.drawSlingshotAndDinos(
      SHOOTER_X,
      SHOOTER_Y,
      state.aimAngle,
      state.recoil,
      state.projectile ? null : state.currentEgg,
      state.nextEgg,
      dinoMood,
      state.time
    );

    // 10. Cheeky Meme Duck peeking from left pillar + Particles & Floating Texts
    renderer.drawTrollDuck(state.trollProgress, state.trollText, state.time, state.trollKind);
    renderer.drawParticles(state.particles);
    renderer.drawFloatingTexts(state.floatingTexts);

    ctx.restore();
  }

  function loop(ts) {
    const dt = Math.min(0.04, (ts - lastTs) / 1000);
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }

  // --- INPUT (Mouse: hover-aim + click-shoot | Touch: drag-to-aim + release-to-shoot | Tap nest to swap!) ---
  let isTouchAiming = false;

  function clientToCanvas(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((clientX - rect.left) / rect.width) * CANVAS_W,
      y: ((clientY - rect.top) / rect.height) * CANVAS_H
    };
  }

  function isPointOnNextNest(cx, cy) {
    const dx = cx - (SHOOTER_X - 72);
    const dy = cy - (SHOOTER_Y + 12);
    return dx * dx + dy * dy <= 34 * 34;
  }

  canvas.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch' && !isTouchAiming) return;
    updateAimFromClient(e.clientX, e.clientY);
  });

  canvas.addEventListener('pointerdown', (e) => {
    audio.ensureContext();
    if (e.button === 2) { swapEggs(); return; }
    const pt = clientToCanvas(e.clientX, e.clientY);
    if (isPointOnNextNest(pt.x, pt.y)) {
      swapEggs();
      return;
    }
    if (e.pointerType === 'touch') {
      isTouchAiming = true;
      canvas.setPointerCapture?.(e.pointerId);
      updateAimFromClient(e.clientX, e.clientY);
    } else {
      updateAimFromClient(e.clientX, e.clientY);
      fireEgg();
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerType === 'touch' && isTouchAiming) {
      isTouchAiming = false;
      audio.ensureContext();
      const pt = clientToCanvas(e.clientX, e.clientY);
      // Release above the slingshot floor to shoot; drag below to cancel!
      if (pt.y < SHOOTER_Y + 35) {
        updateAimFromClient(e.clientX, e.clientY);
        fireEgg();
      }
    }
  });

  canvas.addEventListener('pointercancel', () => { isTouchAiming = false; });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Space') { e.preventDefault(); swapEggs(); }
    else if (e.code === 'KeyP') togglePause();
  });

  modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      modeBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      state.mode = btn.dataset.mode;
      if (elModeCaption) elModeCaption.textContent = MODE_CAPTIONS[state.mode] || '';
    });
  });

  btnPlay.addEventListener('click', () => startNewGame(state.mode, 1, false));
  btnRestart.addEventListener('click', () => startNewGame(state.mode, 1, false));
  btnPauseRestart.addEventListener('click', () => startNewGame(state.mode, 1, false));

  function goHome() {
    state.phase = 'title';
    audio.stopMusic();
    pauseOverlay.classList.remove('visible');
    endOverlay.classList.remove('visible');
    titleOverlay.classList.add('visible');
  }
  btnMenu.addEventListener('click', goHome);
  btnHome.addEventListener('click', goHome);

  btnSwap.addEventListener('click', swapEggs);

  btnAim.addEventListener('click', () => {
    state.aimGuide = !state.aimGuide;
    btnAim.classList.toggle('active', state.aimGuide);
  });

  function syncAudioUI() {
    const anyOn = audio.musicEnabled || audio.sfxEnabled;
    btnSound.classList.toggle('active', anyOn);
    btnMusicToggle.classList.toggle('active', audio.musicEnabled);
    btnMusicToggle.textContent = audio.musicEnabled ? 'Nhạc nền: Bật' : 'Nhạc nền: Tắt';
    btnSfxToggle.classList.toggle('active', audio.sfxEnabled);
    btnSfxToggle.textContent = audio.sfxEnabled ? 'Hiệu ứng: Bật' : 'Hiệu ứng: Tắt';
  }

  btnSound.addEventListener('click', () => {
    const next = !(audio.musicEnabled || audio.sfxEnabled);
    audio.setMusic(next);
    audio.setSfx(next);
    syncAudioUI();
  });

  btnMusicToggle.addEventListener('click', () => {
    audio.setMusic(!audio.musicEnabled);
    syncAudioUI();
  });

  btnSfxToggle.addEventListener('click', () => {
    audio.setSfx(!audio.sfxEnabled);
    syncAudioUI();
  });

  function togglePause() {
    if (state.phase === 'playing') {
      state.phase = 'paused';
      audio.stopMusic();
      pauseOverlay.classList.add('visible');
    } else if (state.phase === 'paused') {
      state.phase = 'playing';
      audio.startMusic();
      pauseOverlay.classList.remove('visible');
    }
  }

  btnPause.addEventListener('click', togglePause);
  btnResume.addEventListener('click', togglePause);

  // Initial decorative board behind title screen
  startNewGame('endless', 1, false);
  state.phase = 'title';
  audio.stopMusic();
  titleOverlay.classList.add('visible');

  requestAnimationFrame(loop);
})();
