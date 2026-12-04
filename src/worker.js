// Rahal Games on Cloudflare: Worker + one Durable Object with SQLite storage (free plan).
// Play-money only. No deposits, no withdrawals, chips have no value. License: AGPL-3.0-only.
import crypto from 'node:crypto';
import { DurableObject } from 'cloudflare:workers';

const START_CHIPS = 1000, DAILY_CHIPS = 500, EDGE = 0.99;
let ENV = {}, db = null;
// tiny shim so the node:sqlite style code below runs on Durable Object SQL storage
function shim(sql) {
  const norm = a => a.map(x => x === undefined ? null : x);
  return { exec: q => { for (const st of q.split(';').map(x => x.trim()).filter(Boolean)) sql.exec(st); },
    prepare: q => ({
      run: (...a) => { sql.exec(q, ...norm(a)); return { lastInsertRowid: sql.exec('SELECT last_insert_rowid() AS i').one().i }; },
      get: (...a) => sql.exec(q, ...norm(a)).toArray()[0],
      all: (...a) => sql.exec(q, ...norm(a)).toArray() }) };
}
let SECRET = '';
const b64 = b => Buffer.from(b).toString('base64url');
const sign = s => crypto.createHmac('sha256', SECRET).update(s).digest('base64url');
const mkSession = id => { const p = b64(JSON.stringify({ id, exp: Date.now() + 30 * 864e5 })); return p + '.' + sign(p); };
const readSession = tok => { if (!tok) return null; const [p, s] = tok.split('.'); if (!p || s !== sign(p)) return null;
  const o = JSON.parse(Buffer.from(p, 'base64url')); return o.exp > Date.now() ? o.id : null; };
const newSeed = () => crypto.randomBytes(24).toString('hex');
const sha = s => crypto.createHash('sha256').update(s).digest('hex');
const hashPw = (pw, salt = crypto.randomBytes(16).toString('hex')) => salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex');
const checkPw = (pw, h) => { const [salt, k] = h.split(':'); const x = hashPw(pw, salt).split(':')[1];
  return crypto.timingSafeEqual(Buffer.from(x), Buffer.from(k)); };

function createUser({ studio_id = null, email = null, pass = null, name }) {
  const r = db.prepare('INSERT INTO users(studio_id,email,pass,name,chips,seed,client_seed) VALUES(?,?,?,?,?,?,?)')
    .run(studio_id, email, pass, name, START_CHIPS, newSeed(), newSeed().slice(0, 12));
  return +r.lastInsertRowid;
}
const getUser = id => db.prepare('SELECT * FROM users WHERE id=?').get(id);
const pub = u => ({ name: u.name, chips: u.chips, seedHash: sha(u.seed), clientSeed: u.client_seed, nonce: u.nonce,
  dailyReady: Date.now() - u.last_daily > 864e5 });

// provably fair: float in [0,1) from HMAC(serverSeed, clientSeed:nonce:i)
function floats(u, n) { const out = [];
  for (let i = 0; i < n; i++) { const h = crypto.createHmac('sha256', u.seed).update(`${u.client_seed}:${u.nonce}:${i}`).digest();
    out.push(h.readUIntBE(0, 6) / 2 ** 48); } return out; }
const bump = u => db.prepare('UPDATE users SET nonce=nonce+1 WHERE id=?').run(u.id);
const settle = (u, game, amount, payout, detail) => {
  db.prepare('UPDATE users SET chips=chips-?+? WHERE id=?').run(amount, payout, u.id);
  db.prepare('INSERT INTO bets(user_id,game,amount,payout,detail,ts) VALUES(?,?,?,?,?,?)').run(u.id, game, amount, payout, JSON.stringify(detail), Date.now());
};

const RED = new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
const PLINKO = { 8: [5.6,2.1,1.1,1,0.5,1,1.1,2.1,5.6], 12: [10,3,1.6,1.4,1.1,1,0.5,1,1.1,1.4,1.6,3,10] };
const minesMult = (mines, picks) => { let m = 1; for (let i = 0; i < picks; i++) m *= (25 - i) / (25 - mines - i); return m * EDGE; };

