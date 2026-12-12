/* 포춘시바 · 행운 연못 v4 — 1인칭 연못. 그림자를 탭해 던지고, 덥석 물면 탭, 꾹 눌러 감고 빨개지면 손 떼기 */
(function (g) {
const EL = ['목','화','토','금','수'];
const ELC = ['#3ccf7a','#ff6f61','#ffb52e','#a9b2d6','#4f86ff'];
const FISH = [
  {id:'catfish',n:'풀빛 메기',e:0,r:1,msg:'새싹처럼 작은 시작이 큰 숲이 돼요.'},
  {id:'angel',n:'바다천사',e:0,r:2,msg:'우아하게, 천천히. 오늘은 꾸준함이 무기예요.'},
  {id:'oar',n:'청룡 산갈치',e:0,r:3,msg:'높이 오를 기운! 미뤄 둔 도전을 시작해 봐요.'},
  {id:'clown',n:'흰띠 흰동가리',e:1,r:1,msg:'웃음이 복을 불러요. 먼저 인사해 보기.'},
  {id:'trout',n:'무지개 송어',e:1,r:2,msg:'하루의 끝이 예쁜 날. 저녁 약속에 운이 있어요.'},
  {id:'lion',n:'불꽃 쏠배감펭',e:1,r:3,msg:'이름이 알려질 기운! 오늘 한 말이 멀리 퍼져요.'},
  {id:'orange',n:'통통 금붕어',e:2,r:1,msg:'든든하게 먹고 든든하게 버티는 날.'},
  {id:'puffer',n:'가시 복어',e:2,r:2,msg:'부풀린 걱정은 생각보다 작아요.'},
  {id:'golden',n:'별빛 황금붕어',e:2,r:3,msg:'재물 기운이 연못 가득! 작은 행운을 놓치지 마요.'},
  {id:'silver',n:'은빛 피라미',e:3,r:1,msg:'맑게 정리하면 길이 보여요.'},
  {id:'ghost',n:'유리 메기',e:3,r:2,msg:'속을 비추면 오해가 풀려요. 솔직함이 답.'},
  {id:'sunfish',n:'달빛 개복치',e:3,r:3,msg:'느긋함이 복이 되는 날. 결단은 달빛처럼 차분하게.'},
  {id:'mackerel',n:'푸른 고등어',e:4,r:1,msg:'작은 휴식이 큰 지혜를 데려와요.'},
  {id:'ray',n:'보랏빛 가오리',e:4,r:2,msg:'흐름을 타면 멀리 가요. 힘 빼기가 기술.'},
  {id:'angler',n:'심해 아귀',e:4,r:3,msg:'깊은 곳의 빛을 찾았어요. 숨은 기회가 보여요.'}
];
const EXTRA = [
  {id:'boot',n:'낡은 장화',e:2,r:0,msg:'…누가 연못에 장화를 버렸어?'},
  {id:'can',n:'녹슨 깡통',e:3,r:0,msg:'연못을 깨끗하게! 쓰레기는 분리수거.'}
];
const RW = {1:2,2:5,3:15};
const IMG = {};
[...FISH, ...EXTRA].forEach(f => { const i = new Image(); i.src = `assets/fish/${f.id}.webp`; IMG[f.id] = i; });
const fishImg = (f, opt = {}) => `<img class="fimg${opt.silhouette ? ' sil' : ''}" src="assets/fish/${f.id}.webp" alt="${opt.silhouette ? '아직 못 잡은 물고기' : f.n}" loading="lazy">`;
const TAU = Math.PI * 2, rnd = (a, b) => a + Math.random() * (b - a), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t;

function pickFish(zone, luckyEl, fever) {
  const w = zone === 2 ? {1:28,2:42,3:30} : zone === 1 ? {1:55,2:35,3:10} : {1:80,2:18,3:2};
  if (fever) { w[3] += 18; w[2] += 8; }
  const pool = FISH.map(f => ({ f, w: w[f.r] * (f.e === luckyEl ? 2.2 : 1) }));
  let t = Math.random() * pool.reduce((a, b) => a + b.w, 0);
  for (const p of pool) if ((t -= p.w) <= 0) return p.f;
  return pool[0].f;
}

class Pond {
  constructor(cv, o) {
    this.cv = cv; this.c = cv.getContext('2d'); this.o = o;
    this.partner = o.partner; this.luckyEl = o.luckyEl; this.guide = !!o.guide;
    this.t = 0; this.phase = 'aim'; this.fish = []; this.fx = []; this.drops = [];
    this.resize();
    this.clouds = Array.from({ length: 4 }, () => ({ x: Math.random(), y: rnd(.15, .6), s: rnd(.7, 1.3) }));
    this.pads = Array.from({ length: 7 }, () => ({ u: rnd(-1.2, 1.2), d: rnd(.05, .9), r: rnd(.7, 1.2), a: Math.random() * TAU }));
    for (let i = 0; i < 7; i++) this.spawn(true);
    this.bind(); this.last = performance.now();
    this.raf = requestAnimationFrame(this.loop = this.loop.bind(this));
  }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    this.W = r.width; this.H = r.height; this.cv.width = r.width * dpr; this.cv.height = r.height * dpr;
    this.c.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.Hy = this.H * .32; this.Hn = this.H * .84;
  }
  P(u, d) { const k = Math.pow(1 - d, 1.5); return { x: this.W / 2 + u * this.W * .5 * (.3 + .7 * (1 - d)), y: lerp(this.Hy + 6, this.Hn, k), s: .22 + .78 * Math.pow(1 - d, 1.25) }; }
  bind() {
    const down = e => { e.preventDefault(); const r = this.cv.getBoundingClientRect(); this.down(e.clientX - r.left, e.clientY - r.top); };
    const up = () => this.up();
    this.cv.addEventListener('pointerdown', down); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    this.kd = e => { if (e.code === 'Space' && !e.repeat) { e.preventDefault(); const f = this.fish.find(f => f.st === 'swim'); const p = f ? this.P(f.u, f.d) : { x: this.W / 2, y: this.H * .6 }; this.down(p.x, p.y); } };
    this.ku = e => { if (e.code === 'Space') { e.preventDefault(); this.up(); } };
    addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(this.cv);
    this.unbind = () => { removeEventListener('pointerup', up); removeEventListener('pointercancel', up); removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); this.ro.disconnect(); };
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.unbind(); }
  emit(t, d) { this.o.onEvent && this.o.onEvent(t, d || {}); }
  tip() { return { x: this.W * .66, y: this.H * .5 + (this.phase === 'reel' ? 18 * (this.R.ten / 100) : 0) }; }

  spawn(init) {
    const zr = Math.random(), zone = zr < .38 ? 0 : zr < .74 ? 1 : 2;
    const dr = [[.06, .28], [.3, .58], [.6, .86]][zone];
    let sp = pickFish(zone, this.luckyEl, this.fever);
    const boss = !init && zone === 2 && !this.guide && !this.fish.some(f => f.boss) && Math.random() < (this.fever ? .18 : .07);
    if (boss) { const r3 = FISH.filter(f => f.r === 3); sp = r3[Math.floor(Math.random() * r3.length)]; }
    const mystery = !boss && zone === 2 && Math.random() < .3;
    if (mystery && Math.random() < .4) sp = EXTRA[Math.random() < .5 ? 0 : 1];
    const dir = Math.random() < .5 ? 1 : -1;
    this.fish.push({ sp, mystery, boss, zone, dir, u: init ? rnd(-1, 1) : -dir * 1.25, d: boss ? rnd(.7, .82) : rnd(dr[0], dr[1]), v: rnd(.07, .14) * (1 + (sp.r || 1) * .1) * (boss ? .6 : 1), ph: Math.random() * TAU, st: 'swim', a: init ? 1 : 0 });
    if (boss) this.emit('boss');
  }
  pick(x, y) {
    let best = null, bd = 1e9;
    for (const f of this.fish) { if (f.st !== 'swim') continue; const p = this.P(f.u, f.d), d = Math.hypot(p.x - x, p.y - y), lim = 30 + 50 * p.s; if (d < lim && d < bd) { bd = d; best = f; } }
    return best;
  }
  down(x, y) {
    if (this.dead) return;
    if (this.phase === 'aim') {
      if (y < this.Hy) return;
      const f = this.pick(x, y);
      if (!f) { this.fx.push({ k: 'ring', x, y, t: 0, s: 1 }); this.emit('emptyTap'); return; }
      if (this.o.canCast && !this.o.canCast()) { this.emit('nobait'); return; }
      this.target = f; f.st = 'target';
      this.bob = { u: f.u + f.dir * .12, d: f.d, t: 0, fly: true, jig: 0 };
      this.phase = 'cast'; this.emit('cast', { fish: f.sp, mystery: f.mystery, zone: f.zone });
    } else if (this.phase === 'wait') { if (this.biting) this.strike(); else this.flee('early'); }
    else if (this.phase === 'reel') this.hold = true;
  }
  up() { if (this.phase === 'reel') this.hold = false; }
  flee(kind) {
    const f = this.target; this.biting = false;
    if (f) { f.st = 'flee'; f.v = .6; f.dir = f.u > this.bob.u ? 1 : -1; }
    const p = this.P(this.bob.u, this.bob.d); this.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0, s: 1.6 });
    this.target = null; this.phase = 'back'; this.emit(kind);
    setTimeout(() => { if (!this.dead) this.next(); }, 900);
  }
  strike() {
    const f = this.target, r = f.sp.r || 1, easy = this.guide;
    this.biting = false; this.phase = 'reel'; this.hold = false;
    const bm = f.boss ? 1.35 : 1;
    this.R = { boss: f.boss, peak: 0, d0: f.d, ten: 0, st: 'calm', stT: easy ? 2.6 : rnd(1.3, 2.3), pull: (.07 + r * .035) * (easy ? .6 : 1) * bm,
      reel: (this.partner === 'maru' ? .2 : .175) * (f.sp.e === this.luckyEl ? 1.25 : 1), rise: (easy ? 14 : 19 + r * 3) * (f.boss ? 1.1 : 1), riseDash: (easy ? 55 : 80 + r * 12) * bm, slow: 0, orb: this.partner === 'miho' ? 1 : 0, dx: 0 };
    f.st = 'hooked'; this.splash(f.u, f.d, 1.4);
    this.emit('hook', { fish: f.sp, mystery: f.mystery, lucky: f.sp.e === this.luckyEl });
  }
  useOrb() { if (this.phase === 'reel' && this.R.orb > 0) { this.R.orb--; this.R.slow = 3; this.emit('orb'); return true; } return false; }
  next() { this.bob = null; this.target = null; this.leap = null; this.phase = 'aim'; this.emit('aim'); }
  splash(u, d, s) { const p = this.P(u, d); this.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0, s: s * p.s * 1.6 }); for (let i = 0; i < 10 * s; i++) this.drops.push({ x: p.x, y: p.y, vx: rnd(-60, 60) * p.s, vy: rnd(-160, -60) * p.s, t: 0 }); }

  loop(now) { if (this.dead) return; const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.t += dt; this.update(dt); this.draw(); this.raf = requestAnimationFrame(this.loop); }
  update(dt) {
    for (const f of this.fish) {
      f.ph += dt * 4; f.a = Math.min(1, f.a + dt * 1.5);
      if (f.st === 'swim') f.u += f.dir * f.v * dt;
      if (f.st === 'target') f.u += f.dir * f.v * .3 * dt;
      if (f.st === 'flee') { f.u += f.dir * f.v * dt; f.d = Math.min(.95, f.d + .2 * dt); f.a -= dt; }
    }
    this.fish = this.fish.filter(f => f.st === 'target' || f.st === 'hooked' || (Math.abs(f.u) < 1.35 && f.a > -.1));
    while (this.fish.length < (this.fever ? 10 : 7)) this.spawn();
    const b = this.bob, f = this.target;
    if (this.phase === 'cast') { b.t += dt; if (b.t >= .5) { b.fly = false; this.splash(b.u, b.d, .8); this.startWait(); } }
    if (this.phase === 'wait') {
      f.u += (b.u - f.dir * .05 - f.u) * Math.min(1, dt * 1.8); f.d += (b.d + .015 - f.d) * Math.min(1, dt * 1.8);
      f.dir = f.u < b.u ? 1 : -1;
      this.wt += dt; b.jig = Math.max(0, b.jig - dt * 3);
      while (this.ev.length && this.ev[0].t <= this.wt) {
        const e = this.ev.shift();
        if (e.k === 'nib') { b.jig = 1; const p = this.P(b.u, b.d); this.fx.push({ k: 'ring', x: p.x, y: p.y, t: 0, s: .5 * p.s }); this.emit('nibble'); }
        if (e.k === 'sniff') this.emit('sniff');
        if (e.k === 'bite') { this.biting = true; this.bt = 0; this.splash(b.u, b.d, .9); this.emit('bite'); }
      }
      if (this.biting) { this.bt += dt; if (this.bt > (this.partner === 'miho' ? 1.35 : .95) * (this.guide ? 1.4 : 1)) this.flee('miss'); }
    }
    if (this.phase === 'reel') {
      const R = this.R; R.slow = Math.max(0, R.slow - dt); const sm = R.slow > 0 ? .45 : 1;
      R.stT -= dt;
      if (R.stT <= 0) {
        if (R.st === 'calm') { R.st = 'warn'; R.stT = this.partner === 'maru' ? .8 : .5; this.emit('warn'); }
        else if (R.st === 'warn') { R.st = 'dash'; R.stT = rnd(.7, 1.1) + (f.sp.r || 1) * .15; R.dx = Math.random() < .5 ? -1 : 1; this.emit('dash'); }
        else { R.st = 'calm'; R.stT = this.guide ? rnd(2.2, 3) : rnd(1.2, 2.3); this.emit('calm'); }
      }
      const dash = R.st === 'dash';
      if (this.hold) { R.ten += (dash ? R.riseDash * sm : R.rise) * dt; if (!dash) f.d -= R.reel * dt; }
      else { R.ten -= 70 * dt; f.d += (dash ? R.pull * sm : .015) * dt; }
      if (dash) f.u += R.dx * .35 * sm * dt; else f.u += (0 - f.u) * dt * .6;
      f.u = clamp(f.u, -1.1, 1.1); R.ten = clamp(R.ten, 0, 100); R.peak = Math.max(R.peak, R.ten);
      b.u = f.u; b.d = f.d; f.dir = dash ? R.dx : f.dir;
      if (Math.random() < dt * (dash ? 10 : this.hold ? 4 : 1)) this.splash(f.u, f.d, dash ? .6 : .3);
      if (R.ten >= 100) { this.phase = 'lost'; f.st = 'flee'; f.v = .6; this.fx.push({ k: 'snap', ...this.P(b.u, b.d), t: 0 }); this.bob = null; this.emit('snap'); setTimeout(() => { if (!this.dead) this.next(); }, 1100); }
      else if (f.d > Math.min(.95, R.d0 + .22)) { this.phase = 'lost'; f.st = 'flee'; f.v = .6; this.bob = null; this.emit('escape'); setTimeout(() => { if (!this.dead) this.next(); }, 1100); }
      else if (f.d <= .015) {
        this.phase = 'caught'; this.fish = this.fish.filter(x => x !== f); this.bob = null;
        this.splash(f.u, 0, 2.2); this.leap = { sp: f.sp, u: f.u, t: 0 };
        const sp = f.sp;
        setTimeout(() => { if (!this.dead) this.emit('catch', { fish: sp, mystery: f.mystery, boss: f.boss, perfect: R.peak < 72, size: sp.r ? Math.round((10 + sp.r * 9 + Math.random() * 12) * (f.boss ? 2.2 : 1)) : 0 }); }, 750);
      }
    }
    if (this.leap) this.leap.t += dt;
    this.drops.forEach(d => { d.t += dt; d.x += d.vx * dt; d.y += d.vy * dt; d.vy += 420 * dt; });
    this.drops = this.drops.filter(d => d.t < .7);
    this.fx.forEach(e => e.t += dt); this.fx = this.fx.filter(e => e.t < 1);
  }
  startWait() {
    this.phase = 'wait'; this.wt = 0; this.biting = false; this.ev = [];
    const n = this.guide ? 1 : Math.floor(rnd(0, 2.99)); let t = rnd(.8, 1.3);
    for (let i = 0; i < n; i++) { this.ev.push({ t, k: 'nib' }); t += rnd(.7, 1.2); }
    t += rnd(.3, .9);
    if (this.partner === 'maru') this.ev.push({ t: t - .55, k: 'sniff' });
    this.ev.push({ t, k: 'bite' }); this.ev.sort((a, b) => a.t - b.t);
    this.emit('wait', { nibbles: n });
  }

  /* ---------- 그리기 ---------- */
  draw() {
    const c = this.c, W = this.W, H = this.H, Hy = this.Hy, t = this.t;
    let gr = c.createLinearGradient(0, 0, 0, Hy);
    gr.addColorStop(0, '#9fdcff'); gr.addColorStop(1, '#eefaff'); c.fillStyle = gr; c.fillRect(0, 0, W, Hy + 1);
    gr = c.createRadialGradient(W * .74, Hy * .38, 0, W * .74, Hy * .38, Hy * .9);
    gr.addColorStop(0, 'rgba(255,255,235,1)'); gr.addColorStop(.2, 'rgba(255,248,210,.75)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, W, Hy);
    c.fillStyle = '#fff';
    this.clouds.forEach(cl => { const x = ((cl.x * W + t * 7 * cl.s) % (W + 180)) - 90, y = cl.y * Hy; [[0, 0, 24], [22, -9, 19], [44, 0, 21], [20, 5, 22]].forEach(([dx, dy, r]) => { c.beginPath(); c.arc(x + dx * cl.s, y + dy * cl.s, r * cl.s, 0, TAU); c.fill(); }); });
    // 건너편 언덕
    const hill = (col, base, amp, f, ph) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, Hy + 1); for (let x = 0; x <= W; x += 8) c.lineTo(x, Hy - base - amp * Math.sin(x / W * f + ph)); c.lineTo(W, Hy + 1); c.fill(); };
    hill('#c9ead6', Hy * .18, Hy * .07, 4, 1); hill('#a8e0bd', Hy * .07, Hy * .04, 7, 2);
    c.fillStyle = '#86d1a5'; [.08, .14, .82, .9, .95].forEach((x, i) => { c.beginPath(); c.arc(x * W, Hy - 6, 10 + (i % 2) * 6, 0, TAU); c.fill(); });
    c.fillStyle = '#e88b7a'; const px = W * .2; c.fillRect(px - 16, Hy - 16, 32, 4); c.fillStyle = '#f4f0ea'; c.fillRect(px - 12, Hy - 12, 3, 10); c.fillRect(px + 9, Hy - 12, 3, 10);
    c.fillStyle = '#e88b7a'; c.beginPath(); c.moveTo(px - 22, Hy - 15); c.quadraticCurveTo(px, Hy - 30, px + 22, Hy - 15); c.fill();
    // 물
    gr = c.createLinearGradient(0, Hy, 0, H);
    gr.addColorStop(0, '#c6f4f6'); gr.addColorStop(.35, '#7fe0ee'); gr.addColorStop(1, '#38bde6'); c.fillStyle = gr; c.fillRect(0, Hy, W, H - Hy);
    c.save(); c.globalAlpha = .55;
    for (let i = 0; i < 14; i++) { const k = ((i + t * .25) % 14) / 14, y = lerp(Hy + 4, H, Math.pow(k, 1.7)); c.fillStyle = 'rgba(255,255,255,.75)'; const w = 20 + k * 90; for (let j = 0; j < 4; j++) { const x = ((j * 0.31 + i * .17 + t * .02) % 1) * W; c.fillRect(x, y, w * (.4 + (j % 2) * .5), 1 + k * 2); } }
    c.restore();
    for (let i = 0; i < 16; i++) { const k = i / 16, y = lerp(Hy + 6, H * .9, Math.pow(k, 1.3)); c.fillStyle = `rgba(255,252,220,${.6 - k * .4})`; c.beginPath(); c.ellipse(W * .74 + Math.sin(t * 3 + i) * 6 * k, y, 6 + k * 26, 1.5 + k * 2, 0, 0, TAU); c.fill(); }
    if (this.fever) { c.fillStyle = `rgba(255,214,61,${.12 + .06 * Math.sin(t * 4)})`; c.fillRect(0, Hy, W, H - Hy); for (let i = 0; i < 14; i++) { c.fillStyle = 'rgba(255,240,160,.9)'; star(c, (i * 97 + t * 30) % W, Hy + ((i * 53 + t * 18) % (H - Hy)), 3); } }
    this.pads.forEach(p => { const q = this.P(p.u, p.d); c.fillStyle = '#7fd49a'; c.beginPath(); c.ellipse(q.x, q.y, 34 * q.s * p.r, 12 * q.s * p.r, 0, p.a, p.a + TAU - .5); c.lineTo(q.x, q.y); c.fill(); });
    // 물고기 그림자 (먼 것부터)
    [...this.fish].sort((a, b) => b.d - a.d).forEach(f => this.drawFish(f));
    // 찌와 줄
    const tip = this.tip();
    if (this.bob) {
      let q;
      if (this.bob.fly) { const k = this.bob.t / .5, e = this.P(this.bob.u, this.bob.d); q = { x: lerp(tip.x, e.x, k), y: lerp(tip.y, e.y, k) - Math.sin(k * Math.PI) * H * .18, s: e.s }; }
      else q = this.P(this.bob.u, this.bob.d);
      const sub = this.biting || this.phase === 'reel', jig = this.bob.jig ? Math.sin(t * 50) * 3 * this.bob.jig : 0;
      c.strokeStyle = this.phase === 'reel' && this.R.ten > 70 ? '#ff4d4d' : 'rgba(40,60,80,.7)'; c.lineWidth = 1.3;
      c.beginPath(); c.moveTo(tip.x, tip.y); c.quadraticCurveTo((tip.x + q.x) / 2, Math.max(tip.y, q.y) - (this.phase === 'reel' ? 0 : 20), q.x, q.y); c.stroke();
      const r = Math.max(3, 7 * q.s);
      if (!sub) { c.fillStyle = '#fff'; c.beginPath(); c.arc(q.x, q.y - r + jig, r, Math.PI, TAU); c.fill(); c.fillStyle = '#ff5a4e'; c.beginPath(); c.arc(q.x, q.y - r + jig, r, 0, Math.PI); c.fill(); }
      if (this.biting) { c.fillStyle = '#ffd23d'; c.strokeStyle = '#1d2440'; c.lineWidth = 3; c.font = '800 46px "Josefin Sans",sans-serif'; c.textAlign = 'center'; const y = q.y - 26 - Math.abs(Math.sin(t * 14)) * 8; c.strokeText('!', q.x, y); c.fillText('!', q.x, y); }
    }
    // 효과
    this.fx.forEach(e => { const k = e.t; if (e.k === 'ring') { c.strokeStyle = `rgba(255,255,255,${1 - k})`; c.lineWidth = 2; c.beginPath(); c.ellipse(e.x, e.y, (6 + k * 34) * e.s, (6 + k * 34) * e.s * .32, 0, 0, TAU); c.stroke(); } if (e.k === 'snap') { c.strokeStyle = `rgba(255,77,77,${1 - k})`; c.lineWidth = 3; c.beginPath(); c.moveTo(e.x - 12, e.y - 12); c.lineTo(e.x + 12, e.y + 12); c.moveTo(e.x + 12, e.y - 12); c.lineTo(e.x - 12, e.y + 12); c.stroke(); } });
    c.fillStyle = 'rgba(255,255,255,.9)'; this.drops.forEach(d => { c.beginPath(); c.arc(d.x, d.y, 2, 0, TAU); c.fill(); });
    // 점프
    if (this.leap) { const L = this.leap, k = Math.min(1, L.t / .75), p = this.P(L.u, 0), img = IMG[L.sp.id]; if (img && img.complete) { const sz = 120 + k * 40, y = p.y - Math.sin(k * Math.PI) * H * .25 - k * 30; c.save(); c.translate(p.x, y); c.rotate((k - .5) * .8); c.drawImage(img, -sz / 2, -sz / 2 * img.height / img.width, sz, sz * img.height / img.width); c.restore(); } }
    // 선착장 + 낚싯대
    c.fillStyle = '#e9c49a'; c.beginPath(); c.moveTo(0, H); c.lineTo(0, H * .9); c.lineTo(W * .38, H * .88); c.lineTo(W * .5, H); c.fill();
    c.strokeStyle = 'rgba(150,100,60,.35)'; c.lineWidth = 2; for (let i = 1; i < 4; i++) { c.beginPath(); c.moveTo(0, H * .9 + i * H * .025); c.lineTo(W * .38 + i * W * .03, H * .88 + i * H * .03); c.stroke(); }
    const bend = this.phase === 'reel' ? this.R.ten / 100 : 0;
    c.strokeStyle = '#6b4a2e'; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(W * .96, H + 6); c.quadraticCurveTo(W * .8, H * .7 + bend * 20, tip.x, tip.y); c.stroke();
    c.strokeStyle = '#a77a4f'; c.lineWidth = 3; c.beginPath(); c.moveTo(W * .9, H * .9); c.quadraticCurveTo(W * .78, H * .68 + bend * 20, tip.x, tip.y); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#3d3a44'; c.beginPath(); c.arc(W * .9, H * .9, 9, 0, TAU); c.fill(); c.fillStyle = '#c9c4d6'; c.beginPath(); c.arc(W * .9, H * .9, 4, 0, TAU); c.fill();
    this.hud();
  }
  drawFish(f) {
    const c = this.c, p = this.P(f.u, f.d), sz = (f.sp.r ? 44 + f.sp.r * 12 : 52) * p.s * (f.boss ? 1.9 : 1), wob = Math.sin(f.ph * 2) * .08;
    if (f.boss && f.st !== 'flee') { const gl = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, sz); gl.addColorStop(0, 'rgba(255,214,61,.45)'); gl.addColorStop(1, 'rgba(255,214,61,0)'); c.fillStyle = gl; c.beginPath(); c.arc(p.x, p.y, sz, 0, TAU); c.fill(); }
    c.save(); c.globalAlpha = Math.max(0, f.a) * (f.st === 'flee' ? .6 : 1); c.translate(p.x, p.y); c.scale(f.dir, 1); c.rotate(wob);
    c.fillStyle = 'rgba(20,90,120,.28)'; c.beginPath(); c.ellipse(0, 0, sz * .55, sz * .2, 0, 0, TAU); c.fill(); c.beginPath(); c.moveTo(-sz * .45, 0); c.lineTo(-sz * .75, -sz * .16); c.lineTo(-sz * .75, sz * .16); c.fill();
    const img = IMG[f.sp.id];
    if (!f.mystery && img && img.complete) { c.globalAlpha *= f.st === 'hooked' ? .85 : .55; c.scale(-1, 1); const w = sz * 1.05, h = w * img.height / img.width; c.drawImage(img, -w / 2, -h / 2 - sz * .05, w, h); }
    c.restore();
    if (f.boss && f.st === 'swim') { c.fillStyle = '#fff'; c.strokeStyle = 'rgba(29,36,64,.6)'; c.lineWidth = 3; c.font = '800 13px Pretendard,sans-serif'; c.textAlign = 'center'; c.strokeText('연못의 주인', p.x, p.y - sz * .5); c.fillText('연못의 주인', p.x, p.y - sz * .5); }
    if (f.mystery && f.st === 'swim') { c.fillStyle = 'rgba(255,255,255,.9)'; c.font = `700 ${Math.max(12, 18 * p.s)}px sans-serif`; c.textAlign = 'center'; c.fillText('?', p.x, p.y - sz * .3); }
    if (f.sp.r === 3 && !f.mystery && f.st === 'swim') { c.fillStyle = `rgba(255,214,61,${.6 + .4 * Math.sin(this.t * 6 + f.ph)})`; star(c, p.x + sz * .3, p.y - sz * .35, 5 * p.s + 3); }
    if (this.o.marks && this.o.marks(f)) { c.strokeStyle = 'rgba(255,214,61,.9)'; c.lineWidth = 2; c.beginPath(); c.ellipse(p.x, p.y, sz * .7, sz * .3, 0, 0, TAU); c.stroke(); }
    if (this.guide && this.phase === 'aim' && f === this.fish.filter(x => x.st === 'swim').sort((a, b) => a.d - b.d)[0]) { const y = p.y - sz * .6 - Math.abs(Math.sin(this.t * 4)) * 8; c.fillStyle = '#fff'; c.strokeStyle = '#1d2440'; c.lineWidth = 2; c.beginPath(); c.moveTo(p.x, y + 12); c.lineTo(p.x - 9, y); c.lineTo(p.x + 9, y); c.closePath(); c.fill(); c.stroke(); }
  }
  hud() {
    if (this.phase !== 'reel') return;
    const c = this.c, R = this.R, W = this.W, H = this.H, f = this.target;
    const cx = W / 2, cy = H * .74, r = 34, ten = R.ten / 100;
    const col = R.st === 'dash' && this.hold ? '#ff4d4d' : ten > .7 ? '#ff7a3d' : ten > .4 ? '#ffc23d' : '#34c77b';
    c.fillStyle = 'rgba(255,255,255,.92)'; c.beginPath(); c.arc(cx, cy, r + 11, 0, TAU); c.fill();
    c.lineWidth = 8; c.strokeStyle = 'rgba(29,36,64,.1)'; c.beginPath(); c.arc(cx, cy, r, 0, TAU); c.stroke();
    c.strokeStyle = col; c.lineCap = 'round'; c.beginPath(); c.arc(cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * Math.max(.01, ten)); c.stroke(); c.lineCap = 'butt';
    c.fillStyle = '#1d2440'; c.textAlign = 'center'; c.font = '700 13px Pretendard,sans-serif';
    c.fillText(R.st === 'warn' ? '손 떼요!' : R.st === 'dash' ? (this.hold ? '놓아요!' : '기다려') : this.hold ? '감는 중' : '꾹', cx, cy + 5);
    const prog = clamp(1 - f.d / R.d0, 0, 1), bw = W * .5, bx = (W - bw) / 2, by = 104;
    c.fillStyle = 'rgba(255,255,255,.55)'; rr(c, bx, by, bw, 8, 4); c.fill(); c.fillStyle = '#fff'; rr(c, bx, by, bw * prog, 8, 4); c.fill();
    c.fillStyle = 'rgba(29,36,64,.7)'; c.font = '600 12px Pretendard,sans-serif'; c.fillText(`${(f.d * 12).toFixed(1)}m`, cx, by + 24);
    if (R.st !== 'calm') { const p = this.P(f.u, f.d); c.fillStyle = R.st === 'warn' ? '#ffd23d' : '#ff4d4d'; c.font = '800 28px sans-serif'; c.fillText('!', p.x, p.y - 30 - Math.abs(Math.sin(this.t * 16)) * 5); }
    if (R.slow > 0) { c.fillStyle = 'rgba(190,170,255,.18)'; c.fillRect(0, 0, W, H); }
  }
}
function star(c, x, y, r) { c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .45 : r; c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q); } c.closePath(); c.fill(); }
function rr(c, x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

g.Pond = Pond; g.FISH = FISH; g.FISH_EXTRA = EXTRA; g.fishImg = fishImg; g.FISH_RW = RW; g.ELC = ELC;
})(window);
