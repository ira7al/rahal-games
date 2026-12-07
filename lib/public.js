// lib/public.js - the public shape of a catalogue game. No strips, no weights,
// no server-side state: only what a real cabinet shows the player.

export function publicGame(g) {
  const p = g.params;
  const base = {
    id: g.id, title: g.title, genre: g.genre, engine: g.engine, kind: g.kind,
    skinOf: g.skinOf || null, theme: g.theme, limits: g.limits,
  };
  switch (g.engine) {
    case 'slots': return { ...base, symbols: p.symbols, lines: p.lines, rows: p.rows, reels: p.reels, pay: p.pay };
    case 'plinko': return { ...base, rows: p.rows, risk: p.risk, paytable: p.paytable };
    case 'wheel': return { ...base, segments: p.segments.map(s => s.mult) };
    case 'roulette': return { ...base, variant: p.variant, bet: p.bet };
    case 'baccarat': case 'dragonTiger': case 'andarBahar': case 'craps': case 'sicBo':
      return { ...base, bet: p.bet };
    case 'dice': return { ...base, target: p.target, direction: p.direction };
    case 'crash': return { ...base, autoCashout: p.autoCashout };
    case 'limbo': return { ...base, target: p.target };
    case 'mines': return { ...base, mines: p.mines };
    case 'tower': return { ...base, tiles: p.tiles, levels: p.levels };
    case 'keno': case 'lottery': return { ...base, pick: p.pick, pool: p.pool, draw: p.draw, picks: p.picks, pay: p.pay };
    case 'scratch': return { ...base, symbols: p.symbols, targetSymbol: p.target, pay: p.pay };
    case 'bingo': return { ...base, size: p.size, pay: p.pay };
    case 'videoPoker': return { ...base, variant: p.variant, variantName: p.variantName };
    case 'blackjack': return { ...base, rules: p.rules };
    case 'coinflip': return { ...base, side: p.side, payout: p.payout };
    default: return base;
  }
}

// Sanitise the player's choices before they reach an engine.
export function sanitiseOpts(g, opts = {}) {
  const o = {};
  const num = (v, lo, hi) => { const n = Number(v); return Number.isFinite(n) && n >= lo && n <= hi ? n : null; };
  if (g.engine === 'dice') {
    const t = num(opts.target, 2, 98); if (t) o.target = t;
    if (opts.direction === 'over' || opts.direction === 'under') o.direction = opts.direction;
  }
  if (g.engine === 'crash') { const a = num(opts.autoCashout, 1.01, 1000); if (a) o.autoCashout = a; }
  if (g.engine === 'limbo') { const a = num(opts.target, 1.01, 1000); if (a) o.target = a; }
  if (g.engine === 'roulette') {
    const allowed = ['straight', 'red', 'black', 'odd', 'even', 'low', 'high', 'dozen', 'column'];
    if (opts.bet && allowed.includes(opts.bet.type)) {
      const b = { type: opts.bet.type };
      if (b.type === 'straight') { const v = num(opts.bet.value, 0, 36); if (v === null) return o; b.value = v; }
      if (b.type === 'dozen' || b.type === 'column') { const v = num(opts.bet.value, 1, 3); if (!v) return o; b.value = v; }
      o.bet = b;
    }
  }
  if (['baccarat', 'dragonTiger', 'andarBahar', 'craps'].includes(g.engine) && typeof opts.bet === 'string') {
    const allowed = {
      baccarat: ['player', 'banker', 'tie', 'player_pair', 'banker_pair'],
      dragonTiger: ['dragon', 'tiger', 'tie'], andarBahar: ['andar', 'bahar'],
      craps: ['pass', 'dont', 'field', 'any7', 'anycraps'],
    }[g.engine];
    if (allowed.includes(opts.bet)) o.bet = opts.bet;
  }
  if (g.engine === 'coinflip' && (opts.side === 'heads' || opts.side === 'tails')) o.side = opts.side;
  if ((g.engine === 'keno' || g.engine === 'lottery') && Array.isArray(opts.picks)) {
    const max = g.engine === 'keno' ? 80 : g.params.pool;
    const picks = [...new Set(opts.picks.map(Number).filter(n => Number.isInteger(n) && n >= 1 && n <= max))];
    if (picks.length === g.params.pick) o.picks = picks;
  }
  if (g.engine === 'sicBo' && opts.bet && typeof opts.bet === 'object') {
    const t = opts.bet.type;
    if (['big', 'small', 'anyTriple', 'triple', 'total', 'single'].includes(t)) {
      const b = { type: t };
      if (t === 'triple' || t === 'single') { const v = num(opts.bet.value, 1, 6); if (!v) return o; b.value = v; }
      if (t === 'total') { const v = num(opts.bet.value, 4, 17); if (!v) return o; b.value = v; }
      o.bet = b;
    }
  }
  return o;
}
