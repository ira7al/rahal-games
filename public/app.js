const $ = s => document.querySelector(s);
const api = async (p, b) => { const r = await fetch('/api/' + p, b === undefined ? {} : { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) });
  const j = await r.json(); if (!r.ok) throw new Error(j.error || 'error'); return j; };
let me;
const show = u => { me = u; $('#who').textContent = u.name || ''; $('#bal').textContent = 'Chips: ' + u.chips.toLocaleString(); $('#daily').hidden = !u.dailyReady;
  $('#fair').textContent = `Server seed hash: ${u.seedHash.slice(0, 20)}... | client seed: ${u.clientSeed} | nonce: ${u.nonce}`; };
const hist = async () => { const h = await api('history'); $('#hist').innerHTML = h.map(x => `${x.game}: bet ${x.amount} → ${x.payout}`).join('<br>') || 'none yet'; };
const out = (r, extra = '') => `<div class="res ${r.win ? 'win' : 'lose'}">${r.win ? 'Win +' + (r.payout) : 'Lose'} ${extra}</div>`;
const G = {
  dice: { c: '#5c6bc0', n: 'Dice', d: 'Roll under your target. Lower target, bigger prize.',
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><label>Roll under (2-98)<input id="${p}t" type="number" value="50"></label>`,
    go: async p => { const t = +$('#' + p + 't').value, r = await api('bet/dice', { amount: +$('#' + p + 'amt').value, target: t }); return [r, out(r, `rolled ${r.detail.roll} (need < ${t}, x${r.detail.mult})`)]; } },
  coinflip: { c: '#ffb300', n: 'Coin Flip', d: 'Heads or tails, double your bet.',
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><select id="${p}s"><option>heads</option><option>tails</option></select>`,
    go: async p => { const r = await api('bet/coinflip', { amount: +$('#' + p + 'amt').value, side: $('#' + p + 's').value }); return [r, out(r, '→ ' + r.detail.result)]; } },
  crash: { c: '#ef5350', n: 'Crash', d: 'Cash out before the rocket crashes.',
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><label>Auto cash-out at x<input id="${p}t" type="number" step="0.01" value="2"></label>`,
    go: async p => { const r = await api('bet/crash', { amount: +$('#' + p + 'amt').value, target: +$('#' + p + 't').value }); return [r, out(r, `crashed at x${r.detail.crash}`)]; } },
  roulette: { c: '#66bb6a', n: 'Roulette', d: 'Red, black, green or a straight number.',
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><select id="${p}b"><option value="red">Red x2</option><option value="black">Black x2</option><option value="green">Green (0) x14</option><option value="number">Number x36</option></select><input id="${p}num" type="number" min="0" max="36" placeholder="number 0-36 (if Number)">`,
    go: async p => { const r = await api('bet/roulette', { amount: +$('#' + p + 'amt').value, bet: $('#' + p + 'b').value, number: +$('#' + p + 'num').value }); return [r, out(r, `${r.detail.number} ${r.detail.color}`)]; } },
  plinko: { c: '#ab47bc', n: 'Plinko', d: 'Drop the ball, hit a big slot.',
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><select id="${p}r"><option value="8">8 rows</option><option value="12">12 rows</option></select>`,
    go: async p => { const r = await api('bet/plinko', { amount: +$('#' + p + 'amt').value, rows: +$('#' + p + 'r').value }); return [r, out(r, `slot ${r.detail.slot} x${r.detail.mult}`)]; } },
  mines: { c: '#26c6da', n: 'Mines', d: 'Reveal tiles, dodge the bombs, cash out in time.', custom: true,
    h: p => `<label>Bet<input id="${p}amt" type="number" min="1" value="10"></label><label>Mines (1-24)<input id="${p}m" type="number" value="3"></label>` },
};
function render() {
  $('#menu').innerHTML = Object.entries(G).map(([k, g]) => `<a href="#card-${k}" style="--acc:${g.c}">${g.n}</a>`).join('') + '<a href="#arcade" style="--acc:#3f7bfb">Arcade</a>';
  $('#games').innerHTML = Object.entries(G).map(([k, g]) => `<section class="card game" id="card-${k}" style="--acc:${g.c}"><h3>${g.n}</h3><p class="mut desc">${g.d}</p>${g.h(k + '-')}<button id="${k}-go">${g.custom ? 'Start round' : 'Bet'}</button><div id="${k}-res"></div></section>`).join('');
  for (const [k, g] of Object.entries(G)) { const p = k + '-';
    $('#' + k + '-go').onclick = async () => { try {
      if (g.custom) { const r = await api('bet/mines', { amount: +$('#' + p + 'amt').value, mines: +$('#' + p + 'm').value }); show(r.user); minesUI(p); return; }
      const [r, html] = await g.go(p); show(r.user); $('#' + p + 'res').innerHTML = html; hist(); } catch (e) { $('#' + p + 'res').innerHTML = `<p class="err">${e.message}</p>`; } }; }
}
function minesUI(p) {
  const res = $('#' + p + 'res');
  res.innerHTML = '<div class="grid">' + [...Array(25).keys()].map(i => `<button data-i="${i}">?</button>`).join('') + '</div><p class="mut mm"></p><button class="cash">Cash out</button>';
  res.querySelectorAll('.grid button').forEach(b => b.onclick = async () => { try { const r = await api('mines/pick', { index: +b.dataset.i });
    if (r.boom) { b.textContent = 'BOOM'; r.bombs.forEach(i => { const x = res.querySelector(`.grid button[data-i="${i}"]`); x.textContent = 'X'; }); res.querySelector('.mm').textContent = 'Boom. You lost.'; res.querySelector('.cash').hidden = true; hist(); }
    else { b.textContent = 'OK'; b.disabled = true; res.querySelector('.mm').textContent = 'x' + r.mult; show(r.user); } } catch (e) { res.querySelector('.mm').textContent = e.message; } });
  res.querySelector('.cash').onclick = async () => { try { const r = await api('mines/cash', {}); show(r.user); res.querySelector('.mm').textContent = 'Cashed out ' + r.payout; res.querySelector('.cash').hidden = true; hist(); } catch (e) { res.querySelector('.mm').textContent = e.message; } };
}
async function boot() { try { show(await api('me')); $('#auth').hidden = true; $('#app').hidden = false; $('#out').hidden = false; render(); hist(); }
  catch { $('#auth').hidden = false; $('#app').hidden = true; } }
const authGo = async (p, b) => { try { await api(p, b); boot(); } catch (e) { $('#err').textContent = e.message; } };
$('#login').onclick = () => authGo('login', { email: $('#em').value, password: $('#pw').value });
$('#reg').onclick = () => authGo('register', { email: $('#em').value, password: $('#pw').value, name: $('#nm').value });
$('#daily').onclick = async () => { show(await api('daily', {})); };
$('#out').onclick = async () => { await api('logout', {}); location.href = 'https://studio.irahal.online/'; };
$('#rot').onclick = async () => { const r = await api('seed/rotate', {}); show(r); $('#rev').textContent = 'Previous server seed: ' + r.revealedSeed + '  (check: sha256 matches the hash shown before)'; };
boot();
