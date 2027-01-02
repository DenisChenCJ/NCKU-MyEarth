# 我的地球

把公開的環境、社會和經濟資料，做成看得懂、可以動手玩的地球。

網站：<https://myearth.denis.tw/>

這是 Denis 在國立成功大學「Smart Technology and Sustainable Living（115-1）」課程的個人期末報告，由 Denis 和 Claude 一起完成。為什麼做、老師可以怎麼用、發現錯誤要告訴誰，都寫在[網站說明](https://myearth.denis.tw/guide.html)。

## 資料怎麼更新

GitHub 每週一凌晨（台灣時間）會自動執行一次：

1. 到各個來源抓最新資料。
2. 檢查筆數和年份。抓不到，或新資料看起來不對，就沿用上一次的資料。
3. 存檔，並記下這次檢查的時間和結果。
4. 算出網頁上要用的數字。算出來不合理就停下來，網站維持上一版。
5. 檢查學者的影片和相關網站還在不在。影片下架時，網頁會自動標示。
6. 更新網站。主要的網站放在 Azure，同樣的內容也會放一份到 [GitHub Pages](https://denischencj.github.io/NCKU-MyEarth/)。

## 英文、日文和韓文

網站有四種語言：中文、[English](https://myearth.denis.tw/en/)、[日本語](https://myearth.denis.tw/ja/)、[한국어](https://myearth.denis.tw/ko/)。中文是原稿，其他三種由 AI 自動翻譯，每一頁底部都有註明可能不精確。

- 頁面只寫一份，放在 `site/`。部署的時候，`scripts/pages.py` 會從中文頁面做出另外三種語言的頁面，不用自己改。
- 翻譯寫在 `lang/en.json`、`lang/ja.json`、`lang/ko.json`，左邊是中文，右邊是翻譯。`#` 代表數字，`@` 代表國家，`*` 代表另一段文字，翻譯裡用 `{1}`、`{2}` 照順序放回去。
- 改了中文句子，這三個檔案也要跟著改。漏掉的句子會先顯示中文，GitHub Actions 也會出現黃色提醒。
- 還沒選國家的時候，中文版先看台灣，英文版看英國，日文版看日本，韓文版看南韓。

## 網站會不會用到上限

一般上課和分享離上限很遠。一個人把七頁全部看過一次，大約用 0.5 MB，所以 100 GB 大約夠 20 萬人次。

- Azure 免費方案（myearth.denis.tw）：每個月最多 100 GB，[超過以後會停下來](https://azure.microsoft.com/en-us/pricing/details/app-service/static/)。同一個帳號（訂閱）裡的其他免費網站，會一起算。
- GitHub Pages：[每個月建議不要超過 100 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)，比較有彈性，不是一到就停。

## 網址要注意的事

- `denis.tw` 在 2027 年 6 月 23 日到期，要在那之前續購，不然 myearth.denis.tw 會打不開。GitHub Pages 的網址不受影響。
- myearth.denis.tw 是一筆 CNAME 記錄，指到 `black-cliff-0bbbfa200.5.azurestaticapps.net`。

## 哪些要靠人更新

統計資料都是自動的。下面這些沒有免費資料可以抓，要由人查過再改：

| 要看什麼 | 多久看一次 | 改哪裡 |
|---|---|---|
| 台灣家裡的用電量 | 每年 8 月，能源署公布以後 | `scripts/manual.json` |
| 冷氣占家裡用電的比例 | 每年 11 月，能源署的新手冊出來以後 | `scripts/manual.json` |
| 風車、太陽能板的大小，和 IPCC 的升溫係數 | 一到兩年 | `scripts/manual.json` |
| 台灣有沒有運轉中的核電機組 | 每三個月。台電正在申請讓核三廠重新運轉 | `site/js/energy.js` |
| 發生戰爭或危機、不能當成榜樣的國家 | 每半年 | `scripts/build.py` 的 `CRISIS`、`NOT_A_MODEL`、`NOT_HERE` |
| 學者的職稱、新的影片和網站 | 每半年 | `site/js/people.js`、`site/js/sites.js` |
| 資優生「為什麼做得到」 | 每年，或名單換人的時候 | `scripts/build.py` 的 `STORY` |
| 外部資料的授權有沒有改 | 每年 | `scripts/licences.json` |
| 2030 年的目標 | 2030 年年底 | `scripts/build.py` 的 `TARGETS` |

完整的清單在 [scripts/manual.json](scripts/manual.json)，規則只有三條：

1. 查過以後，把 `checked` 改成今天，`next` 改成下次要看的年月。數字沒有變也要改日期。
2. 改 `v` 裡的數字就好，網站上的算式和說明會一起變。
3. 存檔推上 GitHub，網站會自動更新。

時間到了還沒看，[Actions](https://github.com/DenisChenCJ/NCKU-MyEarth/actions) 的執行結果會出現黃色提醒，網站的「數據來源和公式」頁也會標出「該再確認了」。

## 想直接用資料

| 檔案 | 內容 |
|---|---|
| [earth.sqlite](https://github.com/DenisChenCJ/NCKU-MyEarth/releases/tag/data) | 全部國家、全部年份的 SQLite 資料庫。查詢 `data` 這個檢視表最方便 |
| [data/countries.json](data/countries.json) | 24 個國家和全世界，1960 年以後的資料 |
| [data/home.json](data/home.json)、[data/energy.json](data/energy.json)、[data/report.json](data/report.json) | 首頁、能源頁和報告書用的數字。報告書的結論由規則算出來，不是人寫的 |
| [data/check.json](data/check.json) | 每一項資料的最新年份，以及這次有沒有沿用舊資料 |
| [data/manual.json](data/manual.json)、[data/links.json](data/links.json) | 要靠人更新的清單，以及影片和網站的檢查結果 |
| [data/licences.json](data/licences.json) | 每一項資料是哪個單位做的，以及授權和規定 |

這些檔案裡有其他單位的資料，使用前請先看最下面的「授權」。

例如，查台灣每人一年排多少二氧化碳：

```sql
select year, value from data
where series = 'co2:co2_per_capita' and entity = 'Taiwan'
order by year;
```

## 在自己的電腦上執行

需要 Python 3.9 以上，不用安裝其他東西。

```
python3 scripts/update.py
python3 scripts/build.py
```

要看網頁，先把資料複製到網站資料夾、做出其他語言的頁面，再打開 <http://localhost:8000>：

```
cp -r data site/data
python3 scripts/pages.py
python3 -m http.server 8000 --directory site
```

## 檔案放在哪裡

| 位置 | 內容 |
|---|---|
| `scripts/update.py` | 抓資料、檢查、存成 SQLite |
| `scripts/build.py` | 從 SQLite 算出網頁用的數字 |
| `scripts/manual.json` | 要靠人更新的數字，還有下次什麼時候要看 |
| `scripts/licences.json` | 外部資料是誰的、有什麼規定。加了新資料，也要在這裡寫上單位，不然更新會停下來 |
| `scripts/links.py` | 檢查影片和網站還在不在 |
| `scripts/make_map.py` | 產生地球的地圖，平常不用執行 |
| `scripts/pages.py` | 從中文頁面做出英文、日文、韓文的頁面 |
| `scripts/words.mjs` | 每週檢查新資料裡有沒有還沒翻譯的句子 |
| `lang/` | 三種語言的翻譯，還有外語頁面才會用到的樣式 |
| `site/` | 網頁，不用安裝任何套件 |

## 授權

- 我們做的文字、插畫、圖表和報告書：[CC BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/deed.zh-hant)。寫上出處就可以分享和修改，不能用在商業用途。
- 外部資料：照原本單位的規定。大多寫上出處就能用；聯合國環境署、UNICEF、國際透明組織等單位另有條件，全部列在[使用與授權](https://myearth.denis.tw/terms.html#data)。
- 程式碼：不包含在 CC BY-NC 4.0 裡，目前只開放閱讀。

完整的範圍寫在 [LICENSE.md](LICENSE.md)。
