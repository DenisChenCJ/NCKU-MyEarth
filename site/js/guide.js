// 網站說明：感謝名單來自 sites.js，例子裡的數字都從最新資料算出來
import { mount, load, fail, follow } from './page.js';
import { DATA, RULES, MORE, TOOLS, TAIWAN } from './sites.js';
import { PEOPLE } from './people.js';
import { FACES, levelOf, crowd } from './ring.js';
import { draw } from './marks.js';
import { HOME } from './lang.js';

const INK = '#17344C', com = (v) => Math.round(v).toLocaleString('en-US');
const P = (d, f, w) => `<path d="${d}" fill="${f}"${w === undefined ? '' : ` stroke-width="${w}"`}></path>`;
const at = (x, y, s, art) => `<g transform="translate(${x} ${y}) scale(${s})">${art}</g>`;
const pic = (w, h, art) => `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true">${art}</svg>`;
const ink = (art, w = 3) => `<g stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round">${art}</g>`;

// ---- 人：和首頁外圈的人同一種畫法，寬 40、高 46
const who = (p) => ink(P('M7 47C7 27 33 27 33 47Z', p.c) + `<circle cx="20" cy="18" r="12" fill="${p.skin}"></circle>`, 2.4) + P('M8 17C7 2 33 2 32 17C26 10 14 10 8 17Z', p.hair) + `<circle cx="16" cy="19" r="1.8" fill="${INK}"></circle><circle cx="24" cy="19" r="1.8" fill="${INK}"></circle>`
  + (p.d ? P(p.d, '#4DB3E2') : '') + ink((p.b ? P(p.b, 'none') : '') + P(p.m, 'none'), 2);
const shade = P('M7 47C7 27 33 27 33 47Z', '#E7B8C9') + '<circle cx="20" cy="18" r="12" fill="#E7B8C9"></circle>';
// 100 個人排成方陣，sad 是 100 人裡有幾個人赤貧
// 赤貧的人排在一起，加上深一點的底色，兩邊才比得出來
const grid = (cols, sad) => pic(cols * 40, 100 / cols * 48, crowd(Math.max(0, sad)).sort((a, b) => Boolean(b.d) - Boolean(a.d)).map((p, i) => at(i % cols * 40, Math.floor(i / cols) * 48, 1, sad < 0 ? shade : (p.d ? '<path d="M0 0H40V48H0Z" fill="#8FB0C6"></path>' : '') + who(p))).join('')
  + (sad < 0 ? `<text x="${cols * 20}" y="${100 / cols * 24 + 54}" text-anchor="middle" font-size="160" fill="${INK}">?</text>` : ''));

// ---- 其他插圖
const land = (k) => `<g transform="scale(${k})">` + P('M-14 -9c5-7 13-8 18-5 1 4-4 4-5 7-4 2-7 4-10 2-3-1-4-2-3-4ZM8 5c5-2 8 0 9 2-2 5-5 7-8 6-2-2-3-6-1-8Z', '#83C966') + '</g>';
const wavy = (r, d, f) => { let s = ''; for (let i = 0; i < 18; i++) { const a = i * 20 * Math.PI / 180, m = a + 10 * Math.PI / 180, e = a + 20 * Math.PI / 180; s += (i ? '' : `M${r} 0`) + `Q${((r + d) * Math.cos(m)).toFixed(1)} ${((r + d) * Math.sin(m)).toFixed(1)} ${(r * Math.cos(e)).toFixed(1)} ${(r * Math.sin(e)).toFixed(1)}`; } return P(s + 'Z', f); };
const earth = (r, face) => wavy(r * 1.3, r * 0.22, face[1]) + wavy(r * 1.13, r * 0.18, face[2]) + ink(`<circle r="${r}" fill="#4DB3E2"></circle>`, r / 15) + land(r / 21);
const heart = 'M0 14C-26 -4 -16 -24 -4 -18C-1 -16 0 -13 0 -12C0 -13 1 -16 4 -18C16 -24 26 -4 0 14Z';
const HUG = at(122, 104, 1, earth(70, FACES[0]) + ink(P('M-30 -14q7 -9 14 0M12 -14q7 -9 14 0', 'none') + P('M-9 1q7 8 14 0', 'none'), 4.4) + '<ellipse cx="-36" cy="0" rx="7" ry="4.6" fill="#FFABC8"></ellipse><ellipse cx="33" cy="0" rx="7" ry="4.6" fill="#FFABC8"></ellipse>'
  + ink(P('M-62 20C-54 42 -36 50 -20 46M62 20C54 42 36 50 20 46', 'none'), 13) + `<g stroke="#FFFFFF" stroke-linecap="round" stroke-width="7" fill="none"><path d="M-62 20C-54 42 -36 50 -20 46M62 20C54 42 36 50 20 46"></path></g>` + at(0, 47, 1.35, ink(P(heart, '#FF8FB4'), 2.6)))
  + at(226, 42, 0.62, P(heart, '#FFABC8')) + at(206, 14, 0.38, P(heart, '#FFABC8')) + at(14, 52, 0.46, P(heart, '#FFABC8'));
