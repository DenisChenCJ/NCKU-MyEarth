#!/usr/bin/env python3
"""每週更新資料：抓 API → 檢查 → 存成 SQLite 和 JSON。

只用 Python 內建功能，不用另外安裝東西。
某一項抓不到、或新資料看起來不對，就沿用上一次的資料，並記在 data/check.json。
"""
import argparse, concurrent.futures as cf, csv, datetime as dt, gzip, io, json, os, sqlite3, sys, time, urllib.request

UA = {"User-Agent": "Mozilla/5.0 (compatible; weekly-data-job)", "Accept-Encoding": "gzip"}
GRAPHER = "https://ourworldindata.org/grapher/%s.csv?v=1&csvType=full&useColumnShortNames=true"
CATALOG = "https://catalog.ourworldindata.org/%s.csv"
TRACE = "https://api.climatetrace.org/v7/sources/emissions?gas=co2e_100yr&year=%d&gadmId=%s"

# Our World in Data 的圖表資料，一個名稱一份
CHARTS = """share-of-population-in-extreme-poverty prevalence-of-undernourishment child-mortality life-expectancy
cross-country-literacy-rates completion-rate-of-lower-secondary-education share-of-women-in-parliament
proportion-using-safely-managed-drinking-water share-of-the-population-with-access-to-electricity
share-electricity-renewables unemployment-rate share-of-individuals-using-the-internet gini-coefficient-wb
pm25-air-pollution material-footprint-per-capita domestic-material-consumption-per-capita
annual-co2-emissions-per-country fish-stocks-within-sustainable-levels marine-protected-areas red-list-index
homicide-rate-unodc ti-corruption-perception-index foreign-aid-given-net co-emissions-per-capita
per-capita-energy-use cumulative-installed-wind-energy-capacity-gigawatts installed-solar-pv-capacity
wind-generation solar-energy-consumption nuclear-energy-generation temperature-anomaly land-area-km""".split()

# 這張圖表有兩欄：到 2023 年是估計，之後是聯合國的推估，合成一條
POPULATION = "population-with-un-projections"

# 兩個大檔案，只留網站用得到的欄位
FUELS = "coal oil gas nuclear hydro wind solar bioenergy other_renewables_excluding_bioenergy".split()
TABLES = {
    "energy": ("energy/owid_energy/owid_energy", ["population"] + [f + "_energy_per_capita_kwh" for f in
        "total coal oil gas nuclear hydro wind solar biofuels".split()] + [f + "_electricity_per_capita_kwh" for f in FUELS]),
    "co2": ("emissions/owid_co2/owid_co2", ["co2", "co2_per_capita", "coal_co2_per_capita", "oil_co2_per_capita", "gas_co2_per_capita",
        "consumption_co2_per_capita"]),
}

COUNTRIES = {"TWN": "Taiwan", "JPN": "Japan", "KOR": "South Korea", "CHN": "China", "IND": "India", "IDN": "Indonesia", "THA": "Thailand",
    "TUR": "Turkey", "GBR": "United Kingdom", "FRA": "France", "DEU": "Germany", "ITA": "Italy", "ESP": "Spain", "NLD": "Netherlands",
    "GRC": "Greece", "USA": "United States", "CAN": "Canada", "MEX": "Mexico", "BRA": "Brazil", "PER": "Peru", "EGY": "Egypt",
    "ZAF": "South Africa", "KEN": "Kenya", "AUS": "Australia"}


def fetch(url, tries=3):
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60) as r:
                body = r.read()
                return (gzip.decompress(body) if r.headers.get("Content-Encoding") == "gzip" else body).decode("utf-8")
        except Exception:
            if i == tries - 1:
                raise
            time.sleep(3 * (i + 1))


def number(text):
    try:
        v = float(text)
        return v if v == v and abs(v) != float("inf") else None
    except (TypeError, ValueError):
        return None


