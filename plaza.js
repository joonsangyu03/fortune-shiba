/* 포춘시바 · 도트 광장(호숫가) + 수족관 */
(function (g) {
/* ---------- 16비트 도트 캐릭터 (16×24) ---------- */
const MAPS = {
  maru: [
    '..KK......KK....',
    '.KMMK....KMMK...',
    '.KMMMKKKKMMMK...',
    '.KMMMMMMMMMMK...',
    '.KMmmMMMMmmMK...',
    '.KMmKmMMmKmMKW..',
    '..KMmmmKmmmMKWW.',
    '..KBBBBBBBWWWWK.',
    '.KBBBSSSSSSWWBK.',
    '.KBBSSESSESSBBK.',
    '.KBSSSSSSSsSSBK.',
    '..KKSSSssSSSKK..',
    '..KLLRRSSRRLLK..',
    '.KLLLYRRRRYLLLK.',
    '.KLYYYYRRYYYYLK.',
    '.KSKYYYRRYYYKSK.',
    '..KKYYYRRYYYKK..',
    '...KYYKKKKYYK...',
    '...KYYYYYYYYK...',
    '...KYyYYYYyYK...',
    '...KyYyYYyYyK...',
    '....KPPKKPPK....',
    '....KPPK.KPPK...',
    '...KKKK..KKKK...'
  ],
  miho: [
    '..KK......KK....',
    '.KrFK....KFrK...',
    '.KrFFKKKKFFrK...',
    '.KFFFFFFFFFFK...',
    '.KFFrFFFFrFFK...',
    '..KFFKFFKFFKW...',
    '..KWFFFrFFFKWW..',
    '.KWWWWWWWWWWWK..',
    '.KWWSSSSSSSWWK..',
    '.KWSSESSESSSWK..',
    '.KWSSSSSSSSSWWK.',
    '.KWWKSSrSSKWWWK.',
    '.KWWLRRSSRRLWWK.',
    '.KWLLYRRRRYLLWK.',
    '.KWYYSOOSYYYYK..',
    '..KYYSOoSYYYK...',
    '..KYYYOOYYYYK...',
    '...KYYKKKKYYK...',
    '...KYYYYYYYYK...',
    '...KWWWWWWWWK...',
    '...KWwWWWWwWK...',
    '....KWWKKWWK....',
    '....KLLK.KLLK...',
    '...KKKK..KKKK...'
  ]
};
const PAL = { K: '#2a1e26', M: '#f0a640', m: '#fbe6c0', F: '#fbf7f2', r: '#d8453a', W: '#f2efe9', w: '#cfc8c0', B: '#2b2228', S: '#f6d7c3', s: '#e3b49c', E: '#2f3a2a', Y: '#f1e2a6', y: '#d8c27e', R: '#c8372d', L: '#3a3036', P: '#4a3a3a', O: '#8fd8ff', o: '#f6a6ff' };
const sprCache = {};
function sprite(kind, color, frame) {
  const key = kind + color + frame;
  if (sprCache[key]) return sprCache[key];
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 24; const c = cv.getContext('2d');
  const rows = MAPS[kind].slice();
  if (frame === 1) { rows[21] = '....KPPKKPPK....'.replace(/P/g, kind === 'miho' ? 'W' : 'P'); rows[22] = '....KPPKKPPK....'.replace(/P/g, kind === 'miho' ? 'L' : 'P'); rows[23] = '....KKKKKKKK....'; }
  rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '.') return; c.fillStyle = ch === 'R' ? color : PAL[ch]; c.fillRect(x, y + (frame === 1 && y < 21 ? -1 : 0) + (frame === 1 ? 1 : 0), 1, 1); }));
  sprCache[key] = cv; return cv;
}
function spriteURL(kind, color = '#c8372d', scale = 4) { const s = sprite(kind, color, 0), cv = document.createElement('canvas'); cv.width = 16 * scale; cv.height = 24 * scale; const c = cv.getContext('2d'); c.imageSmoothingEnabled = false; c.drawImage(s, 0, 0, cv.width, cv.height); return cv.toDataURL(); }

