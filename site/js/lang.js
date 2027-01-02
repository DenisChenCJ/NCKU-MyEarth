// 語言層：網站的文字一律用中文寫，英文、日文、韓文是在放進畫面以前才換掉。
// 中文頁面沒有 window.WORDS，tr、mid、done、html、fix 都把東西原封不動還回去，所以中文版不受影響。
// 其他語言的頁面在 /en/、/ja/、/ko/，由 scripts/pages.py 從中文頁面產生，對照表在 lang/*.json。
const W = window.WORDS;

export const LANG = W ? W.lang : 'zh';
// 每種語言的預設國家。換語言的時候，正在看原本語言的預設國家，就換成新語言的預設國家；特地選了別的國家，就留著
const HOMES = { zh: 'TWN', en: 'GBR', ja: 'JPN', ko: 'KOR' };
export const HOME = HOMES[LANG];
const NAMES = [['zh', '中文', 'zh-Hant'], ['en', 'English', 'en'], ['ja', '日本語', 'ja'], ['ko', '한국어', 'ko']];
// 網站最外層的網址。資料只放一份，每種語言都從這裡拿
export const ROOT = new URL('..', import.meta.url).href;
// 網址打成 /ja、少了最後的斜線，頁面裡的連結會接錯地方，先補上
if (W && location.pathname.split('/').pop() === LANG) location.replace(ROOT + LANG + '/' + location.search + location.hash);

