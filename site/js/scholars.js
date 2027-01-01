// 學者與 TED 演講：內容都在 people.js，這裡只管篩選和排版
import { mount, load, before } from './page.js';
import { ORGS, PEOPLE, TOPICS } from './people.js';
import { draw } from './marks.js';

const CC = { tw: '有中文字幕', cn: '有簡體中文字幕', zh: '中文影片', en: '英文' };
// 環境、社會、經濟各挑一支短的、有中文字幕的
const FIRST = [['8Sl28fkrozE', '環境', '#8FD6AC'], ['BZoKfap4g4w', '社會', '#FFABC8'], ['mT3P0YSNonE', '經濟', '#A5C8F3']];
const secs = (t) => t.split(':').reduce((a, b) => a * 60 + Number(b), 0);
const link = (id) => (id.startsWith('http') ? id : 'https://www.youtube.com/watch?v=' + id);

function start(date, gone) {
  const clip = ([id, n, z, len, year, by, cc, main]) => ({ id, n, z, by, cc: CC[cc], year, href: link(id), len: len.replace(/^(\d+):0?(\d+)$/, '$1 分 $2 秒').replace(' 0 秒', '').replace(/^(\d+):(\d\d):\d\d$/, '$1 小時 $2 分'), main, more: !main, zh: cc === 'tw' || cc === 'zh', off: gone.includes(id), ok: !gone.includes(id) });
  const all = PEOPLE.map((p) => ({ ...p, v: p.v.map(clip), icon: draw(p.mark, 92), c: TOPICS[p.topic][1], topicName: TOPICS[p.topic][0], href: p.go[0], go: p.go[1],
    orgs: p.orgs.map((k) => ({ n: ORGS[k][1], href: ORGS[k][3] })), own: p.own }));
  const first = FIRST.map(([id, t, c]) => { const p = all.find((q) => q.v.some((v) => v.id === id)); return { ...p.v.find((v) => v.id === id), t, c, who: p.n }; }).filter((v) => v.ok);
  const time = Math.round(PEOPLE.flatMap((p) => p.v).filter((v) => FIRST.some((f) => f[0] === v[0])).reduce((a, v) => a + secs(v[3]), 0) / 60);
  const press = (on, go) => ({ on: String(on), pick: go });
  const view = (state, set) => {
    const list = all.filter((p) => state.t === 'all' || p.topic === state.t).map((p) => ({ ...p, v: p.v.filter((v) => !state.zh || v.zh) })).filter((p) => p.v.length);
    const videos = list.reduce((a, p) => a + p.v.length, 0);
    return {
      first, time, list, total: all.length, films: PEOPLE.flatMap((p) => p.v).length,
      tabs: [['all', '全部'], ...Object.entries(TOPICS).map(([k, v]) => [k, v[0]])].map(([k, n]) => ({ n, ...press(state.t === k, () => set({ t: k })) })),
      zh: press(state.zh, () => set({ zh: !state.zh })), found: '現在列出 ' + list.length + ' 組學者、' + videos + ' 支影片和節目',
    };
  };
  mount(view, { date, state: { t: 'all', zh: false, ...before().state } });
}

Promise.all([load('data/check.json').then((d) => d.checked_at_taipei.slice(0, 10)).catch(() => ''), load('data/links.json').then((d) => d.gone).catch(() => [])]).then(([d, g]) => start(d, g));
