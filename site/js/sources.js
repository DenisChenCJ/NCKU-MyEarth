// 數據來源和公式：每個公式都用現在的資料算一次給人看
import { mount, load, fail } from './page.js';
import { SRC, TINT, sum, divide, wait, percent } from './mix.js';

const OWID = 'https://ourworldindata.org/grapher/';
// 17 項目標各看哪一個數字（scripts/build.py 的 GOALS 是同一份順序）
const GOALS = [[1, '消除貧窮', 'low'], [2, '消除飢餓', 'low'], [3, '健康', 'low'], [4, '教育', 'high'], [5, '性別平等', 'half'], [6, '乾淨的水', 'high'], [7, '能源', 'high'], [8, '就業', 'low'], [9, '創新', 'high'],
  [10, '減少不平等', 'low'], [11, '城市', 'low'], [12, '負責任的消費', 'low'], [13, '氣候行動', 'low'], [14, '海洋生態', 'high'], [15, '陸地生態', 'high'], [16, '和平與正義', 'low'], [17, '全球夥伴', 'high']];
const WISH = { low: '越低越好', high: '越高越好', half: '越接近一半越好' };
// 資料的中文名稱
const TITLE = {
  'temperature-anomaly': '全球平均溫度', 'annual-co2-emissions-per-country': '一年排出的二氧化碳', 'co-emissions-per-capita': '每人一年排出的二氧化碳', 'population-with-un-projections': '人口，到 2100 年的推估',
  'life-expectancy': '平均壽命', 'share-of-population-in-extreme-poverty': '赤貧人口的比例', 'prevalence-of-undernourishment': '長期吃不飽的人口比例', 'child-mortality': '每 1,000 個孩子有幾個活不到 5 歲',
  'cross-country-literacy-rates': '識字的大人比例', 'completion-rate-of-lower-secondary-education': '讀完國中的比例', 'share-of-women-in-parliament': '國會議員裡的女性比例', 'proportion-using-safely-managed-drinking-water': '喝得到安全飲水的人口比例',
  'share-of-the-population-with-access-to-electricity': '用得到電的人口比例', 'share-electricity-renewables': '電裡面再生能源的比例', 'unemployment-rate': '失業率', 'share-of-individuals-using-the-internet': '會上網的人口比例', 'gini-coefficient-wb': '貧富差距指數',
  'pm25-air-pollution': '空氣中的 PM2.5', 'material-footprint-per-capita': '每人一年用掉的原料', 'domestic-material-consumption-per-capita': '每人一年用掉的原料（國內）', 'fish-stocks-within-sustainable-levels': '沒有被抓過頭的魚群比例', 'marine-protected-areas': '設成保護區的海域比例',
  'red-list-index': '物種安全分數（紅色名錄指數）', 'homicide-rate-unodc': '每 10 萬人有幾人遭人殺害', 'ti-corruption-perception-index': '清廉分數', 'foreign-aid-given-net': '對外援助的金額',
  'per-capita-energy-use': '每人一年用掉的能源', 'wind-generation': '風力發電量', 'solar-energy-consumption': '太陽能發電量', 'nuclear-energy-generation': '核能發電量', 'installed-solar-pv-capacity': '太陽能板的總裝置量',
  'cumulative-installed-wind-energy-capacity-gigawatts': '風車的總裝置量', 'land-area-km': '土地面積',
};
const GROUPS = [['地球和能源', ['temperature-anomaly', 'co-emissions-per-capita', 'annual-co2-emissions-per-country', 'population-with-un-projections', 'per-capita-energy-use', 'wind-generation', 'solar-energy-consumption', 'nuclear-energy-generation', 'installed-solar-pv-capacity', 'cumulative-installed-wind-energy-capacity-gigawatts', 'land-area-km']]];
GROUPS.push(['人和社會', Object.keys(TITLE).filter((k) => !GROUPS[0][1].includes(k))]);
const FUEL = ['煤', '石油', '天然氣'];

const com = (v) => Math.round(v).toLocaleString('en-US'), n1 = (v) => v.toFixed(1), n2 = (v) => v.toFixed(2), plus = (v) => '+' + n1(v) + '°C';
const zh = (v) => { const f = (q) => (q >= 10 ? com(q) : n1(q)); return v >= 1e12 ? n1(v / 1e12) + ' 兆' : v >= 1e8 ? f(v / 1e8) + ' 億' : v >= 1e4 ? f(v / 1e4) + ' 萬' : com(v) + ' '; };
const years = (y) => (y > 100 ? '超過 100 年' : n1(y) + ' 年');
// 一條算式：每一格是 [符號, 名稱, 數字]，第一格是答案
const eq = (...parts) => parts.map(([op, name, value], i) => '<span class="gp">' + (op ? '<i class="op">' + op + '</i>' : '') + '<span class="tm' + (i ? '' : ' an') + '"><b>' + value + '</b><small>' + name + '</small></span></span>').join('');

