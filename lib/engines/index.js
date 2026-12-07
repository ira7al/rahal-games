// engines/index.js - the registry the Worker and the browser both import.
import { slots, roulette } from './slots.js';
import { blackjack, videoPoker, baccarat, dragonTiger, redDog, andarBahar, casinoHoldem, hiLo } from './cards.js';
import { dice, craps, sicBo, coinflip, wheel, lottery } from './dice.js';
import { crash, limbo, plinko, mines, tower, keno, bingo, scratch } from './arcade.js';

export const ENGINES = {
  slots, roulette, blackjack, videoPoker, baccarat, dragonTiger, redDog, andarBahar,
  casinoHoldem, hiLo, dice, craps, sicBo, coinflip, wheel, lottery, crash, limbo,
  plinko, mines, tower, keno, bingo, scratch,
};

export const INTERACTIVE = new Set(['blackjack', 'videoPoker', 'casinoHoldem', 'hiLo', 'mines', 'tower']);

export async function startRound(game, wager, rng, opts = {}) {
  const eng = ENGINES[game.engine];
  if (!eng) throw new Error('unknown_engine');
  return eng.start(game, wager, rng, opts);
}
export async function actRound(game, state, action, rng) {
  const eng = ENGINES[game.engine];
  if (!eng || !eng.act) throw new Error('not_interactive');
  return eng.act(game, state, action, rng);
}
