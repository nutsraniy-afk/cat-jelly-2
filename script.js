(() => {
  'use strict';

  // =========================================================================
  // 1. POLYOMINO SHAPE CATALOG, BREED NAMES & EXTERNAL LEVELS LOADER
  // =========================================================================
  const SHAPES = {
    // 1–3 cells
    K1: [[0, 0]],
    I2: [[0, 0], [1, 0]],
    I3: [[0, 0], [1, 0], [2, 0]],
    L3: [[0, 0], [0, 1], [1, 1]],
    // 4 cells (tetrominoes)
    I4: [[0, 0], [1, 0], [2, 0], [3, 0]],
    J4: [[1, 0], [1, 1], [1, 2], [0, 2]],
    L4: [[0, 0], [0, 1], [0, 2], [1, 2]],
    T4: [[0, 0], [1, 0], [2, 0], [1, 1]],
    Z4: [[0, 0], [1, 0], [1, 1], [2, 1]],
    S4: [[1, 0], [2, 0], [0, 1], [1, 1]],
    O4: [[0, 0], [1, 0], [0, 1], [1, 1]],
    // 5 cells (pentominoes for Tier 3–5 & Grandmaster Purr!)
    U5: [[0, 0], [2, 0], [0, 1], [1, 1], [2, 1]],
    T5: [[0, 0], [1, 0], [2, 0], [1, 1], [1, 2]],
    L5: [[0, 0], [0, 1], [0, 2], [0, 3], [1, 3]],
    J5: [[1, 0], [1, 1], [1, 2], [1, 3], [0, 3]],
    Z5: [[0, 0], [1, 0], [1, 1], [1, 2], [2, 2]],
    S5: [[1, 0], [2, 0], [1, 1], [0, 2], [1, 2]],
    X5: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]],
    P5: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]],
    Q5: [[0, 0], [1, 0], [0, 1], [1, 1], [1, 2]],
    V5: [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]],
    W5: [[0, 0], [0, 1], [1, 1], [1, 2], [2, 2]],
    F5: [[1, 0], [2, 0], [0, 1], [1, 1], [1, 2]],
    Y5: [[0, 0], [0, 1], [1, 1], [0, 2], [0, 3]],
    N5: [[1, 0], [1, 1], [0, 1], [0, 2], [0, 3]]
  };

  // Friendly aliases so editing levels.js by hand on GitHub is forgiving
  const SHAPE_ALIASES = {
    U: 'U5',
    PLUS: 'X5',
    '+': 'X5',
    X: 'X5',
    P: 'P5',
    V: 'V5',
    W: 'W5',
    F: 'F5',
    Y: 'Y5',
    N: 'N5',
    I: 'I4',
    T: 'T4',
    L: 'L4',
    J: 'J4',
    Z: 'Z4',
    S: 'S4',
    O: 'O4'
  };

  function resolveShapeKey(raw) {
    if (!raw) return null;
    const key = String(raw).trim();
    if (SHAPES[key]) return key;
    const upper = key.toUpperCase();
    if (SHAPES[upper]) return upper;
    if (SHAPE_ALIASES[upper]) return SHAPE_ALIASES[upper];
    return null;
  }

  const BREED_NAMES = {
    black: 'Long Black Cat',
    charcoal: 'Dark Charcoal Cat',
    tabby: 'Light Grey Tabby',
    calico: 'Calico Cat',
    kitten: 'Tiny Orange Kitten',
    mochi: 'Cream Mochi Cat',
    ginger: 'Marmalade Ginger Cat',
    tuxedo: 'Dapper Tuxedo Cat'
  };

  const OBSTACLE_LABELS = {
    bowl: 'kibble bowl',
    yarn: 'cozy yarn ball',
    plant: 'potted houseplant'
  };

  function getLevelsCatalog() {
    const src = Array.isArray(window.JELLY_CATS_LEVELS) ? window.JELLY_CATS_LEVELS : [];
    if (src.length > 0) return src;
    // Minimal fallback only if levels.js somehow failed to load
    return [
      {
        id: 1,
        name: 'Morning Nap',
        tier: 'Tier 1 — Cozy Nap',
        cols: 3,
        rows: 3,
        obstacles: [],
        fixedCats: [],
        cats: [
          { breed: 'calico', shape: 'O4', rot: 0 },
          { breed: 'charcoal', shape: 'J4', rot: 1 },
          { breed: 'kitten', shape: 'K1', rot: 0 }
        ]
      }
    ];
  }

  const LEVELS = getLevelsCatalog();

  // =========================================================================
  // 2. POLYOMINO GEOMETRY & FAST MRV EXACT-COVER BACKTRACKING SOLVER
  // =========================================================================
  function normalizeCells(cells) {
    let minX = Infinity;
    let minY = Infinity;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i][0] < minX) minX = cells[i][0];
      if (cells[i][1] < minY) minY = cells[i][1];
    }
    return cells.map(([x, y]) => [x - minX, y - minY]);
  }

  function rotateCellsCW(cells, times) {
    let cur = cells.map(([x, y]) => [x, y]);
    const steps = ((times % 4) + 4) % 4;
    for (let s = 0; s < steps; s++) {
      cur = cur.map(([x, y]) => [-y, x]);
    }
    return normalizeCells(cur);
  }

  function getCellBounds(cells) {
    let maxX = 0;
    let maxY = 0;
    for (let i = 0; i < cells.length; i++) {
      if (cells[i][0] > maxX) maxX = cells[i][0];
      if (cells[i][1] > maxY) maxY = cells[i][1];
    }
    return { w: maxX + 1, h: maxY + 1 };
  }

  function cellsSignature(cells) {
    return cells
      .slice()
      .sort((a, b) => (a[1] !== b[1] ? a[1] - b[1] : a[0] - b[0]))
      .map(([x, y]) => `${x},${y}`)
      .join(';');
  }

  // Fast Algorithm-X / MRV solver: branches on the empty cell with fewest valid coverings.
  // Solves even 6x6 Grandmaster pentomino puzzles in ~1-4 ms!
  function solveBoard(cols, rows, obstaclesList, piecesList, keepPlacedMovable) {
    const totalCells = cols * rows;
    const filled = new Uint8Array(totalCells);

    // 1. Mark blocked obstacles
    for (let i = 0; i < obstaclesList.length; i++) {
      const ox = obstaclesList[i].x;
      const oy = obstaclesList[i].y;
      if (ox < 0 || ox >= cols || oy < 0 || oy >= rows) return null;
      const ci = oy * cols + ox;
      if (filled[ci]) return null;
      filled[ci] = 1;
    }

    // 2. Mark fixed cats (and optionally already-placed movable cats)
    const toPlace = [];
    let neededCells = 0;

    for (let i = 0; i < piecesList.length; i++) {
      const p = piecesList[i];
      const locked = p.fixed || (keepPlacedMovable && p.placed);
      if (locked) {
        const cells = rotateCellsCW(p.baseCells, p.rotation);
        for (let k = 0; k < cells.length; k++) {
          const gx = p.gridX + cells[k][0];
          const gy = p.gridY + cells[k][1];
          if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) return null;
          const ci = gy * cols + gx;
          if (filled[ci]) return null;
          filled[ci] = 1;
        }
      } else {
        toPlace.push(i);
        neededCells += p.baseCells.length;
      }
    }

    let emptyCount = 0;
    for (let ci = 0; ci < totalCells; ci++) {
      if (!filled[ci]) emptyCount++;
    }
    if (emptyCount !== neededCells) return null;
    if (toPlace.length === 0) return {};

    // 3. Precompute all legal placements for each unplaced cat + cell -> placements index
    const mCount = toPlace.length;
    const piecePlacements = new Array(mCount);
    const cellToPlacements = Array.from({ length: totalCells }, () => []);

    for (let mi = 0; mi < mCount; mi++) {
      const pIdx = toPlace[mi];
      const p = piecesList[pIdx];
      const seen = new Set();
      const plist = [];

      for (let r = 0; r < 4; r++) {
        const cells = rotateCellsCW(p.baseCells, r);
        const sig = cellsSignature(cells);
        if (seen.has(sig)) continue;
        seen.add(sig);

        const { w, h } = getCellBounds(cells);
        for (let y = 0; y <= rows - h; y++) {
          for (let x = 0; x <= cols - w; x++) {
            let ok = true;
            const flat = new Int16Array(cells.length);
            for (let k = 0; k < cells.length; k++) {
              const ci = (y + cells[k][1]) * cols + (x + cells[k][0]);
              if (filled[ci]) {
                ok = false;
                break;
              }
              flat[k] = ci;
            }
            if (ok) {
              const plIdx = plist.length;
              plist.push({ gridX: x, gridY: y, rotation: r, cells, flat });
              for (let k = 0; k < flat.length; k++) {
                cellToPlacements[flat[k]].push(mi, plIdx);
              }
            }
          }
        }
      }
      if (plist.length === 0) return null;
      piecePlacements[mi] = plist;
    }

    const usedPiece = new Uint8Array(mCount);
    const chosen = new Array(mCount);

    function backtrack(placedSoFar) {
      if (placedSoFar === mCount) return true;

      // MRV: pick unfilled cell with minimum valid covering placements
      let bestCell = -1;
      let bestOpts = 1e9;

      for (let ci = 0; ci < totalCells; ci++) {
        if (filled[ci]) continue;
        const cList = cellToPlacements[ci];
        let opts = 0;
        for (let j = 0; j < cList.length; j += 2) {
          const mi = cList[j];
          if (usedPiece[mi]) continue;
          const flat = piecePlacements[mi][cList[j + 1]].flat;
          let ok = true;
          for (let k = 0; k < flat.length; k++) {
            if (filled[flat[k]]) {
              ok = false;
              break;
            }
          }
          if (ok) {
            opts++;
            if (opts >= bestOpts) break;
          }
        }
        if (opts === 0) return false;
        if (opts < bestOpts) {
          bestOpts = opts;
          bestCell = ci;
          if (opts === 1) break;
        }
      }

      if (bestCell === -1) return placedSoFar === mCount;

      const cList = cellToPlacements[bestCell];
      for (let j = 0; j < cList.length; j += 2) {
        const mi = cList[j];
        if (usedPiece[mi]) continue;
        const pl = piecePlacements[mi][cList[j + 1]];
        const flat = pl.flat;
        let ok = true;
        for (let k = 0; k < flat.length; k++) {
          if (filled[flat[k]]) {
            ok = false;
            break;
          }
        }
        if (!ok) continue;

        usedPiece[mi] = 1;
        for (let k = 0; k < flat.length; k++) filled[flat[k]] = 1;
        chosen[mi] = pl;

        if (backtrack(placedSoFar + 1)) return true;

        for (let k = 0; k < flat.length; k++) filled[flat[k]] = 0;
        usedPiece[mi] = 0;
      }

      return false;
    }

    if (!backtrack(0)) return null;

    const result = {};
    for (let mi = 0; mi < mCount; mi++) {
      const pl = chosen[mi];
      result[toPlace[mi]] = {
        gridX: pl.gridX,
        gridY: pl.gridY,
        rotation: pl.rotation,
        cells: pl.cells
      };
    }
    return result;
  }

  // Full schema + solvability validator for any level definition in levels.js (used by ?dev=1)
  function validateAndSolveLevel(lvlDef, fallbackIndex) {
    const t0 = performance.now();
    const id = lvlDef && lvlDef.id != null ? lvlDef.id : fallbackIndex + 1;
    const name = (lvlDef && lvlDef.name) || `Level ${id}`;
    const tier = (lvlDef && lvlDef.tier) || 'Custom';
    const cols = lvlDef && Number.isInteger(lvlDef.cols) ? lvlDef.cols : 0;
    const rows = lvlDef && Number.isInteger(lvlDef.rows) ? lvlDef.rows : 0;

    const fail = (reason) => ({
      ok: false,
      id,
      name,
      tier,
      cols,
      rows,
      ms: +(performance.now() - t0).toFixed(2),
      reason,
      solution: null
    });

    if (cols < 2 || rows < 2 || cols > 10 || rows > 10) {
      return fail(`Invalid grid size (${cols}x${rows})`);
    }

    const occ = new Set();
    const obstacles = [];
    const rawObs = Array.isArray(lvlDef.obstacles) ? lvlDef.obstacles : [];
    for (let i = 0; i < rawObs.length; i++) {
      const o = rawObs[i];
      const ox = Array.isArray(o) ? o[0] : o.x;
      const oy = Array.isArray(o) ? o[1] : o.y;
      const type = (Array.isArray(o) ? o[2] : o.type) || 'yarn';
      if (!Number.isInteger(ox) || !Number.isInteger(oy) || ox < 0 || ox >= cols || oy < 0 || oy >= rows) {
        return fail(`Obstacle #${i + 1} [${ox},${oy}] out of bounds`);
      }
      const key = `${ox},${oy}`;
      if (occ.has(key)) return fail(`Duplicate obstacle at [${ox},${oy}]`);
      occ.add(key);
      obstacles.push({ x: ox, y: oy, type });
    }

    const pieces = [];
    let areaSum = obstacles.length;

    const rawFixed = Array.isArray(lvlDef.fixedCats) ? lvlDef.fixedCats : [];
    for (let i = 0; i < rawFixed.length; i++) {
      const fc = rawFixed[i];
      const sk = resolveShapeKey(fc.shape);
      if (!sk) return fail(`Unknown fixedCat shape "${fc.shape}"`);
      const rot = (((fc.rot || 0) % 4) + 4) % 4;
      const cells = rotateCellsCW(SHAPES[sk], rot);
      for (let k = 0; k < cells.length; k++) {
        const gx = fc.x + cells[k][0];
        const gy = fc.y + cells[k][1];
        if (gx < 0 || gx >= cols || gy < 0 || gy >= rows) {
          return fail(`Fixed cat #${i + 1} (${sk}) out of bounds`);
        }
        const key = `${gx},${gy}`;
        if (occ.has(key)) {
          return fail(`Fixed cat #${i + 1} (${sk}) overlaps at [${gx},${gy}]`);
        }
        occ.add(key);
      }
      areaSum += cells.length;
      pieces.push({
        baseCells: SHAPES[sk],
        fixed: true,
        placed: true,
        gridX: fc.x,
        gridY: fc.y,
        rotation: rot
      });
    }

    const rawCats = Array.isArray(lvlDef.cats) ? lvlDef.cats : [];
    for (let i = 0; i < rawCats.length; i++) {
      const mc = rawCats[i];
      const sk = resolveShapeKey(mc.shape);
      if (!sk) return fail(`Unknown cat shape "${mc.shape}"`);
      areaSum += SHAPES[sk].length;
      pieces.push({
        baseCells: SHAPES[sk],
        fixed: false,
        placed: false,
        gridX: 0,
        gridY: 0,
        rotation: (((mc.rot || 0) % 4) + 4) % 4
      });
    }

    if (areaSum !== cols * rows) {
      return fail(`Area mismatch (${areaSum} cells vs ${cols * rows} grid)`);
    }

    const sol = solveBoard(cols, rows, obstacles, pieces, false);
    const ms = +(performance.now() - t0).toFixed(2);
    if (!sol) {
      return { ok: false, id, name, tier, cols, rows, ms, reason: 'UNSOLVABLE', solution: null };
    }
    return { ok: true, id, name, tier, cols, rows, ms, reason: 'OK', solution: sol };
  }

  // =========================================================================
  // 3. COZY PROCEDURAL AUDIO ENGINE (WEB AUDIO API)
  // =========================================================================
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    ensureContext() {
      if (this.muted) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    setMuted(m) {
      this.muted = m;
    }

    playPickup() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(240, t);
      osc.frequency.exponentialRampToValueAtTime(490, t + 0.085);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(1500, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.14, t + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);

      osc.start(t);
      osc.stop(t + 0.12);
    }

    playRotate() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(370, t);
      osc.frequency.exponentialRampToValueAtTime(530, t + 0.055);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    }

    playDropValid() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.type = 'sine';
      osc1.frequency.setValueAtTime(230, t);
      osc1.frequency.exponentialRampToValueAtTime(145, t + 0.06);
      osc1.frequency.exponentialRampToValueAtTime(310, t + 0.13);

      gain1.gain.setValueAtTime(0.001, t);
      gain1.gain.linearRampToValueAtTime(0.16, t + 0.014);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start(t);
      osc1.stop(t + 0.17);

      const osc2 = ctx.createOscillator();
      const gain2 = ctx.createGain();
      osc2.type = 'triangle';
      osc2.frequency.setValueAtTime(523.25, t + 0.03);
      osc2.frequency.exponentialRampToValueAtTime(659.25, t + 0.11);

      gain2.gain.setValueAtTime(0.001, t + 0.03);
      gain2.gain.linearRampToValueAtTime(0.055, t + 0.05);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.16);

      osc2.connect(gain2);
      gain2.connect(ctx.destination);
      osc2.start(t + 0.03);
      osc2.stop(t + 0.17);
    }

    playDropInvalid() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(84, t + 0.12);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(340, t);

      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.15);
    }

    playPurrNudge() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const carrier = ctx.createOscillator();
      const lfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      const mainGain = ctx.createGain();
      const filter = ctx.createBiquadFilter();

      carrier.type = 'triangle';
      carrier.frequency.setValueAtTime(118, t);

      lfo.type = 'sine';
      lfo.frequency.setValueAtTime(24, t);
      lfoGain.gain.setValueAtTime(0.035, t);

      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(280, t);

      mainGain.gain.setValueAtTime(0.001, t);
      mainGain.gain.linearRampToValueAtTime(0.07, t + 0.05);
      mainGain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

      lfo.connect(lfoGain);
      lfoGain.connect(mainGain.gain);
      carrier.connect(filter);
      filter.connect(mainGain);
      mainGain.connect(ctx.destination);

      carrier.start(t);
      lfo.start(t);
      carrier.stop(t + 0.3);
      lfo.stop(t + 0.3);
    }

    playObstacleTap() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(340, t);
      osc.frequency.exponentialRampToValueAtTime(240, t + 0.07);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(0.09, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.09);
    }

    playHint() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;
      const notes = [659.25, 880];

      notes.forEach((freq, i) => {
        const start = t + i * 0.08;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.085, start + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.28);

        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.3);
      });
    }

    playWin() {
      const ctx = this.ensureContext();
      if (!ctx) return;
      const t = ctx.currentTime;

      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66, 1318.51];
      notes.forEach((freq, idx) => {
        const start = t + idx * 0.085;
        const osc = ctx.createOscillator();
        const overtone = ctx.createOscillator();
        const gain = ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);

        overtone.type = 'triangle';
        overtone.frequency.setValueAtTime(freq * 2, start);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.18, start);

        gain.gain.setValueAtTime(0.001, start);
        gain.gain.linearRampToValueAtTime(0.11, start + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

        osc.connect(gain);
        overtone.connect(overGain);
        overGain.connect(gain);
        gain.connect(ctx.destination);

        osc.start(start);
        overtone.start(start);
        osc.stop(start + 0.68);
        overtone.stop(start + 0.68);
      });

      const padNotes = [261.63, 329.63, 392.0];
      padNotes.forEach((freq) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        const filter = ctx.createBiquadFilter();

        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t + 0.12);
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(620, t + 0.12);

        gain.gain.setValueAtTime(0.001, t + 0.12);
        gain.gain.linearRampToValueAtTime(0.045, t + 0.35);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 1.45);

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(ctx.destination);

        osc.start(t + 0.12);
        osc.stop(t + 1.5);
      });
    }
  }

  // =========================================================================
  // 4. SPRING-DAMPER SQUISHY JELLY PHYSICS
  // =========================================================================
  class Spring {
    constructor(value, stiffness = 240, damping = 16) {
      this.x = value;
      this.v = 0;
      this.target = value;
      this.stiffness = stiffness;
      this.damping = damping;
    }

    step(dt) {
      const f = (this.target - this.x) * this.stiffness - this.v * this.damping;
      this.v += f * dt;
      this.x += this.v * dt;
      return this.x;
    }

    impulse(dv) {
      this.v += dv;
    }

    snap(val) {
      this.x = val;
      this.target = val;
      this.v = 0;
    }
  }

  // =========================================================================
  // 5. CAT PIECE & OBSTACLE ENTITIES
  // =========================================================================
  class ObstacleItem {
    constructor(x, y, type) {
      this.x = x;
      this.y = y;
      this.type = type || 'yarn';
      this.scale = new Spring(1, 280, 14);
      this.wobble = new Spring(0, 220, 11);
    }

    nudge(strength = 1) {
      this.scale.impulse(1.8 * strength);
      this.wobble.impulse((Math.random() < 0.5 ? -1 : 1) * 2.8 * strength);
    }
  }

  class CatPiece {
    constructor(def, index) {
      this.id = index;
      this.type = def.breed || def.type || 'calico';
      this.name = def.name || BREED_NAMES[this.type] || 'Cozy Cat';
      const resolved = resolveShapeKey(def.shape) || 'K1';
      this.shapeKey = resolved;
      this.baseCells = SHAPES[resolved].map(([x, y]) => [x, y]);
      this.fixed = !!def.fixed;

      this.rotation = (((def.rot ?? def.initRot ?? 0) % 4) + 4) % 4;
      this.placed = !!def.fixed;
      this.gridX = def.fixed ? (def.x ?? def.fixX ?? 0) : 0;
      this.gridY = def.fixed ? (def.y ?? def.fixY ?? 0) : 0;

      this.prevPlaced = this.placed;
      this.prevGridX = this.gridX;
      this.prevGridY = this.gridY;
      this.prevRotation = this.rotation;

      this.posX = new Spring(0, 290, 22);
      this.posY = new Spring(0, 290, 22);
      this.homeX = 0;
      this.homeY = 0;
      this.homeTilt = 0;

      const initRad = (this.rotation * Math.PI) / 2;
      this.angle = new Spring(initRad, 320, 20);

      this.scaleX = new Spring(1, 260, 12);
      this.scaleY = new Spring(1, 260, 12);
      this.baseScale = new Spring(1, 260, 18);
      this.lift = new Spring(0, 280, 20);

      this.skewX = new Spring(0, 190, 11);
      this.skewY = new Spring(0, 190, 11);
      this.wobbleAngle = new Spring(0, 180, 10);

      this.nudgeX = new Spring(0, 240, 13);
      this.nudgeY = new Spring(0, 240, 13);

      this.isDragging = false;
      this.isInvalidHover = false;
      this.prevX = 0;
      this.prevY = 0;
      this.vx = 0;
      this.vy = 0;
      this.grabOffsetX = 0;
      this.grabOffsetY = 0;
      this.zIndex = index;

      this.breathPhase = Math.random() * Math.PI * 2;
      this.tailPhase = Math.random() * Math.PI * 2;
      this.blinkTimer = 1.5 + Math.random() * 3.5;
      this.blinkProgress = 0;
      this.happyTimer = 0;
      this.startledTimer = 0;
      this.pupilX = 0;
      this.pupilY = 0;
      this.idleGazeTimer = 1 + Math.random() * 3;
      this.idleGazeX = 0;
      this.idleGazeY = 0;

      const bounds0 = getCellBounds(this.baseCells);
      this.baseW = bounds0.w;
      this.baseH = bounds0.h;
    }

    getCells(rot = this.rotation) {
      return rotateCellsCW(this.baseCells, rot);
    }

    getBounds(rot = this.rotation) {
      return getCellBounds(this.getCells(rot));
    }

    triggerPickupSquish() {
      this.scaleX.impulse(-1.4);
      this.scaleY.impulse(1.8);
      this.lift.target = 1;
      this.baseScale.target = 1.05;
    }

    triggerDropSquish() {
      this.scaleX.impulse(3.2);
      this.scaleY.impulse(-2.8);
      this.lift.target = 0;
      this.baseScale.target = 1.0;
      this.happyTimer = 0.55;
    }

    triggerRotateSquish() {
      this.scaleX.impulse(1.9);
      this.scaleY.impulse(-1.5);
      this.skewX.impulse(1.6);
    }

    triggerRejectBounce() {
      this.wobbleAngle.impulse(5.5);
      this.scaleX.impulse(2.2);
      this.scaleY.impulse(-1.8);
      this.startledTimer = 0.45;
    }

    triggerNeighborNudge(dirX, dirY) {
      const len = Math.hypot(dirX, dirY) || 1;
      const nx = dirX / len;
      const ny = dirY / len;
      this.nudgeX.impulse(nx * 140);
      this.nudgeY.impulse(ny * 140);
      if (Math.abs(nx) > Math.abs(ny)) {
        this.scaleX.impulse(-1.7);
        this.scaleY.impulse(1.5);
      } else {
        this.scaleX.impulse(1.5);
        this.scaleY.impulse(-1.7);
      }
      this.blinkTimer = Math.min(this.blinkTimer, 0.04);
    }
  }

  // =========================================================================
  // 6. MAIN GAME ENGINE STATE & DOM BINDINGS
  // =========================================================================
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');

  // HUD elements
  const levelIndicatorEl = document.getElementById('levelIndicator');
  const levelTitleEl = document.getElementById('levelTitle');
  const levelPickerBtn = document.getElementById('levelPickerBtn');
  const prevLevelBtn = document.getElementById('prevLevelBtn');
  const nextLevelNavBtn = document.getElementById('nextLevelNavBtn');
  const hintBtn = document.getElementById('hintBtn');
  const resetBtn = document.getElementById('resetBtn');
  const muteBtn = document.getElementById('muteBtn');
  const soundOnIcon = document.getElementById('soundOnIcon');
  const soundOffIcon = document.getElementById('soundOffIcon');
  const toastBanner = document.getElementById('toastBanner');
  const hudBottom = document.querySelector('.hud-bottom');
  const winOverlay = document.getElementById('winOverlay');
  const winHeading = document.getElementById('winHeading');
  const winSubtext = document.getElementById('winSubtext');
  const nextLevelBtn = document.getElementById('nextLevelBtn');
  const nextLevelLabel = document.getElementById('nextLevelLabel');
  const replayLevelBtn = document.getElementById('replayLevelBtn');

  // Level selector modal elements
  const levelModal = document.getElementById('levelModal');
  const closeLevelModalBtn = document.getElementById('closeLevelModalBtn');
  const levelTiersContainer = document.getElementById('levelTiersContainer');
  const levelProgressSummary = document.getElementById('levelProgressSummary');

  // Dev checker elements (?dev=1 only)
  const devPanel = document.getElementById('devPanel');
  const devSummaryBadge = document.getElementById('devSummaryBadge');
  const devToggleBtn = document.getElementById('devToggleBtn');
  const devBody = document.getElementById('devBody');
  const devRecheckBtn = document.getElementById('devRecheckBtn');
  const devCopyJsonBtn = document.getElementById('devCopyJsonBtn');
  const devCopyFallback = document.getElementById('devCopyFallback');
  const devJsonTextarea = document.getElementById('devJsonTextarea');
  const devReportList = document.getElementById('devReportList');

  const sound = new SoundEngine();

  const STORAGE_KEY = 'jellyCatsSolved_v2';
  function loadSolvedSet() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return new Set();
      return new Set(JSON.parse(raw));
    } catch (_) {
      return new Set();
    }
  }
  function saveSolvedSet(set) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  const state = {
    levelIndex: 0,
    cols: 3,
    rows: 3,
    obstacles: [],
    pieces: [],
    solvedIds: loadSolvedSet(),
    won: false,
    winTimer: 0,
    time: 0,
    zCounter: 30,
    devMode: false,

    // Layout geometry
    width: window.innerWidth,
    height: window.innerHeight,
    dpr: 1,
    cellSize: 80,
    gridX: 0,
    gridY: 0,
    gridW: 0,
    gridH: 0,
    rugRect: { x: 0, y: 0, w: 0, h: 0, r: 28 },
    trayScale: 0.84,
    isPortrait: false,

    // Pointer & Drag state
    pointerX: window.innerWidth * 0.5,
    pointerY: window.innerHeight * 0.5,
    pointerInside: false,
    activePointerId: null,
    draggedPiece: null,
    hoveredPiece: null,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    lastTapTime: 0,
    lastTapPieceId: -1,
    hoverSnap: null,

    // Progressive stuck-hint state
    // stage: 1 = highlight cells + pulse cat, 2 = show rotated ghost cat, 3 = auto-tuck!
    hint: null,
    consecutiveInvalidDrops: 0,

    // Particles & ambient dust
    particles: [],
    dustMotes: [],

    // Offscreen room cache
    bgCanvas: document.createElement('canvas'),
    bgDirty: true,
    toastTimeout: null
  };

  function initDustMotes() {
    state.dustMotes = [];
    for (let i = 0; i < 20; i++) {
      state.dustMotes.push({
        x: Math.random(),
        y: Math.random(),
        r: 1.4 + Math.random() * 2.4,
        speed: 0.008 + Math.random() * 0.012,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.16 + Math.random() * 0.24
      });
    }
  }

  function showToast(msg, duration = 2700) {
    toastBanner.textContent = msg;
    toastBanner.classList.add('visible');
    if (state.toastTimeout) clearTimeout(state.toastTimeout);
    state.toastTimeout = setTimeout(() => {
      toastBanner.classList.remove('visible');
    }, duration);
  }

  function setStuckNudge(active) {
    hintBtn.classList.toggle('stuck-nudge', !!active);
  }

  // =========================================================================
  // 7. RESPONSIVE LAYOUT & FLOOR STAGING SLOTS (SUPPORTS UP TO 6x6 + PENTOMINOES)
  // =========================================================================
  function computeLayout() {
    const W = document.documentElement.clientWidth || window.innerWidth;
    const H = document.documentElement.clientHeight || window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    state.width = W;
    state.height = H;
    state.dpr = dpr;
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
    canvas.style.width = `${W}px`;
    canvas.style.height = `${H}px`;

    const isPortrait = H > W * 0.98;
    state.isPortrait = isPortrait;

    const topSafe = W <= 680 ? 64 : 76;
    const bottomSafe = W <= 680 ? 46 : 52;
    const usableH = Math.max(240, H - topSafe - bottomSafe);

    const cols = state.cols;
    const rows = state.rows;

    let cellSize;
    if (!isPortrait) {
      const maxGridW = W * (cols >= 6 ? 0.43 : 0.45);
      const maxGridH = usableH * (rows >= 6 ? 0.72 : 0.68);
      cellSize = Math.floor(Math.min(maxGridW / cols, maxGridH / rows, 92));
      cellSize = Math.max(42, cellSize);
    } else {
      const maxGridW = (W - 44) * 0.88;
      const maxGridH = usableH * (rows >= 5 ? 0.46 : 0.44);
      cellSize = Math.floor(Math.min(maxGridW / cols, maxGridH / rows, 82));
      cellSize = Math.max(38, cellSize);
    }

    state.cellSize = cellSize;
    state.gridW = cols * cellSize;
    state.gridH = rows * cellSize;

    const rugPadX = Math.round(cellSize * 0.40);
    const rugPadY = Math.round(cellSize * 0.40);

    if (!isPortrait) {
      state.gridX = Math.round((W - state.gridW) * 0.5);
      state.gridY = Math.round(topSafe + (usableH - state.gridH) * 0.5);
    } else {
      state.gridX = Math.round((W - state.gridW) * 0.5);
      state.gridY = Math.round(topSafe + rugPadY + Math.max(6, usableH * 0.02));
    }

    state.rugRect = {
      x: state.gridX - rugPadX,
      y: state.gridY - rugPadY,
      w: state.gridW + rugPadX * 2,
      h: state.gridH + rugPadY * 2,
      r: Math.round(cellSize * 0.34)
    };

    assignHomeSlots();
    state.bgDirty = true;
  }

  function gridCenterForPiece(piece, gx, gy, rot = piece.rotation) {
    const b = piece.getBounds(rot);
    return {
      x: state.gridX + (gx + b.w * 0.5) * state.cellSize,
      y: state.gridY + (gy + b.h * 0.5) * state.cellSize
    };
  }

  function assignHomeSlots() {
    const movable = state.pieces.filter((p) => !p.fixed);
    const W = state.width;
    const H = state.height;
    const rug = state.rugRect;
    const topSafe = W <= 680 ? 66 : 80;
    const bottomSafe = W <= 680 ? 50 : 56;

    if (!state.isPortrait) {
      // Balance left & right wood-floor wings by cumulative height so 5-6 pentominoes never crowd!
      const leftPieces = [];
      const rightPieces = [];
      let leftH = 0;
      let rightH = 0;

      for (const p of movable) {
        const bh = p.getBounds(p.rotation).h;
        if (leftH <= rightH) {
          leftPieces.push(p);
          leftH += bh;
        } else {
          rightPieces.push(p);
          rightH += bh;
        }
      }

      const availH = H - topSafe - bottomSafe;
      const colHeightUnits = (list) =>
        list.reduce((acc, p) => acc + p.getBounds(p.rotation).h, 0) + Math.max(0, list.length - 1) * 0.55;
      const colMaxWUnits = (list) =>
        list.reduce((m, p) => Math.max(m, p.getBounds(p.rotation).w), 1);

      const maxHUnits = Math.max(colHeightUnits(leftPieces), colHeightUnits(rightPieces), 1);
      const wingW = Math.max(80, Math.min(rug.x, W - (rug.x + rug.w)) - 26);
      const maxWUnits = Math.max(colMaxWUnits(leftPieces), colMaxWUnits(rightPieces), 1);
      const scaleH = (availH - 22) / (maxHUnits * state.cellSize);
      const scaleW = wingW / (maxWUnits * state.cellSize);
      state.trayScale = Math.max(0.46, Math.min(W < 960 ? 0.76 : 0.84, scaleH, scaleW));
      const lS = state.cellSize * state.trayScale;

      const leftCenterX = Math.max(lS * 0.9, rug.x * 0.5);
      const rightStart = rug.x + rug.w;
      const rightCenterX = Math.min(W - lS * 0.9, rightStart + (W - rightStart) * 0.5);

      const layoutColumn = (list, cx) => {
        const count = list.length;
        if (count === 0) return;
        const heights = list.map((p) => p.getBounds(p.rotation).h * lS);
        const totalH = heights.reduce((a, b) => a + b, 0);
        const gap = Math.min(34, Math.max(14, (availH - totalH) / (count + 1)));
        const blockH = totalH + gap * (count - 1);
        let cursorY = topSafe + Math.max(6, (availH - blockH) * 0.5);

        list.forEach((p, i) => {
          const b = p.getBounds(p.rotation);
          const halfW = (b.w * lS) * 0.5 + 14;
          p.homeX = Math.max(halfW, Math.min(W - halfW, cx));
          p.homeY = cursorY + heights[i] * 0.5;
          p.homeTilt = ((p.id % 3) - 1) * 0.036;
          cursorY += heights[i] + gap;
        });
      };

      layoutColumn(leftPieces, leftCenterX);
      layoutColumn(rightPieces, rightCenterX);
    } else {
      // Portrait: balanced 2-row tray beneath the rug
      const trayTop = rug.y + rug.h + 14;
      const trayBottom = H - bottomSafe - 8;
      const trayH = Math.max(116, trayBottom - trayTop);
      const count = movable.length;
      const row1Count = Math.ceil(count / 2);
      const row1 = movable.slice(0, row1Count);
      const row2 = movable.slice(row1Count);

      const getRowDims = (list) => {
        let sumW = 0;
        let maxH = 0;
        for (const p of list) {
          const b = p.getBounds(p.rotation);
          sumW += b.w;
          if (b.h > maxH) maxH = b.h;
        }
        return { sumW, maxH };
      };

      const d1 = getRowDims(row1);
      const d2 = getRowDims(row2);
      const margin = 14;
      const availW = W - margin * 2;
      const totalHUnits = d1.maxH + (row2.length > 0 ? d2.maxH + 0.5 : 0);
      const maxWUnits = Math.max(
        d1.sumW + Math.max(0, row1.length - 1) * 0.5,
        d2.sumW + Math.max(0, row2.length - 1) * 0.5
      );

      const scaleByH = (trayH - 10) / (Math.max(1, totalHUnits) * state.cellSize);
      const scaleByW = (availW - 10) / (Math.max(1, maxWUnits) * state.cellSize);
      state.trayScale = Math.max(0.42, Math.min(0.76, scaleByH, scaleByW));

      const pS = state.cellSize * state.trayScale;

      const placeRow = (list, rowY) => {
        const n = list.length;
        if (n === 0) return;
        const widths = list.map((p) => p.getBounds(p.rotation).w * pS);
        const totalW = widths.reduce((a, b) => a + b, 0);
        const gap = Math.min(26, Math.max(10, (availW - totalW) / (n + 1)));
        const usedW = totalW + gap * (n - 1);
        let cursorX = (W - usedW) * 0.5;

        list.forEach((p, i) => {
          p.homeX = cursorX + widths[i] * 0.5;
          p.homeY = rowY;
          p.homeTilt = ((p.id % 3) - 1) * 0.028;
          cursorX += widths[i] + gap;
        });
      };

      if (row2.length === 0) {
        placeRow(row1, trayTop + trayH * 0.5);
      } else {
        const h1 = d1.maxH * pS;
        const h2 = d2.maxH * pS;
        const rowGap = Math.max(10, Math.min(24, trayH - h1 - h2));
        const blockH = h1 + rowGap + h2;
        const startY = trayTop + Math.max(4, (trayH - blockH) * 0.5);
        placeRow(row1, startY + h1 * 0.5);
        placeRow(row2, startY + h1 + rowGap + h2 * 0.5);
      }
    }

    for (const p of state.pieces) {
      if (p.placed) {
        const c = gridCenterForPiece(p, p.gridX, p.gridY, p.rotation);
        p.posX.target = c.x;
        p.posY.target = c.y;
        p.baseScale.target = 1.0;
        if (p.fixed) {
          p.posX.snap(c.x);
          p.posY.snap(c.y);
          p.baseScale.snap(1.0);
        }
      } else if (!p.isDragging) {
        p.posX.target = p.homeX;
        p.posY.target = p.homeY;
        p.baseScale.target = state.trayScale;
      }
    }
  }

  // =========================================================================
  // 8. LEVEL LOADING, TIER SELECTOR MODAL & HUD SYNC
  // =========================================================================
  function loadLevel(idx, animateEntrance = true) {
    state.levelIndex = Math.max(0, Math.min(LEVELS.length - 1, idx));
    const lvl = LEVELS[state.levelIndex];
    state.cols = lvl.cols;
    state.rows = lvl.rows;
    state.won = false;
    state.winTimer = 0;
    state.draggedPiece = null;
    state.hoverSnap = null;
    state.hint = null;
    state.consecutiveInvalidDrops = 0;
    state.particles = [];

    setStuckNudge(false);
    winOverlay.classList.add('hidden');
    if (hudBottom) hudBottom.classList.remove('dimmed');
    toastBanner.classList.remove('visible');

    // Parse obstacles ([x, y, type] or { x, y, type })
    const rawObs = Array.isArray(lvl.obstacles) ? lvl.obstacles : [];
    state.obstacles = rawObs.map((o) =>
      Array.isArray(o) ? new ObstacleItem(o[0], o[1], o[2]) : new ObstacleItem(o.x, o.y, o.type)
    );

    // Combine fixedCats + movable cats into unified piece entities
    const combinedDefs = [];
    const rawFixed = Array.isArray(lvl.fixedCats) ? lvl.fixedCats : [];
    for (const fc of rawFixed) {
      combinedDefs.push({ ...fc, fixed: true });
    }
    const rawCats = Array.isArray(lvl.cats) ? lvl.cats : [];
    for (const mc of rawCats) {
      combinedDefs.push({ ...mc, fixed: false });
    }
    state.pieces = combinedDefs.map((def, i) => new CatPiece(def, i));

    computeLayout();

    state.pieces.forEach((p, i) => {
      if (p.placed) {
        const c = gridCenterForPiece(p, p.gridX, p.gridY, p.rotation);
        p.posX.snap(c.x);
        p.posY.snap(c.y);
        p.baseScale.snap(1.0);
      } else {
        p.posX.snap(p.homeX);
        p.posY.snap(animateEntrance ? p.homeY + 22 : p.homeY);
        p.posY.target = p.homeY;
        p.baseScale.snap(animateEntrance ? state.trayScale * 0.72 : state.trayScale);
        p.baseScale.target = state.trayScale;
      }
      if (animateEntrance) {
        p.scaleX.impulse(1.3 + i * 0.1);
        p.scaleY.impulse(-1.1 - i * 0.08);
      }
    });

    updateHUD();
    if (state.devMode) {
      highlightActiveDevRow();
      if (!devCopyFallback.classList.contains('hidden')) {
        devJsonTextarea.value = formatCurrentLevelForCopy();
      }
    }
  }

  function updateHUD() {
    const lvl = LEVELS[state.levelIndex];
    levelIndicatorEl.textContent = `Level ${state.levelIndex + 1}/${LEVELS.length}`;
    levelTitleEl.textContent = lvl.name;
    prevLevelBtn.disabled = state.levelIndex === 0;
    nextLevelNavBtn.disabled = state.levelIndex === LEVELS.length - 1;
  }

  function openLevelModal() {
    renderLevelModal();
    levelModal.classList.remove('hidden');
    levelPickerBtn.setAttribute('aria-expanded', 'true');
  }

  function closeLevelModal() {
    levelModal.classList.add('hidden');
    levelPickerBtn.setAttribute('aria-expanded', 'false');
  }

  function renderLevelModal() {
    levelTiersContainer.innerHTML = '';
    const solvedCount = LEVELS.filter((l, i) => state.solvedIds.has(l.id ?? i + 1)).length;
    levelProgressSummary.textContent = `${solvedCount} of ${LEVELS.length} cozy rugs solved`;

    // Group levels preserving tier order from levels.js
    const tierOrder = [];
    const groups = new Map();
    LEVELS.forEach((lvl, idx) => {
      const tierName = lvl.tier || 'Cozy Levels';
      if (!groups.has(tierName)) {
        tierOrder.push(tierName);
        groups.set(tierName, []);
      }
      groups.get(tierName).push({ lvl, idx });
    });

    for (const tierName of tierOrder) {
      const items = groups.get(tierName);
      const isGrandmaster = tierName.toLowerCase().includes('grandmaster');

      const section = document.createElement('div');
      const heading = document.createElement('h3');
      heading.className = `tier-section-title${isGrandmaster ? ' grandmaster' : ''}`;

      const tierSolved = items.filter(({ lvl, idx }) => state.solvedIds.has(lvl.id ?? idx + 1)).length;
      heading.innerHTML = `<span>${tierName}</span><span class="tier-pill-badge${isGrandmaster ? ' grandmaster' : ''}">${tierSolved}/${items.length}</span>`;
      section.appendChild(heading);

      const grid = document.createElement('div');
      grid.className = 'tier-grid';

      for (const { lvl, idx } of items) {
        const lid = lvl.id ?? idx + 1;
        const isSolved = state.solvedIds.has(lid);
        const isCurrent = idx === state.levelIndex;

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `lvl-card${isCurrent ? ' active' : ''}${isSolved ? ' solved' : ''}`;
        btn.innerHTML = `
          <div class="lvl-card-top">
            <span>#${idx + 1}</span>
            ${isSolved ? '<span class="lvl-solved-dot" title="Solved">&#10003;</span>' : `<span class="lvl-card-dim">${lvl.cols}&times;${lvl.rows}</span>`}
          </div>
          <div class="lvl-card-name" title="${lvl.name}">${lvl.name}</div>
        `;
        btn.addEventListener('click', () => {
          sound.playRotate();
          closeLevelModal();
          loadLevel(idx, true);
        });
        grid.appendChild(btn);
      }

      section.appendChild(grid);
      levelTiersContainer.appendChild(section);
    }
  }

  // =========================================================================
  // 9. OFFSCREEN STATIC ROOM RENDERER (WOOD FLOOR + WOVEN RUG + GRID)
  // =========================================================================
  function roundRectPath(c, x, y, w, h, r) {
    const rad = Math.min(r, w * 0.5, h * 0.5);
    c.beginPath();
    c.moveTo(x + rad, y);
    c.arcTo(x + w, y, x + w, y + h, rad);
    c.arcTo(x + w, y + h, x, y + h, rad);
    c.arcTo(x, y + h, x, y, rad);
    c.arcTo(x, y, x + w, y, rad);
    c.closePath();
  }

  function seededRandom(seed) {
    let s = seed % 2147483647;
    if (s <= 0) s += 2147483646;
    return () => {
      s = (s * 16807) % 2147483647;
      return (s - 1) / 2147483646;
    };
  }

  function renderStaticBackground() {
    const W = state.width;
    const H = state.height;
    const dpr = state.dpr;

    state.bgCanvas.width = Math.round(W * dpr);
    state.bgCanvas.height = Math.round(H * dpr);
    const bctx = state.bgCanvas.getContext('2d');
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const rand = seededRandom(1337);

    // --- A. Warm Light-Wood Plank Floor ---
    const plankH = Math.max(54, Math.min(82, Math.round(H / 10)));
    const plankColors = ['#EDD3AE', '#E7CAA0', '#F0D9B7', '#E4C498', '#EBD0AA'];

    bctx.fillStyle = '#EBD0AA';
    bctx.fillRect(0, 0, W, H);

    const rowsCount = Math.ceil(H / plankH) + 1;
    for (let r = 0; r < rowsCount; r++) {
      const py = r * plankH;
      const offset = ((r * 197) % 320) - 160;
      let px = offset;

      while (px < W + 40) {
        const pw = 240 + Math.floor(rand() * 210);
        const col = plankColors[Math.floor(rand() * plankColors.length)];

        const grad = bctx.createLinearGradient(0, py, 0, py + plankH);
        grad.addColorStop(0, col);
        grad.addColorStop(0.5, col);
        grad.addColorStop(1, '#DFBE92');
        bctx.fillStyle = grad;
        bctx.fillRect(px, py, pw, plankH);

        bctx.save();
        bctx.beginPath();
        bctx.rect(px, py, pw, plankH);
        bctx.clip();

        bctx.strokeStyle = 'rgba(166, 118, 72, 0.085)';
        bctx.lineWidth = 1.2;
        const grains = 4 + Math.floor(rand() * 4);
        for (let g = 0; g < grains; g++) {
          const gy = py + 6 + rand() * (plankH - 12);
          const wave = (rand() - 0.5) * 8;
          bctx.beginPath();
          bctx.moveTo(px - 5, gy);
          bctx.bezierCurveTo(
            px + pw * 0.33, gy + wave,
            px + pw * 0.66, gy - wave * 0.8,
            px + pw + 5, gy + wave * 0.3
          );
          bctx.stroke();
        }

        if (rand() < 0.26) {
          const kx = px + 40 + rand() * (pw - 80);
          const ky = py + 14 + rand() * (plankH - 28);
          const kr = 4 + rand() * 5;
          bctx.strokeStyle = 'rgba(155, 108, 66, 0.11)';
          bctx.beginPath();
          bctx.ellipse(kx, ky, kr * 2.1, kr * 0.72, 0, 0, Math.PI * 2);
          bctx.stroke();
        }
        bctx.restore();

        bctx.strokeStyle = 'rgba(148, 102, 62, 0.19)';
        bctx.lineWidth = 1.2;
        bctx.beginPath();
        bctx.moveTo(px, py);
        bctx.lineTo(px, py + plankH);
        bctx.stroke();

        px += pw;
      }

      bctx.strokeStyle = 'rgba(146, 100, 60, 0.22)';
      bctx.lineWidth = 1.3;
      bctx.beginPath();
      bctx.moveTo(0, py);
      bctx.lineTo(W, py);
      bctx.stroke();

      bctx.strokeStyle = 'rgba(255, 245, 224, 0.28)';
      bctx.lineWidth = 1;
      bctx.beginPath();
      bctx.moveTo(0, py + 1.4);
      bctx.lineTo(W, py + 1.4);
      bctx.stroke();
    }

    const vig = bctx.createRadialGradient(
      W * 0.48, H * 0.45, Math.min(W, H) * 0.22,
      W * 0.5, H * 0.5, Math.max(W, H) * 0.78
    );
    vig.addColorStop(0, 'rgba(255, 248, 226, 0.08)');
    vig.addColorStop(0.68, 'rgba(180, 120, 68, 0.03)');
    vig.addColorStop(1, 'rgba(122, 74, 38, 0.18)');
    bctx.fillStyle = vig;
    bctx.fillRect(0, 0, W, H);

    // --- B. Soft Pastel Pink/Coral Woven Center Mat ---
    const rug = state.rugRect;

    const tasselCount = Math.max(6, Math.floor((rug.h - rug.r * 1.4) / 22));
    const tasselSpan = rug.h - rug.r * 1.5;
    bctx.lineCap = 'round';
    for (let i = 0; i < tasselCount; i++) {
      const ty = rug.y + rug.r * 0.75 + (tasselSpan * i) / Math.max(1, tasselCount - 1);
      bctx.strokeStyle = 'rgba(105, 62, 40, 0.16)';
      bctx.lineWidth = 5;
      bctx.beginPath();
      bctx.moveTo(rug.x - 10, ty + 3);
      bctx.lineTo(rug.x + 2, ty + 3);
      bctx.moveTo(rug.x + rug.w - 2, ty + 3);
      bctx.lineTo(rug.x + rug.w + 10, ty + 3);
      bctx.stroke();

      bctx.strokeStyle = '#FDF4EB';
      bctx.lineWidth = 4.5;
      bctx.beginPath();
      bctx.moveTo(rug.x - 10, ty);
      bctx.lineTo(rug.x + 2, ty);
      bctx.moveTo(rug.x + rug.w - 2, ty);
      bctx.lineTo(rug.x + rug.w + 10, ty);
      bctx.stroke();
    }

    bctx.save();
    bctx.shadowColor = 'rgba(102, 58, 36, 0.24)';
    bctx.shadowBlur = 28;
    bctx.shadowOffsetX = 4;
    bctx.shadowOffsetY = 12;
    roundRectPath(bctx, rug.x, rug.y, rug.w, rug.h, rug.r);
    bctx.fillStyle = '#F3A19D';
    bctx.fill();
    bctx.restore();

    bctx.save();
    roundRectPath(bctx, rug.x, rug.y, rug.w, rug.h, rug.r);
    const rugGrad = bctx.createLinearGradient(rug.x, rug.y, rug.x + rug.w, rug.y + rug.h);
    rugGrad.addColorStop(0, '#F7ACA7');
    rugGrad.addColorStop(0.5, '#F29C98');
    rugGrad.addColorStop(1, '#EA908C');
    bctx.fillStyle = rugGrad;
    bctx.fill();
    bctx.clip();

    const zigW = 26;
    const zigH = 11;
    const rowGap = 20;
    bctx.lineCap = 'round';
    bctx.lineJoin = 'round';

    for (let y = rug.y - rowGap; y < rug.y + rug.h + rowGap * 2; y += rowGap) {
      bctx.strokeStyle = 'rgba(255, 245, 240, 0.24)';
      bctx.lineWidth = 3.2;
      bctx.beginPath();
      let up = true;
      for (let x = rug.x - zigW; x <= rug.x + rug.w + zigW; x += zigW * 0.5) {
        const yy = up ? y : y + zigH;
        if (x === rug.x - zigW) bctx.moveTo(x, yy);
        else bctx.lineTo(x, yy);
        up = !up;
      }
      bctx.stroke();

      bctx.strokeStyle = 'rgba(196, 98, 94, 0.14)';
      bctx.lineWidth = 2.0;
      bctx.beginPath();
      up = true;
      for (let x = rug.x - zigW; x <= rug.x + rug.w + zigW; x += zigW * 0.5) {
        const yy = (up ? y : y + zigH) + 3.2;
        if (x === rug.x - zigW) bctx.moveTo(x, yy);
        else bctx.lineTo(x, yy);
        up = !up;
      }
      bctx.stroke();
    }

    bctx.strokeStyle = 'rgba(255, 250, 245, 0.06)';
    bctx.lineWidth = 1;
    for (let x = rug.x; x < rug.x + rug.w; x += 6) {
      bctx.beginPath();
      bctx.moveTo(x, rug.y);
      bctx.lineTo(x, rug.y + rug.h);
      bctx.stroke();
    }

    const rugSheen = bctx.createLinearGradient(rug.x, rug.y, rug.x, rug.y + rug.h);
    rugSheen.addColorStop(0, 'rgba(255, 252, 248, 0.18)');
    rugSheen.addColorStop(0.25, 'rgba(255, 252, 248, 0)');
    rugSheen.addColorStop(1, 'rgba(155, 68, 66, 0.10)');
    bctx.fillStyle = rugSheen;
    bctx.fillRect(rug.x, rug.y, rug.w, rug.h);
    bctx.restore();

    roundRectPath(bctx, rug.x, rug.y, rug.w, rug.h, rug.r);
    bctx.strokeStyle = 'rgba(255, 244, 238, 0.72)';
    bctx.lineWidth = 3;
    bctx.stroke();

    bctx.save();
    roundRectPath(bctx, rug.x + 8, rug.y + 8, rug.w - 16, rug.h - 16, Math.max(8, rug.r - 8));
    bctx.setLineDash([7, 7]);
    bctx.strokeStyle = 'rgba(255, 248, 244, 0.52)';
    bctx.lineWidth = 1.8;
    bctx.stroke();
    bctx.restore();

    // --- C. Crisp White-Outlined Puzzle Grid ---
    const gx = state.gridX;
    const gy = state.gridY;
    const S = state.cellSize;
    const obsSet = new Set(state.obstacles.map((o) => `${o.x},${o.y}`));

    roundRectPath(bctx, gx - 5, gy - 5, state.gridW + 10, state.gridH + 10, 15);
    bctx.fillStyle = 'rgba(202, 108, 104, 0.14)';
    bctx.fill();

    const cellPad = 2.4;
    const cellRadius = Math.max(7, S * 0.14);

    for (let r = 0; r < state.rows; r++) {
      for (let c = 0; c < state.cols; c++) {
        const cx = gx + c * S + cellPad;
        const cy = gy + r * S + cellPad;
        const cw = S - cellPad * 2;
        const ch = S - cellPad * 2;
        const isObs = obsSet.has(`${c},${r}`);

        roundRectPath(bctx, cx, cy, cw, ch, cellRadius);
        if (isObs) {
          // Cozy subtle recessed mat pocket under blocked obstacle cells
          bctx.fillStyle = 'rgba(182, 92, 90, 0.24)';
          bctx.fill();
          bctx.strokeStyle = 'rgba(255, 245, 240, 0.50)';
          bctx.lineWidth = 2.0;
          bctx.stroke();
        } else {
          bctx.fillStyle = 'rgba(255, 249, 245, 0.26)';
          bctx.fill();
          bctx.strokeStyle = 'rgba(255, 255, 255, 0.90)';
          bctx.lineWidth = 2.3;
          bctx.stroke();
        }
      }
    }

    roundRectPath(bctx, gx - 2, gy - 2, state.gridW + 4, state.gridH + 4, cellRadius + 3);
    bctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
    bctx.lineWidth = 3.0;
    bctx.stroke();

    state.bgDirty = false;
  }

  function drawSunbeams(pass) {
    const W = state.width;
    const H = state.height;
    const drift = Math.sin(state.time * 0.35) * 14;

    ctx.save();
    ctx.translate(W * 0.5 + drift, H * 0.5);
    ctx.rotate(-0.56);

    const diag = Math.hypot(W, H) * 1.25;

    if (pass === 'floor') {
      const rayBands = [
        { offset: -diag * 0.28, width: diag * 0.18, alpha: 0.16 },
        { offset: -diag * 0.03, width: diag * 0.21, alpha: 0.19 },
        { offset: diag * 0.25, width: diag * 0.16, alpha: 0.13 }
      ];

      for (const band of rayBands) {
        const g = ctx.createLinearGradient(0, band.offset - band.width * 0.5, 0, band.offset + band.width * 0.5);
        g.addColorStop(0, 'rgba(255, 245, 200, 0)');
        g.addColorStop(0.22, `rgba(255, 244, 194, ${band.alpha})`);
        g.addColorStop(0.78, `rgba(255, 241, 186, ${band.alpha * 0.92})`);
        g.addColorStop(1, 'rgba(255, 245, 200, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(-diag * 0.65, band.offset - band.width * 0.5, diag * 1.3, band.width);
      }

      const mullionOffsets = [-diag * 0.16, diag * 0.11];
      for (const mo of mullionOffsets) {
        const mg = ctx.createLinearGradient(0, mo - 24, 0, mo + 24);
        mg.addColorStop(0, 'rgba(118, 76, 48, 0)');
        mg.addColorStop(0.5, 'rgba(118, 76, 48, 0.055)');
        mg.addColorStop(1, 'rgba(118, 76, 48, 0)');
        ctx.fillStyle = mg;
        ctx.fillRect(-diag * 0.65, mo - 24, diag * 1.3, 48);
      }
    } else {
      const glaze = ctx.createLinearGradient(-diag * 0.5, -diag * 0.3, diag * 0.4, diag * 0.3);
      glaze.addColorStop(0, 'rgba(255, 244, 202, 0.08)');
      glaze.addColorStop(0.5, 'rgba(255, 244, 202, 0.03)');
      glaze.addColorStop(1, 'rgba(120, 74, 48, 0.03)');
      ctx.fillStyle = glaze;
      ctx.fillRect(-diag * 0.65, -diag * 0.65, diag * 1.3, diag * 1.3);
    }

    ctx.restore();

    if (pass === 'top') {
      ctx.save();
      for (const m of state.dustMotes) {
        const mx = ((m.x + state.time * m.speed * 0.6) % 1.06 - 0.03) * W;
        const my = ((m.y + state.time * m.speed * 0.38) % 1.06 - 0.03) * H;
        const twinkle = 0.55 + 0.45 * Math.sin(state.time * 1.6 + m.phase);
        ctx.fillStyle = `rgba(255, 250, 224, ${m.alpha * twinkle})`;
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // =========================================================================
  // 10. PROCEDURAL COZY OBSTACLE RENDERER ('bowl', 'yarn', 'plant')
  // =========================================================================
  function drawObstacle(obs) {
    const S = state.cellSize;
    const cx = state.gridX + (obs.x + 0.5) * S;
    const cy = state.gridY + (obs.y + 0.5) * S;
    const sc = Math.max(0.75, Math.min(1.25, obs.scale.x));
    const r = S * 0.36;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(obs.wobble.x);
    ctx.scale(sc, sc);

    // Soft grounded shadow
    ctx.fillStyle = 'rgba(92, 54, 34, 0.20)';
    ctx.beginPath();
    ctx.arc(3, 5, r + 4.5, 0, Math.PI * 2);
    ctx.fill();

    // Thick soft white sticker outline
    ctx.fillStyle = '#FFFDF9';
    ctx.beginPath();
    ctx.arc(0, 0, r + 4.5, 0, Math.PI * 2);
    ctx.fill();

    if (obs.type === 'bowl') {
      // Ceramic sky-blue cat food bowl with tasty kibble inside!
      ctx.fillStyle = '#7CC3EC';
      ctx.strokeStyle = '#3F6A86';
      ctx.lineWidth = Math.max(2.2, S * 0.036);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Inner ceramic rim highlight
      ctx.fillStyle = '#C7E9FA';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.80, 0, Math.PI * 2);
      ctx.fill();

      // Bowl interior recess
      ctx.fillStyle = '#F7EFE4';
      ctx.strokeStyle = '#53819D';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.64, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Cozy crunchy kibble nuggets
      const kibbles = [
        [-0.22, -0.14], [0.18, -0.18], [-0.04, 0.02],
        [-0.26, 0.16], [0.22, 0.14], [0.02, 0.26], [0.06, -0.26]
      ];
      for (let i = 0; i < kibbles.length; i++) {
        const [kx, ky] = kibbles[i];
        ctx.fillStyle = i % 2 === 0 ? '#A96B3E' : '#8C522B';
        ctx.beginPath();
        ctx.arc(kx * r, ky * r, r * 0.14, 0, Math.PI * 2);
        ctx.fill();
      }

      // Specular ceramic gleam
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.88, Math.PI * 1.15, Math.PI * 1.52);
      ctx.stroke();
    } else if (obs.type === 'plant') {
      // Cute top-down terracotta potted succulent / leafy plant!
      ctx.fillStyle = '#D9865B';
      ctx.strokeStyle = '#6E3F29';
      ctx.lineWidth = Math.max(2.2, S * 0.036);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Warm dark potting soil
      ctx.fillStyle = '#6B4A38';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.74, 0, Math.PI * 2);
      ctx.fill();

      // Plump outer green rosette leaves
      const leavesOuter = 6;
      for (let i = 0; i < leavesOuter; i++) {
        const a = (i / leavesOuter) * Math.PI * 2 + 0.25;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = i % 2 === 0 ? '#6FB578' : '#5EA468';
        ctx.strokeStyle = '#33613B';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.ellipse(r * 0.44, 0, r * 0.42, r * 0.23, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Inner bright sage leaves
      const leavesInner = 5;
      for (let i = 0; i < leavesInner; i++) {
        const a = (i / leavesInner) * Math.PI * 2 - 0.1;
        ctx.save();
        ctx.rotate(a);
        ctx.fillStyle = '#97D28B';
        ctx.strokeStyle = '#3D7045';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(r * 0.22, 0, r * 0.26, r * 0.15, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
      }

      // Tiny center sprout dot
      ctx.fillStyle = '#CBEBA4';
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 'yarn' — cozy pastel lavender-berry yarn ball with loose curling strand!
      // Loose trailing yarn tail (drawn behind ball rim with white outline)
      ctx.lineCap = 'round';
      ctx.strokeStyle = '#FFFDF9';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, r * 0.65);
      ctx.bezierCurveTo(r * 1.15, r * 0.95, r * 1.25, r * 0.15, r * 0.92, -r * 0.12);
      ctx.stroke();

      ctx.strokeStyle = '#B872B8';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(r * 0.55, r * 0.65);
      ctx.bezierCurveTo(r * 1.15, r * 0.95, r * 1.25, r * 0.15, r * 0.92, -r * 0.12);
      ctx.stroke();

      // Main plump yarn ball
      const yg = ctx.createRadialGradient(-r * 0.28, -r * 0.28, r * 0.1, 0, 0, r);
      yg.addColorStop(0, '#E3A9DF');
      yg.addColorStop(0.65, '#C983C7');
      yg.addColorStop(1, '#A65FA6');
      ctx.fillStyle = yg;
      ctx.strokeStyle = '#6A3A6D';
      ctx.lineWidth = Math.max(2.2, S * 0.036);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      // Hand-drawn crisscrossed wool thread curves clipped inside
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.94, 0, Math.PI * 2);
      ctx.clip();

      ctx.strokeStyle = 'rgba(255, 240, 252, 0.55)';
      ctx.lineWidth = 1.9;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(-r * 0.55 + i * r * 0.26, -r * 0.1, r * 0.95, -0.8, 1.3);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(116, 56, 118, 0.42)';
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.arc(r * 0.55, r * 0.5 + i * r * 0.25, r * 0.95, Math.PI, Math.PI * 1.85);
        ctx.stroke();
      }
      ctx.restore();
    }

    ctx.restore();
  }

  // =========================================================================
  // 11. PROCEDURAL HAND-DRAWN CAT RENDERER (8 BREEDS, ALL 25 POLYOMINOES)
  // =========================================================================
  const CAT_PALETTES = {
    black: {
      fur: '#2A2C36',
      furLight: '#3B3E4D',
      furDark: '#1C1D24',
      ink: '#17171E',
      earInner: '#C9838E',
      cheek: 'rgba(244, 134, 146, 0.45)',
      eyeColor: '#FFD24C',
      nose: '#E994A2'
    },
    charcoal: {
      fur: '#4E5361',
      furLight: '#6A7082',
      furDark: '#3A3E4A',
      ink: '#292C36',
      earInner: '#D699A2',
      cheek: 'rgba(244, 144, 150, 0.42)',
      eyeColor: '#F7E09E',
      nose: '#E59AA5'
    },
    tabby: {
      fur: '#C6CDD6',
      furLight: '#E1E6EC',
      furDark: '#9CA6B4',
      stripe: '#8590A0',
      ink: '#4C5260',
      earInner: '#EEAAB0',
      cheek: 'rgba(245, 145, 148, 0.46)',
      eyeColor: '#414652',
      nose: '#E8979F'
    },
    calico: {
      fur: '#FFF8EE',
      furLight: '#FFFFFF',
      furDark: '#F0E3D1',
      patchOrange: '#EE9548',
      patchDark: '#3D3942',
      bib: '#7CC5F2',
      bibTrim: '#EBF8FF',
      bell: '#F7C948',
      ink: '#4A3A34',
      earInner: '#F4A6AC',
      cheek: 'rgba(246, 148, 142, 0.46)',
      eyeColor: '#48382F',
      nose: '#EE9A9E'
    },
    kitten: {
      fur: '#F6A04D',
      furLight: '#FFC07A',
      furDark: '#DE8231',
      stripe: '#CC6B20',
      ink: '#6B3B1E',
      earInner: '#F7B0B0',
      cheek: 'rgba(244, 114, 108, 0.44)',
      eyeColor: '#362319',
      nose: '#E87E84'
    },
    mochi: {
      fur: '#F4E5CF',
      furLight: '#FFF5E7',
      furDark: '#E2CCA9',
      point: '#8E6852',
      ink: '#543D30',
      earInner: '#E5A3A1',
      cheek: 'rgba(242, 142, 138, 0.44)',
      eyeColor: '#5DAEE8',
      nose: '#B57B6A'
    },
    ginger: {
      fur: '#F2A354',
      furLight: '#FFD29E',
      furDark: '#D87D32',
      stripe: '#C66622',
      ink: '#6E3B1A',
      earInner: '#F5A6A2',
      cheek: 'rgba(242, 112, 104, 0.44)',
      eyeColor: '#4D9E63',
      nose: '#E58086'
    },
    tuxedo: {
      fur: '#343A4A',
      furLight: '#FFFDF8',
      furDark: '#232834',
      bib: '#FFFDF8',
      bow: '#F08A96',
      ink: '#1C202B',
      earInner: '#D9939D',
      cheek: 'rgba(244, 138, 146, 0.45)',
      eyeColor: '#A9DF7A',
      nose: '#EE9AA6'
    }
  };

  function getCatAnatomy(piece) {
    const sk = piece.shapeKey;

    if (sk === 'I4') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [[-0.50, -0.15], [-0.50, 0.21]],
        tuckedPaws: [],
        tailStart: [3.34, 0.08],
        tailCtrl: [3.58, -0.22],
        tailEnd: [3.32, -0.44]
      };
    }
    if (sk === 'I3') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [[-0.48, -0.14], [-0.48, 0.20]],
        tuckedPaws: [],
        tailStart: [2.34, 0.08],
        tailCtrl: [2.58, -0.22],
        tailEnd: [2.32, -0.44]
      };
    }
    if (sk === 'I2') {
      return {
        head: [0, 0],
        headScale: 0.98,
        silhouettePaws: [[-0.46, -0.12], [-0.46, 0.18]],
        tuckedPaws: [],
        tailStart: [1.34, 0.10],
        tailCtrl: [1.58, -0.16],
        tailEnd: [1.36, -0.38]
      };
    }
    if (sk === 'O4') {
      return {
        head: [0.5, 0.14],
        headScale: 1.18,
        earAnchorY: -0.34,
        silhouettePaws: [[0.20, 1.43], [0.80, 1.43]],
        tuckedPaws: [],
        tailStart: [1.34, 1.08],
        tailCtrl: [1.66, 0.78],
        tailEnd: [1.44, 0.42]
      };
    }
    if (sk === 'L3') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.20, 0.44], [0.20, 0.44]],
        tailStart: [1.34, 1.08],
        tailCtrl: [1.64, 0.74],
        tailEnd: [1.36, 0.48]
      };
    }
    if (sk === 'J4') {
      return {
        head: [1, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[0.78, 0.44], [1.22, 0.44]],
        tailStart: [-0.34, 2.04],
        tailCtrl: [-0.66, 1.66],
        tailEnd: [-0.34, 1.44]
      };
    }
    if (sk === 'L4') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.22, 0.44], [0.22, 0.44]],
        tailStart: [1.34, 2.04],
        tailCtrl: [1.66, 1.66],
        tailEnd: [1.34, 1.44]
      };
    }
    if (sk === 'T4') {
      return {
        head: [1, 0],
        headScale: 1.02,
        silhouettePaws: [[0.0, 0.43], [2.0, 0.43]],
        tuckedPaws: [],
        tailStart: [1.14, 1.36],
        tailCtrl: [1.56, 1.44],
        tailEnd: [1.62, 1.06]
      };
    }
    if (sk === 'Z4') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.18, 0.36], [0.20, 0.36]],
        tailStart: [2.34, 1.04],
        tailCtrl: [2.64, 0.68],
        tailEnd: [2.34, 0.48]
      };
    }
    if (sk === 'S4') {
      return {
        head: [2, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[1.80, 0.36], [2.18, 0.36]],
        tailStart: [-0.34, 1.04],
        tailCtrl: [-0.64, 0.68],
        tailEnd: [-0.34, 0.48]
      };
    }
    // --- Pentomino Cats (5-cell Grandmaster pieces!) ---
    if (sk === 'U5') {
      // Curled U-cradle cat: head at top-left [0,0], playful tail curling up from [2,0]!
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.18, 0.44], [0.20, 0.44]],
        tailStart: [2.06, -0.32],
        tailCtrl: [1.74, -0.62],
        tailEnd: [1.42, -0.36]
      };
    }
    if (sk === 'X5') {
      // Adorable Plus '+' sunbathing starfish cat: head top [1,0], outstretched paws left/right, tail bottom!
      return {
        head: [1, 0],
        headScale: 1.02,
        silhouettePaws: [[-0.44, 1.0], [2.44, 1.0]],
        tuckedPaws: [],
        tailStart: [1.14, 2.34],
        tailCtrl: [1.60, 2.38],
        tailEnd: [1.66, 2.00]
      };
    }
    if (sk === 'T5') {
      return {
        head: [1, 0],
        headScale: 1.02,
        silhouettePaws: [[0.0, 0.43], [2.0, 0.43]],
        tuckedPaws: [],
        tailStart: [1.16, 2.34],
        tailCtrl: [1.60, 2.36],
        tailEnd: [1.64, 1.98]
      };
    }
    if (sk === 'L5') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.20, 0.44], [0.20, 0.44]],
        tailStart: [1.34, 3.04],
        tailCtrl: [1.66, 2.66],
        tailEnd: [1.34, 2.44]
      };
    }
    if (sk === 'J5') {
      return {
        head: [1, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[0.78, 0.44], [1.22, 0.44]],
        tailStart: [-0.34, 3.04],
        tailCtrl: [-0.66, 2.66],
        tailEnd: [-0.34, 2.44]
      };
    }
    if (sk === 'Z5') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.18, 0.36], [0.20, 0.36]],
        tailStart: [2.34, 2.04],
        tailCtrl: [2.66, 1.66],
        tailEnd: [2.34, 1.46]
      };
    }
    if (sk === 'S5') {
      return {
        head: [2, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[1.80, 0.36], [2.18, 0.36]],
        tailStart: [-0.34, 2.04],
        tailCtrl: [-0.66, 1.66],
        tailEnd: [-0.34, 1.46]
      };
    }
    if (sk === 'P5') {
      return {
        head: [0.5, 0.14],
        headScale: 1.12,
        earAnchorY: -0.34,
        silhouettePaws: [],
        tuckedPaws: [[0.22, 0.68], [0.78, 0.68]],
        tailStart: [0.34, 2.10],
        tailCtrl: [0.74, 2.20],
        tailEnd: [0.80, 1.82]
      };
    }
    if (sk === 'Q5') {
      return {
        head: [0.5, 0.14],
        headScale: 1.12,
        earAnchorY: -0.34,
        silhouettePaws: [],
        tuckedPaws: [[0.22, 0.68], [0.78, 0.68]],
        tailStart: [0.66, 2.10],
        tailCtrl: [0.26, 2.20],
        tailEnd: [0.20, 1.82]
      };
    }
    if (sk === 'V5') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.20, 0.44], [0.20, 0.44]],
        tailStart: [2.34, 2.06],
        tailCtrl: [2.64, 1.68],
        tailEnd: [2.34, 1.46]
      };
    }
    if (sk === 'W5') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[-0.20, 0.44], [0.20, 0.44]],
        tailStart: [2.34, 2.06],
        tailCtrl: [2.64, 1.68],
        tailEnd: [2.34, 1.46]
      };
    }
    if (sk === 'F5') {
      return {
        head: [1, 0],
        headScale: 1.0,
        silhouettePaws: [[-0.42, 1.0]],
        tuckedPaws: [],
        tailStart: [1.14, 2.34],
        tailCtrl: [1.60, 2.38],
        tailEnd: [1.64, 1.98]
      };
    }
    if (sk === 'Y5') {
      return {
        head: [0, 0],
        headScale: 1.0,
        silhouettePaws: [[1.42, 1.0]],
        tuckedPaws: [],
        tailStart: [0.16, 3.34],
        tailCtrl: [0.58, 3.34],
        tailEnd: [0.60, 2.96]
      };
    }
    if (sk === 'N5') {
      return {
        head: [1, 0],
        headScale: 1.0,
        silhouettePaws: [],
        tuckedPaws: [[0.80, 0.44], [1.20, 0.44]],
        tailStart: [0.16, 3.34],
        tailCtrl: [0.58, 3.34],
        tailEnd: [0.60, 2.96]
      };
    }
    // K1 (Tiny Orange Kitten)
    return {
      head: [0, 0],
      headScale: 0.96,
      silhouettePaws: [[-0.24, 0.44], [0.24, 0.44]],
      tuckedPaws: [],
      tailStart: [0.35, 0.18],
      tailCtrl: [0.62, -0.02],
      tailEnd: [0.50, -0.28]
    };
  }

  function traceUnifiedBodyCells(c, piece, S) {
    const cells = piece.baseCells;
    const cx0 = piece.baseW * 0.5 - 0.5;
    const cy0 = piece.baseH * 0.5 - 0.5;
    const inset = S * 0.055;
    const cw = S - inset * 2;
    const r = S * 0.34;
    const cellSet = new Set(cells.map(([x, y]) => `${x},${y}`));

    for (let i = 0; i < cells.length; i++) {
      const [x, y] = cells[i];
      const px = (x - cx0) * S - cw * 0.5;
      const py = (y - cy0) * S - cw * 0.5;
      const rad = Math.min(r, cw * 0.5);
      c.moveTo(px + rad, py);
      c.arcTo(px + cw, py, px + cw, py + cw, rad);
      c.arcTo(px + cw, py + cw, px, py + cw, rad);
      c.arcTo(px, py + cw, px, py, rad);
      c.arcTo(px, py, px + cw, py, rad);
      c.closePath();
    }

    for (let i = 0; i < cells.length; i++) {
      const [x, y] = cells[i];
      const px = (x - cx0) * S;
      const py = (y - cy0) * S;

      if (cellSet.has(`${x + 1},${y}`)) {
        c.rect(px, py - cw * 0.5, S, cw);
      }
      if (cellSet.has(`${x},${y + 1}`)) {
        c.rect(px - cw * 0.5, py, cw, S);
      }
      if (
        cellSet.has(`${x + 1},${y}`) &&
        cellSet.has(`${x},${y + 1}`) &&
        cellSet.has(`${x + 1},${y + 1}`)
      ) {
        c.rect(px, py, S, S);
      }
    }
  }

  function getEarTriangles(anatomy, piece, S) {
    const cx0 = piece.baseW * 0.5 - 0.5;
    const cy0 = piece.baseH * 0.5 - 0.5;
    const hx = (anatomy.head[0] - cx0) * S;
    const hy = (anatomy.head[1] - cy0) * S;
    const hs = anatomy.headScale;

    const earSpread = S * 0.27 * hs;
    const earBaseY =
      anatomy.earAnchorY !== undefined
        ? (anatomy.earAnchorY - cy0) * S
        : hy - S * 0.31 * hs;
    const earH = S * 0.25 * hs;
    const earW = S * 0.18 * hs;

    return [
      {
        tip: [hx - earSpread - earW * 0.32, earBaseY - earH],
        base1: [hx - earSpread - earW * 0.85, earBaseY + earH * 0.32],
        base2: [hx - earSpread + earW * 0.72, earBaseY - earH * 0.02]
      },
      {
        tip: [hx + earSpread + earW * 0.32, earBaseY - earH],
        base1: [hx + earSpread - earW * 0.72, earBaseY - earH * 0.02],
        base2: [hx + earSpread + earW * 0.85, earBaseY + earH * 0.32]
      }
    ];
  }

  function traceEarPath(c, ear) {
    c.beginPath();
    c.moveTo(ear.base1[0], ear.base1[1]);
    c.quadraticCurveTo(
      (ear.base1[0] + ear.tip[0]) * 0.5 - 2,
      (ear.base1[1] + ear.tip[1]) * 0.5 - 2,
      ear.tip[0],
      ear.tip[1]
    );
    c.quadraticCurveTo(
      (ear.base2[0] + ear.tip[0]) * 0.5 + 2,
      (ear.base2[1] + ear.tip[1]) * 0.5 - 2,
      ear.base2[0],
      ear.base2[1]
    );
    c.closePath();
  }

  function drawSilhouettePass(c, piece, anatomy, ears, S, tailWag, mode, strokeColor, fillColor, extraWidth) {
    const cx0 = piece.baseW * 0.5 - 0.5;
    const cy0 = piece.baseH * 0.5 - 0.5;

    const tsX = (anatomy.tailStart[0] - cx0) * S;
    const tsY = (anatomy.tailStart[1] - cy0) * S;
    const tcX = (anatomy.tailCtrl[0] - cx0) * S + tailWag * S * 0.055;
    const tcY = (anatomy.tailCtrl[1] - cy0) * S + tailWag * S * 0.028;
    const teX = (anatomy.tailEnd[0] - cx0) * S + tailWag * S * 0.10;
    const teY = (anatomy.tailEnd[1] - cy0) * S + tailWag * S * 0.045;

    const tailThick = piece.type === 'kitten' ? S * 0.14 : S * 0.17;
    c.lineCap = 'round';
    c.lineJoin = 'round';

    c.beginPath();
    c.moveTo(tsX, tsY);
    c.quadraticCurveTo(tcX, tcY, teX, teY);
    if (mode === 'strokeAndFill' || mode === 'strokeOnly') {
      c.strokeStyle = strokeColor;
      c.lineWidth = tailThick + extraWidth;
      c.stroke();
    } else if (mode === 'fillOnly') {
      c.strokeStyle = fillColor;
      c.lineWidth = tailThick;
      c.stroke();
    }

    for (const ear of ears) {
      traceEarPath(c, ear);
      if (mode === 'strokeAndFill') {
        c.strokeStyle = strokeColor;
        c.lineWidth = extraWidth;
        c.stroke();
        c.fillStyle = fillColor;
        c.fill();
      } else if (mode === 'strokeOnly') {
        c.strokeStyle = strokeColor;
        c.lineWidth = extraWidth;
        c.stroke();
      } else {
        c.fillStyle = fillColor;
        c.fill();
      }
    }

    const isHorizontalPaw = piece.shapeKey === 'I4' || piece.shapeKey === 'I3' || piece.shapeKey === 'I2';
    const pawRx = isHorizontalPaw ? S * 0.15 : S * 0.115;
    const pawRy = isHorizontalPaw ? S * 0.095 : S * 0.088;
    for (const [pxu, pyu] of anatomy.silhouettePaws) {
      const px = (pxu - cx0) * S;
      const py = (pyu - cy0) * S;
      c.beginPath();
      c.ellipse(px, py, pawRx, pawRy, 0, 0, Math.PI * 2);
      if (mode === 'strokeAndFill') {
        c.strokeStyle = strokeColor;
        c.lineWidth = extraWidth;
        c.stroke();
        c.fillStyle = fillColor;
        c.fill();
      } else if (mode === 'strokeOnly') {
        c.strokeStyle = strokeColor;
        c.lineWidth = extraWidth;
        c.stroke();
      } else {
        c.fillStyle = fillColor;
        c.fill();
      }
    }

    c.beginPath();
    traceUnifiedBodyCells(c, piece, S);
    if (mode === 'strokeAndFill') {
      c.strokeStyle = strokeColor;
      c.lineWidth = extraWidth;
      c.stroke();
      c.fillStyle = fillColor;
      c.fill();
    } else if (mode === 'strokeOnly') {
      c.strokeStyle = strokeColor;
      c.lineWidth = extraWidth;
      c.stroke();
    } else {
      c.fillStyle = fillColor;
      c.fill();
    }
  }

  function drawFurMarkings(c, piece, anatomy, pal, S, tailWag) {
    const cx0 = piece.baseW * 0.5 - 0.5;
    const cy0 = piece.baseH * 0.5 - 0.5;
    const cells = piece.baseCells;
    const hx = (anatomy.head[0] - cx0) * S;
    const hy = (anatomy.head[1] - cy0) * S;

    c.save();
    c.beginPath();
    traceUnifiedBodyCells(c, piece, S);
    c.clip('nonzero');

    const minX = -piece.baseW * 0.5 * S;
    const minY = -piece.baseH * 0.5 * S;
    const bw = piece.baseW * S;
    const bh = piece.baseH * S;

    const shadeGrad = c.createLinearGradient(minX, minY, minX + bw * 0.7, minY + bh);
    shadeGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    shadeGrad.addColorStop(0.6, 'rgba(255, 255, 255, 0)');
    shadeGrad.addColorStop(1, 'rgba(25, 14, 18, 0.14)');
    c.fillStyle = shadeGrad;
    c.fillRect(minX - 10, minY - 10, bw + 20, bh + 20);

    if (piece.type === 'calico') {
      c.fillStyle = pal.patchOrange;
      c.beginPath();
      c.ellipse(hx - S * 0.28 * anatomy.headScale, hy - S * 0.16, S * 0.34, S * 0.28, -0.35, 0, Math.PI * 2);
      c.fill();

      c.fillStyle = pal.patchDark;
      c.beginPath();
      c.ellipse(hx + S * 0.32 * anatomy.headScale, hy - S * 0.18, S * 0.30, S * 0.24, 0.3, 0, Math.PI * 2);
      c.fill();

      cells.forEach(([x, y], idx) => {
        if (idx === 0) return;
        const px = (x - cx0) * S;
        const py = (y - cy0) * S;
        c.fillStyle = idx % 2 === 1 ? pal.patchOrange : pal.patchDark;
        c.beginPath();
        c.ellipse(px + (idx % 2 === 1 ? S * 0.16 : -S * 0.14), py + S * 0.16, S * 0.33, S * 0.25, idx * 0.3, 0, Math.PI * 2);
        c.fill();
      });
    } else if (piece.type === 'tabby' || piece.type === 'ginger') {
      c.fillStyle = pal.furLight;
      c.beginPath();
      c.ellipse(hx, hy + S * 0.12, S * 0.26, S * 0.19, 0, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = pal.stripe;
      c.lineCap = 'round';
      c.lineWidth = Math.max(2.4, S * 0.05);

      for (let s = -1; s <= 1; s++) {
        c.beginPath();
        c.moveTo(hx + s * S * 0.1, hy - S * 0.35);
        c.lineTo(hx + s * S * 0.075, hy - S * 0.21);
        c.stroke();
      }

      cells.forEach(([x, y]) => {
        if (Math.hypot(x - anatomy.head[0], y - anatomy.head[1]) < 0.45) return;
        const px = (x - cx0) * S;
        const py = (y - cy0) * S;
        for (let k = -1; k <= 1; k++) {
          c.beginPath();
          c.moveTo(px - S * 0.23, py + k * S * 0.16 - S * 0.04);
          c.quadraticCurveTo(px, py + k * S * 0.16 + S * 0.04, px + S * 0.23, py + k * S * 0.16 - S * 0.04);
          c.stroke();
        }
      });
    } else if (piece.type === 'kitten') {
      c.fillStyle = pal.furLight;
      c.beginPath();
      c.ellipse(hx, hy + S * 0.14, S * 0.26, S * 0.18, 0, 0, Math.PI * 2);
      c.fill();

      c.strokeStyle = pal.stripe;
      c.lineCap = 'round';
      c.lineWidth = Math.max(2.4, S * 0.048);
      for (let s = -1; s <= 1; s++) {
        c.beginPath();
        c.moveTo(hx + s * S * 0.11, hy - S * 0.37);
        c.lineTo(hx + s * S * 0.08, hy - S * 0.23);
        c.stroke();
      }
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(hx + side * S * 0.37, hy - S * 0.03);
        c.lineTo(hx + side * S * 0.27, hy);
        c.moveTo(hx + side * S * 0.37, hy + S * 0.07);
        c.lineTo(hx + side * S * 0.27, hy + S * 0.08);
        c.stroke();
      }
    } else if (piece.type === 'charcoal') {
      c.fillStyle = pal.furLight;
      c.beginPath();
      c.ellipse(hx, hy + S * 0.13, S * 0.22, S * 0.15, 0, 0, Math.PI * 2);
      c.fill();

      const g = c.createRadialGradient(hx, hy, S * 0.2, hx, hy + S * 1.4, S * 2.4);
      g.addColorStop(0, 'rgba(130, 140, 165, 0.14)');
      g.addColorStop(1, 'rgba(20, 22, 30, 0.20)');
      c.fillStyle = g;
      c.fillRect(minX - 10, minY - 10, bw + 20, bh + 20);
    } else if (piece.type === 'black') {
      c.fillStyle = 'rgba(132, 140, 178, 0.13)';
      c.beginPath();
      c.ellipse(0, -S * 0.16, bw * 0.42, S * 0.13, 0, 0, Math.PI * 2);
      c.fill();
    } else if (piece.type === 'mochi') {
      const maskGrad = c.createRadialGradient(hx, hy + S * 0.02, S * 0.04, hx, hy + S * 0.02, S * 0.34);
      maskGrad.addColorStop(0, 'rgba(142, 104, 82, 0.56)');
      maskGrad.addColorStop(0.7, 'rgba(142, 104, 82, 0.22)');
      maskGrad.addColorStop(1, 'rgba(142, 104, 82, 0)');
      c.fillStyle = maskGrad;
      c.beginPath();
      c.arc(hx, hy + S * 0.02, S * 0.36, 0, Math.PI * 2);
      c.fill();
    } else if (piece.type === 'tuxedo') {
      // Crisp white tuxedo muzzle & soft white shirt-front belly
      c.fillStyle = pal.bib;
      c.beginPath();
      c.ellipse(hx, hy + S * 0.14, S * 0.23, S * 0.17, 0, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.ellipse(hx, hy + S * 0.44, S * 0.25, S * 0.26, 0, 0, Math.PI * 2);
      c.fill();
    }

    // Glossy squishy jelly highlights on upper cell lobes
    c.fillStyle =
      piece.type === 'black' || piece.type === 'charcoal' || piece.type === 'tuxedo'
        ? 'rgba(255, 255, 255, 0.11)'
        : 'rgba(255, 255, 255, 0.26)';
    for (let i = 0; i < cells.length; i++) {
      const [x, y] = cells[i];
      const px = (x - cx0) * S;
      const py = (y - cy0) * S;
      c.beginPath();
      c.ellipse(px - S * 0.18, py - S * 0.26, S * 0.125, S * 0.046, -0.35, 0, Math.PI * 2);
      c.fill();
    }

    c.restore();

    // Ear interiors
    const ears = getEarTriangles(anatomy, piece, S);
    for (const ear of ears) {
      if (piece.type === 'mochi') {
        traceEarPath(c, ear);
        c.fillStyle = pal.point;
        c.fill();
      }
      const cx = (ear.tip[0] + ear.base1[0] + ear.base2[0]) / 3;
      const cy = (ear.tip[1] + ear.base1[1] + ear.base2[1]) / 3;
      c.beginPath();
      c.moveTo(cx + (ear.tip[0] - cx) * 0.56, cy + (ear.tip[1] - cy) * 0.56);
      c.lineTo(cx + (ear.base1[0] - cx) * 0.52, cy + (ear.base1[1] - cy) * 0.52);
      c.lineTo(cx + (ear.base2[0] - cx) * 0.52, cy + (ear.base2[1] - cy) * 0.52);
      c.closePath();
      c.fillStyle = pal.earInner;
      c.fill();
    }

    // Tail tip accents
    const tsX = (anatomy.tailStart[0] - cx0) * S;
    const tsY = (anatomy.tailStart[1] - cy0) * S;
    const tcX = (anatomy.tailCtrl[0] - cx0) * S + tailWag * S * 0.055;
    const tcY = (anatomy.tailCtrl[1] - cy0) * S + tailWag * S * 0.028;
    const teX = (anatomy.tailEnd[0] - cx0) * S + tailWag * S * 0.10;
    const teY = (anatomy.tailEnd[1] - cy0) * S + tailWag * S * 0.045;

    if (piece.type === 'mochi') {
      c.strokeStyle = pal.point;
      c.lineWidth = S * 0.14;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo((tsX + tcX + teX) / 3, (tsY + tcY + teY) / 3);
      c.quadraticCurveTo(tcX, tcY, teX, teY);
      c.stroke();
    } else if (piece.type === 'tabby' || piece.type === 'ginger') {
      for (const t of [0.42, 0.72]) {
        const bx = (1 - t) * (1 - t) * tsX + 2 * (1 - t) * t * tcX + t * t * teX;
        const by = (1 - t) * (1 - t) * tsY + 2 * (1 - t) * t * tcY + t * t * teY;
        c.beginPath();
        c.arc(bx, by, S * 0.046, 0, Math.PI * 2);
        c.fillStyle = pal.stripe;
        c.fill();
      }
    } else if (piece.type === 'tuxedo') {
      // Cute snowy white tail tip!
      c.fillStyle = pal.bib;
      c.beginPath();
      c.arc(teX, teY, S * 0.075, 0, Math.PI * 2);
      c.fill();
    }

    // Paw details (pink toe beans, white tuxedo mittens, cozy tucked chest paws)
    if (piece.type === 'black') {
      c.fillStyle = 'rgba(235, 165, 178, 0.78)';
      for (const [pxu, pyu] of anatomy.silhouettePaws) {
        const px = (pxu - cx0) * S - S * 0.025;
        const py = (pyu - cy0) * S;
        c.beginPath();
        c.arc(px, py, S * 0.033, 0, Math.PI * 2);
        c.fill();
      }
    } else if (piece.type === 'tuxedo') {
      c.fillStyle = pal.bib;
      for (const [pxu, pyu] of anatomy.silhouettePaws) {
        const px = (pxu - cx0) * S;
        const py = (pyu - cy0) * S;
        c.beginPath();
        c.ellipse(px, py, S * 0.08, S * 0.06, 0, 0, Math.PI * 2);
        c.fill();
      }
    } else if (piece.type === 'kitten' || piece.type === 'ginger') {
      c.fillStyle = 'rgba(255, 226, 200, 0.85)';
      for (const [pxu, pyu] of anatomy.silhouettePaws) {
        const px = (pxu - cx0) * S;
        const py = (pyu - cy0) * S + S * 0.01;
        c.beginPath();
        c.ellipse(px, py, S * 0.06, S * 0.042, 0, 0, Math.PI * 2);
        c.fill();
      }
    }

    if (anatomy.tuckedPaws.length > 0 && piece.type !== 'calico') {
      for (const [pxu, pyu] of anatomy.tuckedPaws) {
        const px = (pxu - cx0) * S;
        const py = (pyu - cy0) * S;
        c.fillStyle = piece.type === 'mochi' ? pal.point : pal.furLight;
        c.strokeStyle = pal.ink;
        c.lineWidth = Math.max(1.4, S * 0.024);
        c.beginPath();
        c.ellipse(px, py, S * 0.105, S * 0.07, 0, 0, Math.PI * 2);
        c.fill();
        c.stroke();
      }
    }

    // Dapper Tuxedo Cat pastel coral bow-tie!
    if (piece.type === 'tuxedo') {
      const hs = anatomy.headScale;
      const by = hy + S * 0.28 * hs;
      const bw2 = S * 0.14 * hs;
      const bh2 = S * 0.08 * hs;
      c.fillStyle = pal.bow;
      c.strokeStyle = '#9E4552';
      c.lineWidth = 1.5;
      c.beginPath();
      c.moveTo(hx, by);
      c.lineTo(hx - bw2, by - bh2);
      c.lineTo(hx - bw2, by + bh2);
      c.closePath();
      c.moveTo(hx, by);
      c.lineTo(hx + bw2, by - bh2);
      c.lineTo(hx + bw2, by + bh2);
      c.closePath();
      c.fill();
      c.stroke();
      c.beginPath();
      c.arc(hx, by, S * 0.042 * hs, 0, Math.PI * 2);
      c.fill();
      c.stroke();
    }

    // Calico Cat signature sky-blue stitched bib & golden bell!
    if (piece.type === 'calico') {
      const hs = anatomy.headScale;
      const bibY = hy + S * 0.26 * hs;
      const bibW = S * 0.32 * hs;
      const bibH = S * 0.22 * hs;

      c.fillStyle = 'rgba(72, 52, 42, 0.14)';
      c.beginPath();
      c.moveTo(hx - bibW, bibY + 2);
      c.quadraticCurveTo(hx, bibY + bibH * 1.42, hx + bibW, bibY + 2);
      c.quadraticCurveTo(hx, bibY + bibH * 0.35, hx - bibW, bibY + 2);
      c.fill();

      c.fillStyle = pal.bib;
      c.strokeStyle = '#4B8BB5';
      c.lineWidth = Math.max(1.7, S * 0.028);
      c.beginPath();
      c.moveTo(hx - bibW, bibY);
      c.quadraticCurveTo(hx, bibY + bibH * 1.36, hx + bibW, bibY);
      c.quadraticCurveTo(hx, bibY + bibH * 0.28, hx - bibW, bibY);
      c.closePath();
      c.fill();
      c.stroke();

      c.save();
      c.strokeStyle = pal.bibTrim;
      c.lineWidth = 1.5;
      c.setLineDash([3.2, 3.2]);
      c.beginPath();
      c.moveTo(hx - bibW * 0.72, bibY + bibH * 0.28);
      c.quadraticCurveTo(hx, bibY + bibH * 1.04, hx + bibW * 0.72, bibY + bibH * 0.28);
      c.stroke();
      c.restore();

      const bellY = bibY + bibH * 0.28;
      c.fillStyle = pal.bell;
      c.strokeStyle = '#B07D1E';
      c.lineWidth = 1.5;
      c.beginPath();
      c.arc(hx, bellY, S * 0.066 * hs, 0, Math.PI * 2);
      c.fill();
      c.stroke();

      c.fillStyle = '#FFF7D0';
      c.beginPath();
      c.arc(hx - S * 0.02 * hs, bellY - S * 0.02 * hs, S * 0.021 * hs, 0, Math.PI * 2);
      c.fill();
    }
  }

  function drawCatFace(c, piece, anatomy, pal, S) {
    const cx0 = piece.baseW * 0.5 - 0.5;
    const cy0 = piece.baseH * 0.5 - 0.5;
    const hx = (anatomy.head[0] - cx0) * S;
    const hy = (anatomy.head[1] - cy0) * S;
    const hs = anatomy.headScale;

    const eyeSpacing = S * 0.165 * hs;
    const eyeY = hy - S * 0.02 * hs;
    const eyeR = (piece.type === 'kitten' ? S * 0.092 : S * 0.068) * hs;

    const isHappy = state.won || piece.happyTimer > 0;
    const isWorried = piece.isInvalidHover || piece.startledTimer > 0;
    const isBlinking = piece.blinkProgress > 0.55;
    const isSleepingFixed = piece.fixed && !state.won && !isHappy;
    const isDarkCoat = piece.type === 'black' || piece.type === 'charcoal' || piece.type === 'tuxedo';

    c.fillStyle = pal.cheek;
    c.beginPath();
    c.ellipse(hx - eyeSpacing * 1.38, eyeY + S * 0.1 * hs, S * 0.078 * hs, S * 0.046 * hs, 0, 0, Math.PI * 2);
    c.ellipse(hx + eyeSpacing * 1.38, eyeY + S * 0.1 * hs, S * 0.078 * hs, S * 0.046 * hs, 0, 0, Math.PI * 2);
    c.fill();

    const lineCol = isDarkCoat ? '#FFF6DE' : pal.ink;

    for (const side of [-1, 1]) {
      const ex = hx + side * eyeSpacing;
      const ey = eyeY;

      if (isWorried) {
        c.strokeStyle = lineCol;
        c.lineWidth = Math.max(2.1, S * 0.036);
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.beginPath();
        c.moveTo(ex - side * eyeR * 0.7, ey - eyeR * 0.65);
        c.lineTo(ex + side * eyeR * 0.65, ey);
        c.lineTo(ex - side * eyeR * 0.7, ey + eyeR * 0.65);
        c.stroke();
      } else if (isHappy) {
        c.strokeStyle = lineCol;
        c.lineWidth = Math.max(2.3, S * 0.038);
        c.lineCap = 'round';
        c.beginPath();
        c.arc(ex, ey + eyeR * 0.35, eyeR * 0.92, Math.PI * 1.15, Math.PI * 1.85);
        c.stroke();
      } else if (isBlinking || isSleepingFixed) {
        // Peaceful closed snoozing curve for blinking or sleeping fixed anchor cats!
        c.strokeStyle = lineCol;
        c.lineWidth = Math.max(2.0, S * 0.034);
        c.lineCap = 'round';
        c.beginPath();
        c.moveTo(ex - eyeR * 0.85, ey + eyeR * 0.08);
        c.quadraticCurveTo(ex, ey + eyeR * 0.62, ex + eyeR * 0.85, ey + eyeR * 0.08);
        c.stroke();
      } else if (piece.type === 'tabby' && !piece.isDragging) {
        c.strokeStyle = pal.eyeColor;
        c.lineWidth = Math.max(2.3, S * 0.036);
        c.lineCap = 'round';
        c.beginPath();
        c.arc(ex, ey + eyeR * 0.25, eyeR * 0.86, Math.PI * 1.14, Math.PI * 1.86);
        c.stroke();
      } else {
        const lookDist = eyeR * 0.34;
        const px = ex + piece.pupilX * lookDist;
        const py = ey + piece.pupilY * lookDist;

        if (isDarkCoat || piece.type === 'ginger') {
          c.fillStyle = pal.eyeColor;
          c.beginPath();
          c.arc(ex, ey, eyeR * 1.05, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#191820';
          c.beginPath();
          c.ellipse(px, py, eyeR * 0.52, eyeR * 0.68, 0, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#FFFFFF';
          c.beginPath();
          c.arc(px - eyeR * 0.25, py - eyeR * 0.28, eyeR * 0.28, 0, Math.PI * 2);
          c.fill();
        } else {
          c.fillStyle = pal.eyeColor;
          c.beginPath();
          c.arc(px, py, eyeR, 0, Math.PI * 2);
          c.fill();

          c.fillStyle = '#FFFFFF';
          c.beginPath();
          c.arc(px - eyeR * 0.32, py - eyeR * 0.32, eyeR * 0.34, 0, Math.PI * 2);
          c.fill();

          if (piece.type === 'kitten' || piece.type === 'mochi') {
            c.beginPath();
            c.arc(px + eyeR * 0.3, py + eyeR * 0.28, eyeR * 0.16, 0, Math.PI * 2);
            c.fill();
          }
        }

        if (piece.type === 'charcoal') {
          c.strokeStyle = '#232630';
          c.lineWidth = Math.max(2.5, S * 0.042);
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(ex - side * eyeR * 0.85, ey - eyeR * 0.58);
          c.lineTo(ex + side * eyeR * 0.92, ey - eyeR * 1.18);
          c.stroke();
        }
      }
    }

    const noseY = eyeY + S * 0.072 * hs;
    const nw = S * 0.044 * hs;
    c.fillStyle = pal.nose;
    c.beginPath();
    c.moveTo(hx - nw, noseY - nw * 0.45);
    c.lineTo(hx + nw, noseY - nw * 0.45);
    c.lineTo(hx, noseY + nw * 0.72);
    c.closePath();
    c.fill();

    const mouthCol = piece.type === 'black' || piece.type === 'charcoal' ? '#E9D9D0' : pal.ink;
    c.strokeStyle = mouthCol;
    c.lineWidth = Math.max(1.6, S * 0.025);
    c.lineCap = 'round';
    c.lineJoin = 'round';

    const my = noseY + nw * 0.85;
    if (isWorried) {
      c.beginPath();
      c.arc(hx, my + nw * 0.65, nw * 0.65, 0, Math.PI * 2);
      c.stroke();
    } else if (piece.type === 'charcoal' && !isHappy && !isSleepingFixed) {
      c.beginPath();
      c.moveTo(hx - nw * 1.15, my + nw * 0.75);
      c.quadraticCurveTo(hx, my - nw * 0.25, hx + nw * 1.15, my + nw * 0.75);
      c.stroke();
    } else {
      c.beginPath();
      c.moveTo(hx - nw * 1.45, my + nw * 0.3);
      c.quadraticCurveTo(hx - nw * 0.7, my + nw * 1.25, hx, my + nw * 0.12);
      c.quadraticCurveTo(hx + nw * 0.7, my + nw * 1.25, hx + nw * 1.45, my + nw * 0.3);
      c.stroke();
    }

    const whiskerCol = piece.type === 'black' ? 'rgba(240, 232, 224, 0.46)' : 'rgba(78, 58, 48, 0.36)';
    c.strokeStyle = whiskerCol;
    c.lineWidth = Math.max(1.1, S * 0.017);
    c.lineCap = 'round';
    for (const side of [-1, 1]) {
      const wx1 = hx + side * S * 0.24 * hs;
      const wx2 = hx + side * S * 0.41 * hs;
      c.beginPath();
      c.moveTo(wx1, noseY + S * 0.01 * hs);
      c.lineTo(wx2, noseY - S * 0.03 * hs);
      c.moveTo(wx1, noseY + S * 0.065 * hs);
      c.lineTo(wx2, noseY + S * 0.085 * hs);
      c.stroke();
    }
  }

  function drawInvalidOverlay(c, piece, S) {
    c.save();
    c.beginPath();
    traceUnifiedBodyCells(c, piece, S);
    c.clip('nonzero');

    const minX = -piece.baseW * 0.5 * S - 20;
    const minY = -piece.baseH * 0.5 * S - 20;
    const span = (piece.baseW + piece.baseH) * S + 40;

    c.fillStyle = 'rgba(232, 62, 62, 0.34)';
    c.fillRect(minX, minY, span, span);

    const stripeSpacing = 17;
    const scroll = (state.time * 28) % stripeSpacing;
    c.strokeStyle = 'rgba(225, 42, 48, 0.66)';
    c.lineWidth = 7;

    for (let d = -span; d < span * 2; d += stripeSpacing) {
      c.beginPath();
      c.moveTo(minX + d + scroll, minY);
      c.lineTo(minX + d + scroll - span, minY + span);
      c.stroke();
    }
    c.restore();
  }

  function drawFixedAnchorDecor(c, piece, S) {
    if (!piece.fixed || state.won) return;

    const b = piece.getBounds(piece.rotation);
    const bx = piece.posX.x + b.w * S * 0.28;
    const by = piece.posY.x - b.h * S * 0.34;

    c.save();
    for (let i = 0; i < 2; i++) {
      const cycle = (state.time * 0.46 + i * 0.5 + piece.id * 0.23) % 1;
      const alpha = Math.sin(cycle * Math.PI) * 0.72;
      const zx = bx + cycle * 12 + Math.sin(cycle * 5 + i) * 3;
      const zy = by - cycle * 18;
      c.fillStyle = `rgba(98, 60, 52, ${alpha})`;
      c.font = `800 ${Math.round(10 + cycle * 4)}px "SF Pro Rounded", "Nunito", sans-serif`;
      c.fillText('z', zx, zy);
    }
    c.restore();
  }

  function drawCatPiece(piece) {
    const S = state.cellSize;
    const pal = CAT_PALETTES[piece.type] || CAT_PALETTES.calico;
    const anatomy = getCatAnatomy(piece);
    const ears = getEarTriangles(anatomy, piece, S);

    const breath = 1 + Math.sin(state.time * 2.3 + piece.breathPhase) * 0.015;
    let winWiggle = 0;
    let winSquishX = 1;
    let winSquishY = 1;
    let winJumpY = 0;

    if (state.won) {
      const pulse = Math.sin(state.time * 7.2 + piece.id * 0.45);
      winWiggle = Math.sin(state.time * 6.5 + piece.id * 0.6) * 0.045;
      winSquishX = 1 + pulse * 0.055;
      winSquishY = 1 - pulse * 0.055;
      winJumpY = -Math.abs(Math.sin(state.time * 4.2 + piece.id * 0.5)) * 4.5;
    }

    let hintBoost = 1;
    if (state.hint && state.hint.pieceId === piece.id) {
      hintBoost = 1 + Math.sin(state.time * 7.5) * 0.045;
    }

    const tailSpeed = state.won ? 9.0 : piece.isDragging ? 6.5 : piece.fixed ? 1.1 : 2.2;
    const tailAmp = state.won ? 1.5 : piece.isDragging ? 1.2 : piece.fixed ? 0.35 : 0.7;
    const tailWag = Math.sin(state.time * tailSpeed + piece.tailPhase) * tailAmp;

    const scale = piece.baseScale.x * hintBoost;
    const sx = Math.max(0.62, Math.min(1.42, piece.scaleX.x * breath * winSquishX));
    const sy = Math.max(0.62, Math.min(1.42, piece.scaleY.x * (2 - breath) * winSquishY));

    const restingTilt = piece.placed || piece.isDragging ? 0 : piece.homeTilt;
    const rot = piece.angle.x + piece.wobbleAngle.x + restingTilt + winWiggle;

    const liftAmt = piece.lift.x;
    const drawX = piece.posX.x + piece.nudgeX.x;
    const drawY = piece.posY.x + piece.nudgeY.x - liftAmt * 7 + winJumpY;

    const outlineW = Math.max(7.5, S * 0.14);
    const inkW = Math.max(3.2, S * 0.056);

    ctx.save();
    ctx.translate(drawX, drawY);

    const shX = Math.max(-0.22, Math.min(0.22, piece.skewX.x));
    const shY = Math.max(-0.22, Math.min(0.22, piece.skewY.x));
    ctx.transform(1, shY, shX, 1, 0, 0);

    // Pass 1: Soft shadow
    const shOffX = 3 + liftAmt * 8;
    const shOffY = 5 + liftAmt * 14;
    ctx.save();
    ctx.translate(shOffX, shOffY);
    ctx.rotate(rot);
    ctx.scale(scale * sx, scale * sy);
    const shCol = `rgba(92, 54, 34, ${piece.isDragging ? 0.17 : 0.19})`;
    drawSilhouettePass(ctx, piece, anatomy, ears, S, tailWag, 'strokeAndFill', shCol, shCol, outlineW + liftAmt * 3);
    ctx.restore();

    ctx.rotate(rot);
    ctx.scale(scale * sx, scale * sy);

    // Progressive Hint glow halo around highlighted cat
    if (state.hint && state.hint.pieceId === piece.id) {
      const glowCol =
        state.hint.mode === 'remove'
          ? 'rgba(246, 134, 86, 0.58)'
          : 'rgba(255, 206, 86, 0.65)';
      drawSilhouettePass(ctx, piece, anatomy, ears, S, tailWag, 'strokeOnly', glowCol, glowCol, outlineW + 10);
    }

    // Pass 2: Thick soft white sticker outline
    const stickerCol = piece.fixed ? '#FFFBF3' : '#FFFDF9';
    drawSilhouettePass(ctx, piece, anatomy, ears, S, tailWag, 'strokeAndFill', stickerCol, stickerCol, outlineW);

    // Pass 3: Hand-drawn dark cartoon ink line
    drawSilhouettePass(ctx, piece, anatomy, ears, S, tailWag, 'strokeOnly', pal.ink, pal.ink, inkW);

    // Pass 4: Seamless base fur fill
    drawSilhouettePass(ctx, piece, anatomy, ears, S, tailWag, 'fillOnly', pal.fur, pal.fur, 0);

    // Pass 5: Clipped fur patterns, tabby stripes, calico bib, tuxedo bow, jelly shine
    drawFurMarkings(ctx, piece, anatomy, pal, S, tailWag);

    // Pass 6: Seamless red diagonal-striped warning overlay if invalid
    if (piece.isInvalidHover) {
      drawInvalidOverlay(ctx, piece, S);
    }

    // Pass 7: Expressive face
    drawCatFace(ctx, piece, anatomy, pal, S);

    ctx.restore();

    // Floating Zzz snooze decor on fixed sleeping cats
    drawFixedAnchorDecor(ctx, piece, S);
  }

  // Stage 2 Progressive Hint: translucent silhouette ghost showing exact orientation!
  function drawHintOrientationGhost(hint) {
    if (!hint || hint.stage < 2 || hint.mode !== 'place') return;
    const piece = state.pieces.find((p) => p.id === hint.pieceId);
    if (!piece) return;

    const S = state.cellSize;
    const pal = CAT_PALETTES[piece.type] || CAT_PALETTES.calico;
    const anatomy = getCatAnatomy(piece);
    const ears = getEarTriangles(anatomy, piece, S);
    const center = gridCenterForPiece(piece, hint.gridX, hint.gridY, hint.rotation);
    const pulse = 0.36 + 0.14 * Math.sin(state.time * 5.2);

    ctx.save();
    ctx.globalAlpha = pulse;
    ctx.translate(center.x, center.y);
    ctx.rotate((hint.rotation * Math.PI) / 2);

    drawSilhouettePass(ctx, piece, anatomy, ears, S, 0, 'strokeAndFill', '#FFFDF8', '#FFFDF8', Math.max(6, S * 0.1));
    drawSilhouettePass(ctx, piece, anatomy, ears, S, 0, 'fillOnly', pal.fur, pal.fur, 0);
    drawCatFace(ctx, piece, anatomy, pal, S);
    ctx.restore();
  }

  // =========================================================================
  // 12. GHOST PREVIEW & HINT GRID CELLS
  // =========================================================================
  function drawGridGhost(cells, gx, gy, style) {
    const S = state.cellSize;
    const pad = 4;
    const rad = Math.max(8, S * 0.18);

    ctx.save();
    for (let i = 0; i < cells.length; i++) {
      const cx = gx + cells[i][0];
      const cy = gy + cells[i][1];
      if (cx < 0 || cx >= state.cols || cy < 0 || cy >= state.rows) continue;

      const x = state.gridX + cx * S + pad;
      const y = state.gridY + cy * S + pad;
      const w = S - pad * 2;

      roundRectPath(ctx, x, y, w, w, rad);
      if (style === 'valid') {
        ctx.fillStyle = 'rgba(255, 253, 248, 0.48)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
        ctx.lineWidth = 2.8;
        ctx.setLineDash([6, 5]);
        ctx.stroke();
      } else if (style === 'invalid') {
        ctx.fillStyle = 'rgba(232, 74, 74, 0.28)';
        ctx.fill();
        ctx.strokeStyle = 'rgba(220, 52, 52, 0.72)';
        ctx.lineWidth = 2.4;
        ctx.setLineDash([]);
        ctx.stroke();
      } else if (style === 'hint') {
        const pulse = 0.55 + 0.45 * Math.sin(state.time * 6);
        ctx.fillStyle = `rgba(255, 224, 118, ${0.30 + pulse * 0.24})`;
        ctx.fill();
        ctx.strokeStyle = `rgba(255, 245, 194, ${0.75 + pulse * 0.25})`;
        ctx.lineWidth = 3.0;
        ctx.setLineDash([7, 5]);
        ctx.lineDashOffset = -state.time * 18;
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // =========================================================================
  // 13. JOYFUL CELEBRATION PARTICLES
  // =========================================================================
  function spawnSnapSparkles(piece) {
    const cells = piece.getCells(piece.rotation);
    const S = state.cellSize;
    for (let i = 0; i < cells.length; i++) {
      const cx = state.gridX + (piece.gridX + cells[i][0] + 0.5) * S;
      const cy = state.gridY + (piece.gridY + cells[i][1] + 0.5) * S;
      for (let k = 0; k < 2; k++) {
        const ang = Math.random() * Math.PI * 2;
        const spd = 24 + Math.random() * 44;
        state.particles.push({
          kind: 'sparkle',
          x: cx + (Math.random() - 0.5) * S * 0.45,
          y: cy + (Math.random() - 0.5) * S * 0.45,
          vx: Math.cos(ang) * spd,
          vy: Math.sin(ang) * spd - 20,
          size: 4 + Math.random() * 4.5,
          color: k === 0 ? '#FFFDF6' : '#FFE08A',
          rot: Math.random() * Math.PI,
          vrot: (Math.random() - 0.5) * 5,
          life: 0,
          maxLife: 0.45 + Math.random() * 0.25
        });
      }
    }
  }

  function spawnWinBurst() {
    const cx = state.gridX + state.gridW * 0.5;
    const cy = state.gridY + state.gridH * 0.5;
    const colors = ['#FF8DA1', '#FFD166', '#8FD3F4', '#B8E0A8', '#FFA87A', '#FFF4DC'];

    for (let i = 0; i < 52; i++) {
      const isHeart = i % 3 === 0;
      const ang = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.15;
      const spd = 110 + Math.random() * 240;
      state.particles.push({
        kind: isHeart ? 'heart' : 'confetti',
        x: cx + (Math.random() - 0.5) * state.gridW * 0.9,
        y: cy + (Math.random() - 0.5) * state.gridH * 0.65,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 65,
        size: isHeart ? 9 + Math.random() * 7 : 6 + Math.random() * 5,
        color: colors[i % colors.length],
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 6.5,
        life: 0,
        maxLife: 1.6 + Math.random() * 1.2
      });
    }
  }

  function spawnAmbientPurrHeart() {
    if (state.pieces.length === 0) return;
    const p = state.pieces[Math.floor(Math.random() * state.pieces.length)];
    state.particles.push({
      kind: 'heart',
      x: p.posX.x + (Math.random() - 0.5) * state.cellSize * 0.65,
      y: p.posY.x - state.cellSize * 0.28,
      vx: (Math.random() - 0.5) * 24,
      vy: -42 - Math.random() * 30,
      size: 7 + Math.random() * 5,
      color: Math.random() < 0.5 ? '#FF879C' : '#FFB0BE',
      rot: (Math.random() - 0.5) * 0.35,
      vrot: (Math.random() - 0.5) * 1.2,
      life: 0,
      maxLife: 1.3 + Math.random() * 0.6
    });
  }

  function drawHeart(c, x, y, size, rot, color, alpha) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.globalAlpha = alpha;
    c.fillStyle = color;
    const s = size * 0.5;
    c.beginPath();
    c.moveTo(0, s * 0.7);
    c.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 1.1, -s * 1.25, 0, -s * 0.45);
    c.bezierCurveTo(s * 1.1, -s * 1.25, s * 1.3, -s * 0.1, 0, s * 0.7);
    c.closePath();
    c.fill();
    c.restore();
  }

  function updateAndDrawParticles(dt) {
    if (state.won && Math.random() < dt * 5.2) {
      spawnAmbientPurrHeart();
    }

    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life += dt;
      if (pt.life >= pt.maxLife) {
        state.particles.splice(i, 1);
        continue;
      }

      const progress = pt.life / pt.maxLife;
      const alpha = progress < 0.15 ? progress / 0.15 : 1 - (progress - 0.15) / 0.85;

      if (pt.kind === 'confetti') {
        pt.vy += 210 * dt;
        pt.vx *= 0.985;
      } else if (pt.kind === 'heart') {
        pt.vy -= 14 * dt;
        pt.vx += Math.sin(state.time * 4 + i) * 12 * dt;
      } else {
        pt.vx *= 0.94;
        pt.vy *= 0.94;
      }

      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.rot += pt.vrot * dt;

      if (pt.kind === 'heart') {
        drawHeart(ctx, pt.x, pt.y, pt.size * (0.85 + 0.25 * Math.sin(progress * Math.PI)), pt.rot, pt.color, alpha);
      } else if (pt.kind === 'confetti') {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.fillRect(-pt.size * 0.55, -pt.size * 0.32, pt.size * 1.1, pt.size * 0.64);
        ctx.restore();
      } else {
        ctx.save();
        ctx.translate(pt.x, pt.y);
        ctx.rotate(pt.rot);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        const r = pt.size;
        ctx.beginPath();
        for (let k = 0; k < 4; k++) {
          const a = (k * Math.PI) / 2;
          ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
          ctx.lineTo(Math.cos(a + Math.PI / 4) * r * 0.32, Math.sin(a + Math.PI / 4) * r * 0.32);
        }
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }
  }

  // =========================================================================
  // 14. GAMEPLAY LOGIC: VALIDATION, OBSTACLES, NEIGHBORS, WIN, PROGRESSIVE HINTS
  // =========================================================================
  function getOccupiedMap(excludePieceId = -1) {
    const map = new Map();
    for (const obs of state.obstacles) {
      map.set(`${obs.x},${obs.y}`, { isObstacle: true, obstacle: obs });
    }
    for (const p of state.pieces) {
      if (!p.placed || p.id === excludePieceId) continue;
      const cells = p.getCells(p.rotation);
      for (let i = 0; i < cells.length; i++) {
        map.set(`${p.gridX + cells[i][0]},${p.gridY + cells[i][1]}`, { isObstacle: false, piece: p });
      }
    }
    return map;
  }

  function evaluateGridPlacement(piece, gx, gy, rot = piece.rotation) {
    const cells = piece.getCells(rot);
    const occupied = getOccupiedMap(piece.id);
    let valid = true;
    const conflicts = [];

    for (let i = 0; i < cells.length; i++) {
      const cx = gx + cells[i][0];
      const cy = gy + cells[i][1];
      if (cx < 0 || cx >= state.cols || cy < 0 || cy >= state.rows) {
        valid = false;
      } else if (occupied.has(`${cx},${cy}`)) {
        valid = false;
        conflicts.push([cx, cy]);
      }
    }
    return { gx, gy, valid, cells, conflicts };
  }

  function computeHoverSnap(piece) {
    const S = state.cellSize;
    const b = piece.getBounds(piece.rotation);
    const topLeftX = piece.posX.target - (b.w * S) * 0.5;
    const topLeftY = piece.posY.target - (b.h * S) * 0.5;

    const margin = S * 0.48;
    const overlapsGrid =
      topLeftX + b.w * S > state.gridX - margin &&
      topLeftX < state.gridX + state.gridW + margin &&
      topLeftY + b.h * S > state.gridY - margin &&
      topLeftY < state.gridY + state.gridH + margin;

    if (!overlapsGrid) return null;

    const gx = Math.round((topLeftX - state.gridX) / S);
    const gy = Math.round((topLeftY - state.gridY) / S);
    return evaluateGridPlacement(piece, gx, gy, piece.rotation);
  }

  function nudgeAdjacentCats(placedPiece) {
    const placedCells = placedPiece
      .getCells(placedPiece.rotation)
      .map(([x, y]) => [placedPiece.gridX + x, placedPiece.gridY + y]);

    const occupied = getOccupiedMap(placedPiece.id);
    const neighborDirs = new Map();
    const nudgedObstacles = new Set();
    const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

    for (const [cx, cy] of placedCells) {
      for (const [dx, dy] of dirs) {
        const hit = occupied.get(`${cx + dx},${cy + dy}`);
        if (!hit) continue;
        if (hit.isObstacle) {
          if (!nudgedObstacles.has(hit.obstacle)) {
            nudgedObstacles.add(hit.obstacle);
            hit.obstacle.nudge(0.8);
          }
        } else {
          const other = hit.piece;
          if (!neighborDirs.has(other)) neighborDirs.set(other, { x: 0, y: 0 });
          const acc = neighborDirs.get(other);
          acc.x += dx;
          acc.y += dy;
        }
      }
    }

    for (const [other, vec] of neighborDirs.entries()) {
      other.triggerNeighborNudge(vec.x, vec.y);
    }
  }

  function checkWinCondition() {
    const occupied = getOccupiedMap(-1);
    if (occupied.size !== state.cols * state.rows) return;
    if (!state.pieces.every((p) => p.placed)) return;

    state.won = true;
    state.winTimer = 0;
    state.hint = null;
    setStuckNudge(false);

    const lvl = LEVELS[state.levelIndex];
    const lid = lvl.id ?? state.levelIndex + 1;
    state.solvedIds.add(lid);
    saveSolvedSet(state.solvedIds);

    state.pieces.forEach((p, idx) => {
      p.scaleX.impulse(1.8 + idx * 0.08);
      p.scaleY.impulse(-1.5 - idx * 0.08);
      p.happyTimer = 999;
    });

    sound.playWin();
    spawnWinBurst();

    const isLast = state.levelIndex === LEVELS.length - 1;
    winHeading.textContent = isLast ? 'Grandmaster Purr!' : 'Purr-fect!';
    winSubtext.textContent = isLast
      ? `All ${LEVELS.length} cozy rugs mastered — the whole cat family is purring!`
      : `Level ${state.levelIndex + 1} (${lvl.name}) complete!`;
    nextLevelLabel.textContent = isLast ? 'Play Again' : 'Next Level';

    setTimeout(() => {
      if (state.won) {
        if (hudBottom) hudBottom.classList.add('dimmed');
        winOverlay.classList.remove('hidden');
      }
    }, 420);
  }

  // Progressive 3-Stage Stuck-Hint System:
  // Stage 1: Glowing target cells + pulse matching cat
  // Stage 2: Translucent ghost cat silhouette at exact rotation
  // Stage 3: Gently auto-tuck that one cat into place!
  function triggerHint() {
    if (state.won) return;
    setStuckNudge(false);
    state.consecutiveInvalidDrops = 0;

    // Escalate if an active hint is already showing!
    if (state.hint && state.hint.timer > 0) {
      const piece = state.pieces.find((p) => p.id === state.hint.pieceId);
      if (piece) {
        if (state.hint.mode === 'remove') {
          // Stage 2 for dead-end: gently lift the blocking cat back to the wooden floor
          piece.placed = false;
          piece.posX.target = piece.homeX;
          piece.posY.target = piece.homeY;
          piece.baseScale.target = state.trayScale;
          piece.triggerPickupSquish();
          sound.playPickup();
          state.hint = null;
          showToast(`Lifted ${piece.name} back to the floor to open up space!`);
          return;
        }

        if (state.hint.stage === 1 && !piece.placed) {
          state.hint.stage = 2;
          state.hint.timer = 10.0;
          sound.playHint();
          piece.scaleX.impulse(1.8);
          piece.scaleY.impulse(-1.4);
          showToast(`Hint 2/3: Rotate ${piece.name} to match the outline! (Click again to tuck in)`);
          return;
        }

        if (state.hint.stage >= 2 && !piece.placed) {
          // Stage 3: Auto-tuck this one cat cleanly into place!
          const targetRot = state.hint.rotation;
          const diff = (((targetRot - piece.rotation) % 4) + 4) % 4;
          piece.rotation = targetRot;
          if (diff === 1) piece.angle.target += Math.PI * 0.5;
          else if (diff === 2) piece.angle.target += Math.PI;
          else if (diff === 3) piece.angle.target -= Math.PI * 0.5;

          piece.placed = true;
          piece.gridX = state.hint.gridX;
          piece.gridY = state.hint.gridY;
          const c = gridCenterForPiece(piece, piece.gridX, piece.gridY, piece.rotation);
          piece.posX.target = c.x;
          piece.posY.target = c.y;
          piece.triggerDropSquish();
          sound.playDropValid();
          spawnSnapSparkles(piece);
          nudgeAdjacentCats(piece);
          state.hint = null;
          showToast(`Tucked ${piece.name} right into place!`);
          checkWinCondition();
          return;
        }
      }
    }

    sound.playHint();

    // 1. Try completing from the player's current placed cats!
    const solFromCurrent = solveBoard(state.cols, state.rows, state.obstacles, state.pieces, true);
    if (solFromCurrent) {
      const unplaced = state.pieces
        .filter((p) => !p.placed && solFromCurrent[p.id])
        .sort((a, b) => b.baseCells.length - a.baseCells.length);

      if (unplaced.length > 0) {
        const pick = unplaced[0];
        const target = solFromCurrent[pick.id];
        state.hint = {
          pieceId: pick.id,
          gridX: target.gridX,
          gridY: target.gridY,
          rotation: target.rotation,
          cells: target.cells,
          timer: 10.0,
          mode: 'place',
          stage: 1
        };
        pick.scaleX.impulse(2.0);
        pick.scaleY.impulse(-1.6);
        showToast(`Hint 1/3: Try placing ${pick.name} in the glowing spot!`);
        return;
      }
    }

    // 2. Dead-end state: solve from fixed anchors only and highlight a misplaced cat
    const solClean = solveBoard(state.cols, state.rows, state.obstacles, state.pieces, false);
    if (solClean) {
      const placedMovable = state.pieces.filter((p) => p.placed && !p.fixed);
      let culprit = placedMovable[0];
      for (const p of placedMovable) {
        const target = solClean[p.id];
        if (!target || p.gridX !== target.gridX || p.gridY !== target.gridY || p.rotation !== target.rotation) {
          culprit = p;
          break;
        }
      }
      if (culprit) {
        const target = solClean[culprit.id];
        state.hint = {
          pieceId: culprit.id,
          gridX: target.gridX,
          gridY: target.gridY,
          rotation: target.rotation,
          cells: target.cells,
          timer: 9.0,
          mode: 'remove',
          stage: 1
        };
        culprit.wobbleAngle.impulse(4.2);
        showToast(`Stuck pocket! Try lifting ${culprit.name} (click Hint again to lift it).`);
      }
    } else {
      showToast('This custom level has no valid solution — check ?dev=1!');
    }
  }

  // =========================================================================
  // 15. BUILT-IN ?dev=1 LEVEL CHECKER & COPY LEVEL JSON
  // =========================================================================
  function formatCurrentLevelForCopy() {
    const lvl = LEVELS[state.levelIndex];
    const obj = {
      id: lvl.id ?? state.levelIndex + 1,
      name: lvl.name,
      tier: lvl.tier || 'Custom',
      cols: lvl.cols,
      rows: lvl.rows,
      obstacles: (lvl.obstacles || []).map((o) => (Array.isArray(o) ? o : [o.x, o.y, o.type])),
      fixedCats: (lvl.fixedCats || []).map((fc) => ({
        breed: fc.breed,
        shape: fc.shape,
        x: fc.x,
        y: fc.y,
        rot: fc.rot || 0
      })),
      cats: (lvl.cats || []).map((mc) => ({
        breed: mc.breed,
        shape: mc.shape,
        rot: mc.rot || 0
      }))
    };
    return JSON.stringify(obj, null, 2);
  }

  function runDevLevelCheck() {
    const tStart = performance.now();
    const results = LEVELS.map((lvl, idx) => validateAndSolveLevel(lvl, idx));
    const totalMs = +(performance.now() - tStart).toFixed(1);

    const passed = results.filter((r) => r.ok).length;
    const allOk = passed === results.length;

    devSummaryBadge.textContent = allOk
      ? `${passed}/${results.length} OK (${totalMs}ms)`
      : `${passed}/${results.length} OK · ${results.length - passed} FAIL`;
    devSummaryBadge.classList.toggle('has-fail', !allOk);

    devReportList.innerHTML = '';
    results.forEach((res, idx) => {
      const row = document.createElement('button');
      row.type = 'button';
      row.className = `dev-row${res.ok ? '' : ' fail'}${idx === state.levelIndex ? ' active' : ''}`;
      row.dataset.index = String(idx);
      const label = `Level ${res.id}: ${res.ok ? 'OK' : res.reason}`;
      row.innerHTML = `
        <span title="${res.name} (${res.cols}x${res.rows})">${label}</span>
        <span class="${res.ok ? 'dev-status-ok' : 'dev-status-fail'}">${res.ok ? `${res.cols}x${res.rows} · ${res.ms}ms` : 'FAIL'}</span>
      `;
      row.addEventListener('click', () => {
        loadLevel(idx, false);
      });
      devReportList.appendChild(row);
    });

    return results;
  }

  function highlightActiveDevRow() {
    const rows = devReportList.querySelectorAll('.dev-row');
    rows.forEach((r) => {
      r.classList.toggle('active', Number(r.dataset.index) === state.levelIndex);
    });
  }

  function initDevMode() {
    state.devMode = true;
    devPanel.classList.remove('hidden');
    runDevLevelCheck();

    devToggleBtn.addEventListener('click', () => {
      const collapsed = devBody.classList.toggle('collapsed');
      devToggleBtn.textContent = collapsed ? '+' : '_';
    });

    devRecheckBtn.addEventListener('click', () => {
      const results = runDevLevelCheck();
      const fails = results.filter((r) => !r.ok).length;
      showToast(fails === 0 ? `All ${results.length} levels verified OK!` : `${fails} level(s) failed validation!`);
    });

    devCopyJsonBtn.addEventListener('click', () => {
      const jsonText = formatCurrentLevelForCopy();
      devJsonTextarea.value = jsonText;
      devCopyFallback.classList.remove('hidden');

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(jsonText)
          .then(() => showToast(`Copied Level ${state.levelIndex + 1} JSON to clipboard!`))
          .catch(() => {
            devJsonTextarea.select();
            showToast('Level JSON ready below — press Ctrl+C to copy!');
          });
      } else {
        devJsonTextarea.select();
        showToast('Level JSON ready below — press Ctrl+C to copy!');
      }
    });
  }

  // =========================================================================
  // 16. HIT-TESTING & POINTER / KEYBOARD / TOUCH INPUT
  // =========================================================================
  function hitTestObstacle(px, py) {
    const S = state.cellSize;
    for (const obs of state.obstacles) {
      const cx = state.gridX + (obs.x + 0.5) * S;
      const cy = state.gridY + (obs.y + 0.5) * S;
      if (Math.hypot(px - cx, py - cy) <= S * 0.44) {
        return obs;
      }
    }
    return null;
  }

  function hitTestPiece(px, py) {
    const ordered = state.pieces.slice().sort((a, b) => b.zIndex - a.zIndex);
    const S = state.cellSize;

    for (const p of ordered) {
      const scale = p.baseScale.x;
      const dx = px - (p.posX.x + p.nudgeX.x);
      const dy = py - (p.posY.x + p.nudgeY.x);

      const cos = Math.cos(-p.angle.x);
      const sin = Math.sin(-p.angle.x);
      const lx = (dx * cos - dy * sin) / scale;
      const ly = (dx * sin + dy * cos) / scale;

      const cx0 = p.baseW * 0.5 - 0.5;
      const cy0 = p.baseH * 0.5 - 0.5;
      const half = S * 0.54;

      for (let i = 0; i < p.baseCells.length; i++) {
        const [cx, cy] = p.baseCells[i];
        const cellX = (cx - cx0) * S;
        const cellY = (cy - cy0) * S;
        if (Math.abs(lx - cellX) <= half && Math.abs(ly - cellY) <= half) {
          return p;
        }
      }
    }
    return null;
  }

  function rotatePieceCW(piece) {
    if (!piece || piece.fixed || state.won) return;

    const newRot = (piece.rotation + 1) % 4;
    piece.rotation = newRot;
    piece.angle.target += Math.PI * 0.5;
    piece.triggerRotateSquish();
    sound.playRotate();

    if (piece.isDragging) {
      const ox = piece.grabOffsetX;
      const oy = piece.grabOffsetY;
      piece.grabOffsetX = -oy;
      piece.grabOffsetY = ox;
      piece.posX.target = state.pointerX - piece.grabOffsetX;
      piece.posY.target = state.pointerY - piece.grabOffsetY;
      state.hoverSnap = computeHoverSnap(piece);
      piece.isInvalidHover = !!(state.hoverSnap && !state.hoverSnap.valid);
    } else if (piece.placed) {
      const oldBounds = piece.getBounds((newRot + 3) % 4);
      const newBounds = piece.getBounds(newRot);
      const newGx = Math.round(piece.gridX + (oldBounds.w - newBounds.w) * 0.5);
      const newGy = Math.round(piece.gridY + (oldBounds.h - newBounds.h) * 0.5);
      const evalRes = evaluateGridPlacement(piece, newGx, newGy, newRot);
      if (evalRes.valid) {
        piece.gridX = newGx;
        piece.gridY = newGy;
        const c = gridCenterForPiece(piece, newGx, newGy, newRot);
        piece.posX.target = c.x;
        piece.posY.target = c.y;
        nudgeAdjacentCats(piece);
        checkWinCondition();
      } else {
        piece.placed = false;
        piece.posX.target = piece.homeX;
        piece.posY.target = piece.homeY;
        piece.baseScale.target = state.trayScale;
        piece.triggerRejectBounce();
      }
    } else {
      const S = state.cellSize * state.trayScale;
      const b = piece.getBounds(piece.rotation);
      const halfW = b.w * S * 0.5 + 14;
      const halfH = b.h * S * 0.5 + 14;
      piece.homeX = Math.max(halfW, Math.min(state.width - halfW, piece.homeX));
      piece.homeY = Math.max(72 + halfH, Math.min(state.height - 54 - halfH, piece.homeY));
      piece.posX.target = piece.homeX;
      piece.posY.target = piece.homeY;
    }
  }

  function startDrag(piece, px, py, pointerId, isTouch) {
    state.activePointerId = pointerId;
    state.draggedPiece = piece;
    state.dragStartX = px;
    state.dragStartY = py;
    state.dragMoved = false;

    piece.prevPlaced = piece.placed;
    piece.prevGridX = piece.gridX;
    piece.prevGridY = piece.gridY;
    piece.prevRotation = piece.rotation;

    piece.placed = false;
    piece.isDragging = true;
    piece.zIndex = ++state.zCounter;

    const touchLift = isTouch ? 18 : 0;
    piece.grabOffsetX = (px - piece.posX.x) * 0.65;
    piece.grabOffsetY = (py - piece.posY.x) * 0.65 + touchLift;

    piece.posX.target = px - piece.grabOffsetX;
    piece.posY.target = py - piece.grabOffsetY;
    piece.triggerPickupSquish();
    sound.playPickup();

    state.hoverSnap = computeHoverSnap(piece);
    piece.isInvalidHover = !!(state.hoverSnap && !state.hoverSnap.valid);
  }

  function finishDrag() {
    const piece = state.draggedPiece;
    if (!piece) return;

    piece.isDragging = false;
    piece.isInvalidHover = false;
    state.draggedPiece = null;
    state.activePointerId = null;

    const now = performance.now();
    if (!state.dragMoved) {
      if (piece.prevPlaced) {
        piece.placed = true;
        piece.gridX = piece.prevGridX;
        piece.gridY = piece.prevGridY;
        const c = gridCenterForPiece(piece, piece.gridX, piece.gridY, piece.rotation);
        piece.posX.target = c.x;
        piece.posY.target = c.y;
        piece.baseScale.target = 1.0;
      } else {
        piece.placed = false;
        piece.posX.target = piece.homeX;
        piece.posY.target = piece.homeY;
        piece.baseScale.target = state.trayScale;
      }
      piece.lift.target = 0;

      if (state.lastTapPieceId === piece.id && now - state.lastTapTime < 340) {
        state.lastTapPieceId = -1;
        state.lastTapTime = 0;
        rotatePieceCW(piece);
      } else {
        state.lastTapPieceId = piece.id;
        state.lastTapTime = now;
      }
      state.hoverSnap = null;
      return;
    }

    const snap = computeHoverSnap(piece);
    state.hoverSnap = null;

    if (snap && snap.valid) {
      piece.placed = true;
      piece.gridX = snap.gx;
      piece.gridY = snap.gy;
      const c = gridCenterForPiece(piece, snap.gx, snap.gy, piece.rotation);
      piece.posX.target = c.x;
      piece.posY.target = c.y;
      piece.triggerDropSquish();
      sound.playDropValid();
      spawnSnapSparkles(piece);
      nudgeAdjacentCats(piece);

      state.consecutiveInvalidDrops = 0;
      setStuckNudge(false);

      if (state.hint && state.hint.pieceId === piece.id) {
        state.hint = null;
      }

      checkWinCondition();
    } else if (snap && !snap.valid) {
      sound.playDropInvalid();
      piece.triggerRejectBounce();

      state.consecutiveInvalidDrops++;
      if (state.consecutiveInvalidDrops >= 3) {
        setStuckNudge(true);
      }

      if (piece.prevPlaced) {
        const prevEval = evaluateGridPlacement(piece, piece.prevGridX, piece.prevGridY, piece.prevRotation);
        if (prevEval.valid) {
          const diff = (((piece.prevRotation - piece.rotation) % 4) + 4) % 4;
          piece.rotation = piece.prevRotation;
          if (diff === 1) piece.angle.target += Math.PI * 0.5;
          else if (diff === 2) piece.angle.target += Math.PI;
          else if (diff === 3) piece.angle.target -= Math.PI * 0.5;

          piece.placed = true;
          piece.gridX = piece.prevGridX;
          piece.gridY = piece.prevGridY;
          const c = gridCenterForPiece(piece, piece.gridX, piece.gridY, piece.rotation);
          piece.posX.target = c.x;
          piece.posY.target = c.y;
          piece.lift.target = 0;
          piece.baseScale.target = 1.0;
          return;
        }
      }

      piece.placed = false;
      piece.posX.target = piece.homeX;
      piece.posY.target = piece.homeY;
      piece.lift.target = 0;
      piece.baseScale.target = state.trayScale;
    } else {
      piece.placed = false;
      piece.posX.target = piece.homeX;
      piece.posY.target = piece.homeY;
      piece.lift.target = 0;
      piece.baseScale.target = state.trayScale;
      piece.scaleX.impulse(1.8);
      piece.scaleY.impulse(-1.4);
      sound.playDropValid();
    }
  }

  function getCanvasCoords(e) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top
    };
  }

  canvas.addEventListener('contextmenu', (e) => e.preventDefault());

  canvas.addEventListener('pointerdown', (e) => {
    sound.ensureContext();
    const { x, y } = getCanvasCoords(e);
    state.pointerX = x;
    state.pointerY = y;
    state.pointerInside = true;

    if (e.button === 2) {
      e.preventDefault();
      if (state.draggedPiece) {
        rotatePieceCW(state.draggedPiece);
      } else {
        const hit = hitTestPiece(x, y);
        if (hit && !hit.fixed) {
          rotatePieceCW(hit);
        } else if (hit && hit.fixed) {
          hit.wobbleAngle.impulse(3.5);
          sound.playPurrNudge();
          showToast(`${hit.name} is happily snoozing in place!`);
        }
      }
      return;
    }

    if (e.button !== 0 && e.pointerType === 'mouse') return;
    if (state.won) return;

    if (state.draggedPiece && e.pointerId !== state.activePointerId) {
      rotatePieceCW(state.draggedPiece);
      return;
    }

    const hit = hitTestPiece(x, y);
    if (!hit) {
      const obsHit = hitTestObstacle(x, y);
      if (obsHit) {
        obsHit.nudge(1.1);
        sound.playObstacleTap();
        const label = OBSTACLE_LABELS[obsHit.type] || 'cozy obstacle';
        showToast(`That's a ${label} — cats can't lie on it!`);
      }
      return;
    }

    if (hit.fixed) {
      hit.scaleX.impulse(2.1);
      hit.scaleY.impulse(-1.7);
      hit.wobbleAngle.impulse(2.8);
      hit.happyTimer = 0.6;
      sound.playPurrNudge();
      showToast(`${hit.name} is already tucked in and snoozing!`);
      return;
    }

    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (_) {}

    startDrag(hit, x, y, e.pointerId, e.pointerType === 'touch');
  });

  canvas.addEventListener('pointermove', (e) => {
    const { x, y } = getCanvasCoords(e);
    state.pointerX = x;
    state.pointerY = y;
    state.pointerInside = true;

    if (state.draggedPiece && e.pointerId === state.activePointerId) {
      if (Math.hypot(x - state.dragStartX, y - state.dragStartY) > 7) {
        state.dragMoved = true;
      }
      const p = state.draggedPiece;
      p.posX.target = x - p.grabOffsetX;
      p.posY.target = y - p.grabOffsetY;

      state.hoverSnap = computeHoverSnap(p);
      p.isInvalidHover = !!(state.hoverSnap && !state.hoverSnap.valid);
      canvas.style.cursor = 'grabbing';
    } else if (!state.won) {
      const hit = hitTestPiece(x, y);
      state.hoveredPiece = hit;
      canvas.style.cursor = hit && !hit.fixed ? 'grab' : 'default';
    }
  });

  canvas.addEventListener('pointerup', (e) => {
    if (state.draggedPiece && e.pointerId === state.activePointerId) {
      try {
        canvas.releasePointerCapture(e.pointerId);
      } catch (_) {}
      finishDrag();
      canvas.style.cursor = 'default';
    }
  });

  canvas.addEventListener('pointercancel', (e) => {
    if (state.draggedPiece && e.pointerId === state.activePointerId) {
      finishDrag();
      canvas.style.cursor = 'default';
    }
  });

  canvas.addEventListener('pointerleave', () => {
    state.pointerInside = false;
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !levelModal.classList.contains('hidden')) {
      closeLevelModal();
      return;
    }
    if (e.repeat) return;
    if (e.code === 'KeyR' || e.code === 'Space') {
      if (state.draggedPiece) {
        e.preventDefault();
        rotatePieceCW(state.draggedPiece);
      } else if (state.hoveredPiece && !state.hoveredPiece.fixed) {
        e.preventDefault();
        rotatePieceCW(state.hoveredPiece);
      }
    } else if (e.code === 'KeyH') {
      triggerHint();
    }
  });

  // HUD Button bindings
  levelPickerBtn.addEventListener('click', () => {
    sound.playRotate();
    openLevelModal();
  });

  closeLevelModalBtn.addEventListener('click', () => closeLevelModal());
  levelModal.addEventListener('click', (e) => {
    if (e.target === levelModal) closeLevelModal();
  });

  prevLevelBtn.addEventListener('click', () => {
    if (state.levelIndex > 0) {
      sound.playRotate();
      loadLevel(state.levelIndex - 1);
    }
  });

  nextLevelNavBtn.addEventListener('click', () => {
    if (state.levelIndex < LEVELS.length - 1) {
      sound.playRotate();
      loadLevel(state.levelIndex + 1);
    }
  });

  hintBtn.addEventListener('click', () => triggerHint());

  resetBtn.addEventListener('click', () => {
    sound.playRotate();
    loadLevel(state.levelIndex, true);
  });

  muteBtn.addEventListener('click', () => {
    const nextMuted = !sound.muted;
    sound.setMuted(nextMuted);
    muteBtn.setAttribute('aria-pressed', String(nextMuted));
    muteBtn.setAttribute('aria-label', nextMuted ? 'Unmute audio' : 'Mute audio');
    muteBtn.classList.toggle('muted', nextMuted);
    soundOnIcon.classList.toggle('hidden', nextMuted);
    soundOffIcon.classList.toggle('hidden', !nextMuted);
    if (!nextMuted) sound.playPickup();
  });

  replayLevelBtn.addEventListener('click', () => {
    sound.playRotate();
    loadLevel(state.levelIndex, true);
  });

  nextLevelBtn.addEventListener('click', () => {
    sound.playPickup();
    const nextIdx = (state.levelIndex + 1) % LEVELS.length;
    loadLevel(nextIdx, true);
  });

  window.addEventListener('resize', () => {
    computeLayout();
    for (const p of state.pieces) {
      if (p.placed) {
        const c = gridCenterForPiece(p, p.gridX, p.gridY, p.rotation);
        p.posX.snap(c.x);
        p.posY.snap(c.y);
      } else if (!p.isDragging) {
        p.posX.snap(p.homeX);
        p.posY.snap(p.homeY);
        p.baseScale.snap(state.trayScale);
      }
    }
  });

  // =========================================================================
  // 17. PHYSICS STEP & EYE TRACKING UPDATE
  // =========================================================================
  function updatePhysics(dt) {
    state.time += dt;
    if (state.won) state.winTimer += dt;

    if (state.hint) {
      state.hint.timer -= dt;
      if (state.hint.timer <= 0) state.hint = null;
    }

    for (const obs of state.obstacles) {
      obs.scale.step(dt);
      obs.wobble.step(dt);
    }

    const S = state.cellSize;

    for (const p of state.pieces) {
      p.prevX = p.posX.x;
      p.prevY = p.posY.x;

      p.posX.stiffness = p.isDragging ? 380 : 250;
      p.posY.stiffness = p.isDragging ? 380 : 250;
      p.posX.damping = p.isDragging ? 26 : 20;
      p.posY.damping = p.isDragging ? 26 : 20;

      p.posX.step(dt);
      p.posY.step(dt);
      p.angle.step(dt);
      p.scaleX.step(dt);
      p.scaleY.step(dt);
      p.baseScale.step(dt);
      p.lift.step(dt);
      p.nudgeX.step(dt);
      p.nudgeY.step(dt);

      const vx = (p.posX.x - p.prevX) / Math.max(dt, 0.001);
      const vy = (p.posY.x - p.prevY) / Math.max(dt, 0.001);
      p.vx = vx;
      p.vy = vy;

      if (p.isDragging) {
        p.skewX.target = Math.max(-0.18, Math.min(0.18, vx * 0.00018));
        p.skewY.target = Math.max(-0.14, Math.min(0.14, vy * 0.00014));
        p.wobbleAngle.target = Math.max(-0.15, Math.min(0.15, vx * 0.00016));
      } else {
        p.skewX.target = 0;
        p.skewY.target = 0;
        p.wobbleAngle.target = 0;
      }

      p.skewX.step(dt);
      p.skewY.step(dt);
      p.wobbleAngle.step(dt);

      if (p.happyTimer > 0 && !state.won) p.happyTimer = Math.max(0, p.happyTimer - dt);
      if (p.startledTimer > 0) p.startledTimer = Math.max(0, p.startledTimer - dt);

      p.blinkTimer -= dt;
      if (p.blinkTimer <= 0) {
        p.blinkProgress += dt * 9.5;
        if (p.blinkProgress >= 1.5) {
          p.blinkProgress = 0;
          p.blinkTimer = 2.4 + Math.random() * 4.2;
        }
      }

      let targetWorldX = p.posX.x;
      let targetWorldY = p.posY.x;
      let hasTarget = false;

      if (state.draggedPiece && state.draggedPiece.id !== p.id) {
        targetWorldX = state.draggedPiece.posX.x;
        targetWorldY = state.draggedPiece.posY.x;
        hasTarget = true;
      } else if (state.pointerInside && !p.isDragging) {
        const dist = Math.hypot(state.pointerX - p.posX.x, state.pointerY - p.posY.x);
        if (dist < S * 4.2) {
          targetWorldX = state.pointerX;
          targetWorldY = state.pointerY;
          hasTarget = true;
        }
      }

      if (!hasTarget) {
        p.idleGazeTimer -= dt;
        if (p.idleGazeTimer <= 0) {
          p.idleGazeTimer = 2.2 + Math.random() * 3.4;
          let nearest = null;
          let bestD = Infinity;
          for (const other of state.pieces) {
            if (other.id === p.id) continue;
            const d = Math.hypot(other.posX.x - p.posX.x, other.posY.x - p.posY.x);
            if (d < S * 3.2 && (Math.random() < 0.55 || d < bestD)) {
              bestD = d;
              nearest = other;
            }
          }
          if (nearest) {
            p.idleGazeX = nearest.posX.x;
            p.idleGazeY = nearest.posY.x;
          } else {
            p.idleGazeX = p.posX.x + (Math.random() - 0.5) * 80;
            p.idleGazeY = p.posY.x + (Math.random() - 0.5) * 80;
          }
        }
        targetWorldX = p.idleGazeX;
        targetWorldY = p.idleGazeY;
      }

      const dx = targetWorldX - p.posX.x;
      const dy = targetWorldY - p.posY.x;
      const dist = Math.hypot(dx, dy);

      let desiredPx = 0;
      let desiredPy = 0;
      if (dist > 6) {
        const cos = Math.cos(-p.angle.x);
        const sin = Math.sin(-p.angle.x);
        const ldx = dx * cos - dy * sin;
        const ldy = dx * sin + dy * cos;
        const strength = Math.min(1, dist / (S * 1.4));
        desiredPx = (ldx / dist) * strength;
        desiredPy = (ldy / dist) * strength;
      }

      const eyeLerp = Math.min(1, dt * 10);
      p.pupilX += (desiredPx - p.pupilX) * eyeLerp;
      p.pupilY += (desiredPy - p.pupilY) * eyeLerp;
    }
  }

  // =========================================================================
  // 18. MAIN RENDER LOOP
  // =========================================================================
  function renderFrame() {
    if (state.bgDirty) {
      renderStaticBackground();
    }

    ctx.setTransform(state.dpr, 0, 0, state.dpr, 0, 0);

    // 1. Cached warm wood floor + pastel coral chevron rug + crisp white grid
    ctx.drawImage(state.bgCanvas, 0, 0, state.width, state.height);

    // 2. Soft diagonal golden sunbeams
    drawSunbeams('floor');

    // 3. Cozy blocked room obstacles ('bowl', 'yarn', 'plant')
    for (const obs of state.obstacles) {
      drawObstacle(obs);
    }

    // 4. Progressive hint highlights on grid
    if (state.hint) {
      drawGridGhost(state.hint.cells, state.hint.gridX, state.hint.gridY, 'hint');
      drawHintOrientationGhost(state.hint);
    }

    // 5. Drag hover ghost preview
    if (state.draggedPiece && state.hoverSnap) {
      const snap = state.hoverSnap;
      drawGridGhost(snap.cells, snap.gx, snap.gy, snap.valid ? 'valid' : 'invalid');
    }

    // 6. All squishy cats sorted by z-order
    const drawOrder = state.pieces.slice().sort((a, b) => {
      if (a.isDragging !== b.isDragging) return a.isDragging ? 1 : -1;
      if (a.placed !== b.placed) return a.placed ? -1 : 1;
      return a.zIndex - b.zIndex;
    });

    for (const p of drawOrder) {
      drawCatPiece(p);
    }

    // 7. Sunlit atmospheric veil + floating dust motes
    drawSunbeams('top');
  }

  let lastTimestamp = performance.now();
  function gameLoop(now) {
    const dt = Math.min(0.035, Math.max(0.001, (now - lastTimestamp) / 1000));
    lastTimestamp = now;

    updatePhysics(dt);
    renderFrame();
    updateAndDrawParticles(dt);

    requestAnimationFrame(gameLoop);
  }

  // Expose read-only verification hook for automated testing & dev tooling
  window.__JELLY_CATS__ = {
    getLevels: () => LEVELS,
    getState: () => ({
      levelIndex: state.levelIndex,
      cols: state.cols,
      rows: state.rows,
      won: state.won,
      devMode: state.devMode,
      obstacles: state.obstacles.map((o) => ({ x: o.x, y: o.y, type: o.type })),
      pieces: state.pieces.map((p) => ({
        id: p.id,
        type: p.type,
        name: p.name,
        shape: p.shapeKey,
        fixed: p.fixed,
        placed: p.placed,
        gridX: p.gridX,
        gridY: p.gridY,
        rotation: p.rotation,
        posX: p.posX.x,
        posY: p.posY.x
      })),
      gridRect: { x: state.gridX, y: state.gridY, w: state.gridW, h: state.gridH, cellSize: state.cellSize }
    }),
    verifyAllLevels: () => LEVELS.map((lvl, idx) => validateAndSolveLevel(lvl, idx))
  };

  // Boot the cozy room! Support query params (?level=24&dev=1) AND hash params (#level=24&dev=1)
  initDustMotes();
  const queryParams = new URLSearchParams(window.location.search);
  const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ''));
  const getParam = (k) => queryParams.get(k) ?? hashParams.get(k);

  const startLvl = Math.max(1, Math.min(LEVELS.length, parseInt(getParam('level') || '1', 10) || 1)) - 1;
  loadLevel(startLvl, true);

  if (getParam('dev') === '1' || getParam('dev') === 'true') {
    initDevMode();
  }

  requestAnimationFrame(gameLoop);
})();
