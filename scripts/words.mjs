// 每週更新以後，看看新資料裡有沒有還沒翻譯的句子。用的就是網頁上的 site/js/lang.js。
// 缺翻譯不會讓網站停下來，那一句會先顯示中文，同時在 GitHub Actions 出現黃色提醒。
//   node scripts/words.mjs data
import { copyFileSync, mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

const data = process.argv[2] || 'data', root = new URL('..', import.meta.url);
// 這幾個檔案裡的中文會直接出現在畫面上。「說明」是給改資料的人看的，不用翻
const texts = (v, skip = false) => (typeof v === 'string' ? (skip ? [] : [v]) : v && typeof v === 'object' ? Object.entries(v).flatMap(([k, q]) => texts(q, skip || k === '說明')) : []);
const all = new Set(['home', 'energy', 'report', 'manual', 'licences'].flatMap((n) => texts(JSON.parse(readFileSync(join(data, n + '.json'), 'utf8')))));

// lang.js 是給瀏覽器用的，這裡補上它會問的幾樣東西
Object.assign(globalThis, {
  window: {}, location: { pathname: '/', href: 'http://x/', search: '', hash: '' }, addEventListener() {},
  sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
});
const dir = mkdtempSync(join(tmpdir(), 'words'));
for (const lang of ['en', 'ja', 'ko']) {
  window.WORDS = { ...JSON.parse(readFileSync(new URL(`lang/${lang}.json`, root), 'utf8')), miss: new Set() };
  const file = join(dir, lang + '.mjs');
  copyFileSync(new URL('site/js/lang.js', root), file);
  const { tr } = await import(pathToFileURL(file));
  all.forEach((v) => tr(v));
  // 有些句子在頁面上和連結合成一段，翻譯也寫成一整段，這種不算缺
  const keys = Object.keys(window.WORDS.t).join('\n'), lost = [...window.WORDS.miss].filter((v) => !keys.includes(v.replace(/。$/, '')));
  console.log(`${lang}：檢查 ${all.size} 句，缺 ${lost.length} 句`);
  for (const v of lost.slice(0, 20)) console.log(`::warning::${lang} 還沒有翻譯（加到 lang/${lang}.json）：${v.slice(0, 120)}`);
}
