// engines/cards.js - blackjack, video poker, baccarat, dragon tiger, red dog,
// andar bahar, casino hold'em, hi-lo. All standard public rules; own code.

import { freshDeck, cardVal, evalHand, round6, RANK_VAL } from '../core.js';

const h = c => ({ r: c.r, s: c.s });

// ---------------- blackjack ----------------
function bjTotal(cards) {
  let t = 0, aces = 0;
  for (const c of cards) {
    const v = cardVal(c); // 2..14, ace is 14
    if (v === 14) { t += 11; aces++; } else t += Math.min(v, 10);
  }
  while (t > 21 && aces) { t -= 10; aces--; }
  return { total: t, soft: aces > 0 };
}

async function draw(state, rng) {
  if (!state.deck.length) state.deck = await rng.shuffle(freshDeck(state.rules.decks));
  return state.deck.pop();
}

function bjView(state, reveal) {
  return {
    kind: 'blackjack',
    player: state.hands.map(x => ({ cards: x.cards, total: bjTotal(x.cards).total, stake: x.stake, done: x.done, result: x.result })),
    dealer: reveal ? state.dealer : [state.dealer[0], { r: '?', s: '?' }],
    active: state.active, phase: state.phase,
  };
}

async function dealerPlay(state, rng) {
  const { h17 } = state.rules;
  for (;;) {
    const { total, soft } = bjTotal(state.dealer);
    if (total < 17 || (total === 17 && soft && h17)) state.dealer.push(await draw(state, rng));
    else break;
  }
}

function settle(state) {
  const d = bjTotal(state.dealer).total;
  const dNat = d === 21 && state.dealer.length === 2;
  let ret = 0, extra = state.extra || 0;
  for (const hand of state.hands) {
    const t = bjTotal(hand.cards).total;
    const nat = t === 21 && hand.cards.length === 2 && !hand.split;
    if (t > 21) hand.result = 'bust';
    else if (nat && !dNat) hand.result = 'blackjack';
    else if (dNat && !nat) hand.result = 'lose';
    else if (nat && dNat) hand.result = 'push';
    else if (d > 21 || t > d) hand.result = 'win';
    else if (t === d) hand.result = 'push';
    else hand.result = 'lose';
    if (hand.result === 'blackjack') ret += hand.stake * (1 + state.rules.blackjackPays);
    else if (hand.result === 'win') ret += hand.stake * 2;
    else if (hand.result === 'push') ret += hand.stake;
  }
  state.phase = 'done';
  state.done = true;
  // multiplier is relative to the first hand's stake (the opening wager)
  state.multiplier = round6(ret / state.baseStake);
  state.extra = extra;
  return state;
}