/* ---------- 광장 ---------- */
const LW = 180;
class Plaza {
  constructor(cv, label, o) {
    this.cv = cv; this.c = cv.getContext('2d'); this.lb = label; this.lc = label.getContext('2d'); this.o = o;
    this.people = []; this.t = 0; this.emotes = [];
    this.resize(); this.buildBg();
    this.me = { id: o.me.id, name: o.me.name, kind: o.me.partner, color: o.me.color, x: this.W * .5, y: this.H * .86, tx: null, ty: null, dir: 1, mine: true, online: true };
    const down = e => { const r = this.cv.getBoundingClientRect(); this.tap((e.clientX - r.left) / r.width * this.W, (e.clientY - r.top) / r.height * this.H); };
    cv.addEventListener('pointerdown', down);
    this.ro = new ResizeObserver(() => { this.resize(); this.buildBg(); }); this.ro.observe(cv);
    this.last = performance.now(); this.raf = requestAnimationFrame(this.loop = this.loop.bind(this));
  }
  destroy() { this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); }
  resize() {
    const r = this.cv.getBoundingClientRect(); this.W = LW; this.H = Math.round(LW * r.height / Math.max(1, r.width));
    this.cv.width = this.W; this.cv.height = this.H;
    const dpr = Math.min(2, devicePixelRatio || 1); this.lb.width = r.width * dpr; this.lb.height = r.height * dpr; this.lc.setTransform(dpr, 0, 0, dpr, 0, 0); this.sx = r.width / this.W; this.sy = r.height / this.H;
    this.lake = { x: this.W * .5, y: this.H * .45, rx: this.W * .36, ry: this.H * .17 };
  }
  inLake(x, y, m = 0) { const L = this.lake; return ((x - L.x) / (L.rx + m)) ** 2 + ((y - L.y) / (L.ry + m)) ** 2 < 1; }
  walkable(x, y) { if (x < 6 || x > this.W - 6 || y < 30 || y > this.H - 4) return false; if (this.onDock(x, y)) return true; return !this.inLake(x, y, 6); }
  onDock(x, y) { const L = this.lake; return Math.abs(x - L.x) < 7 && y > L.y + L.ry * .2 && y < L.y + L.ry + 14; }
  buildBg() {
    const b = document.createElement('canvas'); b.width = this.W; b.height = this.H; const c = b.getContext('2d'), W = this.W, H = this.H, L = this.lake;
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    c.fillStyle = '#8fd3ff'; c.fillRect(0, 0, W, 26); c.fillStyle = '#c9ecff'; c.fillRect(0, 18, W, 8);
    c.fillStyle = '#9ad99a'; for (let x = 0; x < W; x++) { const h = 6 + Math.round(4 * Math.sin(x / 14) + 2 * Math.sin(x / 5)); c.fillRect(x, 26 - h, 1, h); }
    c.fillStyle = '#7ccf6b'; c.fillRect(0, 26, W, H);
    for (let i = 0; i < W * H / 22; i++) { c.fillStyle = rnd() < .5 ? '#6fc25f' : '#8edb7a'; c.fillRect(Math.floor(rnd() * W), 26 + Math.floor(rnd() * (H - 26)), 1, 1); }
    c.fillStyle = '#ead7a0';
    for (let y = 26; y < H; y++) for (let x = 0; x < W; x++) { const d = ((x - L.x) / (L.rx + 12)) ** 2 + ((y - L.y) / (L.ry + 10)) ** 2; if (d < 1 && !this.inLake(x, y, 2)) c.fillRect(x, y, 1, 1); }
    for (let y = 26; y < H; y++) for (let x = 0; x < W; x++) if (this.inLake(x, y)) { const d = ((x - L.x) / L.rx) ** 2 + ((y - L.y) / L.ry) ** 2; c.fillStyle = d > .82 ? '#7fe0ee' : d > .45 ? '#4cc6e8' : '#2fa8e0'; c.fillRect(x, y, 1, 1); }
    c.fillStyle = '#ead7a0'; c.fillRect(L.x - 2, L.y + L.ry, 5, H - L.y - L.ry);
    c.fillStyle = '#b07a4f'; c.fillRect(L.x - 6, L.y + L.ry * .2, 13, L.ry * .8 + 12); c.fillStyle = '#8a5a35'; for (let y = Math.round(L.y + L.ry * .2); y < L.y + L.ry + 12; y += 3) c.fillRect(L.x - 6, y, 13, 1);
    const tree = (x, y, pink) => { c.fillStyle = '#6b4a2e'; c.fillRect(x, y, 3, 7); c.fillStyle = pink ? '#ffb7c9' : '#4fae5c'; c.beginPath(); c.arc(x + 1.5, y - 3, 7, 0, 7); c.fill(); c.fillStyle = pink ? '#ff9ab3' : '#3f9a4e'; c.fillRect(x - 3, y - 4, 2, 2); c.fillRect(x + 3, y - 7, 2, 2); };
    [[12, 40, 1], [W - 18, 44, 0], [20, H * .78, 0], [W - 24, H * .7, 1], [W * .5 - 50, 34, 0], [W * .5 + 46, 36, 1], [10, H * .55, 1], [W - 12, H * .9, 0]].forEach(([x, y, p]) => tree(Math.round(x), Math.round(y), p));
    const px = W * .82, py = H * .2; c.fillStyle = '#d8453a'; c.fillRect(px - 10, py - 6, 21, 3); c.fillStyle = '#f4efe6'; c.fillRect(px - 8, py - 3, 2, 9); c.fillRect(px + 7, py - 3, 2, 9); c.fillStyle = '#b07a4f'; c.fillRect(px - 9, py + 6, 19, 2);
    for (let i = 0; i < 40; i++) { const x = Math.floor(rnd() * W), y = 30 + Math.floor(rnd() * (H - 34)); if (this.inLake(x, y, 10)) continue; c.fillStyle = ['#ffffff', '#ffd23d', '#ff8fb1', '#c9a6ff'][i % 4]; c.fillRect(x, y, 1, 1); c.fillRect(x - 1, y + 1, 1, 1); c.fillRect(x + 1, y + 1, 1, 1); }
    [[L.x - L.rx - 6, L.y + 4], [L.x + L.rx + 4, L.y - 6], [L.x - 16, L.y + L.ry + 16], [L.x + 14, L.y + L.ry + 16]].forEach(([x, y]) => { c.fillStyle = '#5a4a44'; c.fillRect(Math.round(x), Math.round(y), 2, 6); c.fillStyle = '#ffcf5a'; c.fillRect(Math.round(x) - 1, Math.round(y) - 3, 4, 3); });
    this.bg = b;
  }
  setPeople(list) {
    const old = new Map(this.people.map(p => [p.id, p]));
    this.people = list.filter(u => u.id !== this.me.id).slice(0, 30).map((u, i) => {
      const o = old.get(u.id); if (o) return Object.assign(o, { name: u.name, kind: u.partner, color: u.color, data: u, online: u.online });
      let x, y, k = 0; do { x = 10 + Math.random() * (this.W - 20); y = 34 + Math.random() * (this.H - 40); } while (!this.walkable(x, y) && k++ < 50);
      return { id: u.id, name: u.name, kind: u.partner, color: u.color, data: u, online: u.online, npc: u.npc, x, y, tx: null, ty: null, dir: 1, wait: Math.random() * 3 };
    });
  }
  hit(x, y) { return [...this.people].reverse().find(p => Math.abs(p.x - x) < 9 && y > p.y - 24 && y < p.y + 2); }
  tap(x, y) {
    const p = this.hit(x, y); if (p) { this.o.onPick && this.o.onPick(p); return; }
    if (Math.abs(this.me.x - x) < 9 && y > this.me.y - 24 && y < this.me.y + 2) { this.o.onPick && this.o.onPick(this.me); return; }
    if (!this.walkable(x, y)) { if (this.inLake(x, y)) this.emote(this.me, '물이에요!'); return; }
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
    this.me.walk = this.move(this.me, dt, 34);
    this.people.forEach(p => { p.wait -= dt; if (p.tx == null && p.wait <= 0) { let k = 0, x, y; do { x = p.x + (Math.random() - .5) * 60; y = p.y + (Math.random() - .5) * 40; } while (!this.walkable(x, y) && k++ < 20); if (k < 20) { p.tx = x; p.ty = y; } p.wait = 2 + Math.random() * 5; } p.walk = this.move(p, dt, 16); });
    this.draw();
    this.raf = requestAnimationFrame(this.loop);
  }
  draw() {
    const c = this.c, L = this.lake; c.imageSmoothingEnabled = false;
    c.drawImage(this.bg, 0, 0);
    for (let i = 0; i < 18; i++) { const a = i * 2.4 + this.t * .3, x = Math.round(L.x + Math.cos(a) * L.rx * .7 * ((i % 3) / 3 + .3)), y = Math.round(L.y + Math.sin(a * 1.3) * L.ry * .6 * ((i % 4) / 4 + .2)); if (Math.sin(this.t * 3 + i) > .3) { c.fillStyle = '#ffffff'; c.fillRect(x, y, 2, 1); } }
    const fx = Math.round(L.x + Math.cos(this.t * .5) * L.rx * .5), fy = Math.round(L.y + Math.sin(this.t * .5) * L.ry * .4); c.fillStyle = '#ff8a5c'; c.fillRect(fx, fy, 3, 1); c.fillRect(fx - 1, fy + (Math.sin(this.t * 6) > 0 ? 1 : -1), 1, 1);
    if (this.ping) { this.ping.t += .016; const r = 2 + this.ping.t * 8; c.strokeStyle = `rgba(255,255,255,${1 - this.ping.t})`; c.strokeRect(Math.round(this.ping.x - r), Math.round(this.ping.y - r / 2), Math.round(r * 2), Math.round(r)); if (this.ping.t > 1) this.ping = null; }
    const all = [...this.people, this.me].sort((a, b) => a.y - b.y);
    all.forEach(p => {
      const fr = p.walk && Math.floor(this.t * 6) % 2 ? 1 : 0, s = sprite(p.kind, p.color || '#c8372d', fr);
      c.fillStyle = 'rgba(0,0,0,.18)'; c.fillRect(Math.round(p.x - 5), Math.round(p.y), 10, 2);
      c.save(); c.translate(Math.round(p.x), Math.round(p.y - 24)); if (p.dir < 0) { c.scale(-1, 1); c.drawImage(s, -8, 0); } else c.drawImage(s, -8, 0); c.restore();
    });
    const l = this.lc, sx = this.sx, sy = this.sy; l.clearRect(0, 0, this.lb.width, this.lb.height);
    l.textAlign = 'center'; l.font = '600 12px Pretendard,sans-serif';
    all.forEach(p => {
      const x = p.x * sx, y = (p.y - 26) * sy, w = l.measureText(p.name).width + (p.online ? 16 : 10);
      l.fillStyle = p.mine ? 'rgba(255,107,74,.95)' : 'rgba(26,28,37,.72)'; rr(l, x - w / 2, y - 16, w, 18, 9); l.fill();
      l.fillStyle = '#fff'; l.fillText(p.name, x + (p.online ? 4 : 0), y - 3);
      if (p.online && !p.mine) { l.fillStyle = '#4ade80'; l.beginPath(); l.arc(x - w / 2 + 8, y - 7, 3, 0, 7); l.fill(); }
    });
    this.emotes.forEach(e => { e.t += .016; const x = e.p.x * sx, y = (e.p.y - 30) * sy - 18 - e.t * 8, w = l.measureText(e.text).width + 18; l.globalAlpha = Math.max(0, 1 - Math.max(0, e.t - 1.6)); l.fillStyle = '#fff'; rr(l, x - w / 2, y - 18, w, 22, 11); l.fill(); l.fillStyle = '#1a1c25'; l.fillText(e.text, x, y - 3); l.globalAlpha = 1; });
    this.emotes = this.emotes.filter(e => e.t < 2.6);
  }
}
function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }

