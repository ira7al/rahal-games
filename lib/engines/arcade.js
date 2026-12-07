// engines/arcade.js - crash, limbo, plinko, mines, tower, keno, bingo, scratch cards.

import { round6, binom } from '../core.js';

const crashPoint = async rng => {
  const r = await rng.float();
  const raw = 1 / (1 - r * 0.999999); // heavy tail, capped below
  return Math.min(1e6, Math.max(1, Math.floor(raw * 100) / 100));
};

export const crash = {
  id: 'crash',
  genre: 'crash',
  label: 'Crash',
  async start(game, wager, rng, opts = {}) {
    const auto = Number((opts && opts.autoCashout) || game.params.autoCashout) || 2;
    const c = await crashPoint(rng);
    const win = c >= auto;
    const mult = win ? round6(0.99 * auto) : 0;
    return {
      done: true, multiplier: mult,
      view: { kind: 'crash', crash: c, autoCashout: auto, win, multiplier: mult },
      log: { crash: c },
    };
  },
};

export const limbo = {
  id: 'limbo',
  genre: 'limbo',
  label: 'Limbo',
  async start(game, wager, rng, opts = {}) {
    const target = Number((opts && opts.target) || game.params.target) || 2;
    const c = await crashPoint(rng);
    const win = c >= target;
    const mult = win ? round6(0.99 * target) : 0;
    return {
      done: true, multiplier: mult,
      view: { kind: 'limbo', result: c, target, win, multiplier: mult },
    };
  },
};

export const plinko = {
  id: 'plinko',
  genre: 'plinko',
  label: 'Plinko',
  async start(game, wager, rng) {
    const p = game.params;
    const rows = p.rows || 16;
    let rights = 0;
    const path = [];
    for (let i = 0; i < rows; i++) { const r = await rng.int(2); path.push(r); rights += r; }
    const mult = (p.paytable && p.paytable[rights]) || 0;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'plinko', rows, path, slot: rights, paytable: p.paytable, multiplier: round6(mult) },
      log: { slot: rights },
    };
  },
};

export function minesMult(mines, k) {
  let m = 0.99;
  for (let i = 0; i < k; i++) m *= (25 - i) / (25 - mines - i);
  return round6(m);
}

export const mines = {
  id: 'mines',
  genre: 'mines',
  label: 'Mines',
  async start(game, wager, rng) {
    const m = Math.max(1, Math.min(24, Number(game.params.mines) || 3));
    const all = [...Array(25).keys()];
    const bombs = (await rng.shuffle(all)).slice(0, m).sort((a, b) => a - b);
    const state = { bombs, revealed: [], mines: m, mult: 1, done: false };
    return {
      done: false, multiplier: 0, state,
      view: { kind: 'mines', size: 25, mines: m, revealed: [], mult: 1, next: minesMult(m, 1), stage: 'play' },
    };
  },
  async act(game, state, action, rng) {
    const a = action && action.action;
    if (state.done) throw new Error('round_closed');
    if (a === 'pick') {
      const i = Number(action.index);
      if (!(i >= 0 && i < 25)) throw new Error('bad_index');
      if (state.revealed.includes(i)) throw new Error('already_picked');
      if (state.bombs.includes(i)) {
        state.done = true; state.mult = 0;
        return {
          done: true, multiplier: 0, state,
          view: { kind: 'mines', revealed: state.revealed, bombs: state.bombs, boom: i, stage: 'lost', mult: 0 },
        };
      }
      state.revealed.push(i);
      state.mult = minesMult(state.mines, state.revealed.length);
      const cleared = state.revealed.length === 25 - state.mines;
      if (cleared) state.done = true;
      return {
        done: state.done, multiplier: state.done ? state.mult : 0, state,
        view: {
          kind: 'mines', revealed: state.revealed, mult: state.mult, stage: cleared ? 'cleared' : 'play',
          next: cleared ? state.mult : minesMult(state.mines, state.revealed.length + 1),
        },
      };
    }
    if (a === 'cash') {
      if (!state.revealed.length) throw new Error('nothing_to_cash');
      state.done = true;
      return {
        done: true, multiplier: state.mult, state,
        view: { kind: 'mines', revealed: state.revealed, bombs: state.bombs, mult: state.mult, stage: 'cashed' },
      };
    }
    throw new Error('unknown_action');
  },
};

export function towerMult(tiles, level) {
  let m = 0.99;
  for (let i = 0; i < level; i++) m *= tiles / (tiles - 1);
  return round6(m);
}

