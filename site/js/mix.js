// 用風車、太陽能、核電來補電：各補多少、要蓋多久。能源頁和公式頁共用
// 可以拿來補的三種能源，順序都是風車、太陽能、核電
export const SRC = ['風車', '太陽能', '核電'], TINT = ['#A5C8F3', '#FFD34D', '#CDBDF0'];
export const sum = (v) => v.reduce((a, b) => a + b, 0);
export const join = (v) => v.length < 2 ? v.join('') : v.slice(0, -1).join('、') + '和' + v[v.length - 1];
// 每一種各補多少，加起來是 1。
// 最快蓋好：每一種都照世界最快的速度同時動工，完工時間看最慢的那一種。
// 要讓最慢的也最早完工，就要同一年一起蓋完，所以比例等於速度的比例。
export function divide(pick, way, race, mine) {
  const w = pick.map((on, i) => !on ? 0 : way === 'even' ? 1 : way === 'mine' ? mine[i] : race[i]), t = sum(w), n = pick.filter(Boolean).length;
  return w.map((v, i) => t > 0 ? v / t : pick[i] ? 1 / n : 0);
}
// 要幾年：每一種同時動工，最慢的那一種蓋完才算完
export const wait = (need, s, race) => Math.max(...s.map((v, i) => v > 0 ? need * v / race[i] : 0));
// 四捨五入以後加起來還是 100
export function percent(s) {
  const p = s.map((v) => Math.floor(v * 100 + 1e-9)), left = Math.round(sum(s) * 100) - sum(p);
  s.map((v, i) => [v * 100 - p[i], i]).sort((a, b) => b[0] - a[0]).slice(0, left).forEach((q) => p[q[1]]++);
  return p;
}
