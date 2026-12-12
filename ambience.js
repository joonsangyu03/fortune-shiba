/* 포춘시바 · 장면별 배경 사운드 (Web Audio 실시간 합성, 음원 파일 없음) */
(function (g) {
let vouts = [], ctx = null, master = null, vbus = null, cur = null, noises = {};
const R = (a, b) => a + Math.random() * (b - a);
const NAMES = {
  '02': '등불 밤 · 잔잔한 오르골과 먼 풀벌레', '01': '연못 · 졸졸 물소리와 개구리', '04': '별빛 · 잔잔한 우주의 울림', '09': '사주서점 · 장작 타는 소리와 시계',
  '05': '산수화 · 계곡물과 산사의 종', '06': '설산 · 차가운 바람과 방울', '07': '벚꽃 · 봄새와 칼림바', '08': '달빛 · 깊은 밤 벌레와 징',
  '10': '사주모험 · 8비트 모험곡', '03': '시작 · 느린 칼림바', plaza: '호숫가 광장 · 물결과 새소리', 'plaza-forest': '숲속 연못 · 물결과 새소리', 'plaza-autumn': '은행나무 길 · 바람과 낙엽', 'plaza-canyon': '붉은 협곡 · 마른 바람', 'plaza-snow': '얼어붙은 호수 · 눈바람과 방울', 'plaza-beach': '여름 바닷가 · 파도 소리', 'plaza-camp': '별밤 모닥불 · 장작과 풀벌레', pond: '행운 연못 · 찰랑이는 물결'
};
function init() {
  if (ctx) return true;
  const AC = g.AudioContext || g.webkitAudioContext; if (!AC) return false;
  ctx = new AC(); master = ctx.createGain(); master.gain.value = .26;
  vbus = ctx.createGain(); vbus.gain.value = 1;
  const comp = ctx.createDynamicsCompressor(); master.connect(comp); vbus.connect(comp); comp.connect(ctx.destination);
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
const crickets = (s, v = 1, f = 4300) => every(s, .7, 2, () => { for (let i = 0; i < 3; i++) tone(s, f + R(-120, 120), .06, 'sine', .016 * v, { at: i * .08, atk: .012 }); });
const birds = (s, v = 1) => every(s, 1.5, 5, () => { const n = 2 + Math.floor(R(0, 4)), b = R(2200, 3600); for (let i = 0; i < n; i++) tone(s, b * R(.9, 1.1), .09, 'sine', .05 * v, { at: i * .12, to: b * R(1.2, 1.6), atk: .01 }); });
const frogs = (s) => every(s, 2, 6, () => { const n = 2 + Math.floor(R(0, 3)), f = R(120, 190); for (let i = 0; i < n; i++) tone(s, f, .12, 'sawtooth', .05, { at: i * .18, lp: 600, to: f * .8 }); });
const pad = (s, root, v = 1) => { [1, 1.5, 2, 2.997].forEach((m, i) => { const o = ctx.createOscillator(), gn = ctx.createGain(), f = ctx.createBiquadFilter(); o.type = i % 2 ? 'triangle' : 'sine'; o.frequency.value = root * m; o.detune.value = R(-6, 6); f.type = 'lowpass'; f.frequency.value = 900; gn.gain.value = .05 * v / (i + 1); o.connect(f); f.connect(gn); gn.connect(s.out); o.start(); s.nodes.push(o); lfo(s, gn.gain, R(.03, .08), .02 * v / (i + 1)); }); };
const kalimba = (s, base, v = 1, gap = [.35, .9]) => { let d = 0; every(s, gap[0], gap[1], () => { d += [-2, -1, 1, 1, 2, 3][Math.floor(R(0, 6))]; d = Math.max(0, Math.min(9, d)); tone(s, note(base, d), 1.2, 'triangle', .09 * v, { atk: .004 }); tone(s, note(base, d) * 2, .5, 'sine', .03 * v); }); };
const fire = (s) => { noise(s, 'brown', 'lowpass', 300, .7, .4); every(s, .05, .35, () => burst(s, R(.01, .04), R(1500, 4000), R(.05, .2), 'highpass')); };
const clock = (s) => { let k = 0; s.timers.push(setInterval(() => { if (!s.dead) burst(s, .02, k++ % 2 ? 2600 : 2100, .12, 'bandpass', 8); }, 1000)); };
const musicbox = (s, base, v = 1, gap = [2.5, 5.5]) => { let d = 4; every(s, gap[0], gap[1], () => { const n = 1 + Math.floor(R(0, 3)); for (let i = 0; i < n; i++) { d += [-2, -1, 1, 2][Math.floor(R(0, 4))]; d = Math.max(0, Math.min(8, d)); const f = note(base, d); tone(s, f, 2.6, 'sine', .045 * v, { at: i * R(.32, .5), atk: .01 }); tone(s, f * 2, 1.2, 'sine', .01 * v, { at: i * R(.32, .5), atk: .01 }); } }); };
const waves = (s, v = 1) => { const a = noise(s, 'pink', 'lowpass', 700, .6, .5 * v); lfo(s, a.gn.gain, .11, .4 * v); lfo(s, a.f.frequency, .11, 420); noise(s, 'brown', 'lowpass', 260, .7, .3 * v); };
const gull = (s) => every(s, 9, 18, () => { const b = R(1300, 1600); [0, .32].forEach(at => tone(s, b, .38, 'sine', .018, { at, to: b * .72, atk: .04, glide: .9 })); });
const taiko = (s) => every(s, 2.2, 4, () => [0, .35, .55].forEach((at, i) => tone(s, 70, .5, 'sine', i === 0 ? .22 : .12, { at, to: 45, atk: .002 })));
const chip = (s) => {
  const mel = [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 4, 2, 0], bass = [0, 0, 5, 5, 7, 7, 3, 4], base = 392, step = .22; let i = 0;
  s.timers.push(setInterval(() => { if (s.dead) return; const n = mel[i % 16]; if (i % 4 !== 3) tone(s, base * Math.pow(2, n / 12), step * .9, 'triangle', .03, { lp: 1800 });
    if (i % 2 === 0) tone(s, base / 4 * Math.pow(2, bass[(i >> 1) % 8] / 12), step * 1.8, 'triangle', .07); if (i % 4 === 0) burst(s, .03, 6000, .015, 'highpass'); i++; }, step * 1000));
};
const SCENES = {
  '02': s => { pad(s, 98, .8); musicbox(s, 523, 1); crickets(s, .5, 3800); wind(s, .15); },
  '01': s => { water(s, .8); frogs(s); birds(s, .6); },
  '04': s => { pad(s, 110, 1.1); every(s, .8, 2.4, () => bell(s, note(880, Math.floor(R(0, 8))), .02, 3)); },
  '09': s => { fire(s); clock(s); every(s, 6, 12, () => burst(s, .5, 3200, .05, 'bandpass', .6)); noise(s, 'pink', 'highpass', 3000, .5, .06); },
  '05': s => { water(s, 1); wind(s, .5); every(s, 10, 16, () => bell(s, 98, .12, 7)); },
  '06': s => { wind(s, 1.2); pad(s, 82.4, .5); every(s, 2, 5, () => bell(s, R(2600, 3400), .015, 1.5)); },
  '07': s => { birds(s, 1); wind(s, .35); kalimba(s, 523, .8, [.4, 1.1]); },
  '08': s => { crickets(s, .5, 5200); pad(s, 73.4, .8); every(s, 9, 15, () => bell(s, 65, .15, 8)); },
  '10': s => { chip(s); },
  '03': s => { pad(s, 130.8, .5); kalimba(s, 523, .6, [1, 2.4]); },
  plaza: s => { water(s, .5); birds(s, .9); wind(s, .25); },
  pond: s => { water(s, .7); birds(s, .5); },
  'plaza-forest': s => { water(s, .45); birds(s, .8); wind(s, .2); },
  'plaza-autumn': s => { wind(s, .7); birds(s, .4); every(s, 3, 7, () => burst(s, R(.3, .7), R(2500, 4000), .03, 'bandpass', .8)); },
  'plaza-canyon': s => { wind(s, 1); every(s, 14, 24, () => bell(s, 110, .06, 6)); },
  'plaza-snow': s => { wind(s, .9); pad(s, 87.3, .35); every(s, 4, 9, () => bell(s, R(2200, 2800), .01, 1.8)); },
  'plaza-beach': s => { waves(s, 1); gull(s); },
  'plaza-camp': s => { fire(s); crickets(s, .5, 4000); pad(s, 73.4, .3); }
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
  duck(on) { if (master) master.gain.setTargetAtTime(on ? .1 : .26, ctx.currentTime, .2); },
  ready() { return !!ctx && ctx.state === 'running'; },
  wake() { if (init() && ctx.state === 'suspended') ctx.resume(); },
  /* 캐릭터 효과음 목소리: 마루는 낮고 따뜻한 마림바, 미호는 부드러운 휘파람 */
  voice(kind, text) {
    if (!init()) return 0; if (ctx.state === 'suspended') ctx.resume();
    const chars = [...String(text)].filter(ch => /[가-힣a-zA-Z0-9]/.test(ch) || /[\s,.!?…~]/.test(ch));
    const syl = chars.filter(ch => /[가-힣a-zA-Z0-9]/.test(ch)).length || 1, skip = syl > 28 ? Math.ceil(syl / 28) : 1;
    const maru = kind !== 'miho', step = maru ? .085 : .1, base = maru ? 110 : 698, t0 = ctx.currentTime + .03;
    Amb.stopVoice(); const out = ctx.createGain(); out.gain.value = 1; out.connect(vbus); vouts.push(out);
    const q = /\?\s*$/.test(text), ex = /!\s*$/.test(text);
    let t = t0, deg = 3 + (String(text).charCodeAt(0) % 3), si = 0, notes = [];
    chars.forEach(ch => {
      if (/[,…~]/.test(ch)) { t += .16; return; } if (/[.!?]/.test(ch)) { t += .2; return; } if (/\s/.test(ch)) { t += .035; return; }
      if (si++ % skip) return;
      const h = ch.charCodeAt(0); deg += [-1, 0, 1, 1, -2, 2][h % 6]; deg = Math.max(1, Math.min(7, deg));
      notes.push({ t, deg }); t += step;
    });
    const n = notes.length; if (!n) return 0;
    notes.forEach((o, i) => { const last = i >= n - 2; if (last && q) o.deg = Math.min(9, o.deg + 2 + (i - n + 2)); if (last && !q && !ex) o.deg = Math.max(0, o.deg - 1 - (i - n + 2)); if (last && ex) o.deg = Math.min(8, o.deg + 1); });
    if (maru) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(out);
      notes.forEach(o => { const fr = note(base, o.deg) * (o.deg > 4 ? 1 : 1);
        [[1, 'triangle', .26], [2, 'sine', .07], [3.01, 'sine', .025]].forEach(([m, ty, v]) => { const os = ctx.createOscillator(), g2 = ctx.createGain(); os.type = ty; os.frequency.setValueAtTime(fr * m, o.t); os.frequency.exponentialRampToValueAtTime(fr * m * .985, o.t + step);
          g2.gain.setValueAtTime(0, o.t); g2.gain.linearRampToValueAtTime(v, o.t + .008); g2.gain.exponentialRampToValueAtTime(v * .35, o.t + step * .8); g2.gain.exponentialRampToValueAtTime(.0001, o.t + step * 2.2);
          os.connect(g2); g2.connect(f); os.start(o.t); os.stop(o.t + step * 2.4); }); });
    } else {
      const os = ctx.createOscillator(), g2 = ctx.createGain(), vib = ctx.createOscillator(), vg = ctx.createGain(), f = ctx.createBiquadFilter();
      os.type = 'sine'; vib.frequency.value = 5.6; vg.gain.value = 9; vib.connect(vg); vg.connect(os.frequency);
      f.type = 'lowpass'; f.frequency.value = 2400; os.connect(f); f.connect(g2); g2.connect(out);
      g2.gain.setValueAtTime(0, t0);
      notes.forEach((o, i) => { const fr = note(base, o.deg); os.frequency.setTargetAtTime(fr, o.t, .022);
        const gap = i < n - 1 ? notes[i + 1].t - o.t : step * 2;
        g2.gain.setTargetAtTime(.085, o.t, .015); if (gap > step * 1.6 || i === n - 1) g2.gain.setTargetAtTime(0, o.t + step * .85, .04); else g2.gain.setTargetAtTime(.05, o.t + step * .6, .02); });
      os.frequency.setValueAtTime(note(base, notes[0].deg), t0);
      const end = notes[n - 1].t + step * 2.5; os.start(t0); vib.start(t0); os.stop(end); vib.stop(end);
      // 숨소리 살짝
      const br = ctx.createBufferSource(); br.buffer = noises.white; const bf = ctx.createBiquadFilter(); bf.type = 'bandpass'; bf.frequency.value = 3000; bf.Q.value = .8; const bg = ctx.createGain(); bg.gain.value = .006;
      br.connect(bf); bf.connect(bg); bg.connect(out); br.start(t0); br.stop(end);
    }
    const dur = notes[n - 1].t + step * 2 - ctx.currentTime;
    setTimeout(() => { try { out.disconnect(); } catch (e) {} }, (dur + 1) * 1000);
    return dur;
  },
  stopVoice() { vouts.forEach(o => { try { o.disconnect(); } catch (e) {} }); vouts = []; }
};
g.Amb = Amb;
})(window);