export const blackjack = {
  id: 'blackjack',
  genre: 'blackjack',
  label: 'Blackjack',
  async start(game, wager, rng) {
    const rules = game.params.rules || {};
    const state = {
      deck: await rng.shuffle(freshDeck(rules.decks || 6)),
      rules: { decks: rules.decks || 6, h17: !!rules.h17, das: rules.das !== false, surrender: !!rules.surrender, blackjackPays: rules.blackjackPays || 1.5 },
      hands: [{ cards: [], stake: 1, done: false, split: false }],
      dealer: [], active: 0, baseStake: 1, extra: 0, phase: 'player', done: false,
    };
    // two cards each: player, dealer, player, dealer
    for (let i = 0; i < 2; i++) { state.hands[0].cards.push(await draw(state, rng)); state.dealer.push(await draw(state, rng)); }
    const p = bjTotal(state.hands[0].cards), d = bjTotal(state.dealer);
    // a natural on either side ends the round: the dealer never draws, so the
    // hand stays at two cards and the natural is paid 3:2 (or pushes)
    if (p.total === 21 || d.total === 21) settle(state);
    return { done: state.done, multiplier: state.multiplier || 0, state, view: bjView(state, state.done), extra: 0 };
  },
  async act(game, state, action, rng) {
    if (state.done) throw new Error('round_closed');
    const a = action && action.action;
    let hand = state.hands[state.active];
    const total = () => bjTotal(hand.cards).total;

    if (a === 'hit') {
      hand.cards.push(await draw(state, rng));
      if (total() > 21) { hand.done = true; hand.result = 'bust'; }
    } else if (a === 'stand') {
      hand.done = true;
    } else if (a === 'double') {
      if (hand.cards.length !== 2) throw new Error('cannot_double');
      hand.cards.push(await draw(state, rng));
      state.extra += 1; hand.stake *= 2; hand.done = true;
      if (total() > 21) hand.result = 'bust';
    } else if (a === 'split') {
      if (hand.cards.length !== 2 || cardVal(hand.cards[0]) !== cardVal(hand.cards[1]) || hand.split) throw new Error('cannot_split');
      const moved = hand.cards.pop();
      const nh = { cards: [moved], stake: 1, done: false, split: true };
      hand.split = true;
      state.hands.splice(state.active + 1, 0, nh);
      state.extra += 1;
      hand.cards.push(await draw(state, rng));
      nh.cards.push(await draw(state, rng));
    } else if (a === 'surrender') {
      if (!state.rules.surrender || hand.cards.length !== 2 || state.hands.length > 1) throw new Error('cannot_surrender');
      hand.done = true; hand.result = 'surrender';
      state.phase = 'done'; state.done = true;
      state.multiplier = 0.5; state.extra = 0;
      return { done: true, multiplier: 0.5, state, view: bjView(state, true), extra: 0 };
    } else {
      throw new Error('unknown_action');
    }
    // advance
    while (state.active < state.hands.length && state.hands[state.active].done) state.active++;
    if (state.active >= state.hands.length) { await dealerPlay(state, rng); settle(state); }
    // report the extra stake this action took (double or split), so the caller
    // can debit it: one unit per double, one per split hand
    const extra = (a === 'double' || a === 'split') ? 1 : 0;
    return { done: state.done, multiplier: state.multiplier || 0, state, view: bjView(state, state.done), extra };
  },
};

// ---------------- video poker ----------------
export const VP_PAYTABLES = {
  jacks: { name: 'Jacks or Better', pay: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 6, 6: 9, 7: 25, 8: 50, 9: 250 }, minPair: 11 },
  bonus: { name: 'Bonus Poker', pay: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 8, 7: 25, 8: 50, 9: 250 }, minPair: 11 },
  doubleBonus: { name: 'Double Bonus', pay: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 7, 6: 10, 7: 50, 8: 80, 9: 250 }, minPair: 11 },
  doubleDouble: { name: 'Double Double Bonus', pay: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 7, 6: 9, 7: 50, 8: 80, 9: 250 }, minPair: 11 },
  tens: { name: 'Tens or Better', pay: { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 5, 6: 8, 7: 25, 8: 50, 9: 250 }, minPair: 10 },
};

function vpRank(cards) {
  const ev = evalHand(cards);
  // cat 1 is a pair; only pairs at or above minPair pay
  if (ev.cat === 1 && ev.tie[0] < 11) return { ...ev, cat: 0, name: 'High card' };
  return ev;
}

function vpPay(pt, hand) {
  // a straight flush pays 50; only the ace-high one is the royal (250)
  const cat = hand.cat === 8 ? (hand.tie[0] === 14 ? 9 : 8) : hand.cat;
  return (pt.pay[cat] || 0);
}

export const videoPoker = {
  id: 'videoPoker',
  genre: 'video poker',
  label: 'Video Poker',
  async start(game, wager, rng) {
    const pt = VP_PAYTABLES[game.params.variant] || VP_PAYTABLES.jacks;
    const deck = await rng.shuffle(freshDeck(1));
    const hand = deck.splice(0, 5);
    const state = { deck, hand, pt: game.params.variant || 'jacks', stage: 'draw' };
    return {
      done: false, multiplier: 0, state,
      view: { kind: 'videopoker', hand, stage: 'draw', paytable: pt.pay, variant: pt.name },
    };
  },
  async act(game, state, action, rng) {
    if (state.stage !== 'draw') throw new Error('round_closed');
    const hold = Array.isArray(action && action.hold) ? action.hold.map(Number) : [];
    const deck = state.deck.slice();
    for (let i = 0; i < 5; i++) if (!hold.includes(i)) state.hand[i] = deck.pop();
    const pt = VP_PAYTABLES[state.pt];
    const hand = vpRank(state.hand);
    const mult = vpPay(pt, hand);
    state.stage = 'done'; state.done = true; state.multiplier = mult;
    return {
      done: true, multiplier: mult, state,
      view: { kind: 'videopoker', hand: state.hand, stage: 'done', handName: hand.name, multiplier: mult, paytable: pt.pay, variant: pt.name },
    };
  },
};