function start([H, E, C]) {
  const total = sum(Object.entries(H.people).filter(([y]) => y >= H.start).map((q) => q[1])), race = E.race.map((r) => r.v);
  const heat = (tons, k = H.best) => H.base + k * tons * total / 1000;
  const newest = (d) => { const y = Math.max(...Object.keys(d).map(Number)); return [y, d[y]]; };
  const fine = (r) => r.poor < 1 && r.hun < 5 && r.le >= H.life;
  const ok = H.use.flatMap((e) => H.clean.map((c) => fine(e) && heat(e.kwh * c.ci / 1e6) < 1.5)).filter(Boolean).length;
  const want = new URLSearchParams(location.search).get('c'), list = E.countries;
  const old = new Set((C.kept_old || []).map((q) => (typeof q === 'string' ? q : q.name || q[0])));
  const groups = GROUPS.map(([t, keys]) => ({ t, rows: keys.filter((k) => C.detail[k]).map((k) => ({ n: TITLE[k], y: k.startsWith('population') ? '推估到 2100' : C.detail[k].latest_year, href: OWID + k, old: old.has(k) })) }));

  function view(state, set) {
    const c = list[state.k], P = H.places[c.c], [cy, tons] = newest(P.co2), out = tons * total / 1000;
    const bi = [0, 1, 2].reduce((a, i) => (c.co2[i] > c.co2[a] ? i : a), 0), burnt = c.fos[bi] / 2, need = burnt * E.swap;
    const pick = [true, true, false], s = divide(pick, 'fast', race), one = E.panel * c.sun;
    const w = need * s[0], v = need * s[1], turbines = w * c.pop / E.turbine, sheets = v / one;
    const per = sheets >= 0.95 ? ['每人', 1] : sheets >= 0.1 ? ['每 10 人', 10] : ['每 100 人', 100];
    const ways = [[1, 0, 0], [0, 1, 0], [0, 0, 1], [1, 1, 0], [1, 0, 1], [0, 1, 1], [1, 1, 1]].map((p) => { const q = divide(p, 'fast', race); return { q, y: wait(need, q, race), t: p.map((on, i) => on && SRC[i]).filter(Boolean).join('＋') }; });
    const evenly = wait(need, [0.5, 0.5, 0], race), best = wait(need, s, race), max = Math.max(...ways.map((q) => q.y));
    const pct = percent(s), mine = Math.max(0, c.step[0]) + Math.max(0, c.step[1]);
    return {
      n: c.n, cc: c.c, list: list.map((q, i) => ({ i, n: q.n })), pick: (ev) => set({ k: Number(ev.target.value) }), k: state.k,
      full: H.full, from: H.full - 4, start: H.start, cy, low: n2(H.low), high: n2(H.high), best: n2(H.best), base: n2(H.base), life: H.life, ok,
      w1: eq(['', '2050 年的升溫', plus(heat(tons))], ['＝', '現在已經升高的溫度', n2(H.base) + '°C'], ['＋', '每多排 1 兆噸二氧化碳，會升溫', n2(H.best) + '°C'], ['×', '從 ' + H.start + ' 到 2050 年總共排出', n2(out) + ' 兆噸']),
      w2: eq(['', '總共排出', n2(out) + ' 兆噸'], ['＝', c.n + '每人一年排出', n2(tons) + ' 噸'], ['×', H.start + ' 到 2050 年，每一年的世界人口加起來', com(total * 10) + ' 億人']),
      w3: eq(['', '每人一年最多能排', n2(E.cap) + ' 噸'], ['＝', '離 1.5°C 還剩下', '（1.5 − ' + n2(H.base) + '）°C'], ['÷', '每多排 1 兆噸，會升溫', n2(H.best) + '°C'], ['÷', '每一年的世界人口加起來', com(total * 10) + ' 億人']),
      w4: eq(['', '每人一年排出', n1(P.kwh * P.ci / 1e6) + ' 噸'], ['＝', c.n + '每人一年用的能源', com(P.kwh) + ' 度'], ['×', '每用 1 度能源排出', com(P.ci) + ' 克']),
      range: n1(heat(tons, H.low)) + ' 到 ' + n1(heat(tons, H.high)) + '°C',
      goals: GOALS.map(([g, t, wish]) => { const r = P.goals[g], src = r.src; return { g, t, name: src ? TITLE[src] : '這個國家目前沒有資料', wish: !src ? '' : '，' + (src === 'life-expectancy' ? WISH.high : g === 16 && src === 'ti-corruption-perception-index' ? WISH.high : WISH[wish]), href: src ? OWID + src : 'https://sdgs.un.org/goals/goal' + g,
        a: r.a ? r.ay + ' 年：' + r.a : '', b: r.b ? r.by + ' 年：' + r.b : src ? '沒有全球總數' : '', s: r.s === 1 ? '變好' : r.s === -1 ? '變差' : r.s === 0 ? '差不多' : '不比較', bg: r.s === 1 ? '#D6F2C8' : r.s === -1 ? '#FFD9CC' : '#EEF1F4' }; }),
      fuel: FUEL[bi], years: years(best), pw: pct[0], ps: pct[1],
      b1: eq(['', '每人每年要補的電', com(need) + ' 度'], ['＝', c.n + '每人一年燒的' + FUEL[bi], com(c.fos[bi]) + ' 度'], ['×', '換掉多少', '50%'], ['×', '燒 1 度燃料，換成用電只要', E.swap + ' 度']),
      b2: eq(['', '要再蓋的風車', zh(Math.max(1, turbines)) + '支'], ['＝', '每人每年要補的電', com(need) + ' 度'], ['×', '分給風車', pct[0] + '%'], ['×', c.n + '的人口', zh(c.pop) + '人'], ['÷', '1 支風車一年發的電', zh(E.turbine) + '度']),
      b3: eq(['', per[0] + '要再鋪的太陽能板', n1(sheets * per[1]) + ' 片'], ['＝', per[0] + '每年要補的電', com(need * per[1]) + ' 度'], ['×', '分給太陽能', pct[1] + '%'], ['÷', '1 片在' + c.n + '一年發的電', com(one) + ' 度']),
      b4: eq(['', '1 片太陽能板一年發的電', com(one) + ' 度'], ['＝', '1 片的大小', E.panel + ' 瓩'], ['×', c.n + '每 1 瓩太陽能板一年實際發的電', com(c.sun) + ' 度']),
      b5: eq(['', '要再蓋的核電機組', '幾部'], ['＝', '每人每年要補的電', '度'], ['×', '分給核電', '%'], ['×', '人口', '人'], ['÷', '1 部機組一年發的電', zh(E.reactor) + '度']),
      m1: eq(['', '全部完工要幾年', years(best)], ['＝', '每人每年要補的電', com(need) + ' 度'], ['÷', '每年最多增加的電：風車 ' + race[0] + ' ＋ 太陽能 ' + race[1], race[0] + race[1] + ' 度']),
      race: E.race.map((r, i) => ({ n: r.n, t: SRC[i], v: r.v, w: r.v / Math.max(...race) * 100 + '%', c: TINT[i] })),
      ways: ways.map((q) => ({ t: q.t, y: years(q.y), w: Math.max(2, q.y / max * 100) + '%', p: q.q.filter(Boolean).length > 1 ? percent(q.q).map((z, i) => z && SRC[i] + ' ' + z + '%').filter(Boolean).join('、') : '' })),
      even: years(evenly), better: n1(evenly - best),
      t1: eq(['', '照' + c.n + '自己的速度', mine < 1 ? '超過 100 年' : years(need / mine)], ['＝', '每人每年要補的電', com(need) + ' 度'], ['÷', '最近五年，每人每年平均增加的風力和太陽能電', n1(mine) + ' 度']),
      groups, when: C.checked_at_taipei, rows: com(C.rows),
      goalNote: '「' + c.n + '」的 17 項',
    };
  }
  mount(view, { date: H.date, state: { k: Math.max(0, list.findIndex((q) => q.c === want)) }, after: (state) => history.replaceState(null, '', (state.k || want ? '?c=' + list[state.k].c : location.pathname) + location.hash) });
  // 內容是後來才長出來的，所以要自己捲到網址指定的那一段
  const mark = location.hash && document.getElementById(location.hash.slice(1));
  if (mark) document.fonts.ready.then(() => mark.scrollIntoView());
}

Promise.all(['home', 'energy', 'check'].map((n) => load('data/' + n + '.json'))).then(start).catch(fail);
