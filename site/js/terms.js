// 使用與授權：外部資料的表格來自 scripts/licences.json
import { mount, load, fail } from './page.js';
import { NAMES } from './names.js';

const who = NAMES[new URLSearchParams(location.search).get('c')] || '地球';
const row = (r) => `<tr><td><a href="${r.href}" target="_blank" rel="noopener">${r.n}</a></td><td>${r.use}</td><td><i>${r.lic}</i>${r.tip ? ' ' + r.tip : ''}</td></tr>`;
Promise.all([load('data/licences.json'), load('data/check.json')]).then(([L, C]) => mount(() => ({ who, rules: L.groups.map((g) => ({ t: g.t, rows: g.rows.map(row).join('') })) }), { date: C.checked_at_taipei.slice(0, 10) })).catch(fail);