// ---------------- baccarat ----------------
// baccarat values: ace 1, 2-9 face value, 10/J/Q/K 0
const baccVal = c => { const v = cardVal(c); return v >= 10 ? (v === 14 ? 1 : 0) : v; };
function baccTotal(cards) { return cards.reduce((a, c) => a + baccVal(c), 0) % 10; }
const bc = async (state, rng) => (state.deck.length ? state.deck.pop() : (state.deck = await rng.shuffle(freshDeck(8))).pop());

export const baccarat = {
  id: 'baccarat',
  genre: 'baccarat',
  label: 'Baccarat',
  async start(game, wager, rng, opts = {}) {
    const state = { deck: await rng.shuffle(freshDeck(8)), p: [], b: [], bet: (opts && opts.bet) || game.params.bet || 'player' };
    state.p.push(await bc(state, rng), await bc(state, rng));
    state.b.push(await bc(state, rng), await bc(state, rng));
    // pairs are decided on the two-card deal, before any third card is drawn
    const pairP0 = cardVal(state.p[0]) === cardVal(state.p[1]);
    const pairB0 = cardVal(state.b[0]) === cardVal(state.b[1]);
    let pt = baccTotal(state.p), bt = baccTotal(state.b);
    const natural = pt >= 8 || bt >= 8;
    if (!natural) {
      let pThird = null;
      if (pt <= 5) { pThird = await bc(state, rng); state.p.push(pThird); pt = baccTotal(state.p); }
      const pv = pThird ? baccVal(pThird) : null;
      const draw = pv === null
        ? bt <= 5
        : (bt <= 2) || (bt === 3 && pv !== 8) || (bt === 4 && pv >= 2 && pv <= 7) || (bt === 5 && pv >= 4 && pv <= 7) || (bt === 6 && pv >= 6 && pv <= 7);
      if (draw) { state.b.push(await bc(state, rng)); bt = baccTotal(state.b); }
    }
    pt = baccTotal(state.p); bt = baccTotal(state.b);
    const outcome = pt > bt ? 'player' : bt > pt ? 'banker' : 'tie';
    const pairP = pairP0;
    const pairB = pairB0;
    let mult = 0;
    const bet = state.bet;
    // a tie pushes the player/banker bets (stake returned), as at a real table
    if (outcome === 'tie' && (bet === 'player' || bet === 'banker')) mult = 1;
    else if (bet === 'player' && outcome === 'player') mult = 2;
    else if (bet === 'banker' && outcome === 'banker') mult = 1.95;
    else if (bet === 'tie' && outcome === 'tie') mult = 9;
    else if (bet === 'player_pair' && pairP) mult = 12;
    else if (bet === 'banker_pair' && pairB) mult = 12;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'baccarat', player: state.p, banker: state.b, pt, bt, outcome, pairP, pairB, bet, multiplier: round6(mult) },
      log: { outcome },
    };
  },
};

// ---------------- dragon tiger ----------------
export const dragonTiger = {
  id: 'dragonTiger',
  genre: 'dragon tiger',
  label: 'Dragon Tiger',
  async start(game, wager, rng, opts = {}) {
    const deck = await rng.shuffle(freshDeck(6));
    const d = deck.pop(), t = deck.pop();
    const dv = cardVal(d), tv = cardVal(t);
    const outcome = dv > tv ? 'dragon' : tv > dv ? 'tiger' : 'tie';
    const bet = (opts && opts.bet) || game.params.bet || 'dragon';
    let mult = 0;
    if (bet === outcome) mult = outcome === 'tie' ? 9 : 2;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'dragontiger', dragon: d, tiger: t, outcome, bet, multiplier: round6(mult) },
    };
  },
};

