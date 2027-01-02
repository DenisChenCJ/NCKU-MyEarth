// 會轉的地球。拖一下就轉，點國家就選。
// 只有地球轉，站在外圈的人和建築不動。
import { LANG, tr } from './lang.js';

const CX = 430, CY = 392, R = 262, RAD = Math.PI / 180;
const GREEN = '#A6E08A', PALE = '#CDEBBB', PICKED = '#FFD34D', HOVER = '#FFF3A8', INK = '#17344C', SEA = '#86D3F2';
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// 地圖上的小裝飾：[經度, 緯度, 圖]
const HILL = '<path d="M-34 16L-16 -16L2 16Z" fill="#B7A6D9"/><path d="M-8 18L14 -22L36 18Z" fill="#C9BBE6"/><path d="M6 -7L14 -22L22 -7L17 -10L13 -5Z" fill="#FFFFFF" stroke-width="2"/>';
const WOOD = '<path d="M-20 14v7M0 4v7M20 14v7" fill="none"/><path d="M-20 -10L-10 14H-30ZM0 -20L10 4H-10ZM20 -10L30 14H10Z" fill="#4FA868"/>';
const ROCK = '<path d="M-21 10C-17 -10 15 -10 21 10Z" fill="#FFB078"/>';
const DUNE = '<path d="M-30 10C-20 -8 -8 -8 0 4C8 -6 20 -6 30 10Z" fill="#FFDF94"/>';
const WHALE = '<path d="M-36 8C-36 -14 6 -18 18 6C24 0 32 -4 36 -12C40 -4 40 10 28 18C16 32 -32 32 -36 8Z" fill="#6FA9D6"/><path d="M-10 -14C-10 -24 -18 -24 -18 -30M-10 -14C-10 -24 -2 -24 -2 -30" fill="none"/><circle cx="-22" cy="7" r="2.6" fill="#17344C" stroke="none"/>';
const BOAT = '<path d="M0 6V-28" fill="none"/><path d="M4 2V-26L20 2Z" fill="#FFFFFF"/><path d="M-4 2V-18L-16 2Z" fill="#FFD34D"/><path d="M-20 7H20L12 18H-12Z" fill="#E8644A"/>';
const WAVE = '<path d="M-16 0q8 -8 16 0q8 8 16 0" fill="none" stroke="#FFFFFF" stroke-width="4"/>';
const STICKERS = [[86, 33, HILL], [-108, 42, HILL], [-69, -18, HILL], [98, 61, WOOD], [-105, 57, WOOD], [-61, -6, WOOD], [21, 0, WOOD], [133, -25, ROCK], [12, 23, DUNE],
  [74, -24, WHALE], [-150, 14, WHALE], [-38, 27, BOAT], [160, 14, BOAT], [150, -2, WAVE], [152, 26, WAVE], [92, -34, WAVE], [58, -6, WAVE], [172, -14, WAVE], [-130, -18, WAVE], [-112, 8, WAVE], [-168, 38, WAVE], [-24, -22, WAVE], [-46, 44, WAVE], [-8, -44, WAVE], [-100, -40, WAVE], [110, -46, WAVE]];

const point = (lon, lat) => { const a = lon * RAD, b = lat * RAD; return [Math.cos(b) * Math.cos(a), Math.cos(b) * Math.sin(a), Math.sin(b)]; };
const pack = (flat) => { const out = new Float32Array(flat.length / 2 * 3); for (let i = 0; i < flat.length; i += 2) out.set(point(flat[i] / 10, flat[i + 1] / 10), i / 2 * 3); return out; };
const middle = (flat) => {
  let a = 0, x = 0, y = 0;
  for (let i = 0; i < flat.length; i += 2) {
    const j = (i + 2) % flat.length, c = flat[i] * flat[j + 1] - flat[j] * flat[i + 1];
    a += c; x += (flat[i] + flat[j]) * c; y += (flat[i + 1] + flat[j + 1]) * c;
  }
  return [x / (3 * a) / 10, y / (3 * a) / 10];
};
const inside = (flat, x, y) => {
  let odd = false;
  for (let i = 0, j = flat.length - 2; i < flat.length; j = i, i += 2) {
    if ((flat[i + 1] > y) !== (flat[j + 1] > y) && x < (flat[j] - flat[i]) * (y - flat[i + 1]) / (flat[j + 1] - flat[i + 1]) + flat[i]) odd = !odd;
  }
  return odd;
};

