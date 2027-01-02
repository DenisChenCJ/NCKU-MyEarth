// 「換一個國家」小視窗的內容。首頁和報告書共用，畫面在 parts.js 的 picker
import { ICON } from './icons.js';
import { hit } from './lang.js';

const AREAS = { 全部: null, 亞洲: 'TWN JPN KOR CHN IND IDN THA TUR', 歐洲: 'GBR FRA DEU ITA ESP NLD GRC', 非洲: 'EGY ZAF KEN', 北美洲: 'USA CAN MEX', 南美洲: 'BRA PER', 大洋洲: 'AUS' };

// s 要有 q（輸入的字）和 area（選的洲）；go 是選了國家以後要做的事
export function finder(s, set, places, now, go) {
  const list = Object.keys(places).filter((c) => c !== 'WLD' && (!s.q || hit(places[c].n, s.q)) && (s.q || s.area === '全部' || AREAS[s.area].includes(c)));
  return {
    q: s.q, set: (ev) => set({ q: ev.target.value }), none: !list.length,
    areas: Object.keys(AREAS).map((n) => ({ n, on: String(!s.q && s.area === n), pick: () => set({ area: n, q: '' }) })),
    list: list.map((c) => ({ n: places[c].n, icon: ICON[c], on: String(c === now), cnt: Object.values(places[c].goals).filter((v) => v.s !== null).length, pick: () => go(c) })),
  };
}
