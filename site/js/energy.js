// 能源頁：能源從哪裡來、換掉煤油氣要再蓋多少
// 會變的數字都在 data/energy.json，這裡只有換算和句子
import { mount, load, fail } from './page.js';
import { ICON } from './icons.js';

const names = { coal: '煤', oil: '石油', gas: '天然氣' }, order = ['coal', 'oil', 'gas'];
const colors = { coal: '#55606B', oil: '#D08A45', gas: '#8CC4EE', nuc: '#8466C4', ren: '#7ED08A', other: '#D3DAE0' };
const KINDS = [['燒煤油氣', '#8A96A1'], ['核能', '#8466C4'], ['水力', '#5FA8DC'], ['風力', '#8FD6AC'], ['太陽能', '#FFD34D'], ['其他', '#D9BFA0']];
const bar = (parts) => parts.map((v, i) => ({ w: v + '%', c: KINDS[i][1] })).filter((b) => b.w !== '0%');
const top3 = (parts) => parts.map((v, i) => [v, KINDS[i][0]]).sort((a, b) => b[0] - a[0]).filter((q) => q[0] >= 3).slice(0, 3).map((q) => q[1] + ' ' + q[0] + '%').join('、');
// 手動填的台灣數字：住家一年用電 537 億度，其中冷氣占 29.46%，調高 1 度約省 6%
const AC = 537e8 * 0.2946 * 0.06;

