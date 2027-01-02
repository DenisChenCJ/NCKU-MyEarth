// 學者與 TED 演講：內容都在 people.js，這裡只管排版。主題都列出來，按上面的目錄會滑到那一段
import { mount, load, follow } from './page.js';
import { ORGS, PEOPLE, SUBS, TOPICS } from './people.js';
import { draw } from './marks.js';
import { HOME, LANG } from './lang.js';

const CC = { tw: ['有中文字幕', 'cz'], cn: ['有簡體中文字幕', 'cs'], zh: ['中文影片', 'cz'], en: ['英文', 'ce'] };
// 外語版：有那種語言的字幕就寫出來，沒有就寫影片說的是什麼語言
const label = (id, cc) => (LANG === 'zh' ? CC[cc] : SUBS[LANG].includes(id) ? ['有字幕', 'cz'] : cc === 'zh' ? CC.zh : CC.en);
// 環境、社會、經濟各挑一支短的、有中文字幕的
const FIRST = [['8Sl28fkrozE', '環境', '#8FD6AC'], ['BZoKfap4g4w', '社會', '#FFABC8'], ['mT3P0YSNonE', '經濟', '#A5C8F3']];
const secs = (t) => t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
const link = (id) => (id.startsWith('http') ? id : 'https://www.youtube.com/watch?v=' + id);

function start(date, gone) {
  const clip = ([id, n, z, len, year, by, cc, main]) => ({ id, n, z, by, cc: label(id, cc)[0], cls: label(id, cc)[1], year, href: link(id), len: len.replace(/^(\d+):0?(\d+)$/, '$1 分 $2 秒').replace(' 0 秒', '').replace(/^(\d+):(\d\d):\d\d$/, '$1 小時 $2 分'), main, off: gone.includes(id), ok: !gone.includes(id) });
  const all = PEOPLE.map((p) => ({ ...p, v: p.v.map(clip), icon: draw(p.mark, 92), c: TOPICS[p.topic][1], href: p.go[0].replace('c=TWN', 'c=' + HOME), go: p.go[1], orgs: p.orgs.map((k) => ({ n: ORGS[k][1], href: ORGS[k][3] })) }));
  const topics = Object.entries(TOPICS).map(([id, [n, c, t]]) => ({ id, n, c, t, list: all.filter((p) => p.topic === id) }));
  const first = FIRST.map(([id, t, c]) => { const p = all.find((q) => q.v.some((v) => v.id === id)); return { ...p.v.find((v) => v.id === id), t, c, who: p.n }; }).filter((v) => v.ok);
  const films = PEOPLE.flatMap((p) => p.v), time = Math.round(films.filter((v) => FIRST.some((f) => f[0] === v[0])).reduce((a, v) => a + secs(v[3]), 0) / 60);
  const view = { first, time, topics, total: all.length, films: films.length };
  mount(() => view, { date });
  follow();
}

Promise.all([load('data/check.json').then((d) => d.checked_at_taipei.slice(0, 10)).catch(() => ''), load('data/links.json').then((d) => d.gone).catch(() => [])]).then(([d, g]) => start(d, g));