const games = {
  dice(u, amt, p) { // roll under target (2..98)
    const t = Math.min(98, Math.max(2, +p.target || 50)), [f] = floats(u, 1), roll = Math.floor(f * 10000) / 100;
    const over = !!p.over, win = over ? roll > 100 - t : roll < t, mult = EDGE * 100 / t;
    return { win, payout: win ? Math.floor(amt * mult) : 0, detail: { roll, target: t, over: over, mult: +mult.toFixed(4) } }; },
  coinflip(u, amt, p) { const [f] = floats(u, 1), res = f < 0.5 ? 'heads' : 'tails', win = res === p.side;
    return { win, payout: win ? Math.floor(amt * 2 * EDGE) : 0, detail: { result: res } }; },
  crash(u, amt, p) { // pick auto-cashout target; crash point from fair float
    const target = Math.min(1000, Math.max(1.01, +p.target || 2)), [f] = floats(u, 1);
    const crash = Math.max(1, Math.floor((EDGE / (1 - f)) * 100) / 100), win = crash >= target;
    return { win, payout: win ? Math.floor(amt * target) : 0, detail: { crash, target } }; },
  roulette(u, amt, p) { const [f] = floats(u, 1), n = Math.floor(f * 37); let mult = 0;
    const c = n === 0 ? 'green' : RED.has(n) ? 'red' : 'black';
    if (p.bet === 'red' || p.bet === 'black') mult = c === p.bet ? 2 : 0;
    else if (p.bet === 'green') mult = n === 0 ? 14 : 0;
    else if (p.bet === 'number') mult = n === +p.number ? 36 : 0;
    else throw new Error('bad bet');
    return { win: mult > 0, payout: Math.floor(amt * mult * EDGE), detail: { number: n, color: c } }; },
  plinko(u, amt, p) { const rows = +p.rows === 12 ? 12 : 8, fs = floats(u, rows);
    const slot = fs.filter(x => x < 0.5).length, mult = PLINKO[rows][slot];
    return { win: mult >= 1, payout: Math.floor(amt * mult * EDGE), detail: { rows, slot, mult, path: fs.map(x => x < 0.5 ? 'L' : 'R') } }; },
};

function minesStart(u, amt, p) {
  if (u.mines) throw new Error('finish current mines round first');
  const mines = Math.min(24, Math.max(1, +p.mines || 3)), fs = floats(u, 25), order = fs.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0]);
  const bombs = order.slice(0, mines).map(x => x[1]);
  db.prepare('UPDATE users SET chips=chips-?, mines=?, nonce=nonce+1 WHERE id=?').run(amt, JSON.stringify({ amt, mines, bombs, picks: [] }), u.id);
  return { started: true, mines };
}
function minesPick(u, p) {
  const s = JSON.parse(u.mines || 'null'); if (!s) throw new Error('no round'); const i = +p.index;
  if (!(i >= 0 && i < 25) || s.picks.includes(i)) throw new Error('bad tile');
  if (s.bombs.includes(i)) { db.prepare('UPDATE users SET mines=NULL WHERE id=?').run(u.id);
    db.prepare('INSERT INTO bets(user_id,game,amount,payout,detail,ts) VALUES(?,?,?,?,?,?)').run(u.id, 'mines', s.amt, 0, '{}', Date.now());
    return { boom: true, bombs: s.bombs }; }
  s.picks.push(i); db.prepare('UPDATE users SET mines=? WHERE id=?').run(JSON.stringify(s), u.id);
  return { safe: true, picks: s.picks, mult: +minesMult(s.mines, s.picks.length).toFixed(4) };
}
function minesCash(u) {
  const s = JSON.parse(u.mines || 'null'); if (!s || !s.picks.length) throw new Error('nothing to cash out');
  const payout = Math.floor(s.amt * minesMult(s.mines, s.picks.length));
  db.prepare('UPDATE users SET chips=chips+?, mines=NULL WHERE id=?').run(payout, u.id);
  db.prepare('INSERT INTO bets(user_id,game,amount,payout,detail,ts) VALUES(?,?,?,?,?,?)').run(u.id, 'mines', s.amt, payout, '{}', Date.now());
  return { payout, bombs: s.bombs };
}