def chart(slug):
    """一張圖表 → 一個數列。數值在第四欄；人口那張沒有估計值時用第五欄的推估。"""
    rows = csv.reader(io.StringIO(fetch(GRAPHER % slug)))
    head = next(rows)
    if [h.lower() for h in head[:3]] != ["entity", "code", "year"]:
        raise ValueError("欄位和預期不同：%s" % head[:4])
    last = 4 if slug == POPULATION else 3
    if slug == POPULATION and (len(head) < 5 or "projected" not in head[4]):
        raise ValueError("欄位和預期不同：%s" % head[3:6])
    out = [(r[0], r[1], int(r[2]), next((v for v in map(number, r[3:last + 1]) if v is not None), None)) for r in rows]
    return {slug: [r for r in out if r[3] is not None]}


def table(name):
    """一個大檔案 → 每個欄位一個數列。"""
    path, cols = TABLES[name]
    rows = csv.DictReader(io.StringIO(fetch(CATALOG % path)))
    missing = [c for c in cols if c not in rows.fieldnames]
    if missing:
        raise ValueError("找不到欄位：%s" % missing)
    out = {"%s:%s" % (name, c): [] for c in cols}
    for r in rows:
        for c in cols:
            v = number(r[c])
            if v is not None:
                out["%s:%s" % (name, c)].append((r["country"], r["iso_code"], int(r["year"]), v))
    return out


def trace(iso):
    """Climate TRACE：一國各部門的排放。只用滿 12 個月的年份，避免拿半年和一年比。"""
    this = dt.date.today().year
    for year in (this - 1, this - 2, this - 3):
        d = json.loads(fetch(TRACE % (year, iso)))
        months = {m["month"] for m in d["totals"].get("timeseries") or []}
        if len(months) == 12:
            return {"sector:" + iso: [(s["sector"], iso, year, s["emissionsQuantity"]) for s in d["sectors"]["summaries"]]}
    raise ValueError("最近三年都沒有滿 12 個月的資料")


def problem(name, new, old):
    """新資料有沒有問題？沒有就回傳空字串。"""
    least = 5 if name.startswith("sector:") else 100
    if len(new) < least:
        return "只有 %d 筆" % len(new)
    if old:
        if len(new) < len(old) * 0.9:
            return "筆數從 %d 掉到 %d" % (len(old), len(new))
        if max(r[2] for r in new) < max(r[2] for r in old):
            return "最新年份變舊了"
    return ""


def read_old(path):
    if not path or not os.path.exists(path):
        return {}
    db = sqlite3.connect(path)
    out = {}
    for s, e, c, y, v in db.execute("select series, entity, code, year, value from data"):
        out.setdefault(s, []).append((e, c, y, v))
    db.close()
    return out