export function makeGlobe({ svg, grab, world, names, onPick, onMiss }) {
  const land = world.c.map(([code, rings]) => {
    const at = middle(rings[0]);
    if (code !== 'TWN') return { code, rings, shape: rings.map(pack), at };
    // 台灣在這個比例只有幾個像素，所以放大 1.9 倍，再往東移一點，和旁邊的陸地隔開
    const to = [at[0] + 3.2, at[1]];
    const grown = rings.map((r) => r.map((v, i) => Math.round((to[i % 2] + (v / 10 - at[i % 2]) * 1.9) * 10)));
    return { code, rings: grown, shape: grown.map(pack), at: to };
  });
  const places = Object.fromEntries(land.filter((c) => names[c.code]).map((c) => [c.code, c]));
  const borders = world.b.map(pack);
  const cap = pack([...Array(28)].flatMap((_, i) => [(i * 360 / 28 - 180) * 10, (79 + (i % 2) * 3.5) * 10]));

  svg.innerHTML = '<defs><clipPath id="sea"><circle cx="430" cy="392" r="262"/></clipPath></defs><circle cx="430" cy="392" r="262" fill="' + SEA + '"/><g clip-path="url(#sea)">'
    + '<path data-k="edge" fill="' + INK + '" stroke="' + INK + '" stroke-width="12" stroke-linejoin="round"/><path data-k="rest" fill="' + PALE + '" stroke="' + PALE + '" stroke-width="6.5" stroke-linejoin="round"/>'
    + '<path data-k="ours" fill="' + GREEN + '" stroke="' + GREEN + '" stroke-width="6.5" stroke-linejoin="round"/><path data-k="ice" fill="#FFFFFF" stroke="#FFFFFF" stroke-width="6.5" stroke-linejoin="round"/>'
    + '<path data-k="line" fill="none" stroke="#5FAE5A" stroke-width="2" stroke-dasharray="1 6" stroke-linecap="round" stroke-linejoin="round"/><path data-k="cap" fill="#FFFFFF" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/>'
    + '<path data-k="over" fill="#FFF3A8" stroke="' + INK + '" stroke-width="3" stroke-linejoin="round"/><path data-k="one" fill="' + PICKED + '" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>'
    // 台灣畫在所有陸地上面，外面先鋪一圈海。地球轉到任何角度，台灣四周都一定是海
    + '<path data-k="sea" fill="' + SEA + '" stroke="' + SEA + '" stroke-width="22" stroke-linejoin="round"/><path data-k="tw" stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round"/>'
    + '<g stroke="' + INK + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round">' + STICKERS.map((s) => '<g data-s>' + s[2] + '</g>').join('') + '</g>'
    + '<path d="M618 150C720 270 700 500 520 640C640 640 720 520 720 392C720 290 680 200 618 150Z" fill="' + INK + '" opacity=".1"/></g>'
    + '<circle cx="430" cy="392" r="262" fill="none" stroke="' + INK + '" stroke-width="5"/>'
    + ['over', 'one'].map((k) => '<g data-t="' + k + '" style="display:none"><path stroke="' + INK + '" stroke-width="3.5" stroke-linejoin="round" fill="' + (k === 'one' ? '#FFFFFF' : INK) + '"/><text y="-27" text-anchor="middle" font-size="24" fill="' + (k === 'one' ? INK : '#FFFFFF') + '"></text></g>').join('');
  const part = Object.fromEntries([...svg.querySelectorAll('[data-k]')].map((p) => [p.dataset.k, p]));
  const tag = Object.fromEntries([...svg.querySelectorAll('[data-t]')].map((p) => [p.dataset.t, p]));
  const stickers = [...svg.querySelectorAll('[data-s]')].map((el, i) => ({ el, p: point(STICKERS[i][0], STICKERS[i][1]) }));

  let lon = 118, lat = 16, picked = null, over = null, turn = null, sl, cl, sp, cp;
  const spot = (x, y, z) => { const a = x * cl + y * sl; return [y * cl - x * sl, cp * z - sp * a, sp * z + cp * a]; };
  const r1 = (v) => Math.round(v * 10) / 10;

  // 一圈外框 → 圓滑的線。跑到背面的點貼在地球邊緣上
  function ring(p) {
    const q = []; let seen = false;
    for (let i = 0; i < p.length; i += 3) {
      let [x, y, c] = spot(p[i], p[i + 1], p[i + 2]);
      if (c < 0) { const h = Math.hypot(x, y) || 1; x /= h; y /= h; } else seen = true;
      q.push([CX + R * x, CY - R * y]);
    }
    if (!seen || q.length < 3) return '';
    const last = q[q.length - 1];
    let d = 'M' + r1((last[0] + q[0][0]) / 2) + ' ' + r1((last[1] + q[0][1]) / 2);
    for (let i = 0; i < q.length; i++) { const a = q[i], b = q[(i + 1) % q.length]; d += 'Q' + r1(a[0]) + ' ' + r1(a[1]) + ' ' + r1((a[0] + b[0]) / 2) + ' ' + r1((a[1] + b[1]) / 2); }
    return d + 'Z';
  }
  const shape = (c) => c.shape.map(ring).join('');

  function label(el, code) {
    const c = places[code], p = c && spot(...point(...c.at));
    el.style.display = p && p[2] > 0.12 ? '' : 'none';
    if (!p) return;
    // 中文每個字一樣寬；其他語言的字有寬有窄，要量過才知道牌子多寬
    const name = tr(names[code]);
    el.lastChild.textContent = name;
    const w = LANG === 'zh' ? name.length * 12 + 16 : Math.round(el.lastChild.getComputedTextLength() / 2 + 16);
    el.setAttribute('transform', 'translate(' + r1(CX + R * p[0]) + ' ' + r1(CY - R * p[1]) + ')');
    el.firstChild.setAttribute('d', 'M' + -w + ' -54H' + w + 'V-18H9L0 -4L-9 -18H' + -w + 'Z');
  }

  function draw() {
    sl = Math.sin(lon * RAD); cl = Math.cos(lon * RAD); sp = Math.sin(lat * RAD); cp = Math.cos(lat * RAD);
    let edge = '', rest = '', ours = '', ice = '';
    for (const c of land) {
      const d = shape(c);
      if (c.code === 'TWN') { part.sea.setAttribute('d', d); part.tw.setAttribute('d', d); part.tw.setAttribute('fill', picked === 'TWN' ? PICKED : over === 'TWN' ? HOVER : GREEN); continue; }
      edge += d;
      if (c.code === 'ICE') ice += d; else if (places[c.code]) ours += d; else rest += d;
    }
    part.edge.setAttribute('d', edge); part.rest.setAttribute('d', rest); part.ours.setAttribute('d', ours); part.ice.setAttribute('d', ice);
    let line = '';
    for (const p of borders) {
      let d = '', ok = true;
      for (let i = 0; i < p.length; i += 3) { const [x, y, c] = spot(p[i], p[i + 1], p[i + 2]); if (c < 0.05) { ok = false; break; } d += (i ? 'L' : 'M') + r1(CX + R * x) + ' ' + r1(CY - R * y); }
      if (ok) line += d;
    }
    part.line.setAttribute('d', line); part.cap.setAttribute('d', ring(cap));
    part.one.setAttribute('d', picked && picked !== 'TWN' ? shape(places[picked]) : ''); part.over.setAttribute('d', over && over !== picked && over !== 'TWN' ? shape(places[over]) : '');
    for (const s of stickers) {
      const [x, y, c] = spot(...s.p), k = Math.max(0, Math.min(1, (c - 0.28) / 0.2));
      s.el.style.display = k ? '' : 'none';
      if (k) { s.el.setAttribute('transform', 'translate(' + r1(CX + R * x) + ' ' + r1(CY - R * y) + ') scale(' + (0.5 + 0.5 * c).toFixed(3) + ')'); s.el.style.opacity = k; }
    }
    label(tag.one, picked); label(tag.over, over === picked ? null : over);
  }

  // ---- 動起來：沒人碰就慢慢自轉；選了國家就轉過去
  let dirty = true, drag = null, slide = null, rest = 0, shown = true, last = 0;
  const touch = () => { rest = performance.now() + 9000; };
  new IntersectionObserver((e) => { shown = e[e.length - 1].isIntersecting; }).observe(svg);
  function frame(t) {
    const dt = Math.min(60, t - last);
    if (shown && dt > 28) {
      last = t;
      if (turn) {
        const k = Math.min(1, (t - turn.t) / 800), e = 1 - Math.pow(1 - k, 3);
        lon = turn.lon + turn.dx * e; lat = turn.lat + turn.dy * e; dirty = true;
        if (k === 1) turn = null;
      } else if (slide) {
        lon = wrap(lon + slide.x * dt); lat = level(lat + slide.y * dt); dirty = true;
        const k = Math.exp(-dt / 320); slide.x *= k; slide.y *= k;
        if (Math.hypot(slide.x, slide.y) < 0.004) slide = null;
      } else if (!drag && !picked && !over && t > rest && !still()) { lon -= dt * 0.005; lat += (16 - lat) * 0.02; dirty = true; }
      if (dirty) { dirty = false; draw(); }
    }
    requestAnimationFrame(frame);
  }
  const wrap = (v) => ((v + 540) % 360 + 360) % 360 - 180, level = (v) => Math.max(-50, Math.min(60, v));
  function goTo(code) {
    const c = places[code]; if (!c) return;
    const dx = wrap(c.at[0] - lon), dy = Math.max(-16, Math.min(38, c.at[1] - 6)) - lat; // 不要傾斜太多，選了南半球的國家也看得到北半球
    slide = null;
    if (still()) { lon += dx; lat += dy; dirty = true; } else turn = { t: performance.now(), lon, lat, dx, dy };
  }

  // 螢幕上的一點是哪一國。小國家旁邊一點點也算
  function find(ev) {
    const b = svg.getBoundingClientRect(), k = 860 / b.width;
    const x = ((ev.clientX - b.left) * k - CX) / R, y = -((ev.clientY - b.top) * k - CY) / R, h = x * x + y * y;
    if (h > 1) return null;
    const c = Math.sqrt(1 - h), z = y * cp + c * sp, a = c * cp - y * sp;
    const la = Math.asin(z) / RAD, lo = wrap(lon + Math.atan2(x, a) / RAD);
    let near = null, best = 18 * k / R;
    for (const code of ['TWN', 'KOR', 'NLD', 'GRC']) { const q = spot(...point(...places[code].at)), d = Math.hypot(q[0] - x, q[1] - y); if (q[2] > 0 && d < best) { best = d; near = code; } }
    if (near) return near;
    const hit = land.find((q) => q.rings.some((r) => [0, 3600, -3600].some((w) => inside(r, lo * 10 + w, la * 10))));
    return hit ? hit.code || 'NONE' : null;
  }
  grab.addEventListener('pointerdown', (ev) => { drag = { x: ev.clientX, y: ev.clientY, lon, lat, far: 0, t: ev.timeStamp, sx: 0, sy: 0 }; turn = slide = null; touch(); grab.setPointerCapture(ev.pointerId); });
  grab.addEventListener('pointermove', (ev) => {
    if (drag) {
      // 手指比滑鼠短程，轉快一點
      const k = 860 / svg.getBoundingClientRect().width / R / RAD * (ev.pointerType === 'mouse' ? 1 : 1.3), dx = ev.clientX - drag.x, dy = ev.clientY - drag.y;
      drag.far = Math.max(drag.far, Math.hypot(dx, dy));
      if (drag.far > 5) {
        const a = wrap(drag.lon - dx * k), b = level(drag.lat + dy * k), ms = Math.max(1, ev.timeStamp - drag.t);
        drag.sx = drag.sx * 0.6 + wrap(a - lon) / ms * 0.4; drag.sy = drag.sy * 0.6 + (b - lat) / ms * 0.4; drag.t = ev.timeStamp;
        lon = a; lat = b; over = null; dirty = true;
      }
      touch();
    } else if (ev.pointerType === 'mouse') {
      const code = find(ev), next = places[code] ? code : null;
      if (next !== over) { over = next; dirty = true; grab.style.cursor = next ? 'pointer' : 'grab'; }
      touch();
    }
  });
  const end = (ev) => {
    const was = drag; drag = null; touch();
    if (was && was.far > 5 && ev.type === 'pointerup' && ev.timeStamp - was.t < 80 && !still()) slide = { x: was.sx, y: was.sy };
    if (!was || was.far > 5 || ev.type !== 'pointerup') return;
    const code = find(ev);
    if (places[code]) onPick(code); else if (code) onMiss();
  };
  grab.addEventListener('pointerup', end); grab.addEventListener('pointercancel', end);
  grab.addEventListener('pointerleave', () => { if (over) { over = null; dirty = true; } });
  grab.addEventListener('keydown', (ev) => {
    const step = { ArrowLeft: [-15, 0], ArrowRight: [15, 0], ArrowUp: [0, 10], ArrowDown: [0, -10] }[ev.key];
    if (!step) return;
    ev.preventDefault(); turn = slide = null; lon = wrap(lon + step[0]); lat = level(lat + step[1]); touch(); dirty = true;
  });

  draw(); requestAnimationFrame(frame);
  document.fonts.ready.then(() => { dirty = true; }); // 字型換好以後，牌子的寬度再量一次
  return { select(code) { const next = places[code] ? code : null; if (next === picked) return; picked = next; over = null; dirty = true; if (next) goTo(next); else touch(); } };
}
