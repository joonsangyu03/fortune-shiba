/* 포춘시바 사주 엔진 — 절기(태양황경) 기반 년·월·일·시주, 대운, 십신, 운세, 궁합 */
(function (g) {
const ST = '갑을병정무기경신임계', STH = '甲乙丙丁戊己庚辛壬癸';
const BR = '자축인묘진사오미신유술해', BRH = '子丑寅卯辰巳午未申酉戌亥';
const ANI = ['쥐','소','호랑이','토끼','용','뱀','말','양','원숭이','닭','개','돼지'];
const EL = ['목','화','토','금','수'], ELH = ['木','火','土','金','水'];
const BR_EL = [4,2,0,0,2,1,1,2,3,3,2,4];
const BR_MAIN = [9,5,0,1,4,2,3,5,6,7,4,8];
const stEl = s => Math.floor(s / 2);
const mod = (a, n) => ((a % n) + n) % n;
const CITY = { 서울:126.98, 인천:126.70, 수원:127.03, 대전:127.38, 대구:128.60, 부산:129.08, 광주:126.85, 울산:129.31, 강릉:128.90, 제주:126.53 };

/* ---------- 천문 ---------- */
const jdOfUTC = ms => ms / 864e5 + 2440587.5;
function sunLon(jd) {
  const T = (jd - 2451545) / 36525, r = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T;
  const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M * r) + (0.019993 - 0.000101 * T) * Math.sin(2 * M * r) + 0.000289 * Math.sin(3 * M * r);
  const om = 125.04 - 1934.136 * T;
  return mod(L0 + C - 0.00569 - 0.00478 * Math.sin(om * r), 360);
}
function findLon(target, jd) {
  for (let i = 0; i < 10; i++) jd += (mod(target - sunLon(jd) + 180, 360) - 180) / 360 * 365.2422;
  return jd;
}
/* 한국 표준시 이력: 1954-03-21~1961-08-09 UTC+8:30, 1987·1988 서머타임 */
function kstOffset(y, m, d) {
  const v = y * 1e4 + m * 100 + d;
  if (v >= 19540321 && v < 19610810) return 8.5;
  if ((v >= 19870510 && v < 19871011) || (v >= 19880508 && v < 19881009)) return 10;
  return 9;
}
const JIE = ['소한','입춘','경칩','청명','입하','망종','소서','입추','백로','한로','입동','대설'];

/* ---------- 4주 ---------- */
const dayIdxOf = (y, m, d) => mod(Math.floor(Date.UTC(y, m - 1, d) / 864e5) + 2440588 + 49, 60);
const P = i => ({ i, s: i % 10, b: i % 12, k: ST[i % 10] + BR[i % 12], h: STH[i % 10] + BRH[i % 12] });

function pillars(o) {
  // o: {y,m,d,h,mi,timeKnown,gender:'M'|'F',lon}
  const tk = o.timeKnown !== false && o.h != null;
  const h = tk ? o.h : 12, mi = tk ? (o.mi || 0) : 0;
  const off = kstOffset(o.y, o.m, o.d);
  const utc = Date.UTC(o.y, o.m - 1, o.d, h, mi) - off * 36e5;
  const jd = jdOfUTC(utc);
  const lon = sunLon(jd);
  // 년주: 입춘 기준
  let yy = o.y;
  const ipchun = findLon(315, jdOfUTC(Date.UTC(o.y, 1, 4, 0)));
  if (jd < ipchun) yy--;
  const year = P(mod(yy - 4, 60));
  // 월주: 절기
  const mIdx = Math.floor(mod(lon - 315, 360) / 30); // 0=인월
  const mStem = mod((year.s % 5) * 2 + 2 + mIdx, 10), mBr = mod(2 + mIdx, 12);
  const month = P(sixty(mStem, mBr));
  // 지방시 (경도 보정) → 일주·시주
  const lng = o.lon || CITY.서울;
  const lmt = new Date(utc + lng / 15 * 36e5);
  let ly = lmt.getUTCFullYear(), lm = lmt.getUTCMonth() + 1, ld = lmt.getUTCDate();
  const lh = lmt.getUTCHours(), lmin = lmt.getUTCMinutes();
  let dIdx = dayIdxOf(ly, lm, ld);
  if (tk && lh >= 23) dIdx = mod(dIdx + 1, 60);
  const day = P(dIdx);
  let hour = null;
  if (tk) {
    const hb = Math.floor(((lh * 60 + lmin) + 60) / 120) % 12;
    hour = P(sixty(mod((day.s % 5) * 2 + hb, 10), hb));
  }
  // 대운
  let daeun = null;
  if (o.gender) {
    const fwd = (year.s % 2 === 0) === (o.gender === 'M');
    const cur = lon, base = mod(cur - 15, 30);
    const tgt = fwd ? mod(cur + (30 - base), 360) : mod(cur - base, 360);
    const tjd = findLon(tgt, jd + (fwd ? 1 : -1) * (fwd ? 30 - base : base) / 0.9856);
    const days = Math.abs(tjd - jd);
    const start = Math.max(1, Math.round(days / 3));
    const list = [];
    for (let k = 1; k <= 9; k++) list.push({ age: start + (k - 1) * 10, p: P(mod(month.i + (fwd ? k : -k), 60)) });
    daeun = { fwd, start, list };
  }
  const jieIdx = Math.floor(mod(lon - 285, 360) / 30);
  return { year, month, day, hour, timeKnown: tk, lon, jie: JIE[jieIdx], daeun, lmt: { h: lh, mi: lmin } };
}
function sixty(s, b) { for (let i = 0; i < 60; i++) if (i % 10 === s && i % 12 === b) return i; return 0; }

/* ---------- 십신·관계 ---------- */
const TG = [['비견','겁재'],['식신','상관'],['편재','정재'],['편관','정관'],['편인','정인']];
const tenGod = (me, o) => TG[mod(stEl(o) - stEl(me), 5)][(me % 2) === (o % 2) ? 0 : 1];
const tenGodBr = (me, b) => tenGod(me, BR_MAIN[b]);
const TG_GROUP = { 비견:'비겁', 겁재:'비겁', 식신:'식상', 상관:'식상', 편재:'재성', 정재:'재성', 편관:'관성', 정관:'관성', 편인:'인성', 정인:'인성' };
const HAP6 = [[0,1],[2,11],[3,10],[4,9],[5,8],[6,7]];
const SAM = [[8,0,4],[11,3,7],[2,6,10],[5,9,1]];
function brRel(a, b) {
  if (a === b) return '같음';
  if (HAP6.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) return '육합';
  if (mod(a - b, 12) === 6) return '충';
  if (SAM.some(gp => gp.includes(a) && gp.includes(b))) return '삼합';
  return '';
}
const stHap = (a, b) => mod(a - b, 10) === 5;

function analyze(p) {
  const chars = [p.year, p.month, p.day, p.hour].filter(Boolean);
  const cnt = [0,0,0,0,0];
  chars.forEach(c => { cnt[stEl(c.s)]++; cnt[BR_EL[c.b]]++; });
  const me = p.day.s, meE = stEl(me);
  const W = [[p.year,1,1],[p.month,1,3],[p.day,0,1.5],[p.hour,1,1]];
  let sup = 0, tot = 0;
  W.forEach(([c, ws, wb]) => {
    if (!c) return;
    const add = (e, w) => { tot += w; if (e === meE || e === mod(meE - 1, 5)) sup += w; };
    if (ws) add(stEl(c.s), 1);
    add(BR_EL[c.b], wb);
  });
  const ratio = sup / tot, strong = ratio >= 0.5;
  const cand = strong ? [mod(meE + 1, 5), mod(meE + 2, 5), mod(meE + 3, 5)] : [mod(meE - 1, 5), meE];
  const lucky = cand.sort((a, b) => cnt[a] - cnt[b])[0];
  const gods = {};
  chars.forEach(c => {
    if (c !== p.day) { const t = TG_GROUP[tenGod(me, c.s)]; gods[t] = (gods[t] || 0) + 1; }
    const t2 = TG_GROUP[tenGodBr(me, c.b)]; gods[t2] = (gods[t2] || 0) + 1;
  });
  const most = cnt.indexOf(Math.max(...cnt)), least = cnt.indexOf(Math.min(...cnt));
  return { cnt, strong, ratio, lucky, gods, most, least };
}

/* ---------- 텍스트 ---------- */
const DAYMASTER = [
  ['곧게 뻗은 큰 나무','한번 정하면 끝까지 밀고 나가는 사람이에요. 원칙이 분명하고 남을 이끄는 힘이 있지만, 굽히는 데는 서툴러요.'],
  ['바람에 흔들리는 꽃과 덩굴','유연하고 사교적이에요. 환경에 맞춰 길을 찾아내는 생존력이 있고, 겉보기보다 훨씬 끈질겨요.'],
  ['한낮의 태양','밝고 솔직해서 숨기는 게 서툴러요. 있는 자리를 환하게 만들고, 열정이 크지만 쉽게 식기도 해요.'],
  ['밤을 밝히는 촛불','섬세하고 따뜻해요. 가까운 사람을 오래 챙기는 타입이고, 속으로 생각이 아주 많아요.'],
  ['높고 묵직한 산','듬직하고 잘 흔들리지 않아요. 사람들이 기대러 오는 존재지만, 변화 앞에서는 느린 편이에요.'],
  ['잘 일군 들판','포용력이 크고 실속이 있어요. 뭐든 받아서 키워 내는 재주가 있고, 걱정도 조금 많은 편이에요.'],
  ['다듬지 않은 원석','결단이 빠르고 의리를 중시해요. 정의감이 강하고, 말이 직설적이라 오해를 사기도 해요.'],
  ['세공한 보석','감각이 예민하고 완성도에 욕심이 있어요. 자존심이 세고, 아름다운 것에 끌려요.'],
  ['넓고 깊은 강','생각의 그릇이 크고 멀리 내다봐요. 자유를 좋아하고 지혜롭지만 속을 잘 안 보여 줘요.'],
  ['스며드는 이슬비','조용하고 직관이 뛰어나요. 사람 마음을 잘 읽고, 상상력이 풍부해요.']
];
const ELDESC = {
  목:'성장·기획·배움', 화:'표현·열정·인기', 토:'신뢰·중재·안정', 금:'결단·원칙·정리', 수:'지혜·유연함·휴식'
};
const LUCK = {
  목:{color:'연두·초록', num:'3, 8', dir:'동쪽', item:'화분'},
  화:{color:'코랄·분홍', num:'2, 7', dir:'남쪽', item:'향초'},
  토:{color:'베이지·노랑', num:'5, 10', dir:'가운데', item:'도자기 머그'},
  금:{color:'흰색·은색', num:'4, 9', dir:'서쪽', item:'은반지'},
  수:{color:'남색·하늘색', num:'1, 6', dir:'북쪽', item:'유리병'}
};
const DAYTXT = {
  비견:{k:'함께하는 날', t:'나와 같은 기운이 들어와요. 친구나 동료와 힘을 합치면 일이 쉬워지지만, 고집끼리 부딪히기도 쉬워요.', a:'혼자 다 하려 하지 말고 나눠요. 돈 거래는 하루 미루기.'},
  겁재:{k:'경쟁의 날', t:'승부욕이 올라오는 날이에요. 기회를 잡는 힘은 좋지만 지출과 다툼이 생기기 쉬워요.', a:'충동구매와 내기는 쉬어 가요. 양보 한 번이 이득이에요.'},
  식신:{k:'즐거운 날', t:'여유와 표현력이 살아나는 날이에요. 맛있는 것, 만드는 것, 좋아하는 일에 운이 붙어요.', a:'하고 싶던 걸 오늘 시작해 봐요. 작은 즐거움을 챙기기.'},
  상관:{k:'번뜩이는 날', t:'아이디어와 말솜씨가 터지는 날이에요. 다만 말이 앞서면 윗사람과 부딪힐 수 있어요.', a:'좋은 생각은 메모로, 날 선 말은 한 번 삼키기.'},
  편재:{k:'기회의 날', t:'예상 밖의 기회와 돈의 흐름이 보이는 날이에요. 활동 범위를 넓히면 운이 따라와요.', a:'새 사람을 만나 봐요. 단, 큰 베팅은 금물.'},
  정재:{k:'차곡차곡의 날', t:'성실한 만큼 쌓이는 날이에요. 정리, 저축, 계획에 운이 실려요.', a:'미뤄 둔 정산과 정리를 해 봐요. 작은 돈이 남아요.'},
  편관:{k:'버티는 날', t:'압박과 책임이 몰려올 수 있는 날이에요. 그래도 버텨 낸 만큼 인정받아요.', a:'무리한 약속은 피하고, 컨디션부터 챙기기.'},
  정관:{k:'인정받는 날', t:'규칙과 약속을 지키는 모습이 빛나는 날이에요. 평가, 면접, 공식적인 일에 좋아요.', a:'단정하게, 약속 시간은 5분 일찍.'},
  편인:{k:'직감의 날', t:'혼자 생각하고 파고들기 좋은 날이에요. 직감이 날카롭지만 기분이 오락가락할 수 있어요.', a:'공부·연구·취미에 몰입해 봐요. 결정은 하루 묵히기.'},
  정인:{k:'도움받는 날', t:'누군가의 도움과 좋은 소식이 들어오는 날이에요. 배우는 것도 쏙쏙 들어와요.', a:'받은 만큼 고맙다고 말하기. 그게 다음 복을 불러요.'}
};
const SC = { 비견:4, 겁재:-6, 식신:12, 상관:-3, 편재:7, 정재:11, 편관:-8, 정관:10, 편인:-1, 정인:10 };
const REL_SC = { 육합:10, 삼합:6, 충:-11, 같음:2, '':0 };
const REL_TXT = { 육합:'내 일지와 합이 들어 인연과 협력이 잘 풀려요.', 삼합:'기운이 한 방향으로 모여 일이 매끄럽게 이어져요.', 충:'내 일지와 부딪혀 이동, 변화, 예상 밖 일정이 생기기 쉬워요.', 같음:'익숙한 기운이라 평소 페이스를 지키면 돼요.', '':'' };

function hash(str) { let h = 2166136261; for (const c of str) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, Math.round(v)));

