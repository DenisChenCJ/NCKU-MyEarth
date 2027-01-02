// 每頁右上角「？」的內容：這一頁在看什麼、怎麼操作
import { html } from './lang.js';

const HELP = {
  home: ['地球旁邊站著 100 個人，代表全部的人。這一頁要回答一個問題：能不能讓這 100 個人都過得好，地球又不發燒？', [
    ['看', '轉動地球，點一個深綠色的國家，就會看到那裡的人過得怎麼樣。'],
    ['換', '假設全世界每個人都過得像這個國家的人，看看 2050 年地球會變多熱。'],
    ['調', '拉動兩條拉桿，決定每個人用多少能源、能源有多乾淨，自己配出一顆地球。'],
    ['時間拉桿', '最下面的拉桿可以拉到 1950 到 2050 年。按播放，地球會自己從 1950 年開始變化。'],
    ['17 個按鈕', '這是聯合國的 17 項目標。箭頭代表和 2015 年比，變好還是變差；點下去可以看數字。'],
    ['人的表情', '流眼淚的人，代表 100 個人裡有幾個人還在赤貧。']]],
  energy: ['這一頁告訴你，一個國家的能源從哪裡來，以及換掉煤、石油和天然氣，要再蓋多少風車、太陽能板和核電。', [
    ['先選國家', '點最上面的國家，整頁的數字都會換成那個國家的。'],
    ['換掉燃料', '把煤、石油、天然氣的圓鈕往右拉，看地球會少升溫多少。'],
    ['選能源來補', '風車、太陽能、核電可以一起選，再決定每一種各補多少電。'],
    ['大家少用一點', '按「少用 10%」，看看可以少蓋多少。'],
    ['看別人怎麼做', '往下滑，有這十年每人燒得少最多的國家，還有你自己可以做的事。']]],
  report: ['這是一份會自己更新的報告書。電腦每週抓新資料，再照固定的規則寫出結論。', [
    ['換國家', '用上面的按鈕，切換整個地球或 24 個國家的報告。'],
    ['先看標題', '標題就是結論。下面會說明哪些變好、哪些變差、接下來最該改什麼。'],
    ['圓圈和線', '空心圓是 2015 年，實心圓是最新的一年。箭頭往上是變好，往下是變差。'],
    ['帶走這份報告', '按「存成 PDF」，可以印出來或交給別人看。']]],
  sources: ['這一頁寫出網站上每一個公式怎麼算、數字從哪裡來。', [
    ['換一個國家當例子', '最上面可以選國家，所有算式都會換成它的數字。'],
    ['看懂算式', '黃色那一格是答案，白色的每一格下面都寫著它是什麼。'],
    ['找原始資料', '有底線的文字都可以點，會打開原始資料的網站。'],
    ['回到剛才的地方', '按右上角的「回上一頁」，會回到你進來以前看到的畫面。']]],
};

export function help(page) {
  const [about, rows] = HELP[page];
  const d = document.createElement('dialog');
  d.className = 'dlg small hp';
  d.setAttribute('aria-labelledby', 'help-t');
  d.innerHTML = html('<div class="dh"><h2 id="help-t">這一頁怎麼用</h2><button type="button" class="x" aria-label="關閉"><svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true"><path d="M3 3L15 15M15 3L3 15" stroke="#17344C" stroke-width="3" stroke-linecap="round"></path></svg></button></div><div class="db" tabindex="0" role="group" aria-labelledby="help-t"><p>'
    + about + '</p><dl>' + rows.map(([t, b]) => '<div><dt><span>' + t + '</span></dt><dd>' + b + '</dd></div>').join('') + '</dl></div>');
  document.body.append(d);
  d.addEventListener('click', (ev) => { if (ev.target === d || ev.target.closest('.x')) d.close(); });
  document.querySelector('[data-help]').addEventListener('click', () => d.showModal());
}
