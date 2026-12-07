// engines/dice.js - dice, craps, sic bo, coin flip, money wheel, lottery.

import { round2, round6, binom } from '../core.js';

export const dice = {
  id: 'dice',
  genre: 'dice',
  label: 'Dice',
  async start(game, wager, rng, opts = {}) {
    const p = game.params;
    const target = Number((opts && opts.target) || p.target), dir = ((opts && opts.direction) || p.direction) === 'over' ? 'over' : 'under';
    const roll = round2((await rng.float()) * 100);
    const win = dir === 'under' ? roll < target : roll > target;
    const mult = win ? round6(0.99 * 100 / (dir === 'under' ? target : 100 - target)) : 0;
    return {
      done: true, multiplier: mult,
      view: { kind: 'dice', roll, target, direction: dir, win, multiplier: mult },
      log: { roll },
    };
  },
};

export const craps = {
  id: 'craps',
  genre: 'craps',
  label: 'Craps',
  async start(game, wager, rng, opts = {}) {
    const bet = (opts && opts.bet) || game.params.bet || 'pass';
    const d1 = 1 + await rng.int(6), d2 = 1 + await rng.int(6);
    const roll = d1 + d2;
    const rolls = [[d1, d2]];
    let mult = 0, resolved = false;
    const isComeOut = true;

    if (bet === 'pass' || bet === 'dont') {
      if (roll === 7 || roll === 11) { mult = bet === 'pass' ? 2 : 0; resolved = true; }
      else if (roll === 2 || roll === 3) { mult = bet === 'dont' ? 2 : 0; resolved = true; }
      else if (roll === 12) { mult = bet === 'dont' ? 1 : 0; resolved = true; } // push on the don't
      else {
        const point = roll;
        for (let i = 0; i < 200 && !resolved; i++) {
          const a = 1 + await rng.int(6), b = 1 + await rng.int(6);
          rolls.push([a, b]);
          const t = a + b;
          if (t === point) { mult = bet === 'pass' ? 2 : 0; resolved = true; }
          else if (t === 7) { mult = bet === 'pass' ? 0 : 2; resolved = true; }
        }
        if (!resolved) { mult = 1; resolved = true; }
      }
    } else if (bet === 'field') {
      if (roll === 2 || roll === 12) mult = 3;
      else if ([3, 4, 9, 10, 11].includes(roll)) mult = 2;
      else mult = 0;
      resolved = true;
    } else if (bet === 'any7') {
      mult = roll === 7 ? 5 : 0; resolved = true;
    } else if (bet === 'anycraps') {
      mult = [2, 3, 12].includes(roll) ? 8 : 0; resolved = true;
    }
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'craps', rolls, roll, bet, win: mult > 1, multiplier: round6(mult) },
      log: { rolls: rolls.length, roll },
    };
  },
};

export const sicBo = {
  id: 'sicBo',
  genre: 'sic bo',
  label: 'Sic Bo',
  async start(game, wager, rng, opts = {}) {
    const diceArr = [1 + await rng.int(6), 1 + await rng.int(6), 1 + await rng.int(6)];
    const sum = diceArr.reduce((a, b) => a + b, 0);
    const triple = diceArr[0] === diceArr[1] && diceArr[1] === diceArr[2];
    const bet = (opts && opts.bet) || game.params.bet || { type: 'big' };
    let mult = 0;
    switch (bet.type) {
      case 'big': mult = (!triple && sum >= 11 && sum <= 17) ? 2 : 0; break;
      case 'small': mult = (!triple && sum >= 4 && sum <= 10) ? 2 : 0; break;
      case 'anyTriple': mult = triple ? 31 : 0; break;
      case 'triple': mult = triple && diceArr[0] === bet.value ? 181 : 0; break;
      case 'total': {
        if (sum === bet.value) {
          const pay = sum === 4 || sum === 17 ? 60 : sum === 5 || sum === 16 ? 30 : sum === 6 || sum === 15 ? 17
            : sum === 7 || sum === 14 ? 12 : 6;
          mult = 1 + pay;
        }
        break;
      }
      case 'single': {
        const n = diceArr.filter(d => d === bet.value).length;
        mult = n === 1 ? 2 : n === 2 ? 3 : n === 3 ? 4 : 0;
        break;
      }
      default: mult = 0;
    }
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'sicbo', dice: diceArr, sum, triple, bet, multiplier: round6(mult) },
      log: { sum },
    };
  },
};

export const coinflip = {
  id: 'coinflip',
  genre: 'coin flip',
  label: 'Coin Flip',
  async start(game, wager, rng, opts = {}) {
    const side = ((opts && opts.side) || game.params.side) === 'tails' ? 'tails' : 'heads';
    const result = (await rng.int(2)) === 0 ? 'heads' : 'tails';
    const win = result === side;
    const mult = win ? (game.params.payout || 1.98) : 0;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'coinflip', result, side, win, multiplier: round6(mult) },
    };
  },
};

export const wheel = {
  id: 'wheel',
  genre: 'wheel',
  label: 'Money Wheel',
  async start(game, wager, rng) {
    const segs = game.params.segments; // [{mult, w}]
    const total = segs.reduce((a, s) => a + s.w, 0);
    let t = (await rng.float()) * total, idx = 0;
    for (let i = 0; i < segs.length; i++) { t -= segs[i].w; if (t < 0) { idx = i; break; } }
    const mult = segs[idx].mult;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'wheel', index: idx, segments: segs.map(s => s.mult), multiplier: round6(mult) },
    };
  },
};

export const lottery = {
  id: 'lottery',
  genre: 'lottery',
  label: 'Lottery',
  async start(game, wager, rng, opts = {}) {
    const p = game.params;
    const pool = Array.from({ length: p.pool }, (_, i) => i + 1);
    const drawn = (await rng.shuffle(pool)).slice(0, p.draw);
    const picks = ((opts && Array.isArray(opts.picks) && opts.picks.length ? opts.picks : p.picks) || []).slice(0, p.pick);
    const hits = picks.filter(x => drawn.includes(x)).length;
    const mult = (p.pay || {})[hits] || 0;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'lottery', drawn, picks, hits, multiplier: round6(mult) },
    };
  },
};
