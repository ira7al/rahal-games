// catalog.js - the 500-game library, read from the table build.mjs generates.
//
// The games are pure data: engine name, genre, theme, params, limits, and the
// RTP the maths works out to. Generating that table is expensive (500 games,
// each with a solved paytable), so it is done once at build time by
// lib/catalog.gen.js and shipped as lib/catalog.data.js. Nothing here does
// arithmetic at startup beyond building one id index, which keeps module
// evaluation cheap enough for the worker's startup CPU budget.

import { GAMES, BY_ENGINE_DATA, SUMMARY } from './catalog.data.js';

export const CATALOG = GAMES;
export const BY_ENGINE = BY_ENGINE_DATA;

const BY_ID = new Map(GAMES.map(g => [g.id, g]));

export function getGame(idOrSlug) { return BY_ID.get(idOrSlug); }
export function summary() { return { ...SUMMARY, genres: { ...SUMMARY.genres }, kinds: { ...SUMMARY.kinds } }; }
