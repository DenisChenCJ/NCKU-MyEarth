// 相關網站：清單在 sites.js，學者和單位在 people.js，這裡只管排版
import { mount, load, follow } from './page.js';
import { ORGS, PEOPLE, TOPICS } from './people.js';
import { DATA, RULES, MORE, TOOLS, ALSO } from './sites.js';
import { draw } from './marks.js';

const rows = (list) => list.map(([n, href, t]) => ({ n, href, t }));
const groups = (list) => list.map(([t, c, r]) => ({ t, c, rows: rows(r) }));
const teams = Object.entries(TOPICS).map(([k, [t, c]]) => ({ t, c, orgs: Object.entries(ORGS).filter((q) => q[1][5] === k).map(([id, [mark, n, kind, href, what, , used]]) => ({
  id, n, kind, href, what, used, c, icon: draw(mark, 74), people: PEOPLE.filter((p) => p.orgs.includes(id)).map((p) => ({ n: p.n, href: 'scholars.html#' + p.id })) })) }));
const view = { teams, data: groups(DATA), rules: rows(RULES), more: groups(MORE), tools: rows(TOOLS), own: [...PEOPLE.filter((p) => p.own).map((p) => ({ n: p.n, href: p.own, t: p.role })), ...rows(ALSO)] };
const show = (date) => { mount(() => view, { date }); follow(); };
load('data/check.json').then((d) => show(d.checked_at_taipei.slice(0, 10))).catch(() => show(''));