function dayFortune(prof, P0, an, date) {
  const td = P(dayIdxOf(date.y, date.m, date.d));
  const me = P0.day.s, tg = tenGod(me, td.s), grp = TG_GROUP[tg];
  const rel = brRel(P0.day.b, td.b);
  const lk = stEl(td.s) === an.lucky || BR_EL[td.b] === an.lucky ? 7 : 0;
  const base = 64 + SC[tg] + REL_SC[rel] + lk;
  const seed = `${prof.id}${date.y}${date.m}${date.d}`;
  const j = k => (hash(seed + k) - 0.5) * 10;
  const male = prof.gender === 'M';
  const love = base + j('l') + ((male ? grp === '재성' : grp === '관성') ? 8 : 0) + (rel === '육합' ? 6 : 0) - (tg === '겁재' ? 4 : 0);
  const money = base + j('m') + (grp === '재성' ? 8 : 0) + (tg === '식신' ? 4 : 0) - (tg === '겁재' ? 8 : 0);
  const work = base + j('w') + (grp === '관성' ? 6 : 0) + (grp === '인성' ? 5 : 0) - (tg === '상관' ? 4 : 0);
  const people = base + j('p') + (grp === '비겁' ? 5 : 0) + (rel === '삼합' || rel === '육합' ? 5 : 0) - (rel === '충' ? 5 : 0);
  const total = clamp(base + j('t'), 32, 97);
  const L = LUCK[EL[an.lucky]];
  const items = ['손수건','노란 펜','따뜻한 차','이어폰','작은 메모장','동전 지갑','민트 사탕','책갈피'];
  return {
    date, pillar: td, tg, rel, total,
    scores: { 애정: clamp(love, 25, 98), 재물: clamp(money, 25, 98), '일·공부': clamp(work, 25, 98), 관계: clamp(people, 25, 98) },
    key: DAYTXT[tg].k, text: DAYTXT[tg].t + (REL_TXT[rel] ? ' ' + REL_TXT[rel] : ''), advice: DAYTXT[tg].a,
    lucky: { color: L.color, num: L.num, dir: L.dir, item: items[Math.floor(hash(seed + 'i') * items.length)], el: EL[an.lucky] }
  };
}

