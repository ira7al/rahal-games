// core.js - shared primitives: provably-fair RNG, decks, small math helpers.
// Runs unchanged in a Cloudflare Worker and in Node 22 (both have WebCrypto).

const enc = new TextEncoder();

// HMAC-SHA256 counter stream over (serverSeed, clientSeed:nonce:roundId).
// The client never sees serverSeed until it is rotated, so it cannot compute an
// outcome in advance. Same key material as the live site's seed scheme.
export async function makeRng(serverSeed, clientSeed, nonce, roundId) {
  const key = await crypto.subtle.importKey(
    'raw', enc.encode(String(serverSeed)), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const base = `${clientSeed}:${nonce}:${roundId}`;
  let block = new Uint8Array(0), off = 0, counter = 0;

  async function refill() {
    const sig = new Uint8Array(await crypto.subtle.sign('HMAC', key, enc.encode(base + ':' + counter++)));
    block = sig; off = 0;
  }
  // uniform float in [0,1)
  async function next() {
    if (off + 6 > block.length) await refill();
    let v = 0;
    for (let i = 0; i < 6; i++) v = v * 256 + block[off + i];
    off += 6;
    return v / 281474976710656; // 2^48
  }
  const rng = {
    float: next,
    async int(n) { // unbiased integer in [0,n)
      const lim = Math.floor(281474976710656 / n) * n;
      for (;;) {
        if (off + 6 > block.length) await refill();
        let v = 0;
        for (let i = 0; i < 6; i++) v = v * 256 + block[off + i];
        off += 6;
        if (v < lim) return v % n;
      }
    },
    async shuffle(arr) {
      const a = arr.slice();
      for (let i = a.length - 1; i > 0; i--) {
        const j = await rng.int(i + 1);
        [a[i], a[j]] = [a[j], a[i]];
      }
      return a;
    },
    async pick(arr) { return arr[await rng.int(arr.length)]; },
  };
  return rng;
}

export async function sha256Hex(s) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(s))));
  return [...d].map(b => b.toString(16).padStart(2, '0')).join('');
}

// ---------- cards ----------
export const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
export const SUITS = ['S', 'H', 'D', 'C'];
export const RANK_VAL = Object.fromEntries(RANKS.map((r, i) => [r, i + 2]));

export function freshDeck(decks = 1) {
  const out = [];
  for (let d = 0; d < decks; d++) for (const s of SUITS) for (const r of RANKS) out.push({ r, s });
  return out;
}
export const cardStr = c => c.r + c.s;
export const cardVal = c => RANK_VAL[c.r];

// best 5-card hand from 5..7 cards -> { cat, name, tie[] } (cat: 8 straight flush .. 0 high)
export function evalHand(cards) {
  const vals = cards.map(cardVal).sort((a, b) => b - a);
  const counts = {};
  for (const v of vals) counts[v] = (counts[v] || 0) + 1;
  const groups = Object.entries(counts).map(([v, n]) => ({ v: +v, n }))
    .sort((a, b) => b.n - a.n || b.v - a.v);
  const flush = cards.length >= 5 && SUITS.some(s => cards.filter(c => c.s === s).length >= 5);
  const flushSuit = flush ? SUITS.find(s => cards.filter(c => c.s === s).length >= 5) : null;
  const fv = flush ? cards.filter(c => c.s === flushSuit).map(cardVal).sort((a, b) => b - a) : vals;
  const straightHigh = hs => {
    const u = [...new Set(hs)].sort((a, b) => b - a);
    for (let i = 0; i + 4 < u.length; i++) if (u[i] - u[i + 4] === 4) return u[i];
    if (u.includes(14) && u.includes(2) && u.includes(3) && u.includes(4) && u.includes(5)) return 5;
    return 0;
  };
  const sf = flush ? straightHigh(fv) : 0;
  if (sf) return { cat: 8, name: sf === 14 ? 'Royal flush' : 'Straight flush', tie: [sf] };
  if (groups[0].n === 4) return { cat: 7, name: 'Four of a kind', tie: [groups[0].v, groups[1].v] };
  if (groups[0].n === 3 && groups[1] && groups[1].n >= 2)
    return { cat: 6, name: 'Full house', tie: [groups[0].v, groups[1].v] };
  if (flush) return { cat: 5, name: 'Flush', tie: fv.slice(0, 5) };
  const st = straightHigh(vals);
  if (st) return { cat: 4, name: 'Straight', tie: [st] };
  if (groups[0].n === 3) return { cat: 3, name: 'Three of a kind', tie: [groups[0].v, ...groups.slice(1).map(g => g.v)] };
  if (groups[0].n === 2 && groups[1] && groups[1].n === 2)
    return { cat: 2, name: 'Two pair', tie: [groups[0].v, groups[1].v, groups[2] ? groups[2].v : 0] };
  if (groups[0].n === 2) return { cat: 1, name: 'Pair', tie: [groups[0].v, ...groups.slice(1).map(g => g.v)] };
  return { cat: 0, name: 'High card', tie: vals.slice(0, 5) };
}

// ---------- math helpers ----------
export const round2 = x => Math.round(x * 100) / 100;
export const round6 = x => Math.round(x * 1e6) / 1e6;

export function binom(n, k) {
  if (k < 0 || k > n) return 0;
  let r = 1;
  for (let i = 0; i < k; i++) r = r * (n - i) / (i + 1);
  return r;
}
export function combProb(n, k) { return binom(n, k) / Math.pow(2, n); }

// Scale a paytable so its expected value equals `target` (house edge applied
// once, in the maths, instead of being sprinkled through the game code).
export function scaleToRTP(mults, probs, target) {
  let ev = 0;
  for (let i = 0; i < mults.length; i++) ev += (probs[i] || 0) * mults[i];
  if (ev <= 0) return mults;
  const s = target / ev;
  return mults.map(m => round6(m * s));
}

export function rtpOf(mults, probs) {
  let ev = 0;
  for (let i = 0; i < mults.length; i++) ev += (probs[i] || 0) * mults[i];
  return ev;
}
