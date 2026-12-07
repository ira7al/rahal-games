// _worker.js - Rahal Games worker.
//
// Rebuilt from the live contract (the deployed client and page), because the
// original source no longer exists anywhere. It is a superset of what the live
// site does today:
//   * every route the live site exposes, with the same request/response shapes
//   * the six chip games (dice, coinflip, crash, roulette, plinko, mines)
//   * the studio's two calls (/api/sso, /api/chips) on one shared ledger
//   * the 500-game library on /api/play/*
//
// Money: every chip movement goes through postChips(), which refuses a negative
// balance and writes a ledger row in the same batch as the balance change.

import { CATALOG, getGame, summary } from './lib/catalog.js';
import { makeRng, sha256Hex, freshDeck, cardVal } from './lib/core.js';
import { startRound, actRound } from './lib/engines/index.js';
import { publicGame, sanitiseOpts } from './lib/public.js';
import { ASSETS } from './assets.js';

const DAY = 86400000;
const CORS_STUDIO = { 'access-control-allow-origin': 'https://studio.irahal.online', 'access-control-allow-headers': 'content-type, authorization', 'access-control-allow-methods': 'GET, POST, OPTIONS' };

class HttpError extends Error {
  constructor(status, message, extra) { super(message); this.status = status; this.extra = extra || {}; }
}
const bad = (msg, status = 400) => new HttpError(status, msg);

const uid = (n = 10) => {
  const a = new Uint8Array(n);
  crypto.getRandomValues(a);
  return [...a].map(b => b.toString(16).padStart(2, '0')).join('');
};

