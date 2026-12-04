const $ = s => document.querySelector(s);
const api = async (p, b) => { const r = await fetch('/api/' + p, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'error'); return j; };
let me, cur = 'dice';
const show = u => { me = u; $('#bal').textContent = 'Chips: ' + u.chips.toLocaleString(); $('#daily').hidden = !u.dailyReady;
  $('#fair').textContent = `Server seed hash: ${u.seedHash.slice(0, 20)}... | client seed: ${u.clientSeed} | nonce: ${u.nonce}`; };
const hist = async () => { const h = await api('history'); $('#hist').innerHTML = h.map(x => `${x.game}: bet ${x.amount} → ${x.payout}`).join('<br>') || 'none yet'; };
const amt = '<label>Bet<input id="amt" type="number" min="1" value="10"></label>';
const out = (r, extra = '') => `<div class="res ${r.win ? 'win' : 'lose'}">${r.win ? 'Win +' + (r.payout) : 'Lose'} ${extra}</div>`;
const G = {
  dice: { n: 'Dice', h: amt + '<label>Roll under (2-98)<input id="t" type="number" value="50"></label>',
    go: async () => { const t = +$('#t').value, r = await api('bet/dice', { amount: +$('#amt').value, target: t }); return [r, out(r, `rolled ${r.detail.roll} (need < ${t}, x${r.detail.mult})`)]; } },
  coinflip: { n: 'Coin Flip', h: amt + '<select id="s"><option>heads</option><option>tails</option></select>',
    go: async () => { const r = await api('bet/coinflip', { amount: +$('#amt').value, side: $('#s').value }); return [r, out(r, '→ ' + r.detail.result)]; } },
  crash: { n: 'Crash', h: amt + '<label>Auto cash-out at x<input id="t" type="number" step="0.01" value="2"></label>',
    go: async () => { const r = await api('bet/crash', { amount: +$('#amt').value, target: +$('#t').value }); return [r, out(r, `crashed at x${r.detail.crash}`)]; } },
  roulette: { n: 'Roulette', h: amt + '<select id="b"><option value="red">Red x2</option><option value="black">Black x2</option><option value="green">Green (0) x14</option><option value="number">Number x36</option></select><input id="num" type="number" min="0" max="36" placeholder="number 0-36 (if Number)">',
    go: async () => { const r = await api('bet/roulette', { amount: +$('#amt').value, bet: $('#b').value, number: +$('#num').value }); return [r, out(r, `${r.detail.number} ${r.detail.color}`)]; } },
  plinko: { n: 'Plinko', h: amt + '<select id="r"><option value="8">8 rows</option><option value="12">12 rows</option></select>',
    go: async () => { const r = await api('bet/plinko', { amount: +$('#amt').value, rows: +$('#r').value }); return [r, out(r, `slot ${r.detail.slot} x${r.detail.mult}`)]; } },
  mines: { n: 'Mines', h: amt + '<label>Mines (1-24)<input id="m" type="number" value="3"></label>', custom: true },
};
function render() {
  $('#tabs').innerHTML = Object.entries(G).map(([k, g]) => `<button data-k="${k}" class="${k === cur ? 'on' : ''}">${g.n}</button>`).join('');
  document.querySelectorAll('#tabs button').forEach(b => b.onclick = () => { cur = b.dataset.k; render(); });
  const g = G[cur];
  $('#game').innerHTML = `<h3>${g.n}</h3>${g.h}<button id="go">${g.custom ? 'Start round' : 'Bet'}</button><div id="res"></div>`;
  $('#go').onclick = async () => { try {
    if (g.custom) { const r = await api('bet/mines', { amount: +$('#amt').value, mines: +$('#m').value }); show(r.user); minesUI(); return; }
    const [r, html] = await g.go(); show(r.user); $('#res').innerHTML = html; hist(); } catch (e) { $('#res').innerHTML = `<p class="err">${e.message}</p>`; } };
}
function minesUI() {
  $('#res').innerHTML = '<div class="grid">' + [...Array(25).keys()].map(i => `<button data-i="${i}">?</button>`).join('') + '</div><p id="mm" class="mut"></p><button id="cash">Cash out</button>';
  document.querySelectorAll('.grid button').forEach(b => b.onclick = async () => { try { const r = await api('mines/pick', { index: +b.dataset.i });
    if (r.boom) { b.textContent = 'BOOM'; r.bombs.forEach(i => { const x = document.querySelector(`.grid button[data-i="${i}"]`); x.textContent = 'X'; }); $('#mm').textContent = 'Boom. You lost.'; $('#cash').hidden = true; hist(); }
    else { b.textContent = 'OK'; b.disabled = true; $('#mm').textContent = 'x' + r.mult; show(r.user); } } catch (e) { $('#mm').textContent = e.message; } });
  $('#cash').onclick = async () => { try { const r = await api('mines/cash', {}); show(r.user); $('#mm').textContent = 'Cashed out ' + r.payout; $('#cash').hidden = true; hist(); } catch (e) { $('#mm').textContent = e.message; } };
}
async function boot() { try { show(await api('me')); $('#auth').hidden = true; $('#app').hidden = false; $('#out').hidden = false; render(); hist(); }
  catch { $('#auth').hidden = false; $('#app').hidden = true; } }
const authGo = async (p, b) => { try { await api(p, b); boot(); } catch (e) { $('#err').textContent = e.message; } };
$('#login').onclick = () => authGo('login', { email: $('#em').value, password: $('#pw').value });
$('#reg').onclick = () => authGo('register', { email: $('#em').value, password: $('#pw').value, name: $('#nm').value });
$('#daily').onclick = async () => { show(await api('daily', {})); };
$('#out').onclick = async () => { await api('logout', {}); location.reload(); };
$('#rot').onclick = async () => { const r = await api('seed/rotate', {}); show(r); $('#rev').textContent = 'Previous server seed: ' + r.revealedSeed + '  (check: sha256 matches the hash shown before)'; };
boot();
