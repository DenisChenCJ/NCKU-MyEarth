// 地球的光暈、外圈的 100 個人和建築。首頁和報告書共用
import { ICON, FIXED, WORLD, TAIWAN } from './icons.js';
import { ANIMAL, THING } from './extras.js';

// 光暈是地球的臉色：1、1.5、2 度各換一次
export const FACES = [['平穩', '#D6F2C8', '#A6E08A', '#1F7656'], ['微燒', '#FFF1B8', '#FFE27A', '#7A5B00'], ['發燒', '#FFD0A3', '#FFB078', '#B4470F'], ['高燒', '#FFB9A6', '#F08C70', '#BF3418']];
export const levelOf = (t) => (t < 1 ? 0 : t < 1.5 ? 1 : t < 2 ? 2 : 3);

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

// 外圈 100 個人的臉：sad 是 100 人裡有幾個人赤貧，他們不會笑
export const crowd = (sad) => {
  const low = (i) => Math.floor((i + 1) * sad / 100) > Math.floor(i * sad / 100);
  return CROWD.map((p, i) => ({ ...p, c: low(i) ? '#C6D0D8' : p.coat, m: low(i) ? 'M14.5 27 q5.5 -6 11 0' : 'M14.5 23 q5.5 6 11 0', b: low(i) ? 'M11.5 15.2 l5 -2.2 M28.5 15.2 l-5 -2.2' : '', d: low(i) ? 'M13 21.5 q-2.8 4 0 5 q2.8 -1 0 -5Z' : '' }));
};
// 外圈的建築和國家的三個圖，c 是國家代碼，WLD 是整個地球
export const town = (c) => BASE + (c === 'TWN' || c === 'WLD' ? [[0, 0], [36, 108], [144, 144], [324, 252]].map(([deg, k]) => around(deg, (c === 'WLD' ? WORLD : TAIWAN)[k]))
  : [around(324, ANIMAL[c][1], true), around(0, ICON[c], true), around(36, THING[c][1], true), around(144, WORLD[144])]).join('');
export const artName = (c) => (c === 'TWN' ? '黑熊、台北 101、天燈' : [ANIMAL[c][0], MARK[c], THING[c][0]].join('、'));