// 星星的位置用百分比，不管畫面多寬都不會壓到字
const star = (x, y, r) => `<svg x="${x}%" y="${y}%" overflow="visible">` + P(`M0 ${-r}L${r * 0.27} ${-r * 0.27}L${r} 0L${r * 0.27} ${r * 0.27}L0 ${r}L${-r * 0.27} ${r * 0.27}L${-r} 0L${-r * 0.27} ${-r * 0.27}Z`, '#FFE27A') + '</svg>';
const SKY = star(56, 3.6, 8) + star(64, 9, 5) + '<g class="wide">' + [[3, 9, 10], [5.4, 24, 6], [2.2, 47, 8], [4.8, 69, 6], [2.8, 90, 9], [97, 8, 8], [95.2, 30, 6], [97.6, 52, 10], [95, 74, 6], [97, 93, 8], [47, 8, 5]].map((q) => star(...q)).join('')
  + [[1.6, 17], [5.8, 36], [3.6, 58], [5.9, 82], [98.4, 20], [95.8, 42], [98, 64], [96, 85], [41, 4], [68, 4.5]].map(([x, y]) => `<circle cx="${x}%" cy="${y}%" r="2.2" fill="#BFD6E4"></circle>`).join('') + '</g>';
const happy = crowd(0);
const TRIO = '<clipPath id="tc"><path d="M0 0H132V92H0Z"></path></clipPath><g clip-path="url(#tc)">' + at(66, 132, 1, earth(74, FACES[0])) + [[9, 30, -24, 4], [46, 15, 0, 15], [85, 24, 22, 33]].map(([x, y, a, i]) => `<g transform="translate(${x} ${y}) rotate(${a} 20 46)">${who(happy[i])}</g>`).join('') + '</g>';
const mill = (x, y, s, a) => at(x, y, s, ink(P('M-4 0L-2 -84H2L4 0Z', '#FFFFFF') + at(0, -84, 1, `<g transform="rotate(${a})">` + [0, 120, 240].map((d) => `<path transform="rotate(${d})" d="M0 0C-8 -12 -4 -34 0 -46C4 -34 8 -12 0 0Z" fill="#FFFFFF"></path>`).join('') + '</g><circle r="5" fill="#FFD34D"></circle>')));
const MILLS = pic(800, 200, P('M0 0H800V200H0Z', '#D9EEF9') + [[60, 168, 0.8, 10], [150, 150, 0.62, 50], [236, 172, 1, 80], [330, 152, 0.66, 20], [424, 176, 1.1, 40], [516, 150, 0.62, 95], [604, 172, 1, 5], [692, 152, 0.68, 70], [762, 170, 0.84, 30]].map((m) => mill(...m)).join('')
  + P('M0 166Q25 156 50 166T100 166T150 166T200 166T250 166T300 166T350 166T400 166T450 166T500 166T550 166T600 166T650 166T700 166T750 166T800 166V200H0Z', '#4DB3E2') + P('M0 184Q25 176 50 184T100 184T150 184T200 184T250 184T300 184T350 184T400 184T450 184T500 184T550 184T600 184T650 184T700 184T750 184T800 184V200H0Z', '#2F93C4'));
const sheet = (x, y, a, tint, up) => `<g transform="translate(${x} ${y}) rotate(${a})">` + ink(P('M-52 -76H52V76H-52Z', '#FFFFFF') + P('M-52 -76H52V-42H-52Z', tint) + P('M-36 -59H14', 'none', 6) + P('M-36 -22H36M-36 -2H36M-36 18H12', 'none', 4)
  + (up ? P('M20 62V40M10 49L20 39L30 49', 'none', 5) : P('M20 38V60M10 51L20 61L30 51', 'none', 5))) + '</g>';
