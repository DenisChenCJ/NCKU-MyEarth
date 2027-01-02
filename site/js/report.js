// 報告書：結論的代碼和數字來自 report.json（scripts/build.py 算的），這裡把它們組成句子和圖。
// 沒有一句結論是寫死的，資料變了，標題和每一段都會跟著變
import { mount, load, fail, homeLink, stick, before, dialogs } from './page.js';
import { help } from './help.js';
import { makeGlobe } from './globe.js';
import { ICON } from './icons.js';
import { TILES, TILE_INK, LOOKS, TITLE } from './goals.js';
import { FACES, levelOf, crowd, town } from './ring.js';
import { finder } from './picker.js';
import { HOME, LANG, tr, mid } from './lang.js';

const SIDES = ['E', 'S', 'G'], NAME = { E: '環境', S: '社會', G: '治理與經濟' }, FILL = { E: '#8FD6AC', S: '#FFABC8', G: '#A5C8F3' }, SOFT = { E: '#E6F6EC', S: '#FFEAF1', G: '#E8F0FC' };
const UP = LOOKS[1][1], DOWN = LOOKS['-1'][1], FLAT = LOOKS[0][1], NONE = LOOKS.null[1], BOTH = 'M6.2 13.5V5M3.6 7.6L6.2 5L8.8 7.6M11.8 4.5V13M9.2 10.4L11.8 13L14.4 10.4';
// 結論的代碼：接在「環境」「社會」後面的話、表格裡的短寫、顏色、箭頭、底色
const SAY = {
  g: ['變好了', '變好', '#1F7656', UP, '#D6F2C8'], b: ['變差了', '變差', '#C24A1C', DOWN, '#FFD9C9'], m: ['有好有壞', '有好有壞', '#7A5B00', BOTH, '#FFF1B8'],
  u: ['好了一點', '好一點', '#1F7656', UP, '#E6F6EC'], d: ['差了一點', '差一點', '#C24A1C', DOWN, '#FFEAE0'], s: ['和 2015 年差不多', '差不多', '#5B6B7A', FLAT, '#E8EFF4'], n: ['的資料還不夠', '資料不夠', '#7C8D9B', NONE, '#F1F4F7'],
};
const LIVES = { g: '過得更好了', b: '過得更差了', m: '的生活有好有壞', u: '的生活好了一點', d: '的生活差了一點', s: '的生活和 2015 年差不多', n: '過得好不好，資料還不夠' };
const AIMS = { 1: '沒有人赤貧', 2: '沒有人長期吃不飽', 3: '每 1,000 個孩子，活不到 5 歲的不超過 25 個', 6: '每個人都喝得到安全的水', 7: '每個人都用得到電' };
const GOAL30 = { 1: '0%', 2: '0%', 3: '25 個以下', 6: '100%', 7: '100%', 14: '100%，原訂 2020 年' };
const BLANK = '目前的資料來源沒有';
const ALL = SIDES.flatMap((p) => TILES[p].map(([n, t, d]) => ({ n, t, d, p }))), goalOf = Object.fromEntries(ALL.map((q) => [q.n, q]));

const one = (v) => v.toFixed(1), plus = (v) => '+' + one(v) + '°C', newest = (d) => d[Math.max(...Object.keys(d).map(Number))];
const join = (list) => list.join('、'), year = (y) => y + ' 年', side = (c) => ('gu'.includes(c) ? 1 : 'bd'.includes(c) ? -1 : 0);

function headline(name, v) {
  const world = name === '地球', who = world ? '人' : name + '人', land = world ? '地球' : '環境', [e, s] = v;
  if (e === 'm' && s === 'm') return [who + '的生活和' + land + '，', '都有好有壞'];
  const link = side(e) && side(e) === side(s) ? '也' : side(e) && side(e) === -side(s) ? '卻' : '';
  return [who + LIVES[s] + '，', land + (e === 'n' ? SAY.n[0] : link + SAY[e][0])];
}