const YEARTXT = {
  비겁:'사람과 경쟁이 함께 늘어나는 해. 독립, 창업, 새 팀처럼 내 힘으로 서는 일이 많아져요. 돈은 들어온 만큼 나가기 쉬우니 관리가 핵심.',
  식상:'표현하고 만드는 해. 재능이 드러나고 일이 늘어나요. 새 프로젝트, 콘텐츠, 이직 준비에 좋은 흐름.',
  재성:'결과와 돈이 움직이는 해. 노력의 열매를 거두기 좋고, 연애·결혼 이야기도 따라오기 쉬워요.',
  관성:'책임과 자리의 해. 승진, 시험, 계약처럼 공식적인 일이 생겨요. 압박이 크지만 그만큼 인정받아요.',
  인성:'배우고 채우는 해. 공부, 자격증, 이사, 문서 운이 좋아요. 서두르기보다 실력을 쌓는 시기.'
};
function yearFortune(prof, P0, an, Y) {
  const yp = P(mod(Y - 4, 60));
  const me = P0.day.s, tg = tenGod(me, yp.s), grp = TG_GROUP[tg];
  const r1 = brRel(P0.day.b, yp.b), r2 = brRel(P0.year.b, yp.b);
  const total = clamp(64 + SC[tg] + REL_SC[r1] * 0.8 + (r2 === '충' ? -5 : r2 ? 3 : 0) + (stEl(yp.s) === an.lucky ? 7 : 0), 35, 95);
  const months = [];
  for (let k = 0; k < 12; k++) {
    const ms = mod((yp.s % 5) * 2 + 2 + k, 10), mb = mod(2 + k, 12);
    const mp = P(sixty(ms, mb)), mtg = tenGod(me, mp.s);
    const sc = clamp(62 + SC[mtg] + REL_SC[brRel(P0.day.b, mb)] + (stEl(ms) === an.lucky ? 6 : 0) + (hash(prof.id + Y + 'm' + k) - 0.5) * 6, 30, 96);
    months.push({ label: `${mod(k + 1, 12) + 1}월`, p: mp, tg: mtg, key: DAYTXT[mtg].k, sc });
  }
  const best = months.reduce((a, b) => b.sc > a.sc ? b : a), worst = months.reduce((a, b) => b.sc < a.sc ? b : a);
  const relLine = r1 === '충' ? '올해 기운이 내 일지와 부딪혀요. 이사, 이직, 관계의 큰 변화가 생기기 쉬운 해예요. 변화를 피하기보다 준비해 두면 기회가 돼요.' :
    r1 === '육합' ? '올해 기운이 내 일지와 합을 이뤄요. 좋은 인연과 협력자가 나타나기 쉬운 해예요.' :
    r1 === '삼합' ? '올해 기운이 내 편으로 모여요. 하던 일에 탄력이 붙어요.' : '큰 충돌 없이 내 페이스대로 갈 수 있는 해예요.';
  return { Y, yp, ani: ANI[yp.b], tg, total, text: YEARTXT[grp], relLine, months, best, worst };
}