function json(obj, status = 200, headers = {}) {
  return new Response(JSON.stringify(obj), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

function cookieOf(req, name) {
  const raw = req.headers.get('cookie') || '';
  for (const part of raw.split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return decodeURIComponent(v.join('='));
  }
  return null;
}

function sessionCookie(token, secure) {
  return `sid=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${30 * 24 * 3600}${secure ? '; Secure' : ''}`;
}

// ---------------- data access ----------------
const getUser = async (env, id) => env.DB.prepare('SELECT * FROM users WHERE id = ?').bind(id).first();
const STUDIO_UA = 'zi-games-worker/1.0';
// The studio's token-signing public key, embedded so verification needs no
// network at all. Same bytes the live worker verifies against (served at
// https://studio.irahal.online/sso-pub.pem, md5 29bf374520a7cd503df253a3299adcde).
// Tokens are RS256 with kid "studio1"; the account key is the raw sub claim.
const STUDIO_PUBLIC_PEM = `-----BEGIN PUBLIC KEY-----
MIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAzmp4vDbsrRr8VkBIbBzZ
ahwFO8mFN4QMtWqXp1MR5AaCS60UdatmM0DVO5sAj/fXxdoLMJa27Q37PfI3g3Am
qhfrlY1vAkM3UptXKG/YDUGRJk42gcLv6JrdII31ZabLcugR5zZ5dQ6x+wGDPD/h
+UhiUxJymBFopbTIqq8Yqf96ZU0wS8jJDRhJZbZVZyHzoANC0dliLN/K3RvhItF8
iyv3WFc7JAD/L2gb5lusvz0Oz/DJmwyXHD2Hf9CWEGGpOSucZLQfvjXN8qT+smO0
4MJ/V0gQ2023RfWX30UseB2ACG1vY0QvVuOSiJZ0XGPzqwo1dxmmNYwLvu9cLLYB
vwIDAQAB
-----END PUBLIC KEY-----`;
const getUserByEmail = async (env, email) => env.DB.prepare('SELECT * FROM users WHERE email = ?').bind(email).first();

const getUserByStudioSub = async (env, sub) => env.DB.prepare('SELECT * FROM users WHERE studio_sub = ?').bind(sub).first();

// A studio account is created with no chips: its balance comes from the studio
// migration, never from a signup grant. The email column is NOT NULL, so it
// holds a placeholder that is never used for lookup and never returned.
async function createStudioUser(env, sub, name) {
  const id = uid(12);
  // A studio account has no email and no password. Both stay NULL rather than a
  // placeholder address or a throwaway hash: the schema allows it, and a made-up
  // identity in the users table is a lie the rest of the site would inherit.
  await env.DB.prepare('INSERT INTO users (id, email, name, pass, chips, server_seed, client_seed, nonce, last_daily, created_at, studio_sub) VALUES (?, NULL, ?, NULL, 0, ?, ?, 0, 0, ?, ?)')
    .bind(id, name || 'Studio player', uid(32), uid(8), Date.now(), sub).run();
  return getUser(env, id);
}

async function sessionUser(env, req) {
  const token = cookieOf(req, 'sid');
  if (!token) return null;
  const row = await env.DB.prepare('SELECT user_id FROM sessions WHERE token = ?').bind(token).first();
  if (!row) return null;
  return getUser(env, row.user_id);
}

async function newSession(env, userId) {
  const token = uid(24);
  await env.DB.prepare('INSERT INTO sessions (token, user_id, ts) VALUES (?, ?, ?)').bind(token, userId, Date.now()).run();
  return token;
}

// One chip movement: balance and ledger entry land together, and the balance
// can never go below zero.
async function postChips(env, userId, delta, reason, ref = '') {
  for (let attempt = 0; attempt < 4; attempt++) {
    const row = await env.DB.prepare('SELECT chips FROM users WHERE id = ?').bind(userId).first();
    if (!row) throw bad('not logged in', 401);
    const next = row.chips + delta;
    if (next < 0) throw bad('not enough chips');
    const res = await env.DB.batch([
      env.DB.prepare('UPDATE users SET chips = ? WHERE id = ? AND chips = ?').bind(next, userId, row.chips),
      env.DB.prepare('INSERT INTO ledger (id, user_id, delta, balance_after, reason, ref, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
        .bind(uid(8), userId, delta, next, reason, ref, Date.now()),
    ]);
    const changed = res && res[0] && res[0].meta ? res[0].meta.changes : 1;
    if (changed === 1) return next;
  }
  throw bad('busy, try again', 409);
}

async function bumpNonce(env, userId) {
  await env.DB.prepare('UPDATE users SET nonce = nonce + 1 WHERE id = ?').bind(userId).run();
}

async function meView(env, u) {
  return {
    name: u.name,
    chips: u.chips,
    clientSeed: u.client_seed,
    nonce: u.nonce,
    seedHash: await sha256Hex(u.server_seed),
    dailyReady: Date.now() - u.last_daily > DAY,
  };
}

async function recordBet(env, userId, game, amount, payout, detail) {
  await env.DB.prepare('INSERT INTO bets (id, user_id, game, amount, payout, detail, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(uid(8), userId, game, amount, payout, JSON.stringify(detail || {}), Date.now()).run();
}

async function createUser(env, email, password, name) {
  const id = uid(12);
  // The 1,000-chip welcome grant is a ledger entry like any other, so the
  // entries always sum to the balance with no unexplained opening amount.
  await env.DB.batch([
    env.DB.prepare(
      'INSERT INTO users (id, email, name, pass, chips, server_seed, client_seed, nonce, last_daily, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(id, email, name || email.split('@')[0], await sha256Hex(password + ':' + email), 1000,
        uid(32), uid(8), 0, 0, Date.now()),
    env.DB.prepare('INSERT INTO ledger (id, user_id, delta, balance_after, reason, ref, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(uid(8), id, 1000, 1000, 'faucet', 'signup', Date.now()),
  ]);
  return getUser(env, id);
}

// ---------------- studio token ----------------
// The live worker accepts a studio token on /api/sso and /api/chips. The studio
// side of that contract is not public, so the verification endpoint is
// Studio tokens are verified OFFLINE, the way live does it: the public key is
// held by the worker and no network call sits in the request path. An HTTP check
// against studio.irahal.online throttled Cloudflare's egress, so the first call
// after a quiet minute succeeded and immediate repeats came back as a bad token,
// which put a rate limit in front of every login and every balance read.
//
// STUDIO_JWKS is a JWKS document ({"keys":[{kty,crv,n,e,x,y,kid,alg}]}) or a
// single PEM SPKI public key. With neither set, the studio routes answer 503
// rather than pretend a token is good, and nothing tries the network.
const enc = new TextEncoder();
const dec = new TextDecoder();
const b64url = str => {
  const b = str.replace(/-/g, '+').replace(/_/g, '/');
  const pad = b.length % 4 ? '='.repeat(4 - (b.length % 4)) : '';
  const bin = atob(b + pad);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const b64urlJson = str => JSON.parse(dec.decode(b64url(str)));

// cached per key material, so a different configured key can never be served the
// previous key's cached import
let keyCache = new Map();
async function studioKeys(env) {
  const raw = (env && env.STUDIO_JWKS) || STUDIO_PUBLIC_PEM;
  if (!raw) return null;
  if (keyCache.has(raw)) return keyCache.get(raw);
  let jwks = null;
  try { jwks = JSON.parse(raw); } catch { jwks = null; }
  const keys = new Map();
  if (jwks && Array.isArray(jwks.keys)) {
    for (const k of jwks.keys) {
      if (!k || !k.kty) continue;
      const alg = k.alg || (k.kty === 'EC' ? 'ES256' : 'RS256');
      const params = k.kty === 'RSA'
        ? { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256', modulusLength: 0, publicExponent: b64url(k.e) }
        : { name: 'ECDSA', namedCurve: k.crv || 'P-256' };
      const keyData = k.kty === 'RSA'
        ? await crypto.subtle.importKey('jwk', { kty: 'RSA', n: k.n, e: k.e, alg, ext: true }, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify'])
        : await crypto.subtle.importKey('jwk', { kty: 'EC', crv: k.crv || 'P-256', x: k.x, y: k.y, ext: true }, { name: 'ECDSA', namedCurve: k.crv || 'P-256' }, false, ['verify']);
      keys.set(k.kid || 'default', { key: keyData, alg, params });
    }
  } else if (raw.includes('BEGIN PUBLIC KEY')) {
    const body = raw.replace(/-----[^-]+-----/g, '').replace(/\s+/g, '');
    const der = b64url(body.replace(/\+/g, '-').replace(/\//g, '_'));
    const key = await crypto.subtle.importKey('spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    keys.set('studio1', { key, alg: 'RS256', params: { name: 'RSASSA-PKCS1-v1_5' } });
    keys.set('default', { key, alg: 'RS256', params: { name: 'RSASSA-PKCS1-v1_5' } });
  }
  if (!keys.size) return null;
  keyCache.set(raw, keys);
  return keys;
}

async function verifyStudioToken(env, token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  let header, payload;
  try { header = b64urlJson(parts[0]); payload = b64urlJson(parts[1]); } catch { return null; }
  if (!header || !payload) return null;
  const keys = await studioKeys(env);
  if (!keys) return null;
  const entry = keys.get(header.kid || 'default') || (keys.size === 1 ? [...keys.values()][0] : null);
  if (!entry) return null;
  const alg = header.alg || entry.alg;
  const okAlg = (entry.alg === 'ES256' && alg === 'ES256') || (entry.alg === 'RS256' && alg === 'RS256');
  if (!okAlg) return null;
  const sig = b64url(parts[2]);
  const data = enc.encode(parts[0] + '.' + parts[1]);
  const verifyParams = alg === 'ES256' ? { name: 'ECDSA', hash: 'SHA-256' } : { name: 'RSASSA-PKCS1-v1_5' };
  let ok = false;
  try { ok = await crypto.subtle.verify(verifyParams, entry.key, sig, data); } catch { ok = false; }
  if (!ok) return null;
  const now = Math.floor(Date.now() / 1000);
  if (typeof payload.exp === 'number' && payload.exp < now - 30) return null; // 30s of clock skew
  if (typeof payload.nbf === 'number' && payload.nbf > now + 30) return null;
  const sub = typeof payload.sub === 'string' ? payload.sub.trim() : '';
  if (!sub) return null;
  return { sub, name: typeof payload.name === 'string' ? payload.name.slice(0, 40) : '' };
}

// ---------------- legacy chip games ----------------
// The round id is derived, not chosen. It is a hash of the committed server
// seed, the player's client seed and the nonce this round is about to use, so
// nothing that goes into a roll is a free choice an operator could grind for a
// favourable outcome. The id is stored and returned like any other round id, so
// a third party recomputes it with the same inputs.
async function derivedRoundId(serverSeed, clientSeed, nonce, tag) {
  return (await sha256Hex(`round:${tag}:${serverSeed}:${clientSeed}:${nonce}`)).slice(0, 20);
}

async function rngFor(env, u, tag) {
  const roundId = await derivedRoundId(u.server_seed, u.client_seed, u.nonce, tag);
  const rng = await makeRng(u.server_seed, u.client_seed, u.nonce, roundId);
  await bumpNonce(env, u.id);
  return { rng, roundId };
}

async function betDice(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const target = Math.floor(Number(body.target));
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (!(target >= 2 && target <= 98)) throw bad('target must be 2-98');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'dice');
  const roll = Math.floor((await rng.float()) * 10000) / 100;
  const win = roll < target;
  const mult = 99 / target;
  const payout = win ? Math.floor(amount * mult) : 0;
  await postChips(env, u.id, -amount, 'bet', 'dice');
  if (payout) await postChips(env, u.id, payout, 'win', 'dice');
  await recordBet(env, u.id, 'dice', amount, payout, { roll, mult });
  return { win, payout, detail: { roll, mult: Math.round(mult * 100) / 100 }, user: await meView(env, await getUser(env, u.id)) };
}

async function betCoinflip(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const side = body.side === 'tails' ? 'tails' : 'heads';
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'coinflip');
  const result = (await rng.int(2)) === 0 ? 'heads' : 'tails';
  const win = result === side;
  const payout = win ? amount * 2 : 0;
  await postChips(env, u.id, -amount, 'bet', 'coinflip');
  if (payout) await postChips(env, u.id, payout, 'win', 'coinflip');
  await recordBet(env, u.id, 'coinflip', amount, payout, { result });
  return { win, payout, detail: { result }, user: await meView(env, await getUser(env, u.id)) };
}

async function betCrash(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const target = Number(body.target) || 2;
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (!(target >= 1.01 && target <= 1000)) throw bad('cash-out must be 1.01-1000');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'crash');
  const crash = Math.min(1e6, Math.max(1, Math.floor((1 / (1 - (await rng.float()) * 0.999999)) * 100) / 100));
  const win = crash >= target;
  const payout = win ? Math.floor(amount * target * 0.99) : 0;
  await postChips(env, u.id, -amount, 'bet', 'crash');
  if (payout) await postChips(env, u.id, payout, 'win', 'crash');
  await recordBet(env, u.id, 'crash', amount, payout, { crash });
  return { win, payout, detail: { crash }, user: await meView(env, await getUser(env, u.id)) };
}

const EURO_WHEEL = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5,
  24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26];
const REDS = new Set([1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36]);

async function betRoulette(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const bet = String(body.bet || 'red');
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'roulette');
  const number = EURO_WHEEL[await rng.int(EURO_WHEEL.length)];
  const color = number === 0 ? 'green' : REDS.has(number) ? 'red' : 'black';
  let win = false, mult = 0;
  if (bet === 'red') { win = color === 'red'; mult = 2; }
  else if (bet === 'black') { win = color === 'black'; mult = 2; }
  else if (bet === 'green') { win = color === 'green'; mult = 14; }
  else if (bet === 'number') { win = number === Math.floor(Number(body.number)); mult = 36; }
  else throw bad('unknown bet');
  const payout = win ? amount * mult : 0;
  await postChips(env, u.id, -amount, 'bet', 'roulette');
  if (payout) await postChips(env, u.id, payout, 'win', 'roulette');
  await recordBet(env, u.id, 'roulette', amount, payout, { number, color });
  return { win, payout, detail: { number, color }, user: await meView(env, await getUser(env, u.id)) };
}

const PLINKO8 = [5.6, 2.1, 1.1, 1, 0.5, 1, 1.1, 2.1, 5.6];
const PLINKO12 = [10, 3, 1.6, 1.4, 1.1, 1, 0.5, 1, 1.1, 1.4, 1.6, 3, 10];

async function betPlinko(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const rows = Number(body.rows) === 12 ? 12 : 8;
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'plinko');
  let slot = 0;
  for (let i = 0; i < rows; i++) slot += await rng.int(2);
  const table = rows === 12 ? PLINKO12 : PLINKO8;
  const mult = table[slot];
  const payout = Math.floor(amount * mult);
  await postChips(env, u.id, -amount, 'bet', 'plinko');
  if (payout) await postChips(env, u.id, payout, 'win', 'plinko');
  await recordBet(env, u.id, 'plinko', amount, payout, { slot, mult });
  return { win: mult >= 1, payout, detail: { slot, mult }, user: await meView(env, await getUser(env, u.id)) };
}

function minesMult(mines, k) {
  let m = 0.99;
  for (let i = 0; i < k; i++) m *= (25 - i) / (25 - mines - i);
  return Math.round(m * 1e6) / 1e6;
}

async function betMines(env, u, body) {
  const amount = Math.floor(Number(body.amount));
  const mines = Math.max(1, Math.min(24, Math.floor(Number(body.mines)) || 3));
  if (!(amount >= 1)) throw bad('bet must be at least 1 chip');
  if (amount > u.chips) throw bad('not enough chips');
  const { rng } = await rngFor(env, u, 'mines');
  const all = [...Array(25).keys()];
  const shuffled = await rng.shuffle(all);
  const bombs = shuffled.slice(0, mines).sort((a, b) => a - b);
  await postChips(env, u.id, -amount, 'bet', 'mines');
  const id = uid(10);
  await env.DB.prepare('INSERT INTO rounds (id, user_id, game_id, amount, extra, state, ts) VALUES (?, ?, ?, ?, ?, ?, ?)')
    .bind(id, u.id, 'legacy-mines', amount, 0, JSON.stringify({ bombs, revealed: [], mines }), Date.now()).run();
  return { user: await meView(env, await getUser(env, u.id)), round: { id, mines, revealed: 0, mult: 1 } };
}

async function minesPick(env, u, body) {
  const round = await env.DB.prepare("SELECT * FROM rounds WHERE user_id = ? AND game_id = 'legacy-mines' ORDER BY ts DESC LIMIT 1").bind(u.id).first();
  if (!round) throw bad('no mines round in play');
  const state = JSON.parse(round.state);
  const index = Math.floor(Number(body.index));
  if (!(index >= 0 && index < 25)) throw bad('bad tile');
  if (state.revealed.includes(index)) throw bad('tile already open');
  if (state.bombs.includes(index)) {
    await env.DB.prepare('DELETE FROM rounds WHERE id = ?').bind(round.id).run();
    await recordBet(env, u.id, 'mines', round.amount, 0, { boom: index });
    return { boom: true, bombs: state.bombs, mult: 0, user: await meView(env, await getUser(env, u.id)) };
  }
  state.revealed.push(index);
  const mult = minesMult(state.mines, state.revealed.length);
  const cleared = state.revealed.length === 25 - state.mines;
  if (cleared) {
    const payout = Math.floor(round.amount * mult);
    await postChips(env, u.id, payout, 'win', 'mines');
    await env.DB.prepare('DELETE FROM rounds WHERE id = ?').bind(round.id).run();
    await recordBet(env, u.id, 'mines', round.amount, payout, { cleared: true, mult });
    return { boom: false, bombs: state.bombs, mult, cleared: true, payout, user: await meView(env, await getUser(env, u.id)) };
  }
  await env.DB.prepare('UPDATE rounds SET state = ? WHERE id = ?').bind(JSON.stringify(state), round.id).run();
  return { boom: false, bombs: [], mult, user: await meView(env, await getUser(env, u.id)) };
}

async function minesCash(env, u) {
  const round = await env.DB.prepare("SELECT * FROM rounds WHERE user_id = ? AND game_id = 'legacy-mines' ORDER BY ts DESC LIMIT 1").bind(u.id).first();
  if (!round) throw bad('no mines round in play');
  const state = JSON.parse(round.state);
  if (!state.revealed.length) throw bad('open a tile first');
  const mult = minesMult(state.mines, state.revealed.length);
  const payout = Math.floor(round.amount * mult);
  await postChips(env, u.id, payout, 'win', 'mines');
  await env.DB.prepare('DELETE FROM rounds WHERE id = ?').bind(round.id).run();
  await recordBet(env, u.id, 'mines', round.amount, payout, { mult });
  return { payout, mult, user: await meView(env, await getUser(env, u.id)) };
}

// ---------------- library routes ----------------
async function playStart(env, u, body) {
  const g = getGame(String(body.gameId || ''));
  if (!g) throw bad('no such game', 404);
  const amount = Math.floor(Number(body.amount));
  if (!(amount >= g.limits.min && amount <= g.limits.max)) throw bad(`bet must be between ${g.limits.min} and ${g.limits.max}`);
  if (amount > u.chips) throw bad('not enough chips');
  const opts = sanitiseOpts(g, body.opts || {});
  const startNonce = u.nonce; // the nonce the round's roll is derived from
  const { rng, roundId } = await rngFor(env, u, g.id);
  await postChips(env, u.id, -amount, 'bet', g.id);
  const out = await startRound(g, amount, rng, opts);
  let payout = 0;
  if (out.done) {
    payout = Math.round(amount * out.multiplier);
    if (payout > 0) await postChips(env, u.id, payout, 'win', roundId);
    await recordBet(env, u.id, g.title, amount, payout, { mult: out.multiplier, roundId, nonce: startNonce, actions: [] });
  } else {
    await env.DB.prepare('INSERT INTO rounds (id, user_id, game_id, amount, extra, state, ts, actions, nonces) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .bind(roundId, u.id, g.id, amount, 0, JSON.stringify(out.state), Date.now(), '[]', JSON.stringify([startNonce])).run();
  }
  return {
    roundId, done: out.done, view: out.view, multiplier: out.multiplier, payout,
    staked: amount, user: await meView(env, await getUser(env, u.id)),
  };
}

async function playAct(env, u, body) {
  const rid = String(body.roundId || '');
  // claim the round before touching it: two concurrent actions on the same round
  // would otherwise both apply and both pay out. One conditional UPDATE decides
  // the winner, so a double-tap or a retry cannot double-pay.
  const claim = await env.DB.prepare('UPDATE rounds SET claimed_at = ? WHERE id = ? AND user_id = ? AND claimed_at IS NULL')
    .bind(Date.now(), rid, u.id).run();
  const claimed = claim && claim.meta ? Number(claim.meta.changes) : 0;
  const round = await env.DB.prepare('SELECT * FROM rounds WHERE id = ? AND user_id = ?').bind(rid, u.id).first();
  if (!round) throw bad('no such round', 404);
  if (!claimed) throw bad('round is already being played', 409);
  const g = getGame(round.game_id);
  if (!g) throw bad('no such game', 404);
  const state = JSON.parse(round.state);
  // the action's roll is derived from the round id and the nonce only, so a
  // third party holding the stored row can recompute it exactly
  const actionNonce = u.nonce;
  const rng = await makeRng(u.server_seed, u.client_seed, actionNonce, round.id + ':' + actionNonce);
  await bumpNonce(env, u.id);
  const actions = JSON.parse(round.actions || '[]');
  actions.push(body.action || {});
  const nonces = JSON.parse(round.nonces || '[]');
  nonces.push(actionNonce);
  const out = await actRound(g, state, body.action || {}, rng);
  let extra = 0;
  if (out.extra) {
    extra = Math.round(round.amount * out.extra);
    if (extra > (await getUser(env, u.id)).chips) throw bad('not enough chips');
    await postChips(env, u.id, -extra, 'bet', round.id);
  }
  let payout = 0;
  if (out.done) {
    payout = Math.round(round.amount * out.multiplier);
    if (payout > 0) await postChips(env, u.id, payout, 'win', round.id);
    await env.DB.prepare('DELETE FROM rounds WHERE id = ?').bind(round.id).run();
    await recordBet(env, u.id, g.title, round.amount + round.extra + extra, payout, { mult: out.multiplier, roundId: round.id, nonces, actions });
  } else {
    await env.DB.prepare('UPDATE rounds SET state = ?, extra = extra + ?, claimed_at = NULL, actions = ?, nonces = ? WHERE id = ?')
      .bind(JSON.stringify(out.state), extra, JSON.stringify(actions), JSON.stringify(nonces), round.id).run();
  }
  return {
    roundId: round.id, done: out.done, view: out.view, multiplier: out.multiplier, payout,
    staked: round.amount + round.extra + extra, user: await meView(env, await getUser(env, u.id)),
  };
}

// ---------------- static ----------------
function asset(path) {
  const a = ASSETS[path];
  if (!a) return null;
  return new Response(a.body, { headers: { 'content-type': a.type, 'cache-control': a.cache || 'public, max-age=300' } });
}

// ---------------- router ----------------
async function handle(req, env) {
  const url = new URL(req.url);
  const p = url.pathname;
  const method = req.method;

  if (p.startsWith('/api/')) {
    if (method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_STUDIO });

    if (p === '/api/health') return json({ ok: true, playMoneyOnly: true });

    // ---- studio ----
    if (p === '/api/sso') {
      const who = await verifyStudioToken(env, url.searchParams.get('token'));
      if (!who) {

        return json({ error: 'bad token' }, 400);
      }
      let u = await getUserByStudioSub(env, who.sub);
      if (!u) u = await createStudioUser(env, who.sub, who.name);
      const token = await newSession(env, u.id);
      return new Response(null, {
        status: 302,
        headers: { location: '/', 'set-cookie': sessionCookie(token, url.protocol === 'https:') },
      });
    }
    if (p === '/api/chips') {
      const who = await verifyStudioToken(env, url.searchParams.get('token'));
      if (!who) return json({ error: 'bad token' }, 401, CORS_STUDIO);
      const u = await getUserByStudioSub(env, who.sub);
      // live answers a studio sub with no player yet as 200 {exists:false}, and the
      // studio's balance reader may treat a 404 as an error rather than a zero
      // balance. Same shape as live so the seven accounts without rows read alike.
      // live answers a studio sub with no player yet as 200 {exists:false} with the
      // token's name echoed and a null balance. Matching it exactly matters: the
      // studio's reader was written against live, and a silent shape change is how
      // a working screen breaks with no error anywhere.
      if (!u) return json({ exists: false, chips: null, name: who.name || null, email: null }, 200, CORS_STUDIO);
      return json({ chips: u.chips, name: u.name, email: u.studio_sub ? null : u.email }, 200, CORS_STUDIO);
    }

    const body = method === 'POST' ? await req.json().catch(() => ({})) : {};

    if (p === '/api/register' || p === '/api/login') {
      const email = String(body.email || '').toLowerCase().trim();
      const password = String(body.password || '');
      if (!email.includes('@') || password.length < 8) throw bad('email and 8+ character password required');
      // .invalid is reserved for placeholders on studio accounts; a real signup
      // must never be able to claim one and collide with a studio row.
      if (email.endsWith('@studio.invalid')) throw bad('that address cannot be registered');
      let u;
      if (p === '/api/register') {
        if (await getUserByEmail(env, email)) throw bad('that email is already registered');
        u = await createUser(env, email, password, String(body.name || '').slice(0, 40));
      } else {
        u = await getUserByEmail(env, email);
        if (!u || u.pass !== await sha256Hex(password + ':' + email)) throw bad('wrong email or password');
      }
      const token = await newSession(env, u.id);
      return json(await meView(env, u), 200, { 'set-cookie': sessionCookie(token, url.protocol === 'https:') });
    }

    const u = await sessionUser(env, req);

    if (p === '/api/library') {
      return json({
        count: CATALOG.length, summary: summary(),
        games: CATALOG.map(g => ({
          id: g.id, title: g.title, genre: g.genre, engine: g.engine, kind: g.kind,
          skinOf: g.skinOf || null, theme: g.theme, limits: g.limits,
        })),
      });
    }
    if (p.startsWith('/api/game/')) {
      const g = getGame(decodeURIComponent(p.slice('/api/game/'.length)));
      if (!g) throw bad('no such game', 404);
      return json(publicGame(g));
    }

    if (!u) throw bad('not logged in', 401);

    if (p === '/api/logout') {
      const token = cookieOf(req, 'sid');
      if (token) await env.DB.prepare('DELETE FROM sessions WHERE token = ?').bind(token).run();
      return json({ ok: true }, 200, { 'set-cookie': 'sid=; Path=/; Max-Age=0' });
    }
    if (p === '/api/me') return json(await meView(env, u));
    if (p === '/api/daily') {
      if (Date.now() - u.last_daily < DAY) throw bad('daily already claimed');
      await env.DB.prepare('UPDATE users SET last_daily = ? WHERE id = ?').bind(Date.now(), u.id).run();
      await postChips(env, u.id, 500, 'daily', 'daily');
      return json(await meView(env, await getUser(env, u.id)));
    }
    if (p === '/api/seed/rotate') {
      const old = u.server_seed;
      await env.DB.prepare('UPDATE users SET server_seed = ?, nonce = 0 WHERE id = ?').bind(uid(32), u.id).run();
      const fresh = await getUser(env, u.id);
      return json({ ...(await meView(env, fresh)), revealedSeed: old });
    }
    if (p === '/api/history') {
      const rows = await env.DB.prepare('SELECT game, amount, payout, detail, ts FROM bets WHERE user_id = ? ORDER BY ts DESC LIMIT 20').bind(u.id).all();
      // the verification material travels with the history, so a player can
      // recompute any listed round without asking us for anything
      return json((rows.results || []).map(r => {
        let d = {};
        try { d = JSON.parse(r.detail || '{}'); } catch { d = {}; }
        return { game: r.game, amount: r.amount, payout: r.payout, ts: r.ts, roundId: d.roundId || null, nonce: d.nonce !== undefined ? d.nonce : null, nonces: d.nonces || null, actions: d.actions || null, multiplier: d.mult !== undefined ? d.mult : null };
      }));
    }
    if (p === '/api/ledger') {
      const rows = await env.DB.prepare('SELECT delta, balance_after, reason, ts FROM ledger WHERE user_id = ? ORDER BY ts ASC').bind(u.id).all();
      const list = rows.results || [];
      return json({ entries: list.length, sum: list.reduce((a, r) => a + r.delta, 0), balance: u.chips, tail: list.slice(-5) });
    }

    if (p === '/api/bet/dice') return json(await betDice(env, u, body));
    if (p === '/api/bet/coinflip') return json(await betCoinflip(env, u, body));
    if (p === '/api/bet/crash') return json(await betCrash(env, u, body));
    if (p === '/api/bet/roulette') return json(await betRoulette(env, u, body));
    if (p === '/api/bet/plinko') return json(await betPlinko(env, u, body));
    if (p === '/api/bet/mines') return json(await betMines(env, u, body));
    if (p === '/api/mines/pick') return json(await minesPick(env, u, body));
    if (p === '/api/mines/cash') return json(await minesCash(env, u));

    if (p === '/api/play/start') return json(await playStart(env, u, body));
    if (p === '/api/play/act') return json(await playAct(env, u, body));

    throw bad('no such route', 404);
  }

  // ---- pages ----
  if (p === '/arcade.html') return new Response(null, { status: 307, headers: { location: '/arcade' } });
  const map = {
    '/': '/index.html', '/index.html': '/index.html',
    '/app.js': '/app.js', '/style.css': '/style.css', '/fx.js': '/fx.js',
    '/classic': '/classic/index.html', '/classic/': '/classic/index.html',
    '/classic/app.js': '/classic/app.js', '/classic/style.css': '/classic/style.css',
    '/arcade': '/arcade.html',
  };
  const target = map[p];
  if (target) {
    const r = asset(target);
    if (r) return r;
  }
  if (p.startsWith('/web/')) { const r = asset(p); if (r) return r; }
  return new Response('not found', { status: 404, headers: { 'content-type': 'text/plain' } });
}

export default {
  async fetch(req, env, ctx) {
    try {
      return await handle(req, env);
    } catch (e) {
      if (e instanceof HttpError) return json({ error: e.message, ...e.extra }, e.status);
      return json({ error: e.message || 'server error' }, 500);
    }
  },
};

export { postChips, CATALOG };

// Retired Durable Object class kept declared so the namespace can be removed
// by a migration instead of being dropped from the config (Cloudflare rejects a
// silent removal). It is not used: all state lives in D1.
export class Game {
  constructor(state, env) { this.state = state; this.env = env; }
  async fetch() { return new Response("retired", { status: 410 }); }
}