/* ---------- 수족관 ---------- */
const THEMES = {
  clear: { n: '맑은 물', cost: 0, bg: 'linear-gradient(#bdf0ff,#5cc8ef 60%,#2f9fe0)' },
  sunset: { n: '노을 바다', cost: 10, bg: 'linear-gradient(#ffd6a8,#ff9eb0 45%,#8f7fe0)' },
  night: { n: '별밤 바다', cost: 15, bg: 'radial-gradient(circle at 30% 20%,#ffffff22 0 1px,transparent 2px) 0 0/22px 22px,linear-gradient(#1b2a5a,#123a7a 60%,#0b2a5a)' },
  jade: { n: '비취 연못', cost: 10, bg: 'linear-gradient(#d6f7df,#7fd9b0 55%,#2fa98a)' }
};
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
  const th = THEMES[(u.aqua && u.aqua.theme) || 'clear'] || THEMES.clear;
  const fish = Object.entries(u.fish || {}).filter(([id, v]) => v && v.n > 0 && (g.FISH || []).concat(g.FISH_EXTRA || []).some(f => f.id === id && f.r));
  const items = (u.aqua && u.aqua.items) || [];
  return `<div class="tank${opt.edit ? ' edit' : ''}" style="background:${th.bg}" id="${opt.id || ''}">
    <div class="sand"></div>
    ${items.map((it, i) => `<div class="dec" data-i="${i}" style="left:${it.x}%;top:${it.y}%;transform:translate(-50%,-100%) scale(${it.s || 1})">${decorSVG(it.k)}</div>`).join('')}
    ${fish.flatMap(([id, v]) => Array.from({ length: Math.min(2, v.n) }, (_, k) => { const sec = 9 + Math.random() * 9, top = 12 + Math.random() * 52, del = -Math.random() * sec; return `<img class="swim" src="assets/fish/${id}.webp" alt="" style="top:${top}%;animation-duration:${sec}s;animation-delay:${del}s;width:${54 + Math.random() * 22}px">`; })).join('')}
    ${fish.length ? '' : `<div class="empty">${opt.edit ? '연못에서 물고기를 낚으면 여기서 헤엄쳐요' : '아직 물고기가 없어요'}</div>`}
    ${Array.from({ length: 8 }, (_, i) => `<i class="abub" style="left:${8 + i * 12}%;animation-delay:${-i * .9}s"></i>`).join('')}
  </div>`;
}
g.Plaza = Plaza; g.PixelSprite = spriteURL; g.Aqua = { THEMES, DECOR, decorSVG, tankHTML };
})(window);
