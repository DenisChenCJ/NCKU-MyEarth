# 我的地球

把公開的環境、社會和經濟資料，做成看得懂、可以動手玩的地球。這是成功大學的課程作品。

- 網站：<https://black-cliff-0bbbfa200.5.azurestaticapps.net>
- 備用網址：<https://denischencj.github.io/NCKU-MyEarth/>

為什麼做這個網站、老師可以怎麼用，寫在[網站說明](https://black-cliff-0bbbfa200.5.azurestaticapps.net/guide.html)。發現錯誤，請到 [Denis 的網站](https://denischencj.github.io/)告訴我們。

## 資料怎麼更新

GitHub 每週一凌晨（台灣時間）會自動執行一次：

1. 到各個來源抓最新資料。
2. 檢查筆數和年份。抓不到，或新資料看起來不對，就沿用上一次的資料。
3. 存檔，並記下這次檢查的時間和結果。
4. 算出網頁上要用的數字。算出來不合理就停下來，網站維持上一版。
5. 檢查學者的影片和相關網站還在不在。影片下架時，網頁會自動標示。
6. 把網站放到上面兩個網址。

## 網站會不會用到上限

網站放在 Azure 的免費方案，每個月最多送出 100 GB，超過以後[網站會停下來](https://azure.microsoft.com/en-us/pricing/details/app-service/static/)。同一個 Azure 帳號（訂閱）裡的其他免費網站，會一起算在這 100 GB 裡。

一個人把七頁全部看過一次，大約用 0.5 MB，所以 100 GB 大約夠 20 萬人次。一般上課和分享離上限很遠。

- 分享網站的時候，把上面兩個網址都寫上去。兩邊的內容一樣，也會一起更新。
- Azure 停下來的時候，網站裡的說明也看不到，所以要靠分享時附上的備用網址。
- 備用網址放在 GitHub Pages，[每個月也是 100 GB](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)，但是比較有彈性，不是一到就停。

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

要看網頁，先把資料複製到網站資料夾，再打開 <http://localhost:8000>：

```
cp -r data site/data
python3 -m http.server 8000 --directory site
```

## 檔案放在哪裡

| 位置 | 內容 |
|---|---|
| `scripts/update.py` | 抓資料、檢查、存成 SQLite |
| `scripts/build.py` | 從 SQLite 算出網頁用的數字 |
| `scripts/manual.json` | 要靠人更新的數字，還有下次什麼時候要看 |
| `scripts/links.py` | 檢查影片和網站還在不在 |
| `scripts/make_map.py` | 產生地球的地圖，平常不用執行 |
| `site/` | 網頁，不用安裝任何套件 |

## 資料來源

- [Our World in Data](https://ourworldindata.org)：能源、排碳、健康、教育等指標。Our World in Data 的資料採 CC BY 授權，但其中有些來自其他機構，使用前請看各圖表頁的說明。
- [Climate TRACE](https://climatetrace.org)：各國各部門的溫室氣體排放。
- [Natural Earth](https://www.naturalearthdata.com)：地圖，公眾領域。