function start(D) {
  const K = D.countries, REC = [[1, 0, 0], [0, 1, 0], [0, 0, 1], ...D.recipes.map((r) => r.s)];
  const even = D.recipes.findIndex((r) => r.tag.includes('三種最平均')), want = new URLSearchParams(location.search).get('c');

  function view(state, set) {
    const c = K[state.k], tot = c.co2[0] + c.co2[1] + c.co2[2] + c.rest, cap = D.cap;
    const at = Object.fromEntries(order.map((f, i) => [f, c.co2[i]]));
    const big = order.reduce((a, b) => at[b] > at[a] ? b : a), max = at[big], bi = order.indexOf(big);
    const low = c.kwh < D.world * 0.75, tiny = tot <= cap;
    const val = Object.fromEntries(order.map((f) => [f, state[f] === null ? (f === big && !tiny ? 50 : 0) : state[f]]));
    const cut = Object.fromEntries(order.map((f) => [f, at[f] * val[f] / 100]));
    const pc = tot - cut.coal - cut.oil - cut.gas;
    const heat = (t) => D.base + D.best * t * D.total / 1000;
    const warm = heat(pc);
    const level = warm < 1.5 ? 0 : warm < 2 ? 1 : 2;
    const share = Math.round(max / tot * 100);
    const f = state.f || big;
    const n1 = (v) => v.toFixed(1), small = (v) => v < 0.1 ? '不到 0.1' : n1(v), com = (v) => Math.round(v).toLocaleString('en-US');
    const zh = (v) => v >= 1e12 ? n1(v / 1e12) + ' 兆' : v >= 1e8 ? (v / 1e8 >= 10 ? com(v / 1e8) : n1(v / 1e8)) + ' 億' : v >= 1e4 ? (v / 1e4 >= 10 ? com(v / 1e4) : n1(v / 1e4)) + ' 萬' : com(v);
    const un = (v, u) => zh(v) + (v >= 1e4 ? '' : ' ') + u;
    const part = (v) => v === 100 ? '全部的' : v === 50 ? '一半的' : ' ' + v + '% 的';
    const press = (on, next) => ({ on: on ? 'true' : 'false', bg: on ? '#FFD34D' : '#FFFFFF', pick: () => set(next) });
    const day = c.kwh / 365, km = day / 8.9 * 13, kmt = km >= 30 ? Math.round(km / 10) * 10 : Math.round(km);
    const world = Math.round(D.world / 365);
    const isTW = c.n === '台灣';
    const life = '這夠一台車開 ' + kmt + ' 公里。' + (isTW ? '家裡插座用掉的只有 6 度，其他都藏在發電廠、工廠和車子裡。' : low ? '世界平均是每天 ' + world + ' 度。' : '大部分不在家裡，而是藏在發電廠、工廠和車子裡。');
    const knob = (key) => ({
    v: val[key], cut: 'calc(16px + (100% - 32px) * ' + val[key] / 100 + ')', share: at[key] / tot < 0.01 ? '不到 1%' : Math.round(at[key] / tot * 100) + '%',
    t: at[key] < 0.1 ? '這裡本來就燒得很少' : val[key] === 0 ? '現在每人一年排 ' + n1(at[key]) + ' 噸' : '換掉 ' + val[key] + '%，每人 ' + n1(at[key]) + ' → ' + (val[key] === 100 ? '0' : n1(at[key] - cut[key])) + ' 噸',
    say: names[key] + '換掉 ' + val[key] + '%', set: (ev) => set({ [key]: Number(ev.target.value) })
    });
    const segs = (rows) => rows.filter((r) => r[1] > 0).map((r, i, all) => ({ w: r[1] + '%', c: r[2], line: i < all.length - 1 ? '3px' : '0px', t: r[0] }));
    const mixNames = ['煤', '石油', '天然氣', '核能', '再生能源'], mixColors = [colors.coal, colors.oil, colors.gas, colors.nuc, colors.ren];
    const mix = c.mix ? segs(c.mix.map((v, i) => [mixNames[i] + ' ' + v + '%', v, mixColors[i]])) : [];
    const air = segs([...order.map((k, i) => [names[k] + ' ' + small(c.co2[i]) + ' 噸', c.co2[i] / tot * 100, colors[k]]), ['水泥等 ' + small(c.rest) + ' 噸', c.rest / tot * 100, colors.other]]);
    const inMix = c.mix ? c.mix[bi] : null;
    const burnt = order.reduce((a, k, i) => a + c.fos[i] * val[k] / 100, 0);
    const saved = Math.min(burnt, c.kwh * state.u / 100);
    const gapP = (burnt - saved) * D.swap, gap = gapP * c.pop;
    const s = REC[state.r], yieldP = D.panel * c.sun;
    const wn = gap * s[0] / D.turbine, sp = gapP * s[1] / yieldP, sn = sp * c.pop, nn = gap * s[2] / D.reactor;
    const allP = c.fos.reduce((a, b) => a + b, 0), savedAll = Math.min(allP, c.kwh * state.u / 100), times = gapP > 0 ? (allP - savedAll) * D.swap / gapP : 0;
    const base = sp >= 0.95 ? 1 : sp >= 0.1 ? 10 : 100, perN = base === 1 ? '每人 ' : '每 ' + base + ' 人 ';
    const sheets = (v) => { const q = v * base; return base === 1 ? (q < 0.05 ? '' : q < 10 ? n1(q) : com(q)) : (q < 0.5 ? '' : com(q)); };
    const haveS = c.have[1] / c.pop / yieldP;
    const two = (a, b) => { const m = Math.max(a, b) || 1, w = (v) => v <= 0 ? '0px' : Math.max(3, v / m * 100).toFixed(1) + '%'; return { wa: w(a), wn: w(b) }; };
    const land = sn * 2 / 1e6 / c.area * 100;
    const per = wn ? c.pop / wn : 0;
    const own = D.fast.find((q) => q.n !== c.n), years = (v) => { const y = gapP / v; return y > 100 ? '要一百年以上' : y < 1 ? '不用 1 年' : '大約要 ' + Math.round(y) + ' 年'; };
    const fullYears = (v) => { const y = c.fos[bi] * D.swap / v; return y > 100 ? '要一百年以上' : '要 ' + Math.max(1, Math.round(y)) + ' 年'; };
    const done = order.every((k) => val[k] === 100) ? '全部的' + order.map((k) => names[k]).join('、') : order.filter((k) => val[k] > 0).map((k) => part(val[k]) + names[k]).join('、');
    const less = D.less.find((q) => q.n !== c.n);
    const save = heat(tot) - heat(tot - max);
    const tenth = Math.min(c.fos[bi], c.kwh * 0.1) * D.swap * c.pop / D.turbine;
    const fast = own.n + '的速度只' + fullYears(own.v);
    const first = { t: '先換掉' + names[big], href: '#swap', b: names[big] + '占了排碳的 ' + share + '%，是最大的一塊。如果全世界都像' + c.n + '，光是全部換掉它，2050 年就少升溫 ' + n1(save) + '°C。' };
    const quick = { t: '蓋快一點', href: '#build', b: c.pace >= own.v ? c.n + '蓋風車和太陽能已經很快，把' + names[big] + '全部補上' + fullYears(c.pace) + '。' : '照' + c.n + '現在蓋風車和太陽能的速度，把' + names[big] + '全部補上' + fullYears(Math.max(c.pace, 0.1)) + '；照' + fast + '。' };
    const adv = tiny
    ? [{ t: '先讓大家用得夠', href: '#top', b: c.acc < 99 ? '每 100 個人還有 ' + (100 - c.acc) + ' 個人家裡沒有電。這裡該做的不是再少用。' : '這裡每人用的能源很少，該做的不是再少用。' }, { t: '新的電，直接用乾淨的', href: '#build', b: c.n + '的電已經有 ' + c.ren + '% 來自再生能源，照這條路走下去就好。' }, { t: '不用走冤枉路', href: '#learn', b: '別人先燒煤、再花幾十年換掉。' + c.n + '可以直接跳過這一段。' }]
    : low
    ? [{ t: '新的電，直接用乾淨的', href: '#build', b: c.n + '每人用的能源只有世界平均的 ' + Math.round(c.kwh / D.world * 100) + '%，以後會用更多。新蓋的電廠一開始就選乾淨的。' }, first, quick]
    : [first, { t: '一邊少用', href: '#build', b: less.n + '這十年每人少用了 ' + less.p + '% 的能源，壽命還變長。' + c.n + '少用 10%，就能少蓋 ' + un(tenth, '支大風車') + '。' }, quick];
    const stars = D.top[f].filter((r) => r.n !== c.n).slice(0, 3);
    const star = (r, i) => ({ ...r, i: i + 1, medal: ['#FFD34D', '#D3DAE0', '#E3A26B'][i], a: n1(r.a), b: n1(r.b), t0: n1(r.t0), t1: n1(r.t1), wa: '100%', wb: Math.max(6, r.b / r.a * 100).toFixed(0) + '%' });
    const topSec = Math.max(...c.sec.map((q) => q[1]));
    const how = state.r < 3 ? ['全用風車', '全用太陽能', '全用核電'][state.r] : '照' + D.recipes[state.r - 3].n + '的比例';
    const useW = s[0] > 0 && wn >= 0.05, useS = s[1] > 0 && sp >= 0.005, useN = s[2] > 0 && nn >= 0.05;
    const wT = un(Math.max(1, wn), '支'), sT = perN + sheets(sp) + ' 片', nT = (nn < 1 ? '不到 1' : nn < 10 ? n1(nn) : com(nn)) + ' 部';
    const list = [useW ? '風車 ' + wT : '', useS ? '太陽能板' + sT : '', useN ? '核電 ' + nT : ''].filter(Boolean).join('、');
    const off = saved * D.swap * c.pop, offW = off * s[0] / D.turbine, offS = saved * D.swap * s[1] / yieldP, offN = off * s[2] / D.reactor;
    const offT = [useW && offW >= 1 ? '風車 ' + un(offW, '支') : '', useS && sheets(offS) ? '太陽能板' + perN + sheets(offS) + ' 片' : '', useN && offN >= 0.1 ? '核電 ' + (offN < 10 ? n1(offN) : com(offN)) + ' 部' : ''].filter(Boolean).join('、');
    const lessD = day * state.u / 100, lessK = Math.max(1, Math.round(lessD / 8.9 * 13));
    const need = burnt * D.swap / 365, home = need / 6.4;
    const t0 = n1(heat(tot)), t1 = n1(warm);
    return {
    hasGap: gap > 0, noGap: gap <= 0, cutAny: burnt > 0,
    k: { n: c.n, day: Math.round(day), life, tot: n1(tot),
    say: inMix === null ? names[big] + '占了排碳的 ' + share + '%。' : share - inMix >= 5 && inMix < 50 ? names[big] + '只占能源的 ' + inMix + '%，卻占了排碳的 ' + share + '%。' : names[big] + '占能源的 ' + inMix + '%，占排碳的 ' + share + '%。' },
    countries: K.map((q, i) => ({ n: q.n, icon: ICON[q.c], ...press(i === state.k, { k: i, coal: null, oil: null, gas: null, f: null }), d: state.more || i < 6 || i === state.k ? 'flex' : 'none' })),
    more: { on: state.more ? 'true' : 'false', t: state.more ? '收起來' : '全部 24 國', pick: () => set({ more: !state.more }) },
    mix, air, hasMix: !!c.mix, noMix: !c.mix,
    a1: adv[0], a2: adv[1], a3: adv[2],
    coal: knob('coal'), oil: knob('oil'), gas: knob('gas'),
    reset: () => set({ coal: 0, oil: 0, gas: 0 }),
    out: { t: '+' + n1(warm) + '°C', halo: ['#FFE27A', '#FFB078', '#F08C70'][level], was: n1(tot), pc: n1(pc), gap: pc <= cap ? '守住 1.5°C 了！' : '要守住 1.5°C，每人只能排 ' + n1(cap) + ' 噸' },
    gap: {
    t: burnt > 0 ? '換掉' + done + '，要再蓋多少才夠？' : '換掉之後，要再蓋多少才夠？',
    b: burnt > 0 ? '少燒的部分，要用乾淨的電補回來：平均每人每天 ' + n1(need) + ' 度' + (isTW ? '，大約是家裡插座一天用電的 ' + n1(home) + ' 倍。' : '。') : '先在上面拉一下，這裡就會算出要再蓋多少。',
    tag: gap > 0 ? '要再蓋' : '結果',
    brief: gap > 0 ? list : burnt > 0 ? '少用就夠了，不用再蓋' : '還沒有換掉任何燃料',
    less: state.u === 0 ? '這是照現在的用量算的。按「少用 10%」，看看可以少蓋多少。' : '每人每天少用 ' + Math.round(lessD) + ' 度能源，大約等於少開 ' + lessK + ' 公里的車。' + (gap > 0 && offT ? '這樣可以少蓋' + offT + '。' : ''),
    head: gap > 0 ? '就要再蓋這些' : burnt > 0 ? '不用再蓋了' : '還沒有換掉燃料',
    how: gap > 0 ? how + (state.u ? '，而且少用 ' + state.u + '%' : '') : burnt > 0 ? '少用 ' + state.u + '% 就夠了' : '回到上面拉一拉',
    why: burnt > 0 ? '換掉的部分，原本給每人每天 ' + Math.round(burnt / 365) + ' 度能源。少用 ' + state.u + '% 就省下 ' + Math.round(lessD) + ' 度，已經抵掉了，所以不用再蓋新的。' : '把煤、石油或天然氣往右拉，這裡就會告訴你要再蓋多少。',
    pace: s[2] > 0.5 ? '核電要整部蓋好才有電，不能一批一批來，所以沒辦法照風車和太陽能的速度估。' : '照' + c.n + '現在蓋風車和太陽能的速度，' + years(Math.max(c.pace, 0.1)) + '。' + (c.pace < own.v ? '照' + own.n + '的速度，' + years(own.v) + '。' : ''),
    after: '每人一年排的碳，從 ' + n1(tot) + ' 噸變成 ' + n1(pc) + ' 噸。如果全世界都這樣做，2050 年的升溫' + (t0 === t1 ? '差不多還是 +' + t1 + '°C。' : '會從 +' + t0 + '°C 變成 +' + t1 + '°C。'),
    note: (times >= 1.15 ? '這只換掉' + done + '。煤、油、氣全部換掉，要蓋的大約是這裡的 ' + (times < 10 ? n1(times) : com(times)) + ' 倍。' : '') + '用量已經包含工廠' + (isTW ? '和半導體' : '') + '，但沒算以後會多用的。風要看天氣，太陽能晚上沒電，所以還要電池和電網；核電要處理核廢料。'
    },
    wind: { on: useW, add: wT, now: c.have[0] < 1 ? '現在還不到 1 支' : '現在有 ' + un(c.have[0], '支'), ...two(wn, c.have[0]), b: !useW ? '' : (isTW ? (wn >= 245 ? '平均每個鄉鎮再多 ' + Math.max(1, Math.round(wn / 368)) + ' 支。' : '平均每 ' + Math.round(368 / wn) + ' 個鄉鎮再多 1 支。') : '平均每 ' + un(per, '人') + '多 1 支。') + '這是海上的大風車，葉片轉一圈的寬度，大約是 101 大樓高度的三分之一。' },
    sun: { on: useS, add: sT, now: sheets(haveS) ? '現在' + perN + sheets(haveS) + ' 片' : '現在還很少', ...two(sp, haveS), b: '一片大約一張單人床大。全國要再鋪 ' + un(sn, '片') + '，' + (land < 0.1 ? '占國土不到 0.1%。' : '大約占國土 ' + n1(land) + '%。') },
    nuc: { on: useN, add: nT, now: c.have[2] < 0.05 || isTW ? '現在沒有' : '現在有 ' + n1(c.have[2]) + ' 部', ...two(nn, isTW ? 0 : c.have[2]), b: '一部大約是核三廠的一部機組。' + (isTW ? '台灣最後一部在 2025 年 5 月停機。' : '') },
    ...Object.fromEntries([0, 1, 2].map((i) => ['r' + i, press(state.r === i, { r: i })])),
    recipes: D.recipes.map((q, i) => ({ n: q.n, tag: q.tag, bar: bar(q.e), top: top3(q.e), copy: !!q.s, only: !q.s, ...press(state.r === i + 3, { r: i + 3 }) })),
    u0: press(state.u === 0, { u: 0 }), u10: press(state.u === 10, { u: 10 }), u20: press(state.u === 20, { u: 20 }),
    own: { bar: bar(c.el), t: top3(c.el) },
    fuelname: names[f], fuelcolor: colors[f], oilNote: f === 'oil' && D.taiwanOil ? '台灣的石油也減了 ' + D.taiwanOil.p + '%，可是連進口商品一起算，每人排碳反而多了 ' + D.taiwanOil.q + '%，所以沒有選進來。' : '',
    acTurbines: Math.round(AC / D.turbine),
    tcoal: press(f === 'coal', { f: 'coal' }), toil: press(f === 'oil', { f: 'oil' }), tgas: press(f === 'gas', { f: 'gas' }),
    stars: stars.map(star),
    sectors: c.sec.map((q) => ({ n: q[0], v: q[1] + '%', w: Math.max(4, q[1] / topSec * 100).toFixed(0) + '%' })),
    isTW,
    together: isTW ? '家裡用的電大約只占台灣排碳的一成。插座後面的發電廠和工廠，要靠政府、企業和我們一起改。' : c.n + '最大的一塊是' + c.sec[0][0] + '，要靠政府、企業和大家一起改。'
    };
  }
  mount(view, {
    date: D.date,
    state: { k: Math.max(0, K.findIndex((q) => q.c === want)), coal: null, oil: null, gas: null, f: null, r: even < 0 ? 0 : even + 3, u: 0, more: false },
    after: (state) => { const to = state.k ? '?c=' + K[state.k].c : ''; if (to !== location.search) history.replaceState(null, '', to || location.pathname); },
  });
  // 手機上國家是一排可以滑的按鈕，把選到的那一國滑到中間
  const row = document.querySelector('.who'), on = row.querySelector('[aria-pressed=true]');
  row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
}

load('data/energy.json').then(start).catch(fail);
