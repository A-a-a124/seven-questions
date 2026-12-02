// Atmosphere: floating dust, a little depth with the mouse, and optional sound made in the browser.
const Mood = (() => {
  const quiet = matchMedia('(prefers-reduced-motion: reduce)').matches, cv = document.querySelector('#dust'), g = cv.getContext('2d'), P = [];
  for (let i = 0; i < 90; i++) P.push({ x: Math.random(), y: Math.random(), z: .25 + Math.random() ** 2, a: Math.random() * 6.3, s: .4 + Math.random() });
  let last = 0;
  function dust(t) {
    requestAnimationFrame(dust); if (t - last < 30 || document.hidden) return; const dt = Math.min(80, t - last) / 1000; last = t; const w = cv.clientWidth, h = cv.clientHeight; if (cv.width != w || cv.height != h) { cv.width = w; cv.height = h; } g.clearRect(0, 0, w, h); if (!/home|door/.test(document.body.className) || document.body.classList.contains('move')) return;
    const door = document.body.classList.contains('door');
    for (const p of P) { p.a += dt * p.s * .5; p.x += dt * (.004 * Math.sin(p.a) + .002) * p.z; p.y -= dt * .006 * p.z * p.s; if (p.y < -.02) p.y = 1.02; if (p.x > 1.02) p.x = -.02; const k = (.5 + .5 * Math.sin(p.a * 1.7)) * .42 * p.z, mid = Math.max(0, 1 - Math.abs(p.x - (door ? .66 : .5)) * 2.6); g.fillStyle = mid > .35 ? `rgba(255,214,150,${k})` : `rgba(170,200,255,${k * .75})`; g.beginPath(); g.arc(p.x * w, p.y * h, p.z * w / 1250, 0, 7); g.fill(); }
  }
  if (!quiet) requestAnimationFrame(dust);
  // depth: the still picture drifts slightly with the pointer, and settles before a camera move
  const cam = document.querySelector('#homes'); let tx = 0, ty = 0, x = 0, y = 0, on = false;
  if (!quiet && matchMedia('(hover: hover)').matches) { addEventListener('pointermove', e => { tx = e.clientX / innerWidth - .5; ty = e.clientY / innerHeight - .5; }); (function f() { requestAnimationFrame(f); on = document.body.className == 'home'; const k = on ? 1 : 0; x += (tx * k - x) * .06; y += (ty * k - y) * .06; const s = 1 + (Math.abs(x) + Math.abs(y)) * .022; cam.style.transform = Math.abs(x) + Math.abs(y) < .002 ? '' : `scale(${s.toFixed(5)}) translate(${(-x * 1.0).toFixed(3)}%,${(-y * 1.0).toFixed(3)}%)`; })(); }
  const settle = () => new Promise(r => { const t0 = performance.now(); (function f() { Math.abs(x) + Math.abs(y) < .003 || performance.now() - t0 > 900 ? r() : setTimeout(f, 30); })(); });

  // sound: nothing is downloaded, everything is synthesised
  let A, out, pad, noise, sound = false;
  function build() {
    A = new AudioContext(); out = A.createGain(); out.gain.value = 0; const cp = A.createDynamicsCompressor(); cp.threshold.value = -16; out.connect(cp).connect(A.destination);
    const n = A.sampleRate * 4, b = A.createBuffer(1, n, A.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; noise = b;
    const ir = A.createBuffer(2, A.sampleRate * 4.5, A.sampleRate); for (let c = 0; c < 2; c++) { const q = ir.getChannelData(c); for (let i = 0; i < q.length; i++) q[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / q.length, 2.8) * (i < 900 ? i / 900 : 1); } build.rv = A.createConvolver(); build.rv.buffer = ir; const rg = A.createGain(); rg.gain.value = .55; build.rv.connect(rg).connect(out);
    pad = A.createGain(); pad.gain.value = .0001; const lp = A.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 260; lp.Q.value = .6; build.lp = lp; lp.connect(pad); pad.connect(out); pad.connect(build.rv);
    for (const [f, v] of [[36.7, .5], [55, .32], [73.4, .3], [110, .16], [146.8, .12], [174.6, .08], [220, .06]]) for (const dt of [-5, 5]) { const o = A.createOscillator(), u = A.createGain(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt + Math.random() * 3; u.gain.value = v * .5; o.connect(u).connect(lp); o.start(); }
  }
  const ramp = (p, v, t, at = 0) => { const n = A.currentTime + at; p.cancelScheduledValues(n); p.setTargetAtTime(v, n, t / 3); };
  function boom(at = 0, v = 1, f = 62) { const t = A.currentTime + at, o = A.createOscillator(), u = A.createGain(); o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f * .55, t + .5); u.gain.setValueAtTime(.0001, t); u.gain.exponentialRampToValueAtTime(.85 * v, t + .012); u.gain.exponentialRampToValueAtTime(.0001, t + 1.7); o.connect(u); u.connect(out); u.connect(build.rv); o.start(t); o.stop(t + 1.8); }
  function hush(at, len, v, f0, f1) { const t = A.currentTime + at, s = A.createBufferSource(), q = A.createBiquadFilter(), u = A.createGain(); s.buffer = noise; s.loop = true; q.type = 'lowpass'; q.frequency.setValueAtTime(f0, t); q.frequency.linearRampToValueAtTime(f1, t + len * .6); q.frequency.linearRampToValueAtTime(f0, t + len); u.gain.setValueAtTime(.0001, t); u.gain.linearRampToValueAtTime(v, t + len * .55); u.gain.linearRampToValueAtTime(.0001, t + len); s.connect(q).connect(u); u.connect(out); u.connect(build.rv); s.start(t); s.stop(t + len + .1); }
  function set(v) { sound = v; if (v && !A) build(); if (A) { if (v) A.resume(); ramp(out.gain, v ? .8 : 0, .5); ramp(pad.gain, .2, 3); } }
  // farewell: slow strings, a few bell-like notes, footsteps, and the door
  let song = [];
  const keep = o => { song.push(o); return o; };
  function strings(at, len, fs, v) { const t = A.currentTime + at, g0 = A.createGain(), q = A.createBiquadFilter(); q.type = 'lowpass'; q.frequency.setValueAtTime(380, t); q.frequency.linearRampToValueAtTime(1150, t + len * .55); q.frequency.linearRampToValueAtTime(420, t + len + 1.6); g0.gain.setValueAtTime(.0001, t); g0.gain.linearRampToValueAtTime(v, t + 1.5); g0.gain.setValueAtTime(v, t + len - .4); g0.gain.linearRampToValueAtTime(.0001, t + len + 1.7); q.connect(g0); g0.connect(out); g0.connect(build.rv); for (const f of fs) for (const d of [-7, 0, 6]) { const o = keep(A.createOscillator()); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; const u = A.createGain(); u.gain.value = .11; o.connect(u).connect(q); o.start(t); o.stop(t + len + 1.8); } }
  function note(at, f, v = .16) { const t = A.currentTime + at, u = A.createGain(); u.gain.setValueAtTime(.0001, t); u.gain.exponentialRampToValueAtTime(v, t + .012); u.gain.exponentialRampToValueAtTime(.0001, t + 3.4); u.connect(out); u.connect(build.rv); for (const [m, a] of [[1, 1], [2, .28], [3.01, .08]]) { const o = keep(A.createOscillator()), w = A.createGain(); w.gain.value = a; o.frequency.value = f * m; o.connect(w).connect(u); o.start(t); o.stop(t + 3.5); } }
  function bye() {
    ramp(pad.gain, .05, 2); const C = [[146.8, 220, 349.2], [116.5, 233.1, 349.2], [174.6, 220, 261.6], [130.8, 196, 329.6], [98, 233.1, 293.7], [146.8, 220, 349.2], [116.5, 233.1, 293.7], [110, 220, 277.2]]; C.forEach((c, i) => strings(i * 4, 4, [c[0] / 2, ...c], .1 + .035 * Math.min(i, 5))); strings(32, 7, [73.4, 146.8, 220, 293.7, 370], .24);
    for (const [t, f] of [[.8, 587.3], [2.8, 523.3], [4.6, 466.2], [6.6, 440], [9.2, 523.3], [11, 440], [12.8, 392], [14.6, 440], [16.6, 587.3], [18.2, 698.5], [20.2, 659.3], [21.4, 587.3], [23.4, 466.2], [25.2, 440], [27.2, 392], [29.2, 329.6], [32.2, 370], [33.6, 440], [35, 587.3]]) note(t, f, t > 16 && t < 22 ? .2 : .14);
    hush(9.3, 4, .3, 55, 170); boom(13.2, .7, 40); for (let i = 0; i < 17; i++) { const t = 11.6 + i * .57; hush(t, .11, .05 * (1 - i / 22), 300, 900); } hush(26.2, 3, .34, 55, 160); boom(29.1, .95, 38);
  }
  const rest = () => { for (const o of song) try { o.stop(); } catch (e) {} song = []; if (A) { ramp(pad.gain, .2, 3); ramp(build.lp.frequency, 300, 2); } };
  function cue(n) { // called when a clip starts
    if (!sound) return; if (n == 'bye') return bye(); if (n == 'intro') { ramp(pad.gain, .12, 2); ramp(build.lp.frequency, 170, 1); for (let i = 0; i < 7; i++) boom(1.1 + i * .53, .55 + i * .05, 58 + i * 2); hush(3.2, 5.2, .3, 80, 620); ramp(build.lp.frequency, 1250, 4, 3.6); ramp(pad.gain, .5, 3, 3.6); for (let i = 0; i < 5; i++) boom(4.9 + i * .48, .75, 46); ramp(pad.gain, .2, 4, 8.2); ramp(build.lp.frequency, 300, 4, 8.2); }
    else if (n.startsWith('enter')) { hush(0, 2.2, .16, 90, 480); hush(1.25, 1.6, .42, 60, 170); boom(1.35, .5, 44); boom(2.72, .85, 40); ramp(build.lp.frequency, 620, 1.4, .8); ramp(build.lp.frequency, 340, 3, 3); }
    else if (n.startsWith('leave')) { hush(0, 1.5, .35, 60, 160); boom(1.45, .75, 42); hush(.9, 1.9, .13, 90, 420); }
    else { hush(0, 1.0, .32, 60, 160); boom(.98, .55, 44); hush(1.0, 1.1, .32, 60, 170); boom(2.02, .7, 40); }
  }
  return { settle, set, cue, rest, get sound() { return sound; } };
})();