const SHEETS = pic(800, 200, P('M0 0H800V200H0Z', '#EAF6EC') + sheet(150, 104, -7, '#8FD6AC', 1) + sheet(276, 100, 4, '#FFABC8', 1) + sheet(400, 104, -3, '#FFD34D', 1) + sheet(524, 100, 5, '#A5C8F3', 0) + sheet(650, 104, -5, '#E3DAF7', 1));
const hot = (t, face) => pic(800, 200, P('M0 0H800V200H0Z', '#BFE7F7') + at(250, 100, 1, earth(62, face)) + ink(P('M397 36A15 15 0 0 1 427 36V122A27 27 0 1 1 397 122Z', '#FFFFFF') + '<circle cx="412" cy="143" r="14" fill="#FF7F5C"></circle>' + `<path d="M412 138V${(128 - Math.min(4, t) * 22).toFixed(0)}" stroke="#FF7F5C" stroke-width="9"></path>`, 4.5) + `<text x="468" y="124" font-size="76" fill="${INK}">+${t.toFixed(1)}°C</text>`);
const desk = ink(P('M14 138H286V150H14Z', '#E0A569') + P('M34 150V168M266 150V168', 'none'));
const pc = (x, tint) => at(x, 138, 1, ink(P('M-27 0V-34H27V0Z', tint) + P('M-34 0H34', 'none', 5)));
// Claude 畫成一台小機器人，和 Denis 坐在一起
const robot = ink(P('M7 47C7 29 33 29 33 47Z', '#E3DAF7') + P('M20 7V0', 'none') + '<circle cx="20" cy="0" r="2.6" fill="#FFD34D"></circle><rect x="5" y="7" width="30" height="24" rx="9" fill="#F9C39F"></rect>', 2.4)
  + `<circle cx="14.5" cy="18" r="2.2" fill="${INK}"></circle><circle cx="25.5" cy="18" r="2.2" fill="${INK}"></circle><ellipse cx="10.5" cy="23" rx="2.4" ry="1.5" fill="#FF9DB8"></ellipse><ellipse cx="29.5" cy="23" rx="2.4" ry="1.5" fill="#FF9DB8"></ellipse>` + ink(P('M16.5 22.5q3.5 4 7 0', 'none'), 2);
const TEAM = at(40, 46, 2, who(happy[9])) + at(178, 46, 2, robot) + at(150, 52, 1, earth(30, FACES[0])) + pc(80, '#FFD34D') + pc(218, '#8FD6AC') + desk + at(118, 14, 0.42, P(heart, '#FF8FB4')) + at(184, 18, 0.34, P(heart, '#FF8FB4'));

// ---- 感謝名單
const pick = (names, list) => names.map((n) => list.find((r) => r[0] === n)).map(([n, href]) => ({ n, href }));
const thanks = [
  { t: '資料主要來自', rows: [{ n: 'Our World in Data', href: 'https://ourworldindata.org/' }, { n: 'Climate TRACE', href: 'https://climatetrace.org/' }] },
  ...DATA.map(([t, , list]) => ({ t: t + '的調查', rows: list.map(([n, href]) => ({ n, href })) })),
  { t: '公式和目標', rows: RULES.filter((r) => !TAIWAN.includes(r[0]) && !r[1].includes('/report/')).map(([n, href]) => ({ n, href })) },
  { t: '台灣的資料', rows: pick(TAIWAN, [...RULES, ...MORE.flatMap((m) => m[2])]) },
  { t: '地圖和字型', rows: pick(['Natural Earth', 'jf open 粉圓'], TOOLS) },
];
const ideas = [['bubbles', '先看數據，再下判斷', 'Hans Rosling 發現，大家對世界的印象常常是錯的。'], ['nine', '地球有不能超過的界線', 'Johan Rockström 和各國科學家，一起找出九條安全界線。'], ['donut', '人過得好，也不傷害地球', 'Kate Raworth 認為，這樣的經濟才是好的經濟。']].map(([k, n, t]) => ({ n, t, icon: draw(k, 64) }));