def write_db(path, series, status):
    if os.path.exists(path):
        os.remove(path)
    db = sqlite3.connect(path)
    db.executescript("""
        create table series(id integer primary key, name text unique, url text, latest_year int, rows int, state text, note text);
        create table entity(id integer primary key, name text, code text, unique(name, code));
        create table value(series_id int, entity_id int, year int, value real, primary key(series_id, entity_id, year)) without rowid;
        create view data as select s.name series, e.name entity, e.code code, v.year year, v.value value
            from value v join series s on s.id = v.series_id join entity e on e.id = v.entity_id;""")
    ids = {}
    for n, name in enumerate(sorted(series), 1):
        q = status[name]
        db.execute("insert into series values(?,?,?,?,?,?,?)", (n, name, q["url"], q["latest_year"], q["rows"], q["state"], q["note"]))
        for e, c, y, v in series[name]:
            k = ids.setdefault((e, c or ""), len(ids) + 1)
            db.execute("insert or replace into value values(?,?,?,?)", (n, k, y, v))
    db.executemany("insert into entity values(?,?,?)", [(i, e, c) for (e, c), i in ids.items()])
    db.commit()
    db.execute("vacuum")
    ok = db.execute("pragma integrity_check").fetchone()[0]
    db.close()
    if ok != "ok":
        raise RuntimeError("資料庫檢查沒過：" + ok)


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--old", default="")
    a.add_argument("--db", default="earth.sqlite")
    a.add_argument("--out", default="data")
    a = a.parse_args()
    start, old = time.time(), read_old(a.old)

    jobs = [(chart, s, GRAPHER % s, [s]) for s in CHARTS + [POPULATION]]
    jobs += [(table, t, CATALOG % TABLES[t][0], ["%s:%s" % (t, c) for c in TABLES[t][1]]) for t in TABLES]
    jobs += [(trace, i, "https://climatetrace.org", ["sector:" + i]) for i in COUNTRIES]

    def run(job):
        t = time.time()
        try:
            got, error = job[0](job[1]), ""
        except Exception as e:
            got, error = {}, "抓不到：%s %s" % (type(e).__name__, str(e)[:200])
        if time.time() - t > 15:
            print("比較慢：%s %.0f 秒" % (job[1], time.time() - t))
        return job, got, error

    with cf.ThreadPoolExecutor(6) as pool:
        results = list(pool.map(run, jobs))

    series, status, lost = {}, {}, []
    for (_, _, url, names), got, error in results:
        for name in names:
            new, was = got.get(name, []), old.get(name, [])
            note = error or problem(name, new, was)
            use = new if not note else was
            if not use:
                lost.append("%s（%s）" % (name, note))
                continue
            series[name] = use
            status[name] = dict(url=url, state="新資料" if not note else "沿用舊資料", note=note, rows=len(use), latest_year=max(r[2] for r in use))

    kept = [n for n, q in status.items() if q["state"] == "沿用舊資料"]
    for n in kept:
        print("::warning::%s 沿用舊資料：%s" % (n, status[n]["note"]))
    if lost or len(kept) > len(status) / 3:
        print("::error::這次不更新。缺少：%s；沿用舊資料 %d 項" % ("、".join(lost[:12]) or "無", len(kept)))
        return 1

    write_db(a.db, series, status)
    os.makedirs(a.out, exist_ok=True)
    keep = {"World"} | set(COUNTRIES.values())
    site = {}
    for name in sorted(series):
        if name.startswith("sector:"):
            site[name] = {e: {str(y): v} for e, _, y, v in sorted(series[name])}
            continue
        d = {}
        for e, _, y, v in sorted(series[name], key=lambda r: (r[0], r[2])):
            if e in keep and y >= 1960:
                d.setdefault(e, {})[str(y)] = float("%.6g" % v)
        site[name] = d
    with open(os.path.join(a.out, "countries.json"), "w", encoding="utf-8") as f:
        json.dump(site, f, ensure_ascii=False, separators=(",", ":"), sort_keys=True)
    key = lambda rows: {(e, y): float(v) for e, _, y, v in rows}
    changed = [n for n in sorted(series) if old and key(series[n]) != key(old.get(n, []))]
    now = dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).strftime("%Y-%m-%d %H:%M")
    with open(os.path.join(a.out, "check.json"), "w", encoding="utf-8") as f:
        json.dump({"checked_at_taipei": now, "series": len(status), "rows": sum(q["rows"] for q in status.values()), "compared_with_last": bool(old), "kept_old": kept, "changed": changed,
                   "detail": {n: {k: status[n][k] for k in ("state", "latest_year", "rows", "note")} for n in sorted(status)}},
                  f, ensure_ascii=False, indent=1)
    line = "%d 項資料、%s 筆，和上次不同 %d 項，沿用舊資料 %d 項，資料庫 %.1f MB，花了 %.0f 秒" % (
        len(status), format(sum(q["rows"] for q in status.values()), ","), len(changed), len(kept), os.path.getsize(a.db) / 1e6, time.time() - start)
    print(line)
    if os.environ.get("GITHUB_STEP_SUMMARY"):
        with open(os.environ["GITHUB_STEP_SUMMARY"], "a", encoding="utf-8") as f:
            f.write("### 更新完成\n\n" + line + "\n")
    return 0


if __name__ == "__main__":
    sys.exit(main())
