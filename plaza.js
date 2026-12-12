/* 포춘시바 · 도트 광장(호숫가) + 수족관 */
(function (g) {
/* ---------- 도트 캐릭터 (사용자 제공 픽셀 아트) ---------- */
const SPR = {}, SKIN_OK = /^(base|street|summer|cyber|halloween|xmas|witch)$/;
const spriteURL = (kind, skin) => { const k = kind === 'miho' ? 'miho' : 'maru'; return skin && skin !== 'base' && SKIN_OK.test(skin) ? `assets/px/${k}-${skin}.png` : `assets/px/${k}.png`; };
const getSpr = (kind, skin) => { const u = spriteURL(kind, skin); if (!SPR[u]) { const im = new Image(); im.onerror = () => { SPR[u] = getSpr(kind); }; im.src = u; SPR[u] = im; } return SPR[u]; };
getSpr('maru'); getSpr('miho');

/* ---------- 날짜별 광장 장면 (좌표는 배경 이미지 기준 %) ---------- */
const SCENES = {
  forest: { n: '숲속 연못', amb: 'plaza-forest',
    walk: [{ p: [[2, 50], [28, 46], [41, 34], [52, 22], [75, 15], [79, 2], [83, 3], [81, 18], [93, 30], [97, 48], [95, 68], [80, 81], [60, 87], [40, 89], [10, 91], [2, 89]] }],
    block: [{ e: [71, 52, 23.5, 26] }, { p: [[10, 22], [29, 22], [29, 47], [10, 47]] }], allow: [{ p: [[49, 50], [59, 50], [59, 60], [49, 60]] }], spawn: [30, 72] },
  autumn: { n: '은행나무 산책길', amb: 'plaza-autumn',
    walk: [{ p: [[2, 54], [30, 51], [40, 47], [44, 30], [42, 3], [52, 3], [55, 30], [60, 52], [68, 72], [66, 98], [40, 98], [10, 98], [2, 96]] }, { e: [78, 44, 11, 12] }, { p: [[60, 50], [70, 46], [72, 56], [64, 58]] }],
    block: [], spawn: [50, 80] },
  canyon: { n: '붉은 협곡', amb: 'plaza-canyon',
    walk: [{ p: [[8, 54], [25, 46], [36, 30], [40, 18], [42, 4], [52, 4], [50, 20], [46, 40], [52, 52], [57, 62], [62, 72], [60, 90], [48, 98], [20, 98], [8, 90], [4, 66]] }, { p: [[66, 46], [73, 33], [92, 38], [90, 55], [74, 57]] }, { p: [[60, 48], [70, 45], [70, 54], [62, 56]] }],
    block: [], spawn: [40, 80] },
  snow: { n: '얼어붙은 호수', amb: 'plaza-snow',
    walk: [{ p: [[6, 8], [14, 22], [10, 50], [8, 70], [12, 86], [30, 90], [60, 92], [90, 90], [98, 70], [98, 20], [90, 12], [60, 10], [30, 10]] }],
    block: [{ e: [79, 56, 12.5, 17] }, { p: [[8, 26], [28, 26], [28, 49], [8, 49]] }], spawn: [40, 78] },
  beach: { n: '여름 바닷가', amb: 'plaza-beach',
    walk: [{ p: [[0, 75], [100, 73], [100, 99], [0, 99]] }], block: [], spawn: [50, 90] },
  camp: { n: '별밤 모닥불', amb: 'plaza-camp',
    walk: [{ p: [[0, 72], [100, 72], [100, 99], [0, 99]] }], block: [{ e: [50, 82, 10, 9] }], spawn: [30, 88] }
};
const ORDER = ['forest', 'autumn', 'canyon', 'snow', 'beach', 'camp'];
function todayScene(offset = 0) {
  try { const q = new URLSearchParams(location.search).get('plaza'); if (q && SCENES[q] && !offset) return q; } catch (e) {}
  const day = Math.floor((Date.now() + 9 * 3600e3) / 86400e3) + offset;
  return ORDER[((day % 6) + 6) % 6];
}
const inPoly = (x, y, P) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [xi, yi] = P[i], [xj, yj] = P[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; } return c; };
const inShape = (x, y, s) => s.p ? inPoly(x, y, s.p) : ((x - s.e[0]) / s.e[2]) ** 2 + ((y - s.e[1]) / s.e[3]) ** 2 < 1;

/* ---------- 광장 ---------- */
const IW = 480, IH = 278, SH = 38; // 배경 원본 크기, 캐릭터 높이(월드 단위)
class Plaza {
  constructor(cv, label, o) {
    this.cv = cv; this.c = cv.getContext('2d'); this.lb = label; this.o = o;
    Plaza.current = this;
    if (label) label.style.display = 'none';
    this.key = o.scene || todayScene(); this.sc = SCENES[this.key];
    this.bg = new Image(); this.bg.src = `assets/plaza/${this.key}.webp`;
    this.people = []; this.t = 0; this.emotes = []; this.cam = { x: 0, y: 0 };
    const [sx, sy] = this.sc.spawn;
    this.me = { id: o.me.id, name: o.me.name, kind: o.me.partner, skin: o.me.skin, color: o.me.color, x: sx / 100 * IW, y: sy / 100 * IH, tx: null, ty: null, dir: 1, mine: true, online: true };
    this.resize(); this.snapCam();
    cv.addEventListener('pointerdown', this.down = e => { const r = this.cv.getBoundingClientRect(); this.tap((e.clientX - r.left) / this.k + this.cam.x, (e.clientY - r.top) / this.k + this.cam.y); });
    this.ro = new ResizeObserver(() => { this.resize(); this.snapCam(); }); this.ro.observe(cv);
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop = this.loop.bind(this));
  }
  get name() { return this.sc.n; }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  resize() {
    const r = this.cv.getBoundingClientRect(), dpr = Math.min(2, devicePixelRatio || 1);
    this.vw = Math.max(1, r.width); this.vh = Math.max(1, r.height); this.dpr = dpr;
    this.cv.width = Math.round(this.vw * dpr); this.cv.height = Math.round(this.vh * dpr);
    this.k = Math.max(this.vh / IH, this.vw / IW);
  }
  camTarget() { const w = this.vw / this.k, h = this.vh / this.k; return { x: Math.max(0, Math.min(IW - w, this.me.x - w / 2)), y: Math.max(0, Math.min(IH - h, this.me.y - h * .6)) }; }
  snapCam() { this.cam = this.camTarget(); }
  walkable(x, y) {
    if (x < 4 || x > IW - 4 || y < 4 || y > IH - 2) return false;
    const px = x / IW * 100, py = y / IH * 100, S = this.sc;
    if ((S.allow || []).some(s => inShape(px, py, s))) return true;
    return S.walk.some(s => inShape(px, py, s)) && !S.block.some(s => inShape(px, py, s));
  }
  spot() { let x, y, k = 0; do { x = Math.random() * IW; y = Math.random() * IH; } while (!this.walkable(x, y) && k++ < 400); return [x, y]; }
  setPeople(list) {
    const old = new Map(this.people.map(p => [p.id, p]));
    this.people = list.filter(u => u.id !== this.me.id).slice(0, 30).map(u => {
      const o = old.get(u.id); if (o) return Object.assign(o, { name: u.name, kind: u.partner, skin: u.skin, color: u.color, data: u, online: u.online });
      const [x, y] = this.spot();
      return { id: u.id, name: u.name, kind: u.partner, skin: u.skin, color: u.color, data: u, online: u.online, npc: u.npc, x, y, tx: null, ty: null, dir: Math.random() < .5 ? 1 : -1, wait: Math.random() * 3 };
    });
  }
  near(p, x, y) { return Math.abs(p.x - x) < 11 && y > p.y - SH && y < p.y + 3; }
  tap(x, y) {
    const p = [...this.people].sort((a, b) => b.y - a.y).find(q => this.near(q, x, y)); if (p) { this.o.onPick && this.o.onPick(p); return; }
    if (this.near(this.me, x, y)) { this.o.onPick && this.o.onPick(this.me); return; }
    if (!this.walkable(x, y)) { this.emote(this.me, '거기는 못 가요!'); return; }
    this.me.tx = x; this.me.ty = y; this.ping = { x, y, t: 0 };
  }
  emote(p, text) { this.emotes.push({ p, text, t: 0 }); }
  move(p, dt, sp) {
    if (p.tx == null) return false;
    const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy);
    if (d < 1) { p.tx = null; return false; }
    const st = Math.min(d, sp * dt), nx = p.x + dx / d * st, ny = p.y + dy / d * st;
    if (this.walkable(nx, ny)) { p.x = nx; p.y = ny; } else if (this.walkable(nx, p.y)) p.x = nx; else if (this.walkable(p.x, ny)) p.y = ny; else { p.tx = null; return false; }
    if (Math.abs(dx) > .3) p.dir = dx > 0 ? 1 : -1;
    return true;
  }
  loop(now) {
    if (this.dead) return;
    const dt = Math.min(.05, (now - this.last) / 1000); this.last = now; this.t += dt;
    this.me.walk = this.move(this.me, dt, 46);
    this.people.forEach(p => { p.wait -= dt; if (p.tx == null && p.wait <= 0) { let k = 0, x, y; do { x = p.x + (Math.random() - .5) * 90; y = p.y + (Math.random() - .5) * 50; } while (!this.walkable(x, y) && k++ < 20); if (k < 20) { p.tx = x; p.ty = y; } p.wait = 2 + Math.random() * 5; } p.walk = this.move(p, dt, 20); });
    const ct = this.camTarget(), a = Math.min(1, dt * 4); this.cam.x += (ct.x - this.cam.x) * a; this.cam.y += (ct.y - this.cam.y) * a;
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  }
  draw() {
    const c = this.c, k = this.k * this.dpr, cam = this.cam;
    c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#7ccf6b'; c.fillRect(0, 0, this.cv.width, this.cv.height);
    c.setTransform(k, 0, 0, k, -cam.x * k, -cam.y * k);
    c.imageSmoothingEnabled = false;
    if (this.bg.complete && this.bg.naturalWidth) c.drawImage(this.bg, 0, 0, IW, IH);
    this.fx(c);
    if (this.ping) { this.ping.t += .016; const r = 3 + this.ping.t * 10; c.strokeStyle = `rgba(255,255,255,${Math.max(0, 1 - this.ping.t)})`; c.lineWidth = 1; c.beginPath(); c.ellipse(this.ping.x, this.ping.y, r, r / 2, 0, 0, 7); c.stroke(); if (this.ping.t > 1) this.ping = null; }
    const all = [...this.people, this.me].sort((a, b) => a.y - b.y);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = 'high';
    all.forEach(p => {
      const im = getSpr(p.kind, p.skin); if (!im.complete || !im.naturalWidth) return;
      const h = SH, w = h * im.naturalWidth / im.naturalHeight, bob = p.walk ? Math.abs(Math.sin(this.t * 10 + (p.x % 7))) * 1.6 : Math.sin(this.t * 2 + (p.x % 5)) * .3;
      c.fillStyle = 'rgba(0,0,0,.22)'; c.beginPath(); c.ellipse(p.x, p.y, 8, 2.6, 0, 0, 7); c.fill();
      if (p.color) { c.strokeStyle = p.color; c.lineWidth = .9; c.beginPath(); c.ellipse(p.x, p.y, 9, 3, 0, 0, 7); c.stroke(); }
      c.save(); c.translate(p.x, p.y - bob); if (p.walk) c.rotate(Math.sin(this.t * 10 + (p.x % 7)) * .05); c.scale(p.dir < 0 ? -1 : 1, 1);
      c.drawImage(im, -w / 2, -h, w, h); c.restore();
    });
    // 이름표·말풍선은 화면 좌표(선명한 글씨)
    c.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); c.textAlign = 'center'; c.font = '600 12px Pretendard,sans-serif';
    const S = (x, y) => [(x - cam.x) * this.k, (y - cam.y) * this.k];
    all.forEach(p => {
      const [x, y0] = S(p.x, p.y - SH - 1), y = y0 - 4, w = c.measureText(p.name).width + (p.online && !p.mine ? 18 : 12);
      c.fillStyle = p.mine ? 'rgba(255,107,74,.95)' : 'rgba(26,28,37,.72)'; rr(c, x - w / 2, y - 16, w, 18, 9); c.fill();
      c.fillStyle = '#fff'; c.fillText(p.name, x + (p.online && !p.mine ? 4 : 0), y - 3);
      if (p.online && !p.mine) { c.fillStyle = '#4ade80'; c.beginPath(); c.arc(x - w / 2 + 8, y - 7, 3, 0, 7); c.fill(); }
    });
    this.emotes.forEach(e => { e.t += .016; const [x, y0] = S(e.p.x, e.p.y - SH - 1), y = y0 - 26 - e.t * 8, w = c.measureText(e.text).width + 18; c.globalAlpha = Math.max(0, 1 - Math.max(0, e.t - 1.6)); c.fillStyle = '#fff'; rr(c, x - w / 2, y - 18, w, 22, 11); c.fill(); c.fillStyle = '#1a1c25'; c.fillText(e.text, x, y - 3); c.globalAlpha = 1; });
    this.emotes = this.emotes.filter(e => e.t < 2.6);
  }
  fx(c) { // 장면별 작은 움직임
    const t = this.t, K = this.key;
    if (K === 'forest') { for (let i = 0; i < 14; i++) { const x = 300 + Math.cos(i * 2.1 + t * .2) * 85 * ((i % 4) / 4 + .2), y = 145 + Math.sin(i * 1.7 + t * .25) * 55 * ((i % 3) / 3 + .2); if (Math.sin(t * 2.5 + i) > .55 && inShape(x / IW * 100, y / IH * 100, { e: [71, 52, 21, 23] })) { c.fillStyle = 'rgba(255,255,255,.8)'; c.fillRect(Math.round(x), Math.round(y), 3, 1); } } }
    if (K === 'autumn') { for (let i = 0; i < 16; i++) { const x = ((i * 37 + t * (12 + i % 5 * 3)) % (IW + 20)) - 10, y = ((i * 53 + t * (18 + i % 3 * 6)) % (IH + 20)) - 10; c.fillStyle = i % 3 ? '#f7c531' : '#e8892b'; c.fillRect(Math.round(x), Math.round(y), 2, 2); } }
    if (K === 'snow') { for (let i = 0; i < 40; i++) { const x = ((i * 41 + Math.sin(t + i) * 6 + t * 4) % IW), y = ((i * 29 + t * (10 + i % 4 * 4)) % IH); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(Math.round(x), Math.round(y), i % 3 ? 1 : 2, i % 3 ? 1 : 2); } }
    if (K === 'beach') { const y = IH * .73 + Math.sin(t * .9) * 3; c.fillStyle = 'rgba(255,255,255,.55)'; for (let x = 0; x < IW; x += 6) c.fillRect(x, Math.round(y + Math.sin(x / 18 + t * 2) * 1.5), 4, 1); }
    if (K === 'camp') { for (let i = 0; i < 10; i++) { const ph = (t * .7 + i / 10) % 1, x = 240 + Math.sin(i * 3 + t * 2) * 8 * ph, y = 205 - ph * 110; c.globalAlpha = 1 - ph; c.fillStyle = i % 2 ? '#ffb23d' : '#ff6a2a'; c.fillRect(Math.round(x), Math.round(y), 2, 2); } c.globalAlpha = 1; const fl = .08 + Math.sin(t * 9) * .02 + Math.sin(t * 13) * .015; const gr = c.createRadialGradient(240, 220, 5, 240, 220, 120); gr.addColorStop(0, `rgba(255,170,60,${fl * 2})`); gr.addColorStop(1, 'rgba(255,170,60,0)'); c.fillStyle = gr; c.fillRect(110, 120, 260, 158); }
    if (K === 'canyon') { for (let i = 0; i < 6; i++) { const x = ((i * 97 + t * 15) % (IW + 40)) - 20, y = 120 + i * 22 + Math.sin(t + i) * 4; c.fillStyle = 'rgba(255,230,190,.35)'; c.fillRect(Math.round(x), Math.round(y), 6, 1); } }
  }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