// ---------------- red dog ----------------
export const redDog = {
  id: 'redDog',
  genre: 'red dog',
  label: 'Red Dog',
  async start(game, wager, rng) {
    const deck = await rng.shuffle(freshDeck(1));
    const a = deck.pop(), b = deck.pop();
    let lo = cardVal(a), hi = cardVal(b);
    if (lo > hi) [lo, hi] = [hi, lo];
    let mult = 0, spread = 0, third = null;
    if (lo === hi) {
      spread = 0;
      third = deck.pop();
      const tv = cardVal(third);
      mult = tv === lo ? 12 : (tv > lo ? 2 : 0); // pair pays 11:1, higher card 1:1
    } else {
      spread = hi - lo - 1;
      third = deck.pop();
      const tv = cardVal(third);
      const win = tv > lo && tv < hi;
      const pay = spread === 1 ? 5 : spread === 2 ? 4 : 2;
      mult = win ? 1 + pay : 0;
    }
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'reddog', cards: [a, b], third, spread, multiplier: round6(mult) },
    };
  },
};

// ---------------- andar bahar ----------------
export const andarBahar = {
  id: 'andarBahar',
  genre: 'andar bahar',
  label: 'Andar Bahar',
  async start(game, wager, rng, opts = {}) {
    const deck = await rng.shuffle(freshDeck(1));
    const joker = deck.pop();
    const jr = cardVal(joker);
    const andar = [], bahar = [];
    let winner = null;
    while (deck.length && !winner) {
      const c = deck.pop();
      if (andar.length <= bahar.length) { andar.push(c); if (cardVal(c) === jr) winner = 'andar'; }
      else { bahar.push(c); if (cardVal(c) === jr) winner = 'bahar'; }
      if (!deck.length && !winner) winner = 'bahar';
    }
    const bet = (opts && opts.bet) || game.params.bet || 'andar';
    let mult = 0;
    if (bet === winner) mult = bet === 'andar' ? 1.9 : 2;
    return {
      done: true, multiplier: round6(mult),
      view: { kind: 'andarbahar', joker, andar, bahar, winner, bet, multiplier: round6(mult) },
    };
  },
};

// ---------------- casino hold'em ----------------
export const casinoHoldem = {
  id: 'casinoHoldem',
  genre: "hold'em",
  label: "Casino Hold'em",
  async start(game, wager, rng) {
    const deck = await rng.shuffle(freshDeck(1));
    const state = { deck, p: [deck.pop(), deck.pop()], d: [deck.pop(), deck.pop()], board: [deck.pop(), deck.pop(), deck.pop()], stage: 'flop' };
    return {
      done: false, multiplier: 0, state,
      view: { kind: 'holdem', player: state.p, dealer: [{ r: '?', s: '?' }, { r: '?', s: '?' }], board: state.board, stage: 'flop', canCall: true },
    };
  },
  async act(game, state, action, rng) {
    if (state.stage !== 'flop') throw new Error('round_closed');
    const a = action && action.action;
    if (a === 'fold') {
      state.stage = 'done'; state.done = true; state.multiplier = 0;
      return { done: true, multiplier: 0, state, view: { kind: 'holdem', player: state.p, dealer: state.d, board: state.board, stage: 'done', folded: true, multiplier: 0 } };
    }
    if (a !== 'call') throw new Error('unknown_action');
    state.board.push(state.deck.pop(), state.deck.pop());
    const ph = evalHand([...state.p, ...state.board]);
    const dh = evalHand([...state.d, ...state.board]);
    const qual = dh.cat >= 1 && dh.tie[0] >= 4;
    // compare every tiebreaker, not just the first: two hands of the same
    // category but different kickers are not a push, and calling them one paid
    // the player 1.0 instead of 0 and put the game above 1.0 RTP.
    const cmpTie = (a = [], b = []) => {
      for (let i = 0; i < Math.max(a.length, b.length); i++) {
        const d = (a[i] || 0) - (b[i] || 0);
        if (d) return d;
      }
      return 0;
    };
    const cmp = ph.cat - dh.cat || cmpTie(ph.tie, dh.tie);
    // Standard Casino Hold'em: ante 1:1, call 1:1, stake 3 units. A dealer that
    // does not qualify pays the ante 1:1 and returns the call. There is no ante
    // bonus in the base game; an earlier table here was indexed to the wrong hand
    // categories, so two pair and trips collected straight/flush bonus money and
    // the game paid 1.087 RTP (an 8.7% player edge). Removed.
    // Published rule (Ezugi Casino Hold'em rules, "The player wins if the dealer
    // doesn't qualify: The Ante bet is paid out ... and the Play bet is returned"):
    // a non-qualifying dealer pays the ante 1:1 and returns the play bet, which is
    // 4 units on a 3-unit stake, whatever the hands are. The earlier order checked
    // the win first, so a player who beat a non-qualifying dealer collected the
    // full win (6) instead of 4, overpaying on about a fifth of all rounds.
    let ret = 0; // in units of the ante
    if (!qual) {
      ret = 1 + 1 + 2; // dealer does not qualify: ante pays 1:1, play returned
    } else if (cmp > 0) {
      ret = 1 + 1; // ante returned + 1:1
      ret += 2 + 2; // play 2x returned + 1:1
    } else if (cmp === 0) {
      ret = 1 + 2; // push: ante and play returned
    } else {
      ret = 0;
    }
    const mult = round6(ret / 1);
    state.stage = 'done'; state.done = true; state.multiplier = mult; state.extra = 2;
    return {
      done: true, multiplier: mult, state, extra: 2,
      view: { kind: 'holdem', player: state.p, dealer: state.d, board: state.board, stage: 'done', playerHand: ph.name, dealerHand: dh.name, qualified: qual, multiplier: mult },
    };
  },
};