// ---------- 對照表 ----------
// 左邊是中文，右邊是翻譯。# 代表數字，@ 代表國家，* 代表其他字（要在表裡查得到）。
// 右邊用 {1}、{2} 把它們放回去；{1|a|b} 看數字選單複數；{1m} 是月份；{1y} 是西元年或幾年；{1'} 是國家單獨出現時的名稱。
// * 不會跨到下一句；「一半的*」這種句型也不會跨到清單的下一項。
// 「甲 || 乙」：單獨出現用甲，放進句子裡用乙。韓文的助詞寫成「(은/는)」，會看前一個字自動選。
const HAN = /[㐀-鿿]/, MARK = /[、。，；：！？（）「」《》～＋]|°C/, NUM = '[+−-]?\\d[\\d,]*(?:\\.\\d+)?(?: ?[兆億萬])?';
const EXACT = new Map(), BY = new Map(), WILD = [], seen = new Map();
let PLACE, EITHER;
const need = (v) => typeof v === 'string' && (HAN.test(v) || EXACT.has(v) || MARK.test(v));
const shape = (s) => s.replace(EITHER, (m) => (/\d/.test(m) ? '#' : '@')).replace(/# /g, '#'); // 「3 支」和「3 萬支」算同一種句型
const safe = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');

if (W) {
  PLACE = Object.keys(W.place).sort((a, b) => b.length - a.length).join('|');
  EITHER = new RegExp(NUM + '|' + PLACE, 'g');
  for (const [key, out] of Object.entries({ ...W.place, ...W.t })) {
    if (!/[#@*]/.test(key)) { EXACT.set(key, out); continue; }
    const kinds = key.match(/[#@*]/g), re = new RegExp('^' + key.split(/(# ?|[@*])/).map((p) => ({ '#': '(' + NUM + ')', '# ': '(' + NUM + ') ?', '@': '(' + PLACE + ')', '*': key.endsWith('的*') ? '([^、和。！？；]+?)' : '([^。！？；]+?)' }[p] || safe(p))).join('') + '$');
    const rule = { re, out, kinds, long: key.replace(/[#@*]/g, '').length };
    if (kinds.includes('*')) WILD.push(rule);
    else { const s = shape(key); BY.set(s, [...(BY.get(s) || []), rule]); }
  }
  WILD.sort((a, b) => b.long - a.long);
}

// 數字：中文用萬、億、兆，英文要換成 thousand、million、billion
const UNIT = { 萬: 1e4, 億: 1e8, 兆: 1e12 }, OWN = { ja: { 萬: '万', 億: '億', 兆: '兆' }, ko: { 萬: '만', 億: '억', 兆: '조' } };
function number(s) {
  const m = /^([+−-]?)([\d.,]+) ?([兆億萬])$/.exec(s);
  if (!m) return s;
  if (OWN[LANG]) return m[1] + m[2] + OWN[LANG][m[3]];
  const v = Number(m[2].replace(/,/g, '')) * UNIT[m[3]], n = (q) => String(Number(q.toPrecision(Math.max(2, m[2].replace(/\D/g, '').length))));
  return m[1] + (v >= 1e12 ? n(v / 1e12) + ' trillion' : v >= 1e9 ? n(v / 1e9) + ' billion' : v >= 1e6 ? n(v / 1e6) + ' million' : Math.round(v).toLocaleString('en-US'));
}

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const form = (out, inside) => { const q = out.split(' || '); return inside && q.length > 1 ? q[1] : q[0]; };

// 韓文助詞：前一個字有沒有收尾音。數字和英文字母照韓文的念法
function tail(s) {
  const c = (s.match(/[가-힣0-9A-Za-z%℃²₂]/g) || []).pop() || '';
  if (/[가-힣]/.test(c)) return (c.charCodeAt(0) - 0xac00) % 28;
  return { 0: 21, 1: 8, 3: 16, 6: 1, 7: 8, 8: 8, l: 8, L: 8, m: 16, M: 16, n: 4, N: 4, r: 8, R: 8 }[c] || 0;
}
const josa = (s) => s.replace(/\((은|이|을|과|으로|이에요|이라|이나|아)\/(는|가|를|와|로|예요|라|나|야)\)/g, (m, a, b, i, all) => { const t = tail(all.slice(0, i)); return t && !(a === '으로' && t === 8) ? a : b; });

function fill(rule, m) {
  const raw = m.slice(1), put = [];
  for (let i = 0; i < raw.length; i++) {
    const v = rule.kinds[i] === '#' ? number(raw[i]) : rule.kinds[i] === '@' ? form(W.place[raw[i]], true) : whole(raw[i], true);
    if (v === null) return null;
    put.push(v);
  }
  return rule.out.replace(/\{(\d+)(m|y|'|\|[^}]*)?\}/g, (all, n, how) => {
    const v = put[n - 1], r = raw[n - 1];
    if (!how) return v;
    if (how === 'm') return MONTHS[Number(r) - 1];
    if (how === 'y') return /^(1[89]|2[01])\d\d$/.test(r) ? r : r + (r === '1' ? ' year' : ' years');
    if (how === "'") return form(W.place[r] || v, false);
    const [, one, more] = how.split('|');
    return /^[−-]?1(\.0+)?$/.test(r) ? one : more;
  });
}

const ENDS = LANG === 'ja' ? { '。': '。', '！': '！', '？': '？', '；': '；' } : { '。': '.', '！': '!', '？': '?', '；': ';' };
const MARKS = { '、': ', ', '。': '. ', '，': ', ', '；': '; ', '：': ': ', '！': '!', '？': '?', '（': ' (', '）': ')', '「': '“', '」': '”', '《': '“', '》': '”', '～': '–', '＋': ' + ' };
const marks = (s) => (LANG === 'ja' ? s.replace(/，/g, '、').replace(/°C/g, '℃') : s.replace(/[、。，；：！？（）「」《》～＋]/g, (m) => MARKS[m]).replace(/^ (?=[(])|  +/g, (m) => (m.length > 1 ? ' ' : '')));
const gap = LANG === 'ja' ? '' : ' ';

function exact(s, inside) {
  const e = EXACT.get(s);
  if (e !== undefined) return form(e, inside);
  if (!HAN.test(s.replace(/[兆億萬]/g, ''))) return new RegExp('^' + NUM + '$').test(s) ? number(s) : HAN.test(s) ? null : marks(s);
  for (const r of BY.get(shape(s)) || []) { const m = r.re.exec(s), o = m && fill(r, m); if (o) return o; }
  for (const r of WILD) { const m = r.re.exec(s), o = m && fill(r, m); if (o) return o; }
  return null;
}

// 整句 → 去掉句尾標點 → 一句一句 → 一項一項。每一塊都要查得到才算數
function whole(text, inside) {
  const s = text.replace(/\u00a0/g, ' ').trim();
  const hit = exact(s, inside);
  if (hit !== null) return hit;
  const end = /^(.+)([。！？；])$/.exec(s), body = end && exact(end[1], inside);
  if (body) return body + ENDS[end[2]];
  const all = (list, glue, how) => { const out = list.map((q) => whole(q, how)); return out.includes(null) ? null : glue(out); };
  const lines = s.match(/[^。！？；]+[。！？；]*[」』）]*/g) || [];
  if (lines.length > 1) { const o = all(lines, (v) => v.join(gap), inside); if (o !== null) return o; }
  if (s.includes('＋')) { const o = all(s.split('＋'), (v) => v.join(' + '), inside); if (o !== null) return o; }
  if (/[、和]/.test(s) && !/[，。]/.test(s)) {
    const parts = s.split('、'), last = parts[parts.length - 1], at = last.indexOf('和', 1);
    const and = at > 0 && exact(last, true) === null, list = and ? [...parts.slice(0, -1), last.slice(0, at), last.slice(at + 1)] : parts;
    if (list.length > 1) { const o = all(list, (v) => (and && (LANG !== 'ja' || v.length < 3) ? v.slice(0, -1).join(W.comma) + W.and + v[v.length - 1] : v.join(W.comma)), true); if (o !== null) return LANG === 'en' && !inside ? cap(o) : o; }
  }
  if (inside && s.includes('，')) { const o = all(s.split('，'), (v) => v.join(LANG === 'ja' ? '、' : ', '), true); if (o !== null) return o; }
  return null;
}

const cap = (s) => s.replace(/^([“"'(]?)([a-z])(?=[a-z ])/, (m, a, b) => a + b.toUpperCase());
const miss = (s) => { if (W.miss) W.miss.add(s); };

function say(v, inside) {
  if (!need(v)) return v;
  const key = (inside ? '~' : '') + v;
  let o = seen.get(key);
  if (o === undefined) {
    const s = v.trim(), hit = whole(s, inside);
    if (hit === null) miss(s);
    o = hit === null ? v : (/^\s/.test(v) ? ' ' : '') + (LANG === 'en' && !inside && !EXACT.has(s) ? cap(hit) : LANG === 'ko' ? josa(hit) : hit).trim() + (/\s$/.test(v) ? ' ' : '');
    if (seen.size > 6000) seen.clear();
    seen.set(key, o);
  }
  return o;
}

// 單獨出現的字
export const tr = W ? (v) => say(v, false) : (v) => v;
// 放進別的句子裡的字
export const mid = W ? (v) => say(v, true) : (v) => v;
// 整句拼好以後，再處理開頭大寫和韓文助詞
export const done = !W ? (s) => s : LANG === 'en' ? cap : LANG === 'ko' ? josa : (s) => s;

// 兩段話接在一起：英文和韓文的句子中間要空一格
export const join = W && LANG !== 'ja' ? (a, b) => a + (/[.!?][”’)]?$/.test(a) && /^[“‘(\dA-Za-z가-힣]/.test(b) ? ' ' : '') + b : (a, b) => a + b;

// 有各種語言版本的網址（授權條款、Microsoft 的說明）
export const link = W ? (v) => W.links[v] || v : (v) => v;

// ---------- 一段畫面 ----------
// 文字中間夾著連結或粗體的時候，整段一起翻。連結寫成 <1>…</1>，位置可以跟著語言搬
function flat(node, els) {
  let out = '';
  for (const n of node.childNodes) {
    if (n.nodeType === 3) out += n.data;
    else if (n.nodeType === 1) { const k = els.push(n), inner = HAN.test(n.textContent) ? flat(n, els) : ''; out += inner ? '<' + k + '>' + inner + '</' + k + '>' : '<' + k + '/>'; }
  }
  return out;
}
function rebuild(text, els) {
  const top = document.createDocumentFragment(), stack = [top];
  for (const p of text.split(/(<\/?\d+\/?>)/)) {
    const m = /^<(\/?)(\d+)(\/?)>$/.exec(p), here = stack[stack.length - 1];
    if (!m) { if (p) here.append(p); continue; }
    if (m[1]) { stack.pop(); continue; }
    const el = els[m[2] - 1];
    here.append(el);
    if (!m[3]) { el.textContent = ''; stack.push(el); }
  }
  return top;
}
function swap(node) {
  const els = [], key = flat(node, els).replace(/\s+/g, ' ').trim();
  const out = EXACT.get(key);
  if (!els.length) { const t = node.textContent, o = out === undefined ? tr(t) : form(out, false); if (o !== t) node.textContent = o; return; }
  if (out !== undefined) { const made = rebuild(out, els); node.textContent = ''; node.append(made); return; }
  // 沒有整段的翻譯，就一塊一塊翻
  const was = W.miss; let lost = false;
  for (const n of [...node.childNodes]) {
    if (n.nodeType === 3 && need(n.data)) { W.miss = new Set(); const o = tr(n.data); lost = lost || W.miss.size > 0; W.miss = was; n.data = o; } else if (n.nodeType === 1) walk(n);
  }
  if (lost) miss(key);
}
function walk(node) {
  const kids = [...node.childNodes];
  if (kids.some((n) => n.nodeType === 3 && need(n.data))) { swap(node); return; }
  for (const n of kids) if (n.nodeType === 1) walk(n);
}
export function fix(root) {
  if (!W) return;
  for (const el of root.querySelectorAll('*')) {
    for (const a of [...el.attributes]) if (/^:?(aria-label|placeholder|title|alt)$/.test(a.name) && need(a.value)) a.value = tr(a.value);
    // 例子裡的台灣，換成這個語言的預設國家
    const to = el.localName === 'a' && el.getAttribute('href');
    if (to) el.setAttribute('href', link(to).replace('c=TWN', 'c=' + HOME));
  }
  walk(root);
}
export function html(v) {
  if (!W || !need(v)) return v;
  let o = seen.get('<' + v);
  if (o === undefined) { const t = document.createElement('template'); t.innerHTML = v; fix(t.content); o = t.innerHTML; seen.set('<' + v, o); }
  return o;
}

// ---------- 換語言 ----------
const file = location.pathname.split('/').pop(), store = { get: (k) => { try { return JSON.parse(sessionStorage.getItem(k)); } catch { return null; } }, set: (k, v) => { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch { /* 瀏覽器不給存也沒關係 */ } }, drop: (k) => { try { sessionStorage.removeItem(k); } catch { /* 同上 */ } } };
// 網址上的國家是不是這個語言的預設國家。是的話，換語言要跟著換
const ours = () => new URLSearchParams(location.search).get('c') === HOMES[LANG];
const url = (to) => ROOT + (to === 'zh' ? '' : to + '/') + file + (ours() ? location.search.replace('c=' + HOMES[LANG], 'c=' + HOMES[to]) : location.search) + location.hash;
// 換過去以後要接著看同一個地方：記下畫面最上面是哪一段。用 replace，「回上一頁」才不會回到同一頁的另一種語言
function move(to, came) {
  const top = document.querySelector('.hd'), line = (top ? top.offsetHeight : 0) + 8;
  const mark = scrollY > 40 ? [...document.querySelectorAll('#app [id]')].filter((e) => e.offsetHeight && !e.closest('.hd,dialog') && e.getBoundingClientRect().top <= line).pop() : null;
  const box = mark && mark.getBoundingClientRect();
  store.set('move', { file, from: LANG, to, came: Boolean(came), ours: ours(), id: mark ? mark.id : '', part: mark ? (line - box.top) / box.height : 0 });
  store.set('lang', to);
  location.replace(url(to));
}

// 按上一頁回到另一種語言的頁面時，自動換成現在的語言。auto：首頁記得的國家早就換過了，不用再換一次
const catchUp = (to) => { store.set('move', { file, from: LANG, to, came: false, ours: ours(), auto: true, id: '', part: 0 }); location.replace(url(to)); };

// 剛從另一種語言換過來的時候，moved 會有東西
export let moved = store.get('move');
store.drop('move');
if (moved && (moved.file !== file || moved.to !== LANG)) moved = null;
const last = store.get('lang'), back = (performance.getEntriesByType('navigation')[0] || {}).type === 'back_forward';
// 換過語言以後按瀏覽器的上一頁，也留在現在的語言
const other = last && last !== LANG && last in HOMES, prev = moved ? moved.from : last;
const late = back && other;
if (late) catchUp(last); else store.set('lang', LANG);
addEventListener('pageshow', (ev) => { const now = store.get('lang'); if (ev.persisted && now && now !== LANG) catchUp(now); });
// 首頁記得的國家也用同一個規則
const old = !late && !(moved && moved.auto) && prev && prev !== LANG && store.get('home'), follow = (c) => (c === HOMES[prev] ? HOME : c);
if (old) store.set('home', { ...old, c: follow(old.c), last: follow(old.last) });
export const settle = () => { const el = moved && moved.id && document.getElementById(moved.id), top = document.querySelector('.hd'); if (el) scrollTo(0, scrollY + el.getBoundingClientRect().top - top.offsetHeight - 8 + el.offsetHeight * moved.part); };

const GLOBE = '<svg width="26" height="26" viewBox="0 0 26 26" aria-hidden="true" fill="none" stroke="#17344C" stroke-width="2.3"><circle cx="13" cy="13" r="10.6"></circle><ellipse cx="13" cy="13" rx="4.7" ry="10.6"></ellipse><path d="M3.4 9H22.6M3.4 17H22.6"></path></svg>';
const SAYS = { zh: ['換語言', '中文以外的版本由 AI 自動翻譯，可能不精確。'], en: ['Change language', 'Every version except Chinese was translated automatically by AI and may not be accurate.'], ja: ['言語を切り替える', '中国語以外はAIによる自動翻訳で、正確でない場合があります。'], ko: ['언어 바꾸기', '중국어 외의 언어는 AI가 자동으로 번역해서 정확하지 않을 수 있어요.'] };

// 頁首的地球按鈕，放在「？」左邊；沒有「？」的頁面放在最右邊
export function languages(came) {
  const hd = document.querySelector('.hd'), qm = hd.querySelector('.qm'), box = document.createElement('div'), [name, tip] = SAYS[LANG];
  box.className = 'lang';
  box.innerHTML = '<button type="button" class="qm" aria-haspopup="true" aria-expanded="false" aria-controls="langs" aria-label="' + name + '">' + GLOBE + '</button><div class="lmenu" id="langs" hidden>'
    + NAMES.map(([k, n, code]) => '<a href="' + url(k).replace(/&/g, '&amp;') + '" lang="' + code + '" hreflang="' + code + '" data-to="' + k + '"' + (k === LANG ? ' aria-current="true"' : '') + '>' + n + '</a>').join('') + '<p>' + tip + '</p></div>';
  if (qm) qm.before(box); else hd.querySelector('.hr').append(box);
  const button = box.firstChild, menu = box.lastChild;
  const show = (on) => { menu.hidden = !on; button.setAttribute('aria-expanded', String(on)); };
  button.addEventListener('click', () => { show(menu.hidden); if (!menu.hidden) menu.querySelectorAll('a').forEach((a) => { a.href = url(a.dataset.to); }); });
  menu.addEventListener('click', (ev) => {
    const a = ev.target.closest('a');
    if (!a || ev.ctrlKey || ev.metaKey || ev.shiftKey) return;
    ev.preventDefault();
    if (a.dataset.to === LANG) show(false); else move(a.dataset.to, came);
  });
  addEventListener('pointerdown', (ev) => { if (!menu.hidden && !box.contains(ev.target)) show(false); });
  box.addEventListener('keydown', (ev) => { if (ev.key === 'Escape' && !menu.hidden) { show(false); button.focus(); } });
  box.addEventListener('focusout', (ev) => { if (ev.relatedTarget && !box.contains(ev.relatedTarget)) show(false); });
  // 中文以外的每一頁，底部都註明是 AI 翻譯的
  const end = W && document.querySelector('.ft .end .cw');
  if (end) { const p = document.createElement('p'); p.className = 'ainote'; p.textContent = W.note; end.prepend(p); }
  // 報告書存成 PDF 的時候看不到頁底，所以最後一行也註明一次
  if (W) for (const el of document.querySelectorAll('.po')) el.append(gap + W.note);
}

// 「換一個國家」打字找國家。中文照原本的找法；其他語言比對翻譯過的名稱，也接受常見的別名
export const hit = (name, typed) => { const q = typed.trim(); return W ? [tr(name), ...(W.also[name] || [])].some((n) => n.toLowerCase().includes(q.toLowerCase())) : name.includes(q); };