// studio SSO: RS256 JWT signed by the studio; we only hold its PUBLIC key (no shared secret).
// claims: sub, name, iat, exp (short lived). Any "bal" claim is ignored: chips are separate play money.
const PUBKEY_URL = 'https://studio.irahal.online/sso-pub.pem';
let pubCache = { pem: '', at: 0 };
async function studioKey(force) {
  if (ENV.STUDIO_SSO_PUBKEY_PEM) return ENV.STUDIO_SSO_PUBKEY_PEM; // test/override
  if (!force && pubCache.pem && Date.now() - pubCache.at < 3600e3) return pubCache.pem;
  const r = await fetch(ENV.STUDIO_SSO_PUBKEY_URL || PUBKEY_URL, { signal: AbortSignal.timeout(5000) });
  const pem = await r.text(); if (!r.ok || !pem.includes('BEGIN PUBLIC KEY')) throw new Error('studio key unavailable');
  pubCache = { pem, at: Date.now() }; return pem;
}
async function verifyStudioJwt(t) {
  const [h, p, s] = String(t).split('.'); if (!h || !p || !s) throw new Error('bad token');
  const head = JSON.parse(Buffer.from(h, 'base64url')); if (head.alg !== 'RS256') throw new Error('bad alg');
  const ok = async pem => { const der = Buffer.from(pem.replace(/-----[^-]+-----/g, '').replace(/\s+/g, ''), 'base64');
    const key = await crypto.subtle.importKey('spki', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, Buffer.from(s, 'base64url'), new TextEncoder().encode(h + '.' + p)); };
  let good = false; try { good = await ok(await studioKey(false)); } catch {}
  if (!good) { try { good = await ok(await studioKey(true)); } catch {} } // key may have rotated
  if (!good) throw new Error('bad signature');
  const c = JSON.parse(Buffer.from(p, 'base64url')), now = Date.now() / 1000;
  if (!c.sub || !c.exp || c.exp < now) throw new Error('expired');
  if (c.iat && (c.iat > now + 60 || c.exp - c.iat > 300)) throw new Error('bad lifetime');
  return c;
}