Plaza.SCENES = SCENES; Plaza.today = todayScene;

/* ---------- 수족관 ---------- */
const THEMES = {
  clear: { n: '맑은 물', cost: 0, bg: 'linear-gradient(#bdf0ff,#5cc8ef 60%,#2f9fe0)' },
  sunset: { n: '노을 바다', cost: 10, bg: 'linear-gradient(#ffd6a8,#ff9eb0 45%,#8f7fe0)' },
  night: { n: '별밤 바다', cost: 15, bg: 'radial-gradient(circle at 30% 20%,#ffffff22 0 1px,transparent 2px) 0 0/22px 22px,linear-gradient(#1b2a5a,#123a7a 60%,#0b2a5a)' },
  jade: { n: '비취 연못', cost: 10, bg: 'linear-gradient(#d6f7df,#7fd9b0 55%,#2fa98a)' },
  // 일러스트 수족관: w = 물고기가 헤엄치는 물 영역(%) [x0, y0, x1, y1]
  forest: { n: '숲속 물방울', cost: 20, img: 1, w: [21, 27, 80, 82] },
  hanok: { n: '달밤 한옥 어항', cost: 25, img: 1, w: [7, 30, 94, 74] },
  gumball: { n: '여름 뽑기 어항', cost: 20, img: 1, w: [18, 14, 84, 70] },
  cloudshell: { n: '구름 진주 조개', cost: 25, img: 1, w: [19, 16, 77, 80] },
  porthole: { n: '잠수함 창문', cost: 25, img: 1, w: [19, 12, 82, 78] },
  wizard: { n: '마법사의 유리병', cost: 30, img: 1, w: [21, 26, 78, 80] },
  atlantis: { n: '잃어버린 아틀란티스', cost: 30, img: 1, w: [13, 14, 87, 66] },
  ice: { n: '오로라 얼음 수조', cost: 30, img: 1, w: [23, 18, 81, 72] },
  robot: { n: '네온 로봇 어항', cost: 30, img: 1, w: [18, 16, 82, 72] },
  space: { n: '우주 정거장 구체', cost: 35, img: 1, w: [13, 14, 79, 82] }
};
const themeBg = (k, small) => { const t = THEMES[k] || THEMES.clear; return t.img ? `url(assets/aqua/${k}${small ? '-s' : ''}.webp) center/cover` : t.bg; };
const DECOR = {
  rock: { n: '조약돌', cost: 3, svg: '<ellipse cx="30" cy="40" rx="26" ry="14" fill="#9aa7b5"/><ellipse cx="22" cy="34" rx="10" ry="6" fill="#c7d0da"/>' },
  weed: { n: '수초', cost: 3, svg: '<path d="M20 60c-6-16 8-22 0-40M30 60c8-18-6-26 4-48M40 60c-4-14 8-20 2-34" stroke="#2fbf71" stroke-width="5" fill="none" stroke-linecap="round"/>' },
  coral: { n: '산호', cost: 5, svg: '<path d="M30 60V36M30 44l-12-12M30 40l12-14M18 32l-4-10M42 26l6-8M30 36V20" stroke="#ff7a8a" stroke-width="6" fill="none" stroke-linecap="round"/>' },
  shell: { n: '조개', cost: 4, svg: '<path d="M10 48c0-18 40-18 40 0z" fill="#ffd9c2"/><path d="M30 48V32M20 48l4-14M40 48l-4-14" stroke="#e9a98a" stroke-width="2"/>' },
  lotus: { n: '연꽃 등', cost: 6, svg: '<path d="M30 46c-14 0-20-10-20-10 8-2 14 2 20 10zM30 46c14 0 20-10 20-10-8-2-14 2-20 10zM30 46c-6-8-4-20 0-26 4 6 6 18 0 26z" fill="#ffb3c7"/><circle cx="30" cy="40" r="4" fill="#ffe27a"/>' },
  chest: { n: '보물상자', cost: 10, svg: '<rect x="10" y="30" width="40" height="22" rx="3" fill="#b07a4f"/><path d="M10 32c0-12 40-12 40 0z" fill="#c98d5c"/><rect x="27" y="34" width="6" height="8" fill="#ffd23d"/><path d="M14 30h32" stroke="#ffd23d" stroke-width="2"/>' },
  pavilion: { n: '작은 정자', cost: 15, svg: '<path d="M6 26l24-14 24 14z" fill="#d8453a"/><rect x="12" y="26" width="4" height="26" fill="#f4efe6"/><rect x="44" y="26" width="4" height="26" fill="#f4efe6"/><rect x="8" y="50" width="44" height="5" fill="#b07a4f"/>' },
  castle: { n: '모래성', cost: 12, svg: '<path d="M10 56V30h8v6h6v-6h12v6h6v-6h8v26z" fill="#f2d38f"/><path d="M26 56V44a4 4 0 0 1 8 0v12z" fill="#c99a4a"/>' }
};
const decorSVG = k => `<svg viewBox="0 0 60 60" aria-hidden="true">${(DECOR[k] || DECOR.rock).svg}</svg>`;
function tankHTML(u, opt = {}) {
  const tk = THEMES[u.aqua && u.aqua.theme] ? u.aqua.theme : 'clear', th = THEMES[tk], w = th.w || [0, 0, 100, 100];
  const fish = Object.entries(u.fish || {}).filter(([id, v]) => v && v.n > 0 && (g.FISH || []).concat(g.FISH_EXTRA || []).some(f => f.id === id && f.r));
  const items = (u.aqua && u.aqua.items) || [];
  const swim = fish.flatMap(([id, v]) => Array.from({ length: Math.min(2, v.n) }, () => { const sec = 9 + Math.random() * 9, top = 8 + Math.random() * 60, del = -Math.random() * sec; return `<img class="swim" src="assets/fish/${id}.webp" alt="" style="top:${top}%;animation-duration:${sec}s;animation-delay:${del}s;width:${(th.img ? 40 : 54) + Math.random() * 20}px">`; })).join('');
  return `<div class="tank${opt.edit ? ' edit' : ''}${th.img ? ' img' : ''}" style="background:${themeBg(tk)}" id="${opt.id || ''}">
    ${th.img ? '' : '<div class="sand"></div>'}
    <div class="water" style="left:${w[0]}%;top:${w[1]}%;width:${w[2] - w[0]}%;height:${w[3] - w[1]}%">${swim}${Array.from({ length: 6 }, (_, i) => `<i class="abub" style="left:${8 + i * 16}%;animation-delay:${-i * 1.1}s"></i>`).join('')}</div>
    ${items.map((it, i) => `<div class="dec" data-i="${i}" style="left:${it.x}%;top:${it.y}%;transform:translate(-50%,-100%) scale(${it.s || 1})">${decorSVG(it.k)}</div>`).join('')}
    ${fish.length ? '' : `<div class="empty">${opt.edit ? '연못에서 물고기를 낚으면 여기서 헤엄쳐요' : '아직 물고기가 없어요'}</div>`}
  </div>`;
}
g.Plaza = Plaza; g.PixelSprite = spriteURL; g.Aqua = { THEMES, DECOR, decorSVG, tankHTML, themeBg };
})(window);
