/* 포춘시바 · 장면별 배경 사운드 (Web Audio 실시간 합성, 음원 파일 없음) */
(function (g) {
let ctx = null, master = null, cur = null, noises = {};
const R = (a, b) => a + Math.random() * (b - a);
const NAMES = {
  '02': '야시장의 밤 · 풀벌레와 등불 풍경', '01': '연못 · 졸졸 물소리와 개구리', '04': '별빛 · 잔잔한 우주의 울림', '09': '사주서점 · 장작 타는 소리와 시계',
  '05': '산수화 · 계곡물과 산사의 종', '06': '설산 · 차가운 바람과 방울', '07': '벚꽃 · 봄새와 칼림바', '08': '달빛 · 깊은 밤 벌레와 징',
  '10': '사주모험 · 8비트 모험곡', '03': '시작 · 경쾌한 칼림바', plaza: '호숫가 광장 · 물결과 새소리', pond: '행운 연못 · 찰랑이는 물결'
};
function init() {
  if (ctx) return true;
  const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return false;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = .32;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp); comp.connect(ctx.destination);
  const mk = kind => { const len = ctx.sampleRate * 3, b = ctx.createBuffer(1, len, ctx.sampleRate), d = b.getChannelData(0); let l = 0, p = [0, 0, 0];
    for (let i = 0; i < len; i++) { const w = Math.random() * 2 - 1;
      if (kind === 'white') d[i] = w;
      else if (kind === 'brown') { l = (l + .02 * w) / 1.02; d[i] = l * 3.5; }
      else { p[0] = .99765 * p[0] + w * .099; p[1] = .963 * p[1] + w * .2965; p[2] = .57 * p[2] + w * 1.0526; d[i] = (p[0] + p[1] + p[2] + w * .1848) * .22; } }
    return b; };
  noises = { white: mk('white'), pink: mk('pink'), brown: mk('brown') };
  return true;
}
/* ---------- 재료 ---------- */
function scene() { const out = ctx.createGain(); out.gain.value = 0; out.connect(master); return { out, nodes: [], timers: [] }; }
function noise(s, kind, type, freq, q, vol) {
  const src = ctx.createBufferSource(); src.buffer = noises[kind]; src.loop = true;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q || .7;
  const gn = ctx.createGain(); gn.gain.value = vol; src.connect(f); f.connect(gn); gn.connect(s.out); src.start();
  s.nodes.push(src); return { f, gn };
}
function lfo(s, param, rate, depth) { const o = ctx.createOscillator(), gn = ctx.createGain(); o.frequency.value = rate; gn.gain.value = depth; o.connect(gn); gn.connect(param); o.start(); s.nodes.push(o); }
function every(s, min, max, fn) { const tick = () => { if (s.dead) return; fn(); s.timers.push(setTimeout(tick, R(min, max) * 1000)); }; s.timers.push(setTimeout(tick, R(min, max) * 500)); }
function tone(s, freq, dur, type, vol, opt = {}) {
  const t = ctx.currentTime + (opt.at || 0), o = ctx.createOscillator(), gn = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t); if (opt.to) o.frequency.exponentialRampToValueAtTime(opt.to, t + dur * (opt.glide || 1));
  gn.gain.setValueAtTime(0, t); gn.gain.linearRampToValueAtTime(vol, t + (opt.atk || .005)); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  let node = o; if (opt.lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opt.lp; o.connect(f); node = f; }
  node.connect(gn); gn.connect(s.out); o.start(t); o.stop(t + dur + .05);
}
function bell(s, f, vol, dur) { [[1, 1], [2.76, .5], [5.4, .25], [8.9, .12]].forEach(([m, a]) => tone(s, f * m, dur * (1.2 - m * .08), 'sine', vol * a, { atk: .003 })); }
function burst(s, dur, freq, vol, type = 'bandpass', q = 1) {
  const t = ctx.currentTime, src = ctx.createBufferSource(); src.buffer = noises.white;
  const f = ctx.createBiquadFilter(); f.type = type; f.frequency.value = freq; f.Q.value = q; const gn = ctx.createGain();
  gn.gain.setValueAtTime(vol, t); gn.gain.exponentialRampToValueAtTime(.0001, t + dur);
  src.connect(f); f.connect(gn); gn.connect(s.out); src.start(t, Math.random() * 2); src.stop(t + dur + .02);
}
const PENTA = [0, 2, 4, 7, 9];
const note = (base, deg) => base * Math.pow(2, (PENTA[((deg % 5) + 5) % 5] + 12 * Math.floor(deg / 5)) / 12);
/* ---------- 장면 요소 ---------- */
const water = (s, v = 1) => { const a = noise(s, 'pink', 'bandpass', 900, .8, .5 * v); lfo(s, a.f.frequency, .3, 350); lfo(s, a.gn.gain, .17, .18 * v); noise(s, 'brown', 'lowpass', 400, .7, .35 * v); every(s, .15, .6, () => tone(s, R(500, 1100), R(.05, .12), 'sine', .05 * v, { to: R(900, 1800) })); };
const wind = (s, v = 1) => { const a = noise(s, 'pink', 'lowpass', 600, 1.2, .55 * v); lfo(s, a.f.frequency, .07, 380); lfo(s, a.gn.gain, .05, .3 * v); };
const crickets = (s, v = 1, f = 4300) => every(s, .4, 1.2, () => { for (let i = 0; i < 3; i++) tone(s, f + R(-120, 120), .05, 'sine', .035 * v, { at: i * .07 }); });
const birds = (s, v = 1) => every(s, 1.5, 5, () => { const n = 2 + Math.floor(R(0, 4)), b = R(2200, 3600); for (let i = 0; i < n; i++) tone(s, b * R(.9, 1.1), .09, 'sine', .05 * v, { at: i * .12, to: b * R(1.2, 1.6), atk: .01 }); });
const frogs = (s) => every(s, 2, 6, () => { const n = 2 + Math.floor(R(0, 3)), f = R(120, 190); for (let i = 0; i < n; i++) tone(s, f, .12, 'sawtooth', .05, { at: i * .18, lp: 600, to: f * .8 }); });
const pad = (s, root, v = 1) => { [1, 1.5, 2, 2.997].forEach((m, i) => { const o = ctx.createOscillator(), gn = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = root * m; o.detune.value = R(-6, 6); f.type = 'lowpass'; f.frequency.value = 900; gn.gain.value = .05 * v / (i + 1); o.connect(f); f.connect(gn); gn.connect(s.out); o.start(); s.nodes.push(o); lfo(s, gn.gain, R(.03, .08), .02 * v / (i + 1)); }); };
const kalimba = (s, base, v = 1, gap = [.35, .9]) => { let d = 0; every(s, gap[0], gap[1], () => { d += [-2, -1, 1, 1, 2, 3][Math.floor(R(0, 6))]; d = Math.max(0, Math.min(9, d)); tone(s, note(base, d), 1.2, 'triangle', .09 * v, { atk: .004 }); tone(s, note(base, d) * 2, .5, 'sine', .03 * v); }); };
const fire = (s) => { noise(s, 'brown', 'lowpass', 300, .7, .4); every(s, .05, .35, () => burst(s, R(.01, .04), R(1500, 4000), R(.05, .2), 'highpass')); };
const clock = (s) => { let k = 0; s.timers.push(setInterval(() => { if (!s.dead) burst(s, .02, k++ % 2 ? 2600 : 2100, .12, 'bandpass', 8); }, 1000)); };
const taiko = (s) => every(s, 2.2, 4, () => [0, .35, .55].forEach((at, i) => tone(s, 70, .5, 'sine', i === 0 ? .22 : .12, { at, to: 45, atk: .002 })));
const chip = (s) => {
  const mel = [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 4, 2, 0], bass = [0, 0, 5, 5, 7, 7, 3, 4], base = 392, step = .16; let i = 0;
  s.timers.push(setInterval(() => { if (s.dead) return; const n = mel[i % 16]; if (i % 4 !== 3) tone(s, base * Math.pow(2, n / 12), step * .9, 'square', .035, { lp: 3000 });
    if (i % 2 === 0) tone(s, base / 4 * Math.pow(2, bass[(i >> 1) % 8] / 12), step * 1.8, 'triangle', .07); if (i % 4 === 0) burst(s, .03, 6000, .04, 'highpass'); i++; }, step * 1000));
};
const SCENES = {
  '02': s => { crickets(s, 1); taiko(s); noise(s, 'brown', 'bandpass', 500, .5, .12); every(s, 3, 7, () => bell(s, R(1400, 1900), .025, 2.5)); },
  '01': s => { water(s, .8); frogs(s); birds(s, .6); },
  '04': s => { pad(s, 110, 1.1); every(s, .8, 2.4, () => bell(s, note(880, Math.floor(R(0, 8))), .02, 3)); },
  '09': s => { fire(s); clock(s); every(s, 6, 12, () => burst(s, .5, 3200, .05, 'bandpass', .6)); noise(s, 'pink', 'highpass', 3000, .5, .06); },
  '05': s => { water(s, 1); wind(s, .5); every(s, 10, 16, () => bell(s, 98, .12, 7)); },
  '06': s => { wind(s, 1.2); pad(s, 82.4, .5); every(s, 2, 5, () => bell(s, R(2600, 3400), .015, 1.5)); },
  '07': s => { birds(s, 1); wind(s, .35); kalimba(s, 523, .8, [.4, 1.1]); },
  '08': s => { crickets(s, .5, 5200); pad(s, 73.4, .8); every(s, 9, 15, () => bell(s, 65, .15, 8)); },
  '10': s => { chip(s); },
  '03': s => { kalimba(s, 659, 1, [.25, .55]); every(s, 4, 8, () => bell(s, 1760, .02, 2)); },
  plaza: s => { water(s, .5); birds(s, .9); wind(s, .25); },
  pond: s => { water(s, .7); birds(s, .5); }
};
const Amb = {
  on: true, NAMES,
  play(id) {
    if (!this.on || !SCENES[id]) return this.stop();
    if (!init()) return; if (ctx.state === 'suspended') ctx.resume();
    if (cur && cur.id === id) return;
    this.stop(1.2);
    const s = scene(); s.id = id; SCENES[id](s);
    s.out.gain.setValueAtTime(0, ctx.currentTime); s.out.gain.linearRampToValueAtTime(1, ctx.currentTime + 1.5);
    cur = s;
  },
  stop(fade = .6) {
    if (!cur || !ctx) return; const s = cur; cur = null;
    s.out.gain.cancelScheduledValues(ctx.currentTime); s.out.gain.setValueAtTime(s.out.gain.value, ctx.currentTime); s.out.gain.linearRampToValueAtTime(0, ctx.currentTime + fade);
    setTimeout(() => { s.dead = true; s.timers.forEach(t => { clearTimeout(t); clearInterval(t); }); s.nodes.forEach(n => { try { n.stop(); } catch (e) {} }); s.out.disconnect(); }, fade * 1000 + 100);
  },
  current() { return cur ? cur.id : null; },
  duck(on) { if (master) master.gain.setTargetAtTime(on ? .12 : .32, ctx.currentTime, .2); }
};
g.Amb = Amb;
})(window);