const rate = new Map();
const limited = (k, n = 60) => { const now = Date.now(), a = (rate.get(k) || []).filter(t => now - t < 60000); a.push(now); rate.set(k, a); return a.length > n; };
const cookie = req => Object.fromEntries((req.headers.get('cookie') || '').split(/;\s*/).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const sessionCookie = id => `sid=${mkSession(id)}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${30 * 86400}; Secure`;

export class Game extends DurableObject {
  constructor(state, env) {
    super(state, env); ENV = env; db = shim(state.storage.sql);
    db.exec(`CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY, studio_id TEXT UNIQUE, email TEXT UNIQUE, pass TEXT,
      name TEXT, chips INTEGER, last_daily INTEGER DEFAULT 0, seed TEXT, nonce INTEGER DEFAULT 0, client_seed TEXT, mines TEXT);
      CREATE TABLE IF NOT EXISTS bets(id INTEGER PRIMARY KEY, user_id INT, game TEXT, amount INT, payout INT, detail TEXT, ts INT);
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT)`);
    let r = db.prepare("SELECT v FROM kv WHERE k='secret'").get();
    if (!r) { db.prepare("INSERT INTO kv VALUES('secret',?)").run(crypto.randomBytes(32).toString('hex')); r = db.prepare("SELECT v FROM kv WHERE k='secret'").get(); }
    SECRET = r.v;
  }
  async fetch(req) {
    const url = new URL(req.url); let status = 200; const headers = new Headers({ 'content-type': 'application/json' });
    const json = (c, o) => new Response(JSON.stringify(o), { status: c, headers });
    try {
      const ip = req.headers.get('cf-connecting-ip') || 'x';
      if (limited(ip + url.pathname, 120)) return json(429, { error: 'slow down' });
      const route = url.pathname.slice(5); let body = {};
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: { 'access-control-allow-origin': 'https://studio.irahal.online', 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'authorization, content-type' } });
      if (req.method === 'POST') { const t = await req.text(); if (t.length > 1e5) throw new Error('too big'); try { body = t ? JSON.parse(t) : {}; } catch { throw new Error('bad json'); } }
      if (route === 'health') return json(200, { ok: true, playMoneyOnly: true });
      if (route === 'register') {
        const email = String(body.email || '').toLowerCase().trim(), pw = String(body.password || '');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 8) return json(400, { error: 'valid email and 8+ char password required' });
        if (db.prepare('SELECT 1 FROM users WHERE email=?').get(email)) return json(409, { error: 'email taken' });
        const id = createUser({ email, pass: hashPw(pw), name: String(body.name || email.split('@')[0]).slice(0, 30) }); headers.append('Set-Cookie', sessionCookie(id)); return json(200, pub(getUser(id))); }
      if (route === 'login') {
        const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(body.email || '').toLowerCase().trim());
        if (!u || !u.pass || !checkPw(String(body.password || ''), u.pass)) return json(401, { error: 'wrong email or password' });
        headers.append('Set-Cookie', sessionCookie(u.id)); return json(200, pub(u)); }
      if (route === 'sso') {
        const c = await verifyStudioJwt(String(url.searchParams.get('token') || body.token || ''));
        const u = db.prepare('SELECT * FROM users WHERE studio_id=?').get(String(c.sub));
        const id = u ? u.id : createUser({ studio_id: String(c.sub), name: String(c.name || 'player').slice(0, 30) });
        if (req.method === 'GET') return new Response(null, { status: 302, headers: { Location: '/', 'Set-Cookie': sessionCookie(id) } });
        headers.append('Set-Cookie', sessionCookie(id)); return json(200, pub(getUser(id))); }
      if (route === 'chips') { // read-only balance for the studio wallet page; studio-signed RS256 token, same as SSO. No conversion, chips stay play money.
        headers.append('access-control-allow-origin', 'https://studio.irahal.online');
        const tok = String(url.searchParams.get('token') || body.token || (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, ''));
        let c; try { c = await verifyStudioJwt(tok); } catch (e) { return json(401, { error: e.message }); }
        const w = db.prepare('SELECT * FROM users WHERE studio_id=?').get(String(c.sub));
        return json(200, w ? { ok: true, exists: true, name: w.name, chips: w.chips } : { ok: true, exists: false, name: String(c.name || 'player'), chips: null }); }
      if (route === 'logout') { headers.append('Set-Cookie', 'sid=; Path=/; Max-Age=0'); return json(200, {}); }
      const uid = readSession(cookie(req).sid); const u = uid && getUser(uid);
      if (route === 'me') return u ? json(200, pub(u)) : json(401, { error: 'not logged in' });
      if (!u) return json(401, { error: 'not logged in' });
      if (route === 'daily') { if (Date.now() - u.last_daily < 864e5) return json(400, { error: 'already claimed today' });
        db.prepare('UPDATE users SET chips=chips+?, last_daily=? WHERE id=?').run(DAILY_CHIPS, Date.now(), u.id); return json(200, pub(getUser(u.id))); }
      if (route === 'seed/rotate') { const old = u.seed; db.prepare('UPDATE users SET seed=?, nonce=0, client_seed=? WHERE id=?')
        .run(newSeed(), String(body.clientSeed || newSeed().slice(0, 12)).slice(0, 40), u.id); return json(200, { revealedSeed: old, ...pub(getUser(u.id)) }); }
      if (route === 'history') return json(200, db.prepare('SELECT game,amount,payout,detail,ts FROM bets WHERE user_id=? ORDER BY id DESC LIMIT 30').all(u.id));
      if (route === 'mines/pick') return json(200, { ...minesPick(u, body), user: pub(getUser(u.id)) });
      if (route === 'mines/cash') return json(200, { ...minesCash(u), user: pub(getUser(u.id)) });
      const m = route.match(/^bet\/(\w+)$/); if (m) {
        const amt = Math.floor(+body.amount); if (!(amt >= 1) || amt > u.chips) return json(400, { error: 'invalid amount' });
        if (u.mines) return json(400, { error: 'finish mines round first' });
        if (m[1] === 'mines') return json(200, { ...minesStart(u, amt, body), user: pub(getUser(u.id)) });
        const g = games[m[1]]; if (!g) return json(404, { error: 'no such game' });
        const r = g(u, amt, body); bump(u); settle(u, m[1], amt, r.payout, r.detail);
        return json(200, { ...r, user: pub(getUser(u.id)) }); }
      return json(404, { error: 'not found' });
    } catch (e) { return json(400, { error: e.message }); }
  }
}
export default { fetch: (req, env) => env.GAME.get(env.GAME.idFromName('main')).fetch(req) };
