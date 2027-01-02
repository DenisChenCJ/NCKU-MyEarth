// 小型畫面程式，不靠任何套件。
// 頁面的內容寫在 <template id="view"> 裡：
//   {{ 名稱 }}            換成資料（名稱可以有點，例如 halo.t）
//   :屬性="… {{ 名稱 }}"  屬性跟著資料變；:html 放插圖
//   @click="名稱"         按下去要做的事
//   <x-if test="名稱">、<x-for each="名稱" as="別名">
//   <x-part name="名稱">  每頁共用的區塊，內容在 parts.js
// 資料一變，只改有變的地方，拉桿和動畫才不會中斷。
import { PARTS } from './parts.js';
import { ROOT, link, tr, mid, join, done, html, fix, languages, moved, settle } from './lang.js';

const get = (path, scope) => path.reduce((o, k) => (o == null ? undefined : o[k]), scope);

// 屬性裡只有這幾種是給人看的文字，其他的（樣式、網址、插圖）不經過翻譯
const SEEN = /^:(aria-label|placeholder|title|alt)$/;

function words(text, raw) {
  const bits = text.split(/\{\{\s*([\w$.]+)\s*\}\}/);
  const paths = bits.map((b, i) => (i % 2 ? b.split('.') : b));
  const alone = bits.length === 3 && !bits[0] && !bits[2];
  return (scope) => {
    if (alone) return raw ? get(paths[1], scope) : tr(get(paths[1], scope));
    let out = '';
    for (let i = 0; i < paths.length; i++) { const v = i % 2 ? get(paths[i], scope) ?? '' : paths[i]; out = raw ? out + v : join(out, i % 2 ? mid(v) : v); }
    return raw ? out : done(out);
  };
}

function setter(el, name) {
  if (name === 'html') return (v) => { el.innerHTML = html(v ?? ''); };
  if (name === 'value') return (v) => { if (el.value !== String(v)) el.value = v; };
  return (v) => {
    if (v === false || v == null) el.removeAttribute(name);
    else el.setAttribute(name, v === true ? '' : name === 'href' ? link(v) : v);
  };
}

// 照範本長出一段畫面。回傳 update（填資料）和 clear（整段拿掉）
function build(list, parent, before) {
  const nodes = [], updates = [], clears = [];
  const add = (n) => { nodes.push(n); parent.insertBefore(n, before); return n; };
  const watch = (read, write) => {
    let was;
    updates.push((scope) => { const v = read(scope); if (v !== was) write((was = v)); });
  };
  for (const t of list) {
    if (t.nodeType === 3) {
      const n = add(document.createTextNode(t.data));
      if (t.data.includes('{{')) watch(words(t.data), (v) => { n.data = v ?? ''; });
    } else if (t.nodeType !== 1) {
      continue;
    } else if (t.localName === 'x-if') {
      const mark = add(document.createComment('')), path = t.getAttribute('test').split('.');
      let on = null;
      updates.push((scope) => {
        const want = Boolean(get(path, scope));
        if (want && !on) on = build(t.childNodes, mark.parentNode, mark);
        if (!want && on) { on.clear(); on = null; }
        if (on) on.update(scope);
      });
      clears.push(() => on && on.clear());
    } else if (t.localName === 'x-for') {
      const mark = add(document.createComment('')), path = t.getAttribute('each').split('.'), as = t.getAttribute('as'), made = [];
      updates.push((scope) => {
        const rows = get(path, scope) || [];
        while (made.length > rows.length) made.pop().clear();
        while (made.length < rows.length) made.push(build(t.childNodes, mark.parentNode, mark));
        rows.forEach((row, i) => { const inner = Object.create(scope); inner[as] = row; made[i].update(inner); });
      });
      clears.push(() => made.forEach((m) => m.clear()));
    } else {
      const el = document.importNode(t, false), live = [];
      for (const a of [...t.attributes]) {
        if (a.name[0] === ':' || a.name[0] === '@') { el.removeAttribute(a.name); live.push(a); }
      }
      add(el);
      if (t.childNodes.length) {
        const inside = build(t.childNodes, el, null);
        updates.push(inside.update);
      }
      for (const a of live) {
        if (a.name[0] === ':') { watch(words(a.value, !SEEN.test(a.name)), setter(el, a.name.slice(1))); continue; }
        const path = a.value.split('.');
        let now;
        updates.push((scope) => { now = get(path, scope); });
        el.addEventListener(a.name.slice(1), (ev) => now && now(ev));
      }
    }
  }
  return {
    update: (scope) => { for (const u of updates) u(scope); },
    clear: () => { clears.forEach((c) => c()); nodes.forEach((n) => n.remove()); },
  };
}

