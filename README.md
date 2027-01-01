# 我的地球

把公開的環境、社會和經濟資料，做成看得懂、可以動手玩的地球。這是成功大學的課程作品，網站還在設計中，這個倉庫目前先放資料的部分。

## 資料怎麼更新

GitHub 每週一凌晨（台灣時間）會自動執行一次：

1. 到各個來源抓最新資料。
2. 檢查筆數和年份。抓不到，或新資料看起來不對，就沿用上一次的資料。
3. 存檔，並記下這次檢查的時間和結果。

## 想直接用資料

| 檔案 | 內容 |
|---|---|
| [earth.sqlite](https://github.com/DenisChenCJ/NCKU-MyEarth/releases/tag/data) | 全部國家、全部年份的 SQLite 資料庫。查詢 `data` 這個檢視表最方便 |
| [data/countries.json](data/countries.json) | 24 個國家和全世界，1960 年以後的資料 |
| [data/check.json](data/check.json) | 每一項資料的最新年份，以及這次有沒有沿用舊資料 |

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
```

## 資料來源

- [Our World in Data](https://ourworldindata.org)：能源、排碳、健康、教育等指標。Our World in Data 的資料採 CC BY 授權，但其中有些來自其他機構，使用前請看各圖表頁的說明。
- [Climate TRACE](https://climatetrace.org)：各國各部門的溫室氣體排放。