const CHEM = {
  비겁:['친구 같은 연인','취향과 속도가 비슷해 편안해요. 다만 둘 다 양보를 안 하면 기싸움이 돼요.'],
  식상:['챙겨 주는 관계','내가 상대를 돌보고 표현하게 되는 사이예요. 상대 덕에 내 매력이 살아나요.'],
  재성:['끌림이 강한 관계','상대가 내 눈에 계속 들어와요. 현실적인 미래까지 함께 그리기 좋은 조합.'],
  관성:['긴장감 있는 관계','상대 앞에서 나도 모르게 잘하고 싶어져요. 설렘이 크지만 눈치를 보기도 해요.'],
  인성:['기대고 싶은 관계','상대가 나를 받쳐 주고 안정감을 줘요. 고마움을 자주 표현하면 오래가요.']
};
function compat(Pa, Aa, Pb, Ab) {
  let sc = 60; const notes = [];
  if (stHap(Pa.day.s, Pb.day.s)) { sc += 15; notes.push(['천간합', `두 사람의 일간(${ST[Pa.day.s]}·${ST[Pb.day.s]})이 합을 이뤄요. 처음부터 자석처럼 끌리는 인연.`]); }
  const r = brRel(Pa.day.b, Pb.day.b);
  if (r === '육합') { sc += 12; notes.push(['일지 육합', '생활 리듬과 속마음이 잘 맞아요. 같이 살면 더 좋아지는 타입.']); }
  if (r === '삼합') { sc += 8; notes.push(['일지 삼합', '같은 방향을 바라보는 사이. 함께 목표를 세우면 힘이 나요.']); }
  if (r === '충') { sc -= 12; notes.push(['일지 충', '생활 방식이 달라 부딪히기 쉬워요. 대신 서로를 크게 바꿔 놓는 관계.']); }
  const ry = brRel(Pa.year.b, Pb.year.b);
  if (ry === '육합' || ry === '삼합') { sc += 6; notes.push(['띠 궁합', `${ANI[Pa.year.b]}띠와 ${ANI[Pb.year.b]}띠는 서로 잘 맞는 띠예요.`]); }
  if (ry === '충') { sc -= 5; notes.push(['띠 궁합', `${ANI[Pa.year.b]}띠와 ${ANI[Pb.year.b]}띠는 서로 반대편 띠라 자존심 싸움을 조심해요.`]); }
  if (Ab.most === Aa.least) { sc += 8; notes.push(['오행 보완', `내게 부족한 ${EL[Aa.least]} 기운을 상대가 많이 가지고 있어요. 함께 있으면 채워지는 느낌.`]); }
  if (Aa.most === Ab.least) { sc += 8; notes.push(['오행 보완', `상대에게 부족한 ${EL[Ab.least]} 기운을 내가 채워 줘요.`]); }
  const tg = TG_GROUP[tenGod(Pa.day.s, Pb.day.s)];
  sc = clamp(sc + (hash(`${Pa.day.i}-${Pb.day.i}-${Pa.year.i}`) - 0.5) * 6, 38, 99);
  const tip = sc >= 85 ? '이미 잘 맞는 사이예요. 익숙해질수록 고마움을 말로 표현하기.' : sc >= 70 ? '좋은 흐름이에요. 다른 점은 고쳐야 할 점이 아니라 서로의 쓸모라고 생각해 봐요.' : sc >= 55 ? '맞춰 가는 재미가 있는 사이. 서운한 건 그날 바로, 짧게 말하기.' : '다름이 큰 조합이에요. 기대를 낮추고 대화의 규칙을 먼저 정해 두면 오히려 단단해져요.';
  return { score: sc, chem: CHEM[tg], notes, tip };
}

g.Saju = { ST, STH, BR, BRH, ANI, EL, ELH, BR_EL, CITY, ELDESC, LUCK, DAYMASTER, P, dayIdxOf, pillars, analyze, tenGod, tenGodBr, brRel, dayFortune, yearFortune, compat, stEl, hash, findLon, sunLon, jdOfUTC };
})(typeof window !== 'undefined' ? window : globalThis);