// 2000 年到現在的走勢：空心圓是 2015 年前後，實心圓是最新的一年
function trend(line, from, color, last) {
  const pts = line.v.map((v, i) => [line.y + i, v]).filter((q) => q[1] !== null), vs = pts.map((q) => q[1]), lo = Math.min(...vs), hi = Math.max(...vs);
  const x = (y) => (6 + (y - 2000) / (last - 2000) * 148).toFixed(1), y = (v) => (hi === lo ? 20 : 33 - (v - lo) / (hi - lo) * 26).toFixed(1);
  const start = pts.find((q) => q[0] === from), end = pts[pts.length - 1];
  return '<path d="M' + pts.map((q) => x(q[0]) + ' ' + y(q[1])).join('L') + '" fill="none" stroke="#5F7484" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"></path>'
    + (start ? '<circle cx="' + x(start[0]) + '" cy="' + y(start[1]) + '" r="4" fill="#FFFFFF" stroke="#17344C" stroke-width="2"></circle>' : '')
    + '<circle cx="' + x(end[0]) + '" cy="' + y(end[1]) + '" r="5" fill="' + color + '" stroke="#FFFFFF" stroke-width="1.5"></circle>';
}

function start([D, R]) {
  let total = 0;
  const end = Number(R.date.slice(0, 4)), codes = Object.keys(D.places).filter((c) => c !== 'WLD');
  for (let y = D.start; y <= 2050; y++) total += D.people[y];
  const heat = (tons, k = D.best) => D.base + k * tons * total / 1000, tons = (c) => newest(D.places[c].co2);
  const rank = [...codes].sort((a, b) => tons(a) - tons(b)), top = Math.ceil(heat(tons(rank[rank.length - 1]), D.high) * 2) / 2, place = (t) => (t - 1) / (top - 1) * 100;

  function view(s, set) {
    const c = s.c, isW = c === 'WLD', P = D.places[c], Q = R.places[c], n = isW ? '地球' : P.n, we = isW ? '全世界' : P.n;
    const go = (code) => { set({ c: code, last: code === 'WLD' ? s.last : code, pick: false, tip: '' }); scrollTo(0, 0); };
    const goals = ALL.map((q) => ({ ...q, ...P.goals[q.n] })), got = (v, p) => goals.filter((q) => q.s === v && (!p || q.p === p));
    const counts = (p) => [[1, '變好'], [-1, '變差'], [0, '差不多']].map(([v, t]) => [got(v, p).length, t]).filter((q) => q[0]).map((q) => q[0] + ' 項' + q[1]);
    const lost = got(null).length, bad = got(-1), B = Q.best && goals.find((q) => q.n === Q.best);

    // ---- 封面
    const warm = heat(tons(c)), face = FACES[levelOf(warm)], poor = newest(P.poor), title = headline(n, Q.v);
    const sum = '和 2015 年比，17 項目標裡有 ' + join(counts()) + (lost ? '，' + lost + ' 項沒有資料可以比' : '') + '。'
      + (bad.length > 1 && bad.every((q) => q.p === bad[0].p) ? '變差的都在' + NAME[bad[0].p] + '。' : '');
    const blocks = SIDES.map((p, i) => ({ p, t: NAME[p], v: SAY[Q.v[i]][1], ink: SAY[Q.v[i]][2], bg: SOFT[p], dot: FILL[p], href: '#' + p,
      list: goals.filter((q) => q.p === p).map((q) => ({ n: q.n, b: LOOKS[q.s][0], a: LOOKS[q.s][1], say: q.n + ' ' + goalOf[q.n].t + '，' + LOOKS[q.s][2] })) }));

    // ---- 最該改的事
    const some1 = Q.todo.some((q) => q.who.length);
    const todo = Q.todo.map((q, i) => {
      const g = goalOf[q.g], now = P.goals[q.g].s, xs = [...q.me.x, ...q.who.flatMap((w) => w.x), ...(q.wx === null ? [] : [q.wx])];
      const lo = Math.min(...xs), hi = Math.max(...xs), pos = (v) => (hi === lo ? 50 : 4 + (v - lo) / (hi - lo) * 92);
      const row = (name, w, fill) => { const a = pos(w.x[0]), b = pos(w.x[1]); return { n: name, v: w.a + ' → ' + w.b, say: name + '，' + w.ay + ' 年 ' + w.a + '，' + w.by + ' 年 ' + w.b, a: a + '%', b: b + '%', l: Math.min(a, b) + '%', w: Math.abs(a - b) + '%', fill, y: w.ay + ' 到 ' + w.by + ' 年' }; };
      return {
        i: i + 1, n: q.g, name: g.t, d: g.d, ink: TILE_INK[g.p], t: q.t,
        why: (q.bad && q.far ? '比 2015 年差，也比世界平均差' : q.bad ? '比 2015 年差' : '比世界平均差' + (now === 1 ? '，不過已經比 2015 年好' : '')) + '。',
        nums: [[year(q.ay), q.a], ['最新（' + year(q.by) + '）', q.b], ...(q.w ? [['世界平均', q.w]] : [])].map(([k, v]) => ({ k, v })),
        has: q.who.length > 0, cap: (TITLE[q.lk] || '').replace('（國內）', ''), mean: q.wx === null ? '' : pos(q.wx) + '%', w: q.w,
        rows: [row(isW ? '全世界' : P.n, q.me, '#FFD34D'), ...q.who.map((w) => row(w.n, w, '#8FD6AC'))],
        learn: q.who.length ? '' : q.no ? '各國調查貧窮的方法不一樣，所以這一項不拿來比誰做得好。' : '還沒有找到起點和' + we + '現在差不多、後來明顯變好的國家。',
        other: q.lk !== q.k && q.who.length ? (q.g === 13 ? '這張圖看的是平均每個人，才能和別國比。' : '別國沒有左邊那份資料，所以這張圖用的是另一份相近的資料，數字會有一點不同。') : '',
        energy: (q.g === 7 || q.g === 13) ? 'energy.html' + (isW ? '' : '?c=' + c) : '', eng: isW ? '看能源從哪裡來、怎麼換' : '看' + n + '的能源從哪裡來、怎麼換',
      };
    });

    // ---- 2030 年
    const to = Q.to.map((q) => ({
      n: q.g, name: AIMS[q.g], d: goalOf[q.g].d, ink: TILE_INK[goalOf[q.g].p], p: (q.s === 2 ? 100 : q.p) + '%', q: (q.s === 2 ? 100 : q.q) + '%', back: q.back,
      r: q.s === 2 ? '已經做到' : q.s === 1 ? '來得及' : q.back ? '越走越遠' : '只走到 ' + q.q + '%', ink2: q.s ? '#1F7656' : '#B4470F',
      v: q.s === 2 ? '現在是 ' + q.b + '（' + q.y + ' 年）' : '從 ' + q.a + '（' + q.ay + ' 年）變成 ' + q.b + '（' + q.y + ' 年）',
    }));
    const done = [2, 1, 0].map((v) => Q.to.filter((q) => q.s === v).length), all5 = Q.to.length;
    const race = done[0] === all5 ? '2030 年的目標，能算的 ' + all5 + ' 項' + we + '都做到了' : done[2] === all5 ? '照現在的速度，2030 年的目標有 ' + all5 + ' 項來不及' : '2030 年的目標，' + we + ' ' + join([[done[0], '已經做到'], [done[1], '來得及'], [done[2], '來不及']].filter((q) => q[0]).map((q) => q[0] + ' 項' + q[1]));

    // ---- 17 項
    const sections = SIDES.map((p, i) => {
      const code = Q.v[i], none = TILES[p].filter(([k]) => P.goals[k].t.startsWith(BLANK));
      return {
        p, t: NAME[p] + SAY[code][0], sub: code === 'n' ? TILES[p].length + ' 項裡只有 ' + goals.filter((q) => q.p === p && q.s !== null).length + ' 項有資料，' + join(counts(p)) : join(counts(p)), bg: FILL[p], soft: SOFT[p], none: none.length ? '沒有資料可以比的有 ' + none.length + ' 項：' + join(none.map(([k, t]) => k + ' ' + t)) + '。' : '',
        rows: TILES[p].filter(([k]) => !P.goals[k].t.startsWith(BLANK)).map(([k, t, d]) => {
          const g = P.goals[k], L = LOOKS[g.s], line = Q.line[k];
          return { n: k, name: t, d, ink: TILE_INK[p], t: k === 13 && !isW ? g.t + Q.per : g.t, has: g.s !== null, hasnt: g.s === null, art: line ? trend(line, g.ay, L[0], end) : '',
            a: g.a || '', ay: g.ay ? year(g.ay) : '', ac: g.ay === 2015 ? 'mo' : '', b: g.b || '', by: g.by ? year(g.by) + (k === 1 && g.by >= end - 1 ? '估計' : '') : '', w: isW ? GOAL30[k] || '沒有訂數字' : line && line.w ? (k === 13 ? '每人 ' : '') + line.w : '沒有資料', c: L[0], m: L[1], r: g.s === 1 ? '變好' : g.s === -1 ? '變差' : g.s === 0 ? '差不多' : '不能比' };
        }),
      };
    });

    // ---- 24 國（只有整個地球的報告有）
    const mark = (code) => ({ c: SAY[code][2], m: SAY[code][3] });
    const tally = (i) => { const k = (f) => codes.filter((q) => f.includes(R.places[q].v[i])).length; return join([[k('gu'), '變好'], [k('bd'), '變差'], [k('m'), '有好有壞'], [k('s'), '差不多'], [k('n'), '資料不夠']].filter((q) => q[0]).map((q) => q[0] + ' 國' + q[1])); };
    const lands = codes.map((q) => { const v = R.places[q].v; return { n: D.places[q].n, icon: ICON[q], e: mark(v[0]), s: mark(v[1]), g: mark(v[2]), say: D.places[q].n + '：' + SIDES.map((p, i) => NAME[p] + SAY[v[i]][1]).join('，') + '。看這一國的報告', pick: () => go(q) }; });

    // ---- 全世界都像某一國
    const some = new Set([0, 6, 12, 18, 23].map((i) => rank[i]).concat('WLD', c));
    const hot = [...some].sort((a, b) => tons(a) - tons(b)).map((q) => { const t = heat(tons(q)), a = heat(tons(q), D.low), b = heat(tons(q), D.high); return { n: q === 'WLD' ? '都不改變' : D.places[q].n, v: plus(t), x: place(t) + '%', l: place(a) + '%', w: place(b) - place(a) + '%', c: FACES[levelOf(t)][2], bg: q === c ? '#FFF3C9' : 'transparent', say: '最可能 ' + plus(t) + '，大約落在 ' + one(a) + ' 到 ' + one(b) + '°C' }; });

    // ---- 結論怎麼算
    const years = Object.keys(Q.old).sort().filter((y) => Number(y) < end), steps = [...years.map((y) => [year(y), Q.old[y]]), ['現在', Q.v]];
    const past = steps.map(([y, v]) => ({ y, cells: [1, 0, 2].map((i) => ({ t: SAY[v[i]][1], bg: SAY[v[i]][4] })) }));
    let turn = '';
    for (let i = steps.length - 1; i > 0 && !turn; i--) {
      const moved = SIDES.map((p, k) => [p, steps[i - 1][1][k], steps[i][1][k]]).filter((q) => q[1] !== q[2]);
      if (moved.length) turn = (steps[i][0] === '現在' ? '加入最新的資料以後' : '資料到 ' + steps[i][0] + '的時候') + '，' + moved.map(([p, a, b]) => NAME[p] + '從「' + SAY[a][1] + '」變成「' + SAY[b][1] + '」').join('，') + '。';
    }
    const old = goals.filter((q) => q.s !== null).reduce((a, b) => (b.by < a.by ? b : a)), miss = goals.filter((q) => q.s === null).sort((a, b) => a.n - b.n);
    const notes = [
      ...(miss.length ? [(isW ? '整個地球' : P.n) + '有 ' + miss.length + ' 項沒有資料可以比：' + join(miss.map((q) => q.n + ' ' + goalOf[q.n].t)) + '。' + (c === 'TWN' ? '這些資料來自聯合國、世界銀行等機構，裡面沒有台灣的數字。' : '')] : []),
      '每一項目標只看一份資料。換成別份資料，結論可能不一樣。',
      '每份資料更新的時間不同。這份報告裡最舊的是「' + TITLE[old.src] + '」，只到 ' + old.by + ' 年。',
      '變化不到 3% 算「差不多」，這條線是我們自己訂的。' + (Q.same[0] && Q.same[1] ? '改成 1% 或 5%，環境、社會、治理與經濟的結論都不會變。' : !Q.same[0] && !Q.same[1] ? '改成 1% 或 5%，有些結論會不一樣，所以請把這份報告當成參考。' : '改成 ' + (Q.same[0] ? '5' : '1') + '%，有些結論會不一樣；改成 ' + (Q.same[0] ? '1' : '5') + '% 就不會變。'),
      '有些數字突然變很多，可能是調查的方法改了，不是事情真的變了。',
    ].map((t) => ({ t }));

    const tab = (on, pick) => ({ on: String(on), bg: on ? '#17344C' : '#FFFFFF', fg: on ? '#FFFFFF' : '#17344C', pick }), shown = D.places[s.last].n, tail = isW ? '' : '?c=' + c;
    return {
      home: homeLink(c === s.first ? '' : c), ask: '這份報告看的是', w: tab(isW, () => go('WLD')), c: { ...tab(!isW, () => go(s.last)), n: shown, say: '看' + shown + '的報告', now: n },
      n, isW, notW: !isW, t1: title[0], t2: LANG === 'en' ? mid(title[1]) : title[1], sum, blocks,
      best: B ? '進步最多的是「' + B.n + ' ' + goalOf[B.n].t + '」：' + TITLE[B.src] + '，從 ' + B.ay + ' 年的 ' + B.a + '，變成 ' + B.by + ' 年的 ' + B.b + '。' : '',
      print: () => window.print(), url: location.origin + location.pathname + (isW ? '' : '?c=' + c),
      halo: { a: face[1], b: face[2] }, people: crowd(poor < 1 ? 0 : Math.round(poor)), town: town(c), tip: s.tip,
      warm: (isW ? '如果全世界都不改變' : '如果全世界都像' + n) + '，2050 年地球會升溫', warmt: plus(warm), ink: face[3],
      todo, todot: todo.length ? '從數字看，' + we + '最該改的 ' + todo.length + '\u00a0件事' : '從數字看，' + we + '沒有明顯落後的項目',
      todos: '這幾項比 2015 年差' + (isW ? '' : '，或比世界平均差') + '，差得越多，排得越前面。' + (some1 ? '綠色圓點的國家，2015 年的時候和' + (isW ? '全世界現在的平均' : n + '現在') + '差不多或更差，後來進步很多，可以當作學習的對象。' : ''),
      to, race, tos: '聯合國的 17 項目標，約好在 2030 年以前做到。其中 5 項有明確的數字，可以算出來得及還是來不及' + (all5 < 5 ? '；' + n + '有資料的是 ' + all5 + ' 項。' : '。'),
      sections, last: isW ? '2030 年的目標' : '全世界', lands, tally: '環境：' + tally(0) + '。社會：' + tally(1) + '。治理與經濟：' + tally(2) + '。',
      keys: [...'gbm'].concat('n').map((k) => ({ ...mark(k), t: SAY[k][1] })),
      hot, l15: place(1.5) + '%', l2: place(2) + '%', l3: place(3) + '%', hots: '假設全世界每個人排的碳，都變成和那一國的人一樣多，一直到 2050 年。圓點是最可能的升溫，灰色長條是科學家估計的範圍。',
      index: 'index.html' + tail, src: 'sources.html' + tail, rule: 'sources.html' + tail + '#report',
      past, turn: turn ? '數字變了，結論就會跟著變。' + turn : '這幾年算出來的結論都一樣。', notes,
      find: finder(s, set, D.places, c, go), open: () => set({ pick: true, q: '', area: '全部' }), shut: () => set({ pick: false }),
    };
  }

  const q = new URLSearchParams(location.search).get('c'), from = D.places[q] ? q : 'WLD';
  let globe, timer = 0;
  const after = (state, set) => {
    dialogs(state, set);
    if (globe) globe.select(state.c === 'WLD' ? null : state.c);
    const to = state.c === 'WLD' ? '' : '?c=' + state.c;
    if (to !== location.search) history.replaceState(null, '', to || location.pathname);
    document.title = tr((state.c === 'WLD' ? '地球' : D.places[state.c].n) + ' ESG 報告書｜我的地球'); // 存成 PDF 時，檔名會用這一行
  };
  const was = before().state || {};
  const app = mount(view, { date: D.date, after, state: { c: from, last: from === 'WLD' ? HOME : from, first: from, ...(was.c === from ? was : {}), pick: false, q: '', area: '全部', tip: '' } });
  stick('#cover');
  help('report');

  load('map/world.json').then((world) => {
    globe = makeGlobe({
      svg: document.getElementById('globe'), grab: document.getElementById('grab'), world, names: Object.fromEntries(codes.map((c) => [c, D.places[c].n])),
      onPick: (code) => app.set({ c: code, last: code, tip: '' }),
      onMiss: () => { clearTimeout(timer); app.set({ tip: '這個國家還沒放進來，先點深綠色的國家' }); timer = setTimeout(() => app.set({ tip: '' }), 2600); },
    });
    after(app.state, app.set);
  }).catch((err) => console.error(err));
}

Promise.all([load('data/home.json'), load('data/report.json')]).then(start).catch(fail);
