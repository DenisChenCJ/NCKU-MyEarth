// 只有文字的頁面：隱私權聲明、使用與授權，還有正在寫的網站說明
import { mount, load } from './page.js';
import { NAMES } from './names.js';

const who = NAMES[new URLSearchParams(location.search).get('c')] || '地球';
const show = (date) => mount(() => ({ who }), { date });
load('data/check.json').then((d) => show(d.checked_at_taipei.slice(0, 10))).catch(() => show(''));