export const tower = {
  id: 'tower',
  genre: 'tower',
  label: 'Tower',
  async start(game, wager, rng) {
    const tiles = [2, 3, 4].includes(game.params.tiles) ? game.params.tiles : 3;
    const levels = Number(game.params.levels) || 8;
    const state = { tiles, levels, level: 0, mult: 1, done: false, bombs: [], history: [] };
    // a bomb position per level, decided up front, never sent to the client
    for (let i = 0; i < levels; i++) state.bombs.push(await rng.int(tiles));
    return {
      done: false, multiplier: 0, state,
      view: { kind: 'tower', tiles, levels, level: 0, mult: 1, next: towerMult(tiles, 1), stage: 'play' },
    };
  },
  async act(game, state, action, rng) {
    if (state.done) throw new Error('round_closed');
    const a = action && action.action;
    if (a === 'pick') {
      const i = Number(action.tile);
      if (!(i >= 0 && i < state.tiles)) throw new Error('bad_tile');
      if (i === state.bombs[state.level]) {
        state.done = true; state.mult = 0;
        return {
          done: true, multiplier: 0, state,
          view: { kind: 'tower', level: state.level, boom: i, stage: 'lost', mult: 0 },
        };
      }
      state.history.push(i);
      state.level++;
      state.mult = towerMult(state.tiles, state.level);
      if (state.level >= state.levels) state.done = true;
      return {
        done: state.done, multiplier: state.done ? state.mult : 0, state,
        view: {
          kind: 'tower', tiles: state.tiles, levels: state.levels, level: state.level, mult: state.mult,
          stage: state.done ? 'cleared' : 'play', next: state.done ? state.mult : towerMult(state.tiles, state.level + 1),
        },
      };
    }
    if (a === 'cash') {
      if (!state.level) throw new Error('nothing_to_cash');
      state.done = true;
      return {
        done: true, multiplier: state.mult, state,
        view: { kind: 'tower', level: state.level, mult: state.mult, stage: 'cashed' },
      };
    }
    throw new Error('unknown_action');
  },
};

export const keno = {
  id: 'keno',
  genre: 'keno',
  label: 'Keno',
  async start(game, wager, rng, opts = {}) {
    const p = game.params;
    const pool = Array.from({ length: 80 }, (_, i) => i + 1);
    const drawn = (await rng.shuffle(pool)).slice(0, 20).sort((a, b) => a - b);
    const picks = ((opts && Array.isArray(opts.picks) && opts.picks.length ? opts.picks : p.picks) || []).slice(0, p.pick);
    const hits = picks.filter(x => drawn.includes(x)).length;
    const mult = (p.pay || {})[hits] || 0;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'keno', drawn, picks, hits, multiplier: round6(mult) },
    };
  },
};

export const bingo = {
  id: 'bingo',
  genre: 'bingo',
  label: 'Bingo',
  async start(game, wager, rng) {
    const p = game.params;
    const size = p.size === 90 ? 90 : 75;
    const cols = 5;
    const card = [[], [], [], [], []];
    const used = new Set();
    const ranges = size === 75 ? [[1, 15], [16, 30], [31, 45], [46, 60], [61, 75]] : [[1, 18], [19, 36], [37, 54], [55, 72], [73, 90]];
    for (let c = 0; c < cols; c++) {
      const [lo, hi] = ranges[c];
      for (let r = 0; r < 5; r++) {
        let n;
        do { n = lo + await rng.int(hi - lo + 1); } while (used.has(n));
        used.add(n);
        card[c][r] = n;
      }
    }
    const free = size === 75 ? { c: 2, r: 2 } : null;
    const pool = [];
    for (let i = 1; i <= size; i++) pool.push(i);
    const order = await rng.shuffle(pool);
    const called = [];
    const mark = new Set();
    if (free) mark.add(card[2][2]);
    let win = false;
    for (const ball of order) {
      called.push(ball);
      mark.add(ball);
      // lines: 5 rows, 5 cols, 2 diagonals
      for (let r = 0; r < 5 && !win; r++) if ([0, 1, 2, 3, 4].every(c => mark.has(card[c][r]))) win = true;
      for (let c = 0; c < 5 && !win; c++) if ([0, 1, 2, 3, 4].every(r => mark.has(card[c][r]))) win = true;
      if (!win && [0, 1, 2, 3, 4].every(i => mark.has(card[i][i]))) win = true;
      if (!win && [0, 1, 2, 3, 4].every(i => mark.has(card[i][4 - i]))) win = true;
      if (win) break;
    }
    const calls = called.length;
    const table = p.pay || [];
    let mult = 0;
    for (const tier of table) if (win && calls <= tier.max) { mult = tier.mult; break; }
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'bingo', card, called, calls, marked: [...mark], win, multiplier: round6(mult), free: !!free },
      log: { calls, win },
    };
  },
};

export const scratch = {
  id: 'scratch',
  genre: 'scratch cards',
  label: 'Scratch Card',
  async start(game, wager, rng) {
    const p = game.params;
    const syms = p.symbols; // [{emoji,name,w}]
    const total = syms.reduce((a, s) => a + s.w, 0);
    const grid = [];
    let target = 0;
    for (let i = 0; i < 9; i++) {
      let t = (await rng.float()) * total, idx = 0;
      for (let j = 0; j < syms.length; j++) { t -= syms[j].w; if (t < 0) { idx = j; break; } }
      grid.push(idx);
      if (idx === p.target) target++;
    }
    const mult = (p.pay || {})[target] || 0;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'scratch', grid, symbols: syms, targetSymbol: p.target, matches: target, multiplier: round6(mult) },
    };
  },
};
