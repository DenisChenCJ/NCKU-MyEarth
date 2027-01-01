// 首頁：看整個地球、換一個國家、自己調
import { mount, load, fail, stick } from './page.js';
import { makeGlobe } from './globe.js';
import { ICON, FIXED, WORLD, TAIWAN } from './icons.js';
import { ANIMAL, THING } from './extras.js';

const TILES = {
  E: [[6, '淨水', 'M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12Z'],
    [7, '能源', 'M13 2 5 14h6l-1 8 8-12h-6l1-8Z'],
    [12, '消費', 'M3 5h3l2.5 10h9L20 8H7M10 19.5h.01M17 19.5h.01'],
    [13, '氣候', 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8'],
    [14, '海洋', 'M3 12c4-6 10-6 14 0-4 6-10 6-14 0ZM17 12l4-4v8l-4-4ZM7.5 11h.01'],
    [15, '陸地', 'M12 3 6 11h3l-4 6h14l-4-6h3L12 3ZM12 17v4']],
  S: [[1, '貧窮', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v10M15 9.2c-1-1.4-6-1.4-6 .9s6 1.4 6 3.8-5 2.4-6 .9'],
    [2, '飢餓', 'M3 12h18a9 9 0 0 1-18 0ZM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4'],
    [3, '健康', 'M12 20C5 15 3 11.5 3 8.5a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 6.5-9 11.5Z'],
    [4, '教育', 'M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v13'],
    [5, '性別', 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 14v7M9 18h6'],
    [10, '不平等', 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5L5 7ZM19 7l-2.5 6h5L19 7Z'],
    [11, '城市', 'M4 21V9h7v12M11 21V4h9v17M3 21h18M14 8h3M14 12h3M14 16h3M7 13h1M7 17h1']],
  G: [[8, '就業', 'M3 8h18v12H3ZM9 8V5h6v3M3 13h18'],
    [9, '創新', 'M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8ZM10 21h4'],
    [16, '和平', 'M3 9l9-6 9 6ZM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18'],
    [17, '夥伴', 'M9 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM15 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z']],
};
const TILE_INK = { E: '#1F7656', S: '#C2326F', G: '#2B589F' };
const LOOKS = {
  1: ['#1F7656', 'M9 13.5V5M5.5 8.5L9 5L12.5 8.5', '比 2015 年好'],
  '-1': ['#C24A1C', 'M9 4.5V13M5.5 9.5L9 13L12.5 9.5', '比 2015 年差'],
  0: ['#5B6B7A', 'M5.5 7H12.5M5.5 11H12.5', '和 2015 年差不多'],
  null: ['#7C8D9B', 'M6.6 7a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.2.9-1.2 1.7M9 13.4h.01', '沒有資料可以比'],
};
const AREAS = { 全部: null, 亞洲: 'TWN JPN KOR CHN IND IDN THA TUR', 歐洲: 'GBR FRA DEU ITA ESP NLD GRC', 非洲: 'EGY ZAF KEN', 北美洲: 'USA CAN MEX', 南美洲: 'BRA PER', 大洋洲: 'AUS' };
// 光暈是地球的臉色：1、1.5、2 度各換一次
const FACES = [['平穩', '#D6F2C8', '#A6E08A', '#1F7656'], ['微燒', '#FFF1B8', '#FFE27A', '#7A5B00'], ['發燒', '#FFD0A3', '#FFB078', '#B4470F'], ['高燒', '#FFB9A6', '#F08C70', '#BF3418']];
const YES = 'M5 9.5L8 12.5L13 6', NO = 'M6 6L12 12M12 6L6 12';
const PLAY = 'M8 4 L24 14 L8 24Z', PAUSE = 'M7 5V23M21 5V23';
const FIRST = 1950, LAST = 2050;

const one = (v) => v.toFixed(1), plus = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + '°C', com = (v) => Math.round(v).toLocaleString('en-US');
const newest = (d) => { const y = Math.max(...Object.keys(d).map(Number)); return [y, d[y]]; };

// 地球正上方的地標叫什麼
const MARK = { JPN: '富士山', KOR: '景福宮', CHN: '紫禁城', IND: '泰姬瑪哈陵', IDN: '婆羅浮屠', THA: '鄭王廟', TUR: '聖索菲亞', GBR: '巨石陣', FRA: '巴黎鐵塔', DEU: '布蘭登堡門', ITA: '競技場', ESP: '聖家堂',
  NLD: '風車', GRC: '帕德嫩神廟', USA: '自由女神', CAN: '西恩塔', MEX: '羽蛇神金字塔', BRA: '基督像', PER: '馬丘比丘', EGY: '金字塔', ZAF: '桌山', KEN: '金合歡樹', AUS: '雪梨歌劇院' };

// 外圈的 100 個人，位置固定
const COATS = ['#FFF3CF', '#D9EEF9', '#FFD3E2', '#E5DFF6', '#FFFFFF', '#CDEFD8'], SKINS = ['#FFE0C2', '#F2C49B', '#C98F63', '#9A6A48'], HAIRS = ['#2B2B33', '#6B4226', '#17344C', '#A8672F'];
const CROWD = [];
for (let row = 2; row >= 0; row--) {
  for (let k = 0; k < 10; k++) {
    for (const s of row === 0 ? [-1.5, -0.5, 0.5, 1.5] : row === 1 ? [-1, 0, 1] : k % 2 ? [-1.5, -0.5, 0.5] : [-0.5, 0.5, 1.5]) {
      const i = CROWD.length, deg = 18 + 36 * k + s * 4.7, r = 259 + row * 18, a = deg * Math.PI / 180;
      CROWD.push({ x: ((430 + r * Math.sin(a)) / 8.6).toFixed(2) + '%', y: ((392 - r * Math.cos(a)) / 7.6).toFixed(2) + '%', t: 'translate(-50%, -100%) rotate(' + deg.toFixed(1) + 'deg)',
        coat: COATS[(i * 7 + k) % 6], skin: SKINS[(i * 3 + k) % 4], hair: HAIRS[(i * 5 + (i >> 1)) % 4] });
    }
  }
}
const around = (deg, art, scale) => '<g transform="translate(430 392) rotate(' + deg + ') translate(0 -262)' + (scale ? ' translate(-40 -61) scale(0.8)' : '') + '">' + art + '</g>';
// 國家的三個圖放在最上面（324、0、36 度），才不會倒過來看不清楚；樹和工廠移到兩邊
const BASE = Object.entries(FIXED).map(([deg, art]) => around({ 324: 252, 36: 108 }[deg] || deg, art)).join('');

function start(D) {
  const sumTo = {}; let total = 0;
  for (let y = D.start; y <= LAST; y++) { total += D.people[y]; sumTo[y] = total; }
  // 升溫：過去用實際量到的五年平均，以後用 IPCC 的公式推算
  const heatAt = (tons, y, k = D.best) => D.base + k * tons * sumTo[y] / 1000;
  const levelOf = (t) => (t < 1 ? 0 : t < 1.5 ? 1 : t < 2 ? 2 : 3);
  const world = D.places.WLD;
  const nearest = (rows, key, v) => rows.reduce((a, r, i) => (Math.abs(r[key] - v) < Math.abs(rows[a][key] - v) ? i : a), 0);
  const settle = (en, cl) => { const t = heatAt(en.kwh * cl.ci / 1e6, LAST); return en.poor < 1 && en.hun < 5 && en.le >= D.life && t < 1.5; };
  // 做得到的組合裡，挑用能源最多的那一個
  const best = D.use.flatMap((e, i) => D.clean.map((c, j) => [i, j, settle(e, c)])).filter((q) => q[2]).sort((a, b) => b[0] - a[0] || b[1] - a[1])[0];
  const names = Object.fromEntries(Object.entries(D.places).filter(([c]) => c !== 'WLD').map(([c, p]) => [c, p.n]));

  // 某一年的數字；貧窮調查不是每年都有，往前找五年
  function at(d, y, back = 0) { for (let k = y; k >= y - back; k--) if (d[k] !== undefined) return [k, d[k]]; return null; }
  const span = (d, color) => {
    const ys = Object.keys(d).map(Number), a = Math.min(...ys), b = Math.max(...ys), full = ys.length > (b - a) * 0.6;
    return { l: (a - FIRST) + '%', w: Math.max(1, b - a) + '%', bg: full ? color : 'repeating-linear-gradient(90deg, ' + color + ' 0 14px, #FFD34D 14px 20px)', t: a - FIRST >= 28 ? a + ' 年以前沒有資料' : '' };
  };
  const perK = (v) => (v * 10 < 0.5 ? '不到 1' : com(v * 10));

  // 記得現在看到哪裡。去別頁再回來，國家、模式和年份都還在
  const forget = () => { try { sessionStorage.removeItem('home'); } catch { /* 瀏覽器不給存也沒關係 */ } };
  const remember = ({ c, last, tune, en, cl, year }) => {
    try { sessionStorage.setItem('home', JSON.stringify({ c, last, tune, en, cl, year })); } catch { /* 同上 */ }
    const to = (c === 'WLD' ? '' : '?c=' + c) + (tune ? '#tune' : '');
    if (to !== location.search + location.hash) history.replaceState(null, '', to || location.pathname);
  };
  // 播放或開始調的時候，讓整顆地球留在畫面裡
  const showEarth = () => requestAnimationFrame(() => {
    const g = document.getElementById('earth').getBoundingClientRect(), top = document.getElementById('hd').offsetHeight, bar = document.getElementById('time') || document.getElementById('knobs');
    const low = innerHeight - (bar && innerWidth <= 1080 || bar && bar.id === 'time' ? bar.offsetHeight : 0), pad = g.height * 0.035;
    if (g.top + pad < top - 4 || g.bottom - pad > low + 4) scrollTo({ top: scrollY + g.top + pad - top - 4, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });

  let timer = 0, tipTimer = 0;
  const stop = () => { clearInterval(timer); timer = 0; };

  function view(s, set) {
    const isT = s.tune, c = s.c, P = D.places[c], isW = c === 'WLD', shown = D.places[s.last].n;
    const go = (code) => { stop(); set({ c: code, last: code === 'WLD' ? s.last : code, tune: false, pick: false, tip: '' }); };
    const tons = newest(P.co2)[1], y = s.year, past = y < D.start;

    // ---- 自己調
    const e = D.use[s.en], k = D.clean[s.cl], pc = e.kwh * k.ci / 1e6, mixT = heatAt(pc, LAST), lo = one(heatAt(pc, LAST, D.low)), hi = one(heatAt(pc, LAST, D.high));
    const okP = e.poor < 1, okF = e.hun < 5, okL = e.le >= D.life, good = okP && okF && okL, cool = mixT < 1.5;
    const tint = (v) => (v ? '#1F7656' : '#C24A1C'), tick = (v) => (v ? YES : NO);

    // ---- 這一刻的地球
    const warm = isT ? mixT : past ? D.heat[y] : heatAt(tons, y), level = levelOf(warm), face = FACES[level];
    const poor = y > D.year ? newest(P.poor) : at(P.poor, y, y >= D.start ? 12 : 5);
    const sad = isT ? (okP ? 0 : Math.round(e.poor)) : poor ? (poor[1] < 1 ? 0 : Math.round(poor[1])) : 0;
    const fine = P.hun !== null && P.hun < 5 && newest(P.life)[1] >= D.life;
    const low = (i) => Math.floor((i + 1) * sad / 100) > Math.floor(i * sad / 100);

    // ---- 左邊的人
    const L = newest(P.life), Q = newest(P.poor), C = newest(P.co2), latest = y >= D.start;
    const wl = newest(world.life)[1], wq = newest(world.poor)[1], wc = newest(world.co2)[1];
    const gap = Math.round(L[1] - wl), times = C[1] / wc, since = C[1] / world.co2[2015] - 1;
    const life = at(P.life, y), co2 = at(P.co2, y);
    const who = latest ? {
      when: '最新資料，' + Math.min(L[0], Q[0], C[0]) + ' 到 ' + Math.max(L[0], Q[0], C[0]) + ' 年',
      life: '平均活到 ' + one(L[1]) + ' 歲', life2: isW ? '2015 年是 ' + one(P.life[2015]) + ' 歲' : gap > 0 ? '比世界平均多 ' + gap + ' 歲' : gap < 0 ? '比世界平均少 ' + -gap + ' 歲' : '和世界平均差不多',
      poor: ('每千人約 ' + perK(Q[1]) + ' 人赤貧').replace('約 不到', '不到'), poor2: isW ? '2015 年約 ' + perK(P.poor[2015]) + ' 人' : '全世界每千人約 ' + perK(wq) + ' 人',
      co2: '每人一年排碳 ' + one(C[1]) + ' 噸', co22: isW ? (Math.abs(since) < 0.03 ? '和 2015 年差不多' : '比 2015 年' + (since > 0 ? '多' : '少') + ' ' + Math.abs(since * 100).toFixed(0) + '%') : times >= 1.1 ? '是世界平均的 ' + one(times) + ' 倍' : times <= 0.9 ? '是世界平均的 ' + Math.round(times * 100) + '%' : '和世界平均差不多',
    } : {
      when: y + ' 年的樣子',
      life: life ? '平均活到 ' + one(life[1]) + ' 歲' : '平均壽命沒有資料', life2: '現在是 ' + one(L[1]) + ' 歲',
      poor: poor ? ('每千人約 ' + perK(poor[1]) + ' 人赤貧').replace('約 不到', '不到') : '赤貧的人沒有資料', poor2: poor && poor[0] !== y ? '這是 ' + poor[0] + ' 年的調查' : ('現在約 ' + perK(Q[1]) + ' 人').replace('約 不到', '不到'),
      co2: co2 ? '每人一年排碳 ' + one(co2[1]) + ' 噸' : '排碳沒有資料', co22: '現在是 ' + one(C[1]) + ' 噸',
    };
    who.art = isW ? '' : '地球上方的三個圖：' + (c === 'TWN' ? '黑熊、台北 101、天燈' : [ANIMAL[c][0], MARK[c], THING[c][0]].join('、'));
    who.place = isW ? '地球' : P.n; who.more = isW ? '挑一個國家' : '換一個國家';

    // ---- 右邊的升溫
    const width = (t) => Math.max(2, Math.min(100, t / 3 * 100)).toFixed(0) + '%';
    const same = heatAt(newest(world.co2)[1], y < D.start ? LAST : y);
    const row = (k, t, c) => ({ k, v: plus(t), w: width(t), c }), now = row('現在（近五年平均）', D.base, '#FFD34D');
    const range = (a, b) => '科學家估計，大約' + (a === b ? '是 ' + a : '落在 ' + a + ' 到 ' + b) + '°C';
    const when = y > D.year ? '，' + y + ' 年地球會升溫' : '，' + y + ' 年地球升溫';
    const heat = isT ? { head: '照你配的做，' + LAST + ' 年地球會升溫', t: plus(mixT), range: range(lo, hi), rows: [now, row(LAST + ' 年，照現在這樣下去', heatAt(wc, LAST), '#FFB078'), row(LAST + ' 年，照你配的做', mixT, face[2])] }
      : past ? { head: y + ' 年，地球已經升溫', t: plus(warm), range: '這是 ' + (y - 4) + ' 到 ' + y + ' 年的平均，和 1861–1890 年比', rows: [row(y + ' 年', warm, face[2]), now] }
        : { head: (isW ? '照現在這樣下去' : '如果全世界都像' + P.n) + when, t: plus(warm), range: range(one(heatAt(tons, y, D.low)), one(heatAt(tons, y, D.high))),
          rows: [now, row(y + ' 年，照現在這樣下去', same, isW ? face[2] : '#FFB078'), ...(isW ? [] : [row(y + ' 年，全世界都像' + P.n, warm, face[2])])] };
    heat.ink = face[3];
    const they = sad + ' 個人沒有笑，他們' + (past ? '那時候' : '') + '還在赤貧。';
    const say = !poor ? '那時候沒有貧窮資料，看不出有多少人過得辛苦。'
      : sad ? '地球旁邊的 100 個人裡，有 ' + they + (isW || past ? '' : warm < 1.5 ? '地球倒是守住了。' : '')
        : past ? '那時候每 100 人，赤貧的不到 1 人。' : !fine ? '赤貧的人很少，但還有人吃不飽，或平均壽命比世界短。' : warm < 1.5 ? '100 個人過得不錯，地球也撐得住。' : '100 個人過得不錯，但地球撐不住。';

    // ---- 17 項
    const tile = (p) => TILES[p].map(([n, t, d]) => { const g = P.goals[n], q = LOOKS[g.s]; return { n, t, d, b: q[0], a: q[1], bg: g.s === null ? '#EEF1F4' : '#FFFFFF', say: n + ' ' + t + '，' + q[2], pick: () => set({ goal: n }) }; });
    const m = { any: s.open ? 'on' : '' };
    for (const p of ['E', 'S', 'G']) {
      const on = s.open === p, count = (v) => TILES[p].filter(([n]) => P.goals[n].s === v).length;
      Object.assign(m, { [p]: on ? 'on' : '', [p + 'o']: String(on), [p + 'l']: on ? '#17344C' : 'transparent', [p + 't']: () => set({ open: on ? '' : p }), [p + 'u']: count(1), [p + 'd']: count(-1) });
    }
    const gp = ['E', 'S', 'G'].find((p) => TILES[p].some(([n]) => n === s.goal)) || 'E', gt = TILES[gp].find(([n]) => n === s.goal) || TILES.E[0], g = P.goals[gt[0]], gl = LOOKS[g.s];

    const mode = (on, pick) => ({ on: String(on), bg: on ? '#FFD34D' : '#FFFFFF', pick });
    const tab = (on, pick) => ({ on: String(on), bg: on ? '#17344C' : '#FFFFFF', fg: on ? '#FFFFFF' : '#17344C', pick });
    const knob = (rows, i, key, t) => { const r = rows[i]; return { i, n: r.n, icon: ICON[r.c], t, set: (ev) => set({ [key]: Number(ev.target.value) }) }; };
    const list = Object.keys(names).filter((code) => (!s.q || names[code].includes(s.q.trim())) && (s.q || s.area === '全部' || AREAS[s.area].includes(code)));
    return {
      m, sdgE: tile('E'), sdgS: tile('S'), sdgG: tile('G'), isT, notT: !isT, who, heat, say,
      energy: 'energy.html' + (isW ? '' : '?c=' + c),
      formula: 'sources.html' + (isW ? '' : '?c=' + c) + '#warm',
      people: CROWD.map((p, i) => ({ ...p, c: low(i) ? '#C6D0D8' : p.coat, m: low(i) ? 'M14.5 27 q5.5 -6 11 0' : 'M14.5 23 q5.5 6 11 0', b: low(i) ? 'M11.5 15.2 l5 -2.2 M28.5 15.2 l-5 -2.2' : '', d: low(i) ? 'M13 21.5 q-2.8 4 0 5 q2.8 -1 0 -5Z' : '' })),
      w: tab(isW, () => set({ c: 'WLD' })), c: { ...tab(!isW, () => set({ c: s.last })), n: shown, say: '看' + shown, now: isW ? '地球' : P.n },
      fresh: () => { stop(); forget(); },
      open: () => { stop(); set({ pick: true, q: '', area: '全部' }); }, shut: () => set({ pick: false, goal: 0 }),
      see: mode(isW && !isT, () => go('WLD')), swap: mode(!isW && !isT, () => go(s.last)),
      tune: mode(isT, () => { if (isT) return; stop(); set({ tune: true, en: nearest(D.use, 'kwh', P.kwh), cl: nearest(D.clean, 'ci', P.ci) }); showEarth(); }),
      show: () => best && set({ tune: true, en: best[0], cl: best[1] }),
      alone: D.alone.length ? '有資料的國家裡，' + D.alone.slice(0, 3).join('、') + '單獨就做得到。' : '有資料的國家裡，沒有一國單獨做得到，要把多國的做法合起來。',
      en: { ...knob(D.use, s.en, 'en', '每人每天用 ' + Math.round(e.kwh / 365) + ' 度'), y: com(e.kwh), say: '像' + e.n + '，每人每天用 ' + Math.round(e.kwh / 365) + ' 度，一年 ' + com(e.kwh) + ' 度' },
      cl: { ...knob(D.clean, s.cl, 'cl', '每用 1 度排 ' + Math.round(k.ci) + ' 克 CO₂'), say: '像' + k.n + '，每度排 ' + Math.round(k.ci) + ' 克二氧化碳' },
      mix: {
        t: plus(mixT), ink: face[3], kwh: com(e.kwh), ci: String(Math.round(k.ci)), pc: one(pc), cum: (pc * total / 1000).toFixed(2), bg: good && cool ? '#D6F2C8' : '#FFE6EF',
        head: good && cool ? '兩邊都做到了！' : good ? '人過得去，地球還不行' : cool ? '地球守住了，人還不行' : '人和地球都還不行',
        poort: okP ? '100 人裡，赤貧不到 1 人' : '100 人裡有 ' + sad + ' 人赤貧', poorc: tint(okP), poord: tick(okP),
        foodt: e.hun <= 2.5 ? '100 人裡，吃不飽不到 3 人' : '100 人裡有 ' + Math.round(e.hun) + ' 人吃不飽', foodc: tint(okF), foodd: tick(okF),
        lifet: '平均活到 ' + one(e.le) + ' 歲', lifec: tint(okL), lifed: tick(okL),
        airt: cool ? '升溫沒超過 1.5°C' : mixT < 1.55 ? '升溫剛好超過 1.5°C' : '升溫超過 1.5°C', airc: tint(cool), aird: tick(cool),
        note: '貧窮、吃不飽和壽命，用的是' + (e.c === 'WLD' ? '全世界' : e.n) + '最新的資料。過得好不好，不是只看用了多少能源。',
      },
      rep: { n: isW ? '地球' : P.n, href: 'report.html' + (isW ? '' : '?c=' + c) },
      halo: { t: face[0], a: face[1], b: face[2], g: level === 0 ? '3px' : '0px', y: level === 1 ? '3px' : '0px', o: level === 2 ? '3px' : '0px', r: level === 3 ? '3px' : '0px' },
      // 圈上的圖跟著選的國家走；「調」的拉桿只改變地球，不改變這些圖
      town: BASE + (c === 'TWN' || isW ? [[0, 0], [36, 108], [144, 144], [324, 252]].map(([deg, k]) => around(deg, (isW ? WORLD : TAIWAN)[k]))
        : [around(324, ANIMAL[c][1], true), around(0, ICON[c], true), around(36, THING[c][1], true), around(144, WORLD[144])]).join(''),
      tip: s.tip,
      time: {
        y, x: y - FIRST + '%', now: D.year - FIRST + '%', icon: timer ? PAUSE : PLAY, say: timer ? '暫停' : '播放，從 1950 年開始看', text: y + ' 年，升溫 ' + plus(warm),
        set: (ev) => { stop(); set({ year: Number(ev.target.value) }); },
        play: () => {
          if (timer) { stop(); set({}); return; }
          showEarth();
          timer = setInterval(() => { const next = s.year + 1; if (next >= LAST) stop(); set({ year: Math.min(LAST, next) }); }, 110);
          set({ year: s.year >= LAST ? FIRST : s.year });
        },
      },
      has: { life: span(P.life, '#D6457F'), co2: span(P.co2, '#1F7656'), poor: span(P.poor, '#2B589F') },
      past: '今天以前：' + (isW ? '全世界' : P.n) + '那一年的真實資料', future: isW ? '今天以後：照現在這樣下去的推算' : '今天以後：全世界都像' + P.n + '的推算',
      world: { life: one(D.life), start: D.start, best: D.best, base: D.base.toFixed(2) },
      assume: isT ? '假設全世界從 ' + D.start + ' 年起都照你配的用能源，直到 2050 年，' : isW ? '假設全世界每人碳排一直是 ' + one(tons) + ' 噸，直到 2050 年，' : '假設全世界每人碳排都變成 ' + one(tons) + ' 噸，直到 2050 年，',
      find: {
        q: s.q, set: (ev) => set({ q: ev.target.value }), none: !list.length,
        areas: Object.keys(AREAS).map((n) => ({ n, on: String(!s.q && s.area === n), pick: () => set({ area: n, q: '' }) })),
        list: list.map((code) => ({ n: names[code], icon: ICON[code], on: String(code === c), cnt: Object.values(D.places[code].goals).filter((v) => v.s !== null).length, pick: () => go(code) })),
      },
      goal: {
        n: gt[0], t: gt[1], d: gt[2], ink: TILE_INK[gp], who: isW ? '整個地球' : P.n, b: gl[0], a: gl[1], state: gl[2], line: g.t, was: g.a || '', wy: g.ay, now: g.b, ny: g.by,
        more: gt[0] === 7 || gt[0] === 13, src: g.src ? 'https://ourworldindata.org/grapher/' + g.src : '',
      },
    };
  }

  const q = new URLSearchParams(location.search), from = D.places[q.get('c')] && q.get('c') !== 'WLD' ? q.get('c') : 'WLD';
  const tune = location.hash === '#tune';
  let saved = {}, globe;
  try { const was = JSON.parse(sessionStorage.getItem('home')); if (was && was.c === from && was.tune === tune) saved = was; } catch { /* 沒有記錄就從頭開始 */ }
  const dialogs = (state, set) => {
    for (const d of document.querySelectorAll('dialog[data-open]')) {
      const want = Boolean(state[d.dataset.open]);
      if (want && !d.open) d.showModal(); else if (!want && d.open) d.close();
      if (!d.dataset.ready) {
        d.dataset.ready = '1';
        d.addEventListener('close', () => { if (state[d.dataset.open]) set({ [d.dataset.open]: 0 }); });
        d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
      }
    }
    if (globe) globe.select(state.c === 'WLD' ? null : state.c);
    remember(state);
  };
  const app = mount(view, {
    date: D.date, after: dialogs,
    state: { c: from, last: from === 'WLD' ? 'TWN' : from, tune, en: nearest(D.use, 'kwh', D.places[from].kwh), cl: nearest(D.clean, 'ci', D.places[from].ci), year: LAST, ...saved, open: '', pick: false, goal: 0, q: '', area: '全部', tip: '' },
  });
  // 17 項捲走以後，頁首下面補一條線；手機會把網站名稱換成現在看的國家
  stick('#sdg');

  load('map/world.json').then((world) => {
    globe = makeGlobe({
      svg: document.getElementById('globe'), grab: document.getElementById('grab'), world, names,
      onPick: (code) => { stop(); app.set({ c: code, last: code, tune: false, tip: '' }); },
      onMiss: () => { clearTimeout(tipTimer); app.set({ tip: '這個國家還沒放進來，先點深綠色的國家' }); tipTimer = setTimeout(() => app.set({ tip: '' }), 2600); },
    });
    dialogs(app.state, app.set);
  }).catch((err) => console.error(err));
}

load('data/home.json').then(start).catch(fail);