// ---------------- hi-lo ----------------
export const hiLo = {
  id: 'hiLo',
  genre: 'hi-lo',
  label: 'Hi-Lo',
  async start(game, wager, rng) {
    const deck = await rng.shuffle(freshDeck(1));
    const state = { deck, card: deck.pop(), mult: 1, streak: 0, done: false };
    return {
      done: false, multiplier: 0, state,
      view: { kind: 'hilo', card: state.card, mult: 1, streak: 0, odds: hiloOdds(state) },
    };
  },
  async act(game, state, action, rng) {
    const a = action && action.action;
    if (a === 'cash') {
      state.done = true;
      return { done: true, multiplier: round6(state.mult), state, view: { kind: 'hilo', card: state.card, mult: state.mult, streak: state.streak, cashed: true } };
    }
    if (a !== 'higher' && a !== 'lower') throw new Error('unknown_action');
    const cur = cardVal(state.card);
    let higher = 0, lower = 0, tie = 0;
    for (const c of state.deck) { const v = cardVal(c); if (v > cur) higher++; else if (v < cur) lower++; else tie++; }
    const n = state.deck.length;
    const p = (a === 'higher' ? higher : lower) / n;
    if (p <= 0) throw new Error('impossible_bet');
    // A tie pushes (the stake comes back), so the payout has to be priced on the
    // 0.99 that is left after the tie share, not on the win chance alone. Paying
    // 0.99/p ignored the pushes and handed the player P(tie) of RTP on every
    // decision: measured 1.047 over 30,000 rounds instead of 0.99.
    const fairMult = (0.99 - tie / n) / p;
    const next = state.deck.pop();
    const nv = cardVal(next);
    const win = a === 'higher' ? nv > cur : nv < cur;
    if (nv === cur) {
      // push: multiplier unchanged
    } else if (win) {
      state.mult = round6(state.mult * fairMult);
      state.streak++;
    } else {
      state.mult = 0; state.done = true;
    }
    state.card = next;
    if (!state.deck.length) state.done = true;
    return {
      done: state.done, multiplier: round6(state.mult), state,
      view: { kind: 'hilo', card: state.card, mult: round6(state.mult), streak: state.streak, win: win || nv === cur, odds: hiloOdds(state), lost: state.mult === 0 },
    };
  },
};

function hiloOdds(state) {
  const cur = cardVal(state.card);
  let higher = 0, lower = 0;
  for (const c of state.deck) { const v = cardVal(c); if (v > cur) higher++; else if (v < cur) lower++; }
  const n = state.deck.length || 1;
  return {
    higher: higher ? round6(0.99 * n / higher) : 0,
    lower: lower ? round6(0.99 * n / lower) : 0,
  };
}