function start([H, E, C]) {
  const poor = H.places.WLD.poor, years = Object.keys(poor).map(Number).sort((a, b) => a - b), last = years[years.length - 1], sad = Math.round(poor[last]), sad0 = Math.round(poor[1990]);
  const T = H.places[HOME], tw = E.countries.find((c) => c.c === HOME), ty = Math.max(...Object.keys(T.co2).map(Number)), tons = T.co2[ty];
  const people = Object.values(H.people).reduce((a, b) => a + b, 0), warm = H.base + H.best * tons * people / 1000;
  // 幾乎不燒煤的國家（例如英國），改用天然氣當例子
  const fi = tw.fos[0] > 1000 ? 0 : 2, fuel = ['煤', '石油', '天然氣'][fi], mills = tw.fos[fi] * E.swap * tw.pop / E.turbine, cell = (rows) => rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('');
  const cases = [
    { from: '全世界有多少人赤貧（一天能用的錢不到 3 美元）', raw: cell(years.slice(-3).map((y) => [y + ' 年', poor[y] + '%'])), art: grid(20, sad), say: '把全世界縮成 100 個人，裡面有 ' + sad + ' 個人還在赤貧。', go: '看看這 100 個人', href: 'index.html' },
    { from: T.n + '一年燒掉多少' + fuel, raw: cell([['每人一年燒的' + fuel, com(tw.fos[fi]) + ' 度'], [T.n + '的人口', com(tw.pop) + ' 人'], ['一支海上大風車一年發的電', com(E.turbine) + ' 度']]), art: MILLS, say: '想把這些' + fuel + '全部換成風力發電，大約要再蓋 ' + com(Math.round(mills / 100) * 100) + ' 支海上大風車。', go: '自己算算看', href: 'energy.html?c=' + HOME + '#swap' },
    { from: '排碳和升溫的關係', raw: cell([[T.n + '每人一年排的二氧化碳', tons + ' 噸'], ['全世界每多排 1 兆噸', '升溫 ' + H.best + '°C'], ['2050 年全世界的人口', Math.round(H.people[2050] * 10) + ' 億人']]), art: hot(warm, FACES[levelOf(warm)]), say: '如果全世界每個人都像' + T.n + '人這樣排碳，2050 年地球會升溫 ' + warm.toFixed(1) + '°C。', go: '換成別的國家', href: 'index.html?c=' + HOME },
    { from: '每週檢查的全部資料', raw: cell([['有幾項資料', C.series + ' 項'], ['有幾筆數字', com(C.rows) + ' 筆'], ['最近檢查的日期', C.checked_at_taipei.slice(0, 10)]]), art: SHEETS, say: '電腦每週寫好 ' + Object.keys(H.places).length + ' 份報告書。打開任何一份，標題就是結論。', go: '讀讀看地球的報告書', href: 'report.html' },
  ];
  const old = grid(10, sad0), now = grid(10, sad), dark = grid(10, -1), names = ['變多了', '差不多', '變少了'];
  const fell = '從 ' + sad0 + ' 人變成 ' + sad + ' 人，少了很多';
  const view = (s, set) => ({
    sky: SKY, hug: HUG, trio: TRIO, team: TEAM, thanks, ideas, cases, groups: PEOPLE.length, series: C.series,
    quiz: {
      opts: names.map((n, i) => ({ n, on: String(s.a === i), cls: 'pill' + (s.a >= 0 && i === 2 ? ' yes' : ''), pick: () => set({ a: i }) })),
      old, oldt: '有 ' + sad0 + ' 個人赤貧（藍色）', year: last, now: s.a < 0 ? dark : now, nowt: s.a < 0 ? '先猜猜看' : '有 ' + sad + ' 個人赤貧（藍色）',
      say: s.a < 0 ? '赤貧的意思，是一個人一天能用的錢不到 3 美元。猜好以後按一個答案，問號那邊就會揭曉。' : s.a === 2 ? '答對了！' + fell + '。可是還有 ' + sad + ' 個人在受苦，所以這件事還沒有做完。' : '其實變少了。' + fell + '。猜錯很正常，Hans Rosling 在演講裡問過很像的題目，很多人也答錯了。',
    },
  });
  mount(view, { date: C.checked_at_taipei.slice(0, 10), state: { a: -1 } });
  follow();
}

Promise.all(['home', 'energy', 'check'].map((f) => load('data/' + f + '.json'))).then(start).catch(fail);
