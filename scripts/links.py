#!/usr/bin/env python3
"""看看網站放的影片和外部網站還在不在，結果存成 data/links.json。

影片：問 YouTube。已經刪除或改成不公開的，學者頁會自動標成「影片已經下架」。
網站：只有「找不到網頁」或「網址不存在」才提醒。有些網站會擋自動檢查，那不算壞掉。
這一步失敗也沒關係，網站照常更新。
"""
import argparse, concurrent.futures as cf, datetime as dt, glob, json, os, re, socket, sys, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
UA = {"User-Agent": "Mozilla/5.0 (compatible; weekly-link-check)"}


def code(url):
    """網頁的狀態。0 是網址不存在，None 是這次問不到。"""
    for _ in range(2):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=12) as r:
                return r.status
        except urllib.error.HTTPError as e:
            return e.code
        except urllib.error.URLError as e:
            if isinstance(e.reason, socket.gaierror):
                return 0
        except Exception:
            pass
    return None


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--out", default="data")
    a = a.parse_args()
    text = "".join(open(p, encoding="utf-8").read() for p in sorted(glob.glob(os.path.join(HERE, "../site/js/people.js")) + glob.glob(os.path.join(HERE, "../site/js/sites.js"))))
    videos = sorted(set(re.findall(r"\['([A-Za-z0-9_-]{11})',", text)))
    with open(os.path.join(HERE, "licences.json"), encoding="utf-8") as f:
        rules = [r["href"] for g in json.load(f)["groups"] for r in g["rows"]]  # 各單位寫授權的網頁
    sites = sorted(set(re.findall(r"'(https://[^'\s]+)'", text) + rules))
    ask = ["https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=" + v for v in videos]
    with cf.ThreadPoolExecutor(16) as pool:
        got = list(pool.map(code, ask + sites))
    gone = [v for v, c in zip(videos, got) if c in (403, 404)]
    lost = [s for s, c in zip(sites, got[len(videos):]) if c in (0, 404, 410)]
    if len(videos) < 20 or len(gone) > len(videos) / 4:
        print("::warning::影片檢查的結果不可靠（%d 支裡有 %d 支打不開），這次不採用" % (len(videos), len(gone)))
        gone = []
    for v in gone:
        print("::warning::影片打不開了：https://www.youtube.com/watch?v=%s（改 site/js/people.js）" % v)
    for s in lost:
        print("::warning::網站找不到了：%s" % s)
    with open(os.path.join(a.out, "links.json"), "w", encoding="utf-8") as f:
        json.dump(dict(checked=dt.datetime.now(dt.timezone(dt.timedelta(hours=8))).date().isoformat(), videos=len(videos), sites=len(sites), gone=gone, lost=lost), f, ensure_ascii=False)
    print("檢查了 %d 支影片、%d 個網站；打不開的影片 %d 支，找不到的網站 %d 個" % (len(videos), len(sites), len(gone), len(lost)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