export const day = (iso) => { const [y, m, d] = iso.split('-').map(Number); return y + ' 年 ' + m + ' 月 ' + d + ' 日'; };

// 聯絡信箱。拆開寫，到處收集信箱的程式比較不容易抓到
const MAIL = ['gtr6gb836', 'gmail.com'].join('@');

export const load = (path) => fetch(ROOT + path, { cache: 'no-cache' }).then((r) => {
  if (!r.ok) throw new Error(path + ' ' + r.status);
  return r.json();
});

// 「回首頁」要回到剛才在首頁看的國家。在這一頁換過國家的話，就帶著新的國家回去
export function homeLink(changed) {
  let to = changed;
  if (!to) {
    try {
      const was = JSON.parse(sessionStorage.getItem('home'));
      if (was) return 'index.html' + (was.c === 'WLD' ? '' : '?c=' + encodeURIComponent(was.c)) + (was.tune ? '#tune' : '');
    } catch { /* 沒有記錄就看網址 */ }
    to = new URLSearchParams(location.search).get('c');
  }
  return 'index.html' + (to && to !== 'WLD' ? '?c=' + encodeURIComponent(to) : '');
}

// 往下滑、看不到 mark 那一塊以後，頁首改成顯示現在看的國家
export function stick(mark) {
  const hd = document.querySelector('.hd'), el = document.querySelector(mark);
  const look = () => hd.classList.toggle('stuck', el.getBoundingClientRect().bottom <= hd.offsetHeight + 2);
  addEventListener('scroll', look, { passive: true });
  look();
}

// 捲到一半停下來的時候，自動把 mark 那一塊收完，或整塊露出來，不會只剩一截
export function tuck(mark) {
  const el = document.querySelector(mark), calm = matchMedia('(prefers-reduced-motion: reduce)'), ends = 'onscrollend' in window;
  const ENOUGH = 30, REST = 120; // 捲超過 30 點就算想離開；很高的時候（手機展開按鈕），剩不到 120 點才收
  let was = scrollY, down = true, touch = false, timer = 0;
  const settle = () => {
    const y = scrollY, full = el.offsetHeight;
    if (y <= 0 || y >= full || touch || document.querySelector('dialog[open]') || el.querySelector(':focus-visible') || (window.visualViewport && visualViewport.scale > 1.05)) return;
    const tall = full > innerHeight * 0.6, gone = down ? y : full - y, rest = full - gone;
    if (tall && rest > REST) return;
    scrollTo({ top: (gone >= ENOUGH) === down ? full : 0, behavior: calm.matches ? 'auto' : 'smooth' });
  };
  const soon = () => { clearTimeout(timer); timer = setTimeout(settle, 160); };
  addEventListener('scroll', () => { if (scrollY !== was) down = scrollY > was; was = scrollY; if (!ends) soon(); }, { passive: true });
  if (ends) addEventListener('scrollend', settle);
  addEventListener('touchstart', () => { touch = true; }, { passive: true });
  for (const k of ['touchend', 'touchcancel']) addEventListener(k, (ev) => { touch = ev.touches.length > 0; soon(); }, { passive: true });
}

// 固定在頁首下面的目錄：標出現在看到哪一段。手機放不下的時候，目錄自己往旁邊捲
export function follow() {
  const pin = document.querySelector('.pin'), nav = pin.querySelector('.toc'), links = [...nav.querySelectorAll('a')], spots = links.map((a) => document.getElementById(a.getAttribute('href').slice(1)));
  let now = -2;
  const look = () => {
    const line = nav.getBoundingClientRect().bottom + innerHeight * 0.18, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 4, stuck = pin.getBoundingClientRect().top <= parseFloat(getComputedStyle(pin).top) + 2;
    let i = end ? spots.length - 1 : -1;
    if (stuck && !end) spots.forEach((s, k) => { if (s.getBoundingClientRect().top <= line) i = k; });
    if (i === now) return;
    now = i;
    links.forEach((a, k) => (k === i ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
    if (nav.scrollWidth > nav.clientWidth) { const a = links[Math.max(0, i)]; nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: 'smooth' }); }
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();
}

// 電腦版右下角的「回到最上面」：往下滑超過一個畫面才出現，手機和窄的視窗不放（樣式在 site.css）
function upward() {
  const b = document.createElement('button'), LOW = 20, SIZE = 46;
  b.type = 'button'; b.className = 'totop'; b.title = tr('回到最上面'); b.setAttribute('aria-label', b.title);
  b.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#17344C" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M4 3.5H20M12 21V9M6 14.5L12 8.5L18 14.5"></path></svg>';
  b.addEventListener('click', () => { scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); document.querySelector('.hd a').focus({ preventScroll: true }); });
  document.body.append(b);
  const look = () => {
    b.classList.toggle('on', scrollY > innerHeight);
    // 底部有時間拉桿、旋鈕，或頁尾那排連結的時候，往上讓開
    let up = LOW;
    for (const el of document.querySelectorAll('#time,#knobs,.ft .end')) { const r = el.getBoundingClientRect(); if (r.height && r.top < innerHeight && r.bottom > innerHeight - LOW - SIZE) up = Math.max(up, innerHeight - r.top + 12); }
    b.style.bottom = Math.round(up) + 'px';
  };
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  look();
}

