// 能源頁：能源從哪裡來、換掉煤油氣要再蓋多少
// 會變的數字都在 data/energy.json，這裡只有換算和句子
import { mount, load, fail, homeLink, stick, before } from './page.js';
import { help } from './help.js';
import { ICON } from './icons.js';
import { SRC, TINT, sum, join, divide, wait, percent } from './mix.js';
import { HOME } from './lang.js';

const names = { coal: '煤', oil: '石油', gas: '天然氣' }, order = ['coal', 'oil', 'gas'];
const colors = { coal: '#55606B', oil: '#D08A45', gas: '#8CC4EE', nuc: '#8466C4', ren: '#7ED08A', other: '#D3DAE0' };
const KINDS = [['燒煤油氣', '#8A96A1'], ['核能', '#8466C4'], ['水力', '#5FA8DC'], ['風力', '#8FD6AC'], ['太陽能', '#FFD34D'], ['其他', '#D9BFA0']];
const bar = (parts) => parts.map((v, i) => ({ w: v + '%', c: KINDS[i][1] })).filter((b) => b.w !== '0%');
const top3 = (parts) => parts.map((v, i) => [v, KINDS[i][0]]).sort((a, b) => b[0] - a[0]).filter((q) => q[0] >= 3).slice(0, 3).map((q) => q[1] + ' ' + q[0] + '%').join('、');

