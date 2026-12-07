// engines/slots.js - slot machines (3-reel classic and 5-reel video) and roulette.
// Slot maths: paytables are normalised at build time so the exact expected
// return equals the game's target RTP. EV is linear over lines, so summing
// per-line EV gives the exact machine RTP, not an estimate.

import { round6 } from '../core.js';

// ---- slot maths ----
// p_r(s) = share of symbol s on reel r's strip. A run of `s` may use wilds,
// so q_r(s) = p_r(s) + p_r(wild).
export function slotLineEV(pay, strips, wild, lineRows) {
  const nS = pay.length, nR = strips.length;
  const p = strips.map(strip => {
    const c = new Array(nS).fill(0);
    for (const s of strip) c[s]++;
    return c.map(x => x / strip.length);
  });
  // EV = sum over run length k of pay[k] * P(run == k), and
  // P(run == k) = P(run >= k) - P(run >= k+1) = P(run>=k)*(1 - q[k+1]) ...
  // written directly: EV = sum_k P(run >= k) * (pay[k] - pay[k-1]), pay[2] = 0.
  let ev = 0;
  for (let s = 0; s < nS; s++) {
    if (!pay[s]) continue;
    const q = p.map(pr => s === wild ? pr[wild] : pr[s] + pr[wild]);
    let pk = 1;
    for (let k = 1; k <= nR; k++) {
      pk *= q[k - 1];
      if (k >= 3) ev += pk * ((pay[s][k] || 0) - (pay[s][k - 1] || 0));
    }
  }
  return ev;
}

export function slotRTP(params) {
  const { pay, strips, wild, lines } = params;
  let ev = 0;
  for (const rows of lines) ev += slotLineEV(pay, strips, wild, rows);
  return ev / lines.length; // per line stake
}

// Normalise pays so total RTP == target. Returns a new paytable.
export function normaliseSlotPay(params, targetRTP) {
  const rtp = slotRTP(params);
  if (!(rtp > 0)) return params.pay;
  const k = targetRTP / rtp;
  return params.pay.map(row => row ? row.map(v => round6(v * k)) : row);
}

const sym = (k, emoji, name) => ({ k, emoji, name });

export const slots = {
  id: 'slots',
  genre: 'slots',
  label: 'Slots',
  async start(game, wager, rng) {
    const p = game.params;
    const starts = [];
    for (let r = 0; r < p.strips.length; r++) starts.push(await rng.int(p.strips[r].length));
    const rows = p.rows || 3;
    const grid = starts.map((st, r) => {
      const strip = p.strips[r];
      const col = [];
      for (let i = 0; i < rows; i++) col.push(strip[(st + i) % strip.length]);
      return col;
    });
    // line wins
    let total = 0;
    const wins = [];
    p.lines.forEach((line, li) => {
      const seq = line.map((row, r) => grid[r][row]);
      let symId = -1, run = 0;
      for (let r = 0; r < seq.length; r++) {
        const s = seq[r];
        if (s === p.wild) { run++; continue; }
        if (symId === -1) { symId = s; run++; continue; }
        if (s === symId) run++; else break;
      }
      const paySym = symId === -1 ? p.wild : symId;
      const pay = p.pay[paySym];
      if (pay && run >= 3 && pay[run] > 0) {
        const amount = pay[run];
        total += amount;
        wins.push({ line: li + 1, sym: paySym, count: run, pay: amount });
      }
    });
    const mult = round6(total / p.lines.length);
    return {
      done: true,
      multiplier: mult,
      view: {
        kind: 'slots', grid, symbols: p.symbols, wins, lines: p.lines,
        win: mult > 0, multiplier: mult, total,
      },
      log: { grid, wins },
    };
  },
};

// ---- roulette ----
export const WHEEL_EURO = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
  24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
export const WHEEL_AMERICAN = [0, 28, 9, 14, 18, 7, 12, 3, 26, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6,
  27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const RED = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);
export const colorOf = n => n === 0 || n === '00' ? 'green' : RED.has(n) ? 'red' : 'black';

const PAYOUT = { straight: 35, red: 1, black: 1, odd: 1, even: 1, low: 1, high: 1, dozen: 2, column: 2 };

export function rouletteWins(n, bet) {
  const num = n === '00' ? -1 : n;
  switch (bet.type) {
    case 'straight': return num === bet.value;
    case 'red': return num > 0 && colorOf(num) === 'red';
    case 'black': return num > 0 && colorOf(num) === 'black';
    case 'odd': return num > 0 && num % 2 === 1;
    case 'even': return num > 0 && num % 2 === 0;
    case 'low': return num >= 1 && num <= 18;
    case 'high': return num >= 19 && num <= 36;
    case 'dozen': return num >= 1 && Math.ceil(num / 12) === bet.value;
    case 'column': return num >= 1 && ((num - 1) % 3) + 1 === bet.value;
    default: return false;
  }
}

export const roulette = {
  id: 'roulette',
  genre: 'roulette',
  label: 'Roulette',
  async start(game, wager, rng, opts = {}) {
    const p = game.params;
    const wheel = p.variant === 'american' ? WHEEL_AMERICAN : WHEEL_EURO;
    const idx = await rng.int(wheel.length);
    const n = p.variant === 'american' && idx === 37 ? '00' : wheel[idx];
    const bet = (opts && opts.bet) || p.bet || { type: 'red' };
    const win = rouletteWins(n, bet);
    let mult = 0;
    if (win) mult = 1 + PAYOUT[bet.type];
    else if (p.variant === 'french' && n === 0 && PAYOUT[bet.type] === 1) mult = 0.5; // la partage
    return {
      done: true,
      multiplier: round6(mult),
      view: { kind: 'roulette', number: n, color: colorOf(n), bet, win, multiplier: round6(mult), variant: p.variant },
      log: { number: n, bet },
    };
  },
};