// <dialog data-open="名稱">：狀態裡的同名欄位有值就打開，關掉就清成 0
export function dialogs(state, set) {
  for (const d of document.querySelectorAll('dialog[data-open]')) {
    const want = Boolean(state[d.dataset.open]);
    if (want && !d.open) d.showModal(); else if (!want && d.open) d.close();
    if (d.dataset.ready) continue;
    d.dataset.ready = '1';
    d.addEventListener('close', () => { if (state[d.dataset.open]) set({ [d.dataset.open]: 0 }); });
    d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
  }
}

// 從本站其他頁面進來的，才有「回上一頁」
const page = (url) => url.split(/[?#]/)[0].replace(/\/(en|ja|ko)\//, '/');
const came = moved ? moved.came : document.referrer.startsWith(ROOT) && page(document.referrer) !== page(location.href) && history.length > 1;
// 按「回上一頁」回來，或是換了語言的時候，把剛才的狀態和捲到哪裡還原
const again = moved || (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward', slot = 'at:' + location.pathname.split('/').pop();
// 換語言的時候，原本看的是預設國家（網址上沒有國家，或寫的就是預設國家），就改看新語言的預設國家，不還原舊的
export const before = () => { try { const was = (again && JSON.parse(sessionStorage.getItem(slot))) || {}; return moved && (moved.ours || !new URLSearchParams(location.search).get('c')) ? { y: was.y } : was; } catch { return {}; } };
const note = (state) => { try { sessionStorage.setItem(slot, JSON.stringify({ state, y: Math.round(scrollY) })); } catch { /* 瀏覽器不給存也沒關係 */ } };

// 頁面裡面的連結（#開頭）只捲動，不多留一筆瀏覽紀錄，「回上一頁」才會真的回到上一頁
document.addEventListener('click', (ev) => {
  const a = ev.target.closest('a[href^="#"]'), to = a && document.getElementById(a.getAttribute('href').slice(1));
  if (!to || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
  ev.preventDefault();
  to.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  if (!to.hasAttribute('tabindex')) to.setAttribute('tabindex', '-1');
  to.focus({ preventScroll: true });
});

// 把頁面長出來。view(狀態, 改狀態) 回傳畫面要用的所有資料
export function mount(view, { state = {}, date = '', after } = {}) {
  const mark = location.hash.slice(1), root = document.getElementById('app'), from = document.getElementById('view').content;
  from.querySelectorAll('x-part').forEach((p) => { p.outerHTML = PARTS[p.getAttribute('name')]; });
  fix(from);
  root.textContent = '';
  const tree = build(from.childNodes, root, null);
  const set = (change) => { Object.assign(state, change); draw(); };
  const draw = () => { tree.update({ mail: MAIL, date: date && day(date), home: homeLink(), came, back: () => history.back(), ...view(state, set) }); if (after) after(state, set); };
  draw();
  languages(came);
  upward();
  addEventListener('pagehide', () => note(state));
  const was = before();
  const spot = mark && document.getElementById(mark);
  if (moved && moved.id) { settle(); document.fonts.ready.then(settle); } else if (was.y) { const go = () => scrollTo(0, was.y); go(); document.fonts.ready.then(go); }
  // 內容是後來才長出來的，所以要自己捲到網址指定的那一段
  else if (spot) document.fonts.ready.then(() => spot.scrollIntoView());
  return { state, set };
}

export function fail(error) {
  console.error(error);
  document.getElementById('app').innerHTML = html('<div class="wait"><p>資料讀不到。請檢查網路，再重新整理一次。</p><button type="button" class="pill" onclick="location.reload()">重新整理</button></div>');
}
