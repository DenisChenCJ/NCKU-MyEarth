// 還在準備的頁面：只放共用的頁首、頁尾和資料日期
import { mount, load } from './page.js';
import { NAMES } from './names.js';

const who = NAMES[new URLSearchParams(location.search).get('c')] || '地球';
const show = (date) => mount(() => ({ who }), { date });
load('data/check.json').then((d) => show(d.checked_at_taipei.slice(0, 10))).catch(() => show(''));