function start(D) {
  // 要靠人更新的數字寫在 scripts/manual.json。台灣的冷氣都調高 1 度，一年可以省幾度電
  const M = D.hand, AC = M.home.yi * 1e8 * M.ac.share / 100 * M.ac.save / 100;
  const K = D.countries, race = D.race.map((r) => r.v), want = new URLSearchParams(location.search).get('c');
  const home0 = K.findIndex((q) => q.c === HOME), asked = K.findIndex((q) => q.c === want), first0 = asked < 0 ? home0 : asked;
  // 按鈕的順序：預設國家排第一個，其他照原本的順序
  const row0 = K.map((q, i) => i); [row0[0], row0[home0]] = [row0[home0], row0[0]];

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
    const day = c.kwh / 365, km = day / M.car.kwh * M.car.km, kmt = km >= 30 ? Math.round(km / 10) * 10 : Math.round(km);
    const world = Math.round(D.world / 365);
    const isTW = c.n === '台灣';
    const life = '這些能源夠一台汽車開 ' + kmt + ' 公里。' + (isTW ? '每個人在家裡用的電只有 6 度，其他都用在發電廠、工廠和車子裡。' : low ? '全世界平均是每人每天 ' + world + ' 度。' : '大部分不是在家裡用掉的，而是用在發電廠、工廠和車子裡。');
    const knob = (key) => ({
    v: val[key], cut: 'calc(16px + (100% - 32px) * ' + val[key] / 100 + ')', share: at[key] / tot < 0.01 ? '不到 1%' : Math.round(at[key] / tot * 100) + '%',
    t: at[key] < 0.1 ? c.n + '本來就很少燒' + names[key] : val[key] === 0 ? '現在因為燒' + names[key] + '，每人一年排 ' + n1(at[key]) + ' 噸碳' : '換掉 ' + val[key] + '% 的' + names[key] + '，每人一年從 ' + n1(at[key]) + ' 噸降到 ' + (val[key] === 100 ? '0' : n1(at[key] - cut[key])) + ' 噸',
    say: names[key] + '換掉 ' + val[key] + '%', set: (ev) => set({ [key]: Number(ev.target.value) })
    });
    const segs = (rows) => rows.filter((r) => r[1] > 0).map((r, i, all) => ({ w: r[1] + '%', c: r[2], line: i < all.length - 1 ? '3px' : '0px', t: r[0] }));
    const mixNames = ['煤', '石油', '天然氣', '核能', '再生能源'], mixColors = [colors.coal, colors.oil, colors.gas, colors.nuc, colors.ren];
    const mix = c.mix ? segs(c.mix.map((v, i) => [mixNames[i] + ' ' + v + '%', v, mixColors[i]])) : [];
    const air = segs([...order.map((k, i) => [names[k] + ' ' + small(c.co2[i]) + ' 噸', c.co2[i] / tot * 100, colors[k]]), ['水泥等其他來源 ' + small(c.rest) + ' 噸', c.rest / tot * 100, colors.other]]);
    const inMix = c.mix ? c.mix[bi] : null;
    const burnt = order.reduce((a, k, i) => a + c.fos[i] * val[k] / 100, 0);
    const saved = Math.min(burnt, c.kwh * state.u / 100);
    const gapP = (burnt - saved) * D.swap, gap = gapP * c.pop;
    const copy = state.way === 'copy' ? D.recipes[state.copy] : null;
    const s = copy ? copy.s : divide(state.pick, state.way, race, state.mine), used = [0, 1, 2].filter((i) => s[i] > 0.0005), pct = percent(s);
    const yieldP = D.panel * c.sun;
    const wn = gap * s[0] / D.turbine, sp = gapP * s[1] / yieldP, sn = sp * c.pop, nn = gap * s[2] / D.reactor;
    const allP = c.fos.reduce((a, b) => a + b, 0), savedAll = Math.min(allP, c.kwh * state.u / 100), times = gapP > 0 ? (allP - savedAll) * D.swap / gapP : 0;
    const base = sp >= 0.95 ? 1 : sp >= 0.1 ? 10 : 100, perN = base === 1 ? '每人 ' : '每 ' + base + ' 人 ';
    const sheets = (v) => { const q = v * base; return base === 1 ? (q < 0.05 ? '' : q < 10 ? n1(q) : com(q)) : (q < 0.5 ? '' : com(q)); };
    const haveS = c.have[1] / c.pop / yieldP;
    const two = (a, b) => { const m = Math.max(a, b) || 1, w = (v) => v <= 0 ? '0px' : Math.max(3, v / m * 100).toFixed(1) + '%'; return { wa: w(a), wn: w(b) }; };
    const land = sn * M.panel.m2 / 1e6 / c.area * 100;
    const per = wn ? c.pop / wn : 0;
    const own = D.fast.find((q) => q.n !== c.n), about = (y) => y > 100 ? '要一百年以上' : y < 1 ? '不用 1 年' : '大約要 ' + Math.round(y) + ' 年';
    const fullYears = (v) => { const y = c.fos[bi] * D.swap / v; return y > 100 ? '要一百年以上' : '需要 ' + Math.max(1, Math.round(y)) + ' 年'; };
    // 要蓋多久：自己的速度（加起來算）、世界最快的速度、換一種分法可以多快
    const mySpeed = sum(used.map((i) => Math.max(0, c.step[i]))), yMine = mySpeed > 0 ? gapP / mySpeed : Infinity, yRace = wait(gapP, s, race), yBest = gapP / sum(used.map((i) => race[i]));
    const like = used.map((i) => SRC[i] + (D.race[i].n === c.n ? '照' + c.n + '自己' : '學' + D.race[i].n)).join('，');
    const pace = [
      mySpeed < 1 ? c.n + '的' + join(used.map((i) => SRC[i])) + '，最近五年幾乎沒有增加，照這個速度要一百年以上。' : yMine >= yRace * 0.98 ? '照' + c.n + '最近五年' + join(used.map((i) => SRC[i])) + '增加的速度，' + about(yMine) + '。' : '',
      '如果每一種都跟世界上蓋得最快的國家一樣快（' + like + '），' + about(yRace) + '。',
      used.length > 1 && Math.round(yRace) > Math.round(yBest) && yRace <= 100 ? '同樣這幾種能源，換成「最快蓋好」的分法，' + about(yBest) + '。' : '',
      '這裡只算蓋的速度，沒有算規劃和審查的時間。' + (s[2] > 0.0005 ? '核電要整部蓋好才能發電，所以用的是平均速度。' : ''),
    ].filter(Boolean);
    const done = order.every((k) => val[k] === 100) ? '全部的' + join(order.map((k) => names[k])) : join(order.filter((k) => val[k] > 0).map((k) => part(val[k]) + names[k]));
    const burn = join(order.filter((k) => val[k] > 0).map((k) => names[k]));
    const less = D.less.find((q) => q.n !== c.n);
    const save = heat(tot) - heat(tot - max);
    const tenth = Math.min(c.fos[bi], c.kwh * 0.1) * D.swap * c.pop / D.turbine;
    const first = { t: '先換掉' + names[big], href: '#swap', b: c.n + '排的碳有 ' + share + '% 來自' + names[big] + '，是最大的來源。如果全世界都像' + c.n + '一樣，只要把' + names[big] + '全部換成乾淨的能源，2050 年就能少升溫 ' + n1(save) + '°C。' };
    const quick = { t: '蓋快一點', href: '#build', b: '照' + c.n + '現在蓋風車和太陽能的速度，要把' + names[big] + '全部換成乾淨的電，' + fullYears(Math.max(c.pace, 0.1)) + '。' + (c.pace >= own.v ? '這已經是世界上數一數二快的了。' : '如果跟' + own.n + '一樣快，只要 ' + Math.max(1, Math.round(c.fos[bi] * D.swap / own.v)) + ' 年。') };
    const adv = tiny
    ? [{ t: '先讓大家用得夠', href: '#top', b: c.acc < 99 ? c.n + '每 100 個人還有 ' + (100 - c.acc) + ' 個人家裡沒有電。這裡該做的，不是再少用能源。' : c.n + '每個人用的能源很少。這裡該做的，不是再少用能源。' }, { t: '新蓋的電廠，直接用乾淨的', href: '#build', b: c.n + '已經有 ' + c.ren + '% 的電來自再生能源，繼續照這樣蓋下去就很好。' }, { t: '不用走冤枉路', href: '#learn', b: '很多國家先燒煤燒了幾十年，再花幾十年換掉。' + c.n + '可以直接跳過燒煤的階段。' }]
    : low
    ? [{ t: '新蓋的電廠，直接用乾淨的', href: '#build', b: c.n + '每個人用的能源只有世界平均的 ' + Math.round(c.kwh / D.world * 100) + '%，以後一定會用得更多。所以新蓋的電廠，一開始就要選乾淨的。' }, first, quick]
    : [first, { t: '一邊也少用一點', href: '#build', b: less.n + '這十年來，每個人少用了 ' + less.p + '% 的能源，平均壽命反而變長。' + c.n + '只要少用 10%，就能少蓋 ' + un(tenth, '支海上大風車') + '。' }, quick];
    const stars = D.top[f].filter((r) => r.n !== c.n).slice(0, 3);
    const star = (r, i) => ({ ...r, i: i + 1, medal: ['#FFD34D', '#D3DAE0', '#E3A26B'][i], a: n1(r.a), b: n1(r.b), t0: n1(r.t0), t1: n1(r.t1), wa: '100%', wb: Math.max(6, r.b / r.a * 100).toFixed(0) + '%' });
    const topSec = Math.max(...c.sec.map((q) => q[1]));
    const shareT = used.map((i) => SRC[i] + ' ' + pct[i] + '%').join('、');
    const how = (copy ? '照' + copy.n + '的比例：' + shareT : used.length === 1 ? '全部用' + SRC[used[0]] + '來補' : '補的電裡面，' + shareT) + (state.u ? '，而且大家少用 ' + state.u + '% 的能源' : '，照現在用量');
    // 選能源：至少留一種；正在照抄別國的時候，按一下就改成只用這一種
    const toggle = (i) => {
      if (copy) return { way: 'fast', pick: [0, 1, 2].map((j) => j === i) };
      const pick = state.pick.map((on, j) => j === i ? !on : on), n = pick.filter(Boolean).length;
      if (!n) return {};
      const keep = sum(state.mine.filter((v, j) => pick[j] && j !== i)) || 0;
      const mine = pick.map((on, j) => !on ? 0 : !state.pick[i] ? (j === i ? 1 / n : (keep ? state.mine[j] / keep : 1 / (n - 1)) * (1 - 1 / n)) : keep ? state.mine[j] / keep : 1 / n);
      return { pick, mine };
    };
    // 自己調：拉一條，其他的照原來的比例分剩下的
    const drag = (i, v) => { const rest = sum(s.filter((q, j) => j !== i)), n = state.pick.filter(Boolean).length - 1; return s.map((q, j) => j === i ? v : !state.pick[j] ? 0 : rest > 1e-6 ? q / rest * (1 - v) : (1 - v) / n); };
    const chosen = [0, 1, 2].filter((i) => state.pick[i]), many = !copy && chosen.length > 1;
    const why = copy ? '照' + copy.n + '現在用風車、太陽能和核電發電的比例來分。' : !many ? '全部用' + SRC[chosen[0]] + '發的電來補。多選一種，就可以分配每一種各補多少。'
      : state.way === 'fast' ? '電腦算出來的最佳比例：' + (chosen.length === 2 ? '兩' : '三') + '種同時動工、同一年蓋完，總時間最短。蓋得快的就多分一點，速度是看世界上蓋得最快的國家：' + chosen.map((i) => SRC[i] + '看' + D.race[i].n).join('，') + '。'
      : state.way === 'even' ? '每一種都補一樣多的電。要等最慢的那一種蓋完，才算全部完工。' : '拉動其中一條，其他的會自動跟著變，加起來永遠是 100%。';
    const useW = s[0] > 0.0005 && wn >= 0.05, useS = s[1] > 0.0005 && sp >= 0.005, useN = s[2] > 0.0005 && nn >= 0.05;
    const wT = un(Math.max(1, wn), '支'), sT = perN + sheets(sp) + ' 片', nT = (nn < 1 ? '不到 1' : nn < 10 ? n1(nn) : com(nn)) + ' 部';
    const list = [useW ? '風車 ' + wT : '', useS ? '太陽能板' + sT : '', useN ? '核電 ' + nT : ''].filter(Boolean).join('、');
    const off = saved * D.swap * c.pop, offW = off * s[0] / D.turbine, offS = saved * D.swap * s[1] / yieldP, offN = off * s[2] / D.reactor;
    const offT = [useW && offW >= 1 ? '風車 ' + un(offW, '支') : '', useS && sheets(offS) ? '太陽能板' + perN + sheets(offS) + ' 片' : '', useN && offN >= 0.1 ? '核電 ' + (offN < 10 ? n1(offN) : com(offN)) + ' 部' : ''].filter(Boolean).join('、');
    const lessD = day * state.u / 100, lessK = Math.max(1, Math.round(lessD / M.car.kwh * M.car.km));
    const need = burnt * D.swap / 365, home = need / 6.4;
    const t0 = n1(heat(tot)), t1 = n1(warm);
    return {
    home: homeLink(state.k === state.first ? '' : c.c),
    hasGap: gap > 0, noGap: gap <= 0, cutAny: burnt > 0, moreAll: gap > 0 && times >= 1.15,
    k: { n: c.n, c: c.c, day: Math.round(day), life, tot: n1(tot),
    say: inMix === null ? c.n + '排的碳有 ' + share + '% 來自' + names[big] + '，是最大的來源。' : share - inMix >= 5 && inMix < 50 ? names[big] + '只提供' + c.n + ' ' + inMix + '% 的能源，卻占了全部排碳的 ' + share + '%。' : names[big] + '提供' + c.n + ' ' + inMix + '% 的能源，占了全部排碳的 ' + share + '%。' },
    countries: row0.map((i, at) => ({ n: K[i].n, icon: ICON[K[i].c], ...press(i === state.k, { k: i, coal: null, oil: null, gas: null, f: null }), d: state.more || at < 6 || i === state.k ? 'flex' : 'none' })),
    more: { on: state.more ? 'true' : 'false', t: state.more ? '收起來' : '看全部 24 國', pick: () => set({ more: !state.more }) },
    mix, air, hasMix: !!c.mix, noMix: !c.mix,
    a1: adv[0], a2: adv[1], a3: adv[2],
    coal: knob('coal'), oil: knob('oil'), gas: knob('gas'),
    reset: () => set({ coal: 0, oil: 0, gas: 0 }),
    out: { t: '+' + n1(warm) + '°C', halo: ['#FFE27A', '#FFB078', '#F08C70'][level], move: n1(tot) === n1(pc) ? '每人一年排 ' + n1(tot) + ' 噸碳。' : '每人一年排的碳，從 ' + n1(tot) + ' 噸降到 ' + n1(pc) + ' 噸。', short: '每人一年排 ' + (n1(tot) === n1(pc) ? '' : n1(tot) + ' → ') + n1(pc) + ' 噸碳',
    gap: pc <= cap ? '升溫守在 1.5°C 以內了！' : '想把升溫守在 1.5°C 以內，每人一年最多只能排 ' + n1(cap) + ' 噸。', goal: pc <= cap ? '升溫守在 1.5°C 以內了！' : '要守住 1.5°C，得降到 ' + n1(cap) + ' 噸' },
    gap: {
    t: burnt > 0 ? '換掉' + done + '，要再蓋多少才夠？' : '換掉之後，要再蓋多少才夠？',
    b: burnt > 0 ? '原本燒' + burn + '得到的能源，要改用乾淨的電補回來。算下來，平均每人每天要多 ' + n1(need) + ' 度乾淨的電' + (isTW ? '，大約是每個人在家裡一天用電量的 ' + n1(home) + ' 倍。' : '。') : '先在上面把煤、石油或天然氣往右拉，這裡就會算出要再蓋多少。',
    tag: gap > 0 ? '要再蓋' : '結果',
    brief: gap > 0 ? list : burnt > 0 ? '少用就夠了，不用再蓋新的' : '還沒有換掉任何燃料',
    less: state.u === 0 ? '這裡是照' + c.n + '現在的用量算的。按「少用 10%」，就能看到可以少蓋多少。' : '每人每天少用 ' + Math.round(lessD) + ' 度能源，大約等於每天少開 ' + lessK + ' 公里的車。' + (gap > 0 && offT ? '這樣' + c.n + '可以少蓋' + offT + '。' : ''),
    head: gap > 0 ? c.n + '總共要再蓋這些' : burnt > 0 ? '不用再蓋新的了' : '還沒有換掉任何燃料',
    how: gap > 0 ? how : burnt > 0 ? '大家少用 ' + state.u + '% 的能源就夠了' : '先回到上面，把圓鈕往右拉',
    why: burnt > 0 ? '原本燒' + burn + '，每人每天可以得到 ' + Math.round(burnt / 365) + ' 度能源。大家少用 ' + state.u + '%，每人每天就省下 ' + Math.round(lessD) + ' 度，已經夠抵掉了，所以不用再蓋新的。' : '把煤、石油或天然氣往右拉，這裡就會告訴你要再蓋多少。',
    pace,
    all: '上面只算「換掉' + done + '」。如果煤、石油和天然氣全部換掉，要蓋的數量大約是上面的 ' + (times < 10 ? n1(times) : com(times)) + ' 倍。',
    after: c.n + '每人一年排的碳，會從 ' + n1(tot) + ' 噸降到 ' + n1(pc) + ' 噸。如果全世界都這樣做，2050 年的升溫' + (t0 === t1 ? '差不多還是 +' + t1 + '°C。' : '會從 +' + t0 + '°C 降到 +' + t1 + '°C。'),
    note1: '這裡的用量，已經包含工廠' + (isTW ? '和半導體廠' : '') + '用掉的能源，但是沒有算以後會增加的用量。',
    note2: '風車要有風、太陽能板要有太陽才能發電，所以還需要電池和電網；核電則要處理核廢料。',
    },
    wind: { on: useW, add: wT, now: c.have[0] < 1 ? c.n + '現在還不到 1 支' : c.n + '現在有 ' + un(c.have[0], '支'), ...two(wn, c.have[0]), b: !useW ? '' : (isTW ? (wn >= 245 ? '平均每個鄉鎮市區要多 ' + Math.max(1, Math.round(wn / 368)) + ' 支。' : '平均每 ' + Math.round(368 / wn) + ' 個鄉鎮市區要多 1 支。') : '平均每 ' + un(per, '人') + '要多 1 支。') + '海上大風車的葉片轉一圈，直徑大約是台北 101 高度的三分之一。' },
    sun: { on: useS, add: sT, now: sheets(haveS) ? c.n + '現在' + perN + sheets(haveS) + ' 片' : c.n + '現在還很少', ...two(sp, haveS), b: '一片大約和單人床一樣大。' + c.n + '總共要再鋪 ' + un(sn, '片') + '，' + (land < 0.1 ? '占國土面積不到 0.1%。' : '大約占國土面積的 ' + n1(land) + '%。') },
    nuc: { on: useN, add: nT, now: isTW ? '台灣現在沒有運轉中的機組，最後一部在 2025 年 5 月停機' : c.have[2] < 0.05 ? c.n + '現在沒有核電' : c.n + '現在有 ' + n1(c.have[2]) + ' 部', ...two(nn, isTW ? 0 : c.have[2]), b: '一部的大小，和核三廠的一部機組一樣。' },
    ...Object.fromEntries([0, 1, 2].map((i) => ['p' + i, press(!copy && state.pick[i], toggle(i))])),
    m0: press(state.way === 'fast', { way: 'fast' }), m1: press(state.way === 'even', { way: 'even' }), m2: press(state.way === 'mine', { way: 'mine', mine: s }),
    many, split: used.length > 1 || (many && state.way === 'mine'), tuning: many && state.way === 'mine', mixq: join(chosen.map((i) => SRC[i])), why,
    shares: used.map((i) => ({ w: s[i] * 100 + '%', c: TINT[i], t: pct[i] >= 26 ? SRC[i] + ' ' + pct[i] + '%' : pct[i] >= 9 ? pct[i] + '%' : '' })),
    mine: chosen.map((i) => ({ id: 'mine' + i, t: SRC[i] + ' ' + pct[i] + '%', v: pct[i], set: (ev) => set({ mine: drag(i, Number(ev.target.value) / 100) }) })),
    recipes: D.recipes.map((q, i) => ({ n: q.n, tag: q.tag, bar: bar(q.e), top: top3(q.e), copy: !!q.s, only: !q.s, ...press(!!copy && state.copy === i, { way: 'copy', copy: i }) })),
    u0: press(state.u === 0, { u: 0 }), u10: press(state.u === 10, { u: 10 }), u20: press(state.u === 20, { u: 20 }),
    own: { bar: bar(c.el), t: top3(c.el) },
    fuelname: names[f], fuelcolor: colors[f], oilNote: f === 'oil' && D.taiwanOil ? '台灣每個人燒石油排的碳也少了 ' + D.taiwanOil.p + '%。但是把進口商品在國外排的碳也算進來，每人排碳反而多了 ' + D.taiwanOil.q + '%，所以沒有選進這份名單。' : '',
    acTurbines: Math.round(AC / D.turbine),
    cheat: { wind: zh(D.turbine), sun: com(yieldP), nuc: zh(D.reactor), swap: D.swap, count: M.wind.count, watt: M.panel.watt, m2: M.panel.m2, wan: M.nuclear.wan, part: M.nuclear.part, gas: M.car.kwh, km: M.car.km },
    tcoal: press(f === 'coal', { f: 'coal' }), toil: press(f === 'oil', { f: 'oil' }), tgas: press(f === 'gas', { f: 'gas' }),
    stars: stars.map(star),
    sectors: c.sec.map((q) => ({ n: q[0], v: q[1] + '%', w: Math.max(4, q[1] / topSec * 100).toFixed(0) + '%' })),
    isTW,
    together: isTW ? '台灣排的碳，大約只有一成來自家裡用的電。其他大多來自發電廠和工廠，要靠政府、企業和我們一起改。' : c.n + '排最多溫室氣體的是' + c.sec[0][0] + '，要靠政府、企業和大家一起改。'
    };
  }
  mount(view, {
    date: D.date,
    state: { k: first0, first: first0, coal: null, oil: null, gas: null, f: null, pick: [true, true, false], way: 'fast', copy: 0, mine: [0.5, 0.5, 0], u: 0, more: false, ...before().state },
    after: (state) => { const to = state.k !== home0 ? '?c=' + K[state.k].c : ''; if (to !== location.search) history.replaceState(null, '', to || location.pathname); },
  });
  stick('.who');
  help('energy');
  // 手機上國家是一排可以滑的按鈕，把選到的那一國滑到中間
  const row = document.querySelector('.who'), on = row.querySelector('[aria-pressed=true]');
  row.scrollLeft = on.offsetLeft - (row.clientWidth - on.offsetWidth) / 2;
}

load('data/energy.json').then(start).catch(fail);
