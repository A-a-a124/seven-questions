// The brief beside each door, and the farewell.
// Farewell lines: [from second, to second, text]. Edit the words freely.
const BYE = [
  [0.9, 4.0, 'I came here to learn.'],
  [4.5, 7.4, 'So I built what I could.'],
  [9.4, 13.2, 'Seven questions. Seven doors.'],
  [14.4, 18.6, 'I gave it everything I had.'],
  [21.0, 25.0, 'Thank you for trusting me.'],
  [26.6, 30.6, 'The doors are yours now.'],
];
const BYE_END = ['The lights stay on.', 'Thank you to my manager, and to every colleague who helped me along the way.', 'Abdullah Aladhyani'];

const Brief = (() => {
  const box = $('#brief'), shot = $('#zoom'); let door = -1, pg = 0;
  const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x != null) e.textContent = x; return e; };
  function media(m, name) {
    const u = 'brief/' + m; if (m.endsWith('.mp4')) { const v = el('video'); v.src = u; v.muted = v.loop = v.autoplay = v.playsInline = true; v.setAttribute('aria-label', name); return v; }
    const b = el('button', 'pic'), i = new Image(); b.setAttribute('aria-label', 'Enlarge picture: ' + name); i.onload = () => { const f = b.parentElement; if (f && f.classList.contains('two') && [...f.querySelectorAll('img')].every(q => q.complete && q.naturalWidth / q.naturalHeight > 1.4)) f.classList.add('rows'); }; i.src = u + '.webp'; i.alt = name; b.append(i); b.onclick = () => { shot.querySelector('img').src = i.src; shot.querySelector('img').alt = name; shot.showModal(); }; return b;
  }
  function draw() {
    const P = BRIEF[door], [t, x, ...m] = P[pg], s = box.querySelector('.slide'); s.replaceChildren();
    if (Array.isArray(x)) { s.className = 'slide last'; s.append(el('h2', '', t)); const d = el('dl'); for (const [a, b] of x) d.append(el('dt', '', a), el('dd', '', b)); s.append(d); }
    else { s.className = 'slide'; const f = el('div', 'media' + (m.length > 1 ? ' two' : '')); m.forEach(k => f.append(media(k, t))); s.append(f, el('h2', '', t), el('p', '', x)); }
    box.querySelector('.who').textContent = D[door][1]; box.querySelector('.count').textContent = `${pg + 1} / ${P.length}`; box.querySelector('.bk').disabled = pg == 0; box.querySelector('.nx').disabled = pg == P.length - 1;
    const a = box.querySelector('.open'), o = $('#panel a.open'); a.href = o.href; a.hidden = o.hidden; box.querySelectorAll('.dots button').forEach((b, i) => b.setAttribute('aria-current', i == pg)); for (const k of (P[pg + 1] || []).slice(2)) if (!k.endsWith('.mp4')) new Image().src = 'brief/' + k + '.webp';
  }
  const go = i => { pg = Math.max(0, Math.min(BRIEF[door].length - 1, i)); draw(); };
  function open(i) { door = i; pg = 0; box.querySelector('.dots').replaceChildren(...BRIEF[i].map((p, k) => { const b = el('button'); b.setAttribute('aria-label', `Page ${k + 1}: ${p[0]}`); b.onclick = () => go(k); return b; })); draw(); B.classList.add('reading'); box.inert = false; box.querySelector('.nx').focus({ preventScroll: true }); scrollTo(0, 0); }
  function close() { if (!B.classList.contains('reading')) return false; B.classList.remove('reading'); box.inert = true; box.querySelector('.slide').replaceChildren(); $('#read').focus({ preventScroll: true }); return true; }
  box.querySelector('.bk').onclick = () => go(pg - 1); box.querySelector('.nx').onclick = () => go(pg + 1); box.querySelector('.x').onclick = close; shot.onclick = () => shot.close();
  let x0 = null; box.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true }); box.addEventListener('touchend', e => { const d = e.changedTouches[0].clientX - x0; if (Math.abs(d) > 50) go(pg + (d < 0 ? 1 : -1)); });
  return { open, close, get on() { return B.classList.contains('reading'); }, key(k) { if (shot.open) return true; if (k == 'ArrowRight' || k == 'PageDown') go(pg + 1); else if (k == 'ArrowLeft' || k == 'PageUp') go(pg - 1); else if (k == 'Escape') close(); else return false; return true; } };
})();

async function farewell() {
  if (busy) return; stopTour(); if (at >= 0) { Brief.close(); await leave(); } busy = true; showHome(3); await Promise.all([Mood.settle(), load('bye'), wait(380)]);
  const w = $('#words'), card = $('#end'); mode('film bye'); $('#skip').textContent = 'Skip'; $('#skip').hidden = still; let last = '';
  await play('bye', 'media/bye.jpg', t => { const l = BYE.find(b => t >= b[0] && t < b[1]), s = l ? l[2] : ''; if (s != last) { last = s; if (s) w.textContent = s; w.classList.toggle('on', !!s); } });
  w.classList.remove('on'); $('#skip').hidden = true; card.querySelector('h2').textContent = BYE_END[0]; card.querySelector('p').textContent = BYE_END[1]; card.querySelector('b').textContent = BYE_END[2]; mode('film bye ended'); card.inert = false; card.querySelector('button').focus({ preventScroll: true });
}
$('#end button').onclick = async () => { $('#end').inert = true; mode('home'); await wait(60); if (cur) cur.remove(); cur = null; busy = false; Mood.rest(); };
$('#bye').onclick = farewell; $('#read').onclick = () => { stopTour(); Brief.open(at); };
