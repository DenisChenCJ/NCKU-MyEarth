// 首頁：看整個地球、換一個國家、自己調
import { mount, load, fail, stick, tuck, dialogs } from './page.js';
import { help } from './help.js';
import { makeGlobe } from './globe.js';
import { ICON } from './icons.js';
import { TILES, TILE_INK, LOOKS } from './goals.js';
import { FACES, levelOf, crowd, town, artName } from './ring.js';
import { finder } from './picker.js';
import { HOME } from './lang.js';

const YES = 'M5 9.5L8 12.5L13 6', NO = 'M6 6L12 12M12 6L6 12';
const PLAY = 'M8 4 L24 14 L8 24Z', PAUSE = 'M7 5V23M21 5V23';
const FIRST = 1950, LAST = 2050;

const one = (v) => v.toFixed(1), plus = (v) => (v < 0 ? '−' : '+') + Math.abs(v).toFixed(1) + '°C', com = (v) => Math.round(v).toLocaleString('en-US');
const newest = (d) => { const y = Math.max(...Object.keys(d).map(Number)); return [y, d[y]]; };

function start(D) {
  const sumTo = {}; let total = 0;
  for (let y = D.start; y <= LAST; y++) { total += D.people[y]; sumTo[y] = total; }
  // 升溫：過去用實際量到的五年平均，以後用 IPCC 的公式推算
  const heatAt = (tons, y, k = D.best) => D.base + k * tons * sumTo[y] / 1000;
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
    who.art = isW ? '' : '地球上方的三個圖：' + artName(c);
    who.place = isW ? '地球' : P.n; who.more = isW ? '挑一個國家' : '換一個國家';

    // ---- 右邊的升溫
    const width = (t) => Math.max(2, Math.min(100, t / 3 * 100)).toFixed(0) + '%';
    const same = heatAt(newest(world.co2)[1], y < D.start ? LAST : y);
    const row = (k, t, c) => ({ k, v: plus(t), w: width(t), c }), now = row('地球現在（近五年平均）', D.base, '#FFD34D');
    const range = (a, b) => '科學家估計，大約' + (a === b ? '是 ' + a : '落在 ' + a + ' 到 ' + b) + '°C';
    const when = y > D.year ? '，' + y + ' 年地球會升溫' : '，' + y + ' 年地球升溫';
    const heat = isT ? { head: '照你配的做，' + LAST + ' 年地球會升溫', t: plus(mixT), range: range(lo, hi), rows: [now, row(LAST + ' 年，全世界都不改變', heatAt(wc, LAST), '#FFB078'), row(LAST + ' 年，照你配的做', mixT, face[2])] }
      : past ? { head: y + ' 年，地球已經升溫', t: plus(warm), range: '這是 ' + (y - 4) + ' 到 ' + y + ' 年的平均，和 1861–1890 年比', rows: [row(y + ' 年', warm, face[2]), now] }
        : { head: (isW ? '如果全世界都不改變' : '如果全世界都像' + P.n) + when, t: plus(warm), range: range(one(heatAt(tons, y, D.low)), one(heatAt(tons, y, D.high))),
          rows: [now, row(y + ' 年，全世界都不改變', same, isW ? face[2] : '#FFB078'), ...(isW ? [] : [row(y + ' 年，全世界都像' + P.n, warm, face[2])])] };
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
    return {
      ask: '這 17 項看的是', m, sdgE: tile('E'), sdgS: tile('S'), sdgG: tile('G'), isT, notT: !isT, who, heat, say,
      energy: 'energy.html' + (isW ? '' : '?c=' + c),
      formula: 'sources.html' + (isW ? '' : '?c=' + c) + '#warm',
      people: crowd(sad),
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
      town: town(c),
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
      past: '今天以前：' + (isW ? '全世界' : P.n) + '那一年的真實資料', future: isW ? '今天以後：全世界都不改變的推算' : '今天以後：全世界都像' + P.n + '的推算',
      world: { life: one(D.life), start: D.start, best: D.best, base: D.base.toFixed(2) },
      assume: isT ? '假設全世界從 ' + D.start + ' 年起都照你配的用能源，直到 2050 年，' : isW ? '假設全世界每人碳排一直是 ' + one(tons) + ' 噸，直到 2050 年，' : '假設全世界每人碳排都變成 ' + one(tons) + ' 噸，直到 2050 年，',
      find: finder(s, set, D.places, c, go),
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
  const after = (state, set) => {
    dialogs(state, set);
    if (globe) globe.select(state.c === 'WLD' ? null : state.c);
    remember(state);
  };
  const app = mount(view, {
    date: D.date, after,
    state: { c: from, last: from === 'WLD' ? HOME : from, tune, en: nearest(D.use, 'kwh', D.places[from].kwh), cl: nearest(D.clean, 'ci', D.places[from].ci), year: LAST, ...saved, open: '', pick: false, goal: 0, q: '', area: '全部', tip: '' },
  });
  // 17 項捲走以後，頁首下面補一條線；手機會把網站名稱換成現在看的國家
  stick('#sdg');
  tuck('#sdg');
  help('home');

  load('map/world.json').then((world) => {
    globe = makeGlobe({
      svg: document.getElementById('globe'), grab: document.getElementById('grab'), world, names,
      onPick: (code) => { stop(); app.set({ c: code, last: code, tune: false, tip: '' }); },
      onMiss: () => { clearTimeout(tipTimer); app.set({ tip: '這個國家還沒放進來，先點深綠色的國家' }); tipTimer = setTimeout(() => app.set({ tip: '' }), 2600); },
    });
    after(app.state, app.set);
  }).catch((err) => console.error(err));
}

load('data/home.json').then(start).catch(fail);
