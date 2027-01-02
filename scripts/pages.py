#!/usr/bin/env python3
"""從中文頁面產生英文、日文、韓文的頁面，放在 site/en、site/ja、site/ko。

中文頁面是唯一的原稿，這裡不會改到它。產生的檔案不放進倉庫，每次部署時重做一次。
  python3 scripts/pages.py --site site
頁面裡的文字由瀏覽器端的 site/js/lang.js 照 lang/*.json 翻譯；這裡只處理網頁的標題、說明、字型和檔案路徑。
"""
import argparse, hashlib, json, pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
LANGS = ["en", "ja", "ko"]
FONTS = {"en": "Huninn", "ja": "Zen+Maru+Gothic:wght@500", "ko": "Jua"}


def fail(text):
    print("::error::" + text)
    sys.exit(1)


def page(html, lang, words, version):
    t = words["t"]

    def say(zh):
        zh = zh.strip()
        if zh not in t:
            print("::warning::lang/%s.json 沒有翻譯，先用中文：%s" % (lang, zh))
        return t.get(zh, zh).split(" || ")[0]

    def put(old, new, count=1):
        nonlocal html
        if len(re.findall(old, html, re.S)) != count:
            fail("頁面的格式變了，找不到：%s" % old)
        html = re.sub(old, new, html, flags=re.S)

    put(r'<html lang="zh-Hant">', '<html lang="%s">' % lang)
    put(r"<title>(.*?)</title>", lambda m: "<title>%s</title>" % say(m[1]))
    put(r'(<meta name="description" content=")(.*?)(">)', lambda m: m[1] + say(m[2]).replace('"', "&quot;") + m[3])
    put(r"(https://fonts\.googleapis\.com/css2\?family=)Huninn", lambda m: m[1] + FONTS[lang])
    # 檔案都放在上一層，只有網頁之間的連結留在同一種語言
    html = re.sub(r'((?:href|src)=")(icon\.svg|site\.css|doc\.css|js/|data/|map/)', r"\1../\2", html)
    put(r"</head>", '<link rel="stylesheet" href="../lang/lang.css">\n</head>')
    put(r'(<script type="module")', lambda m: '<script src="../lang/%s.js?v=%s"></script>\n%s' % (lang, version, m[1]))
    # 畫面長出來以前看到的字
    head, mark, rest = html.partition('<template id="view">')
    return re.sub(r"(<p>)([^<]*[\u4e00-\u9fff][^<]*)(</p>)", lambda m: m[1] + say(m[2]) + m[3], head) + mark + rest


def main():
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("--site", default=str(ROOT / "site"))
    a.add_argument("--words", default=str(ROOT / "lang"))
    a = a.parse_args()
    site, source = pathlib.Path(a.site), pathlib.Path(a.words)
    (site / "lang").mkdir(exist_ok=True)
    (site / "lang" / "lang.css").write_text((source / "lang.css").read_text(encoding="utf-8"), encoding="utf-8")
    for lang in LANGS:
        words = json.loads((source / (lang + ".json")).read_text(encoding="utf-8"))
        text = json.dumps(words, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
        script = "window.WORDS=" + text + ";\n"
        (site / "lang" / (lang + ".js")).write_text(script, encoding="utf-8")
        (site / lang).mkdir(exist_ok=True)
        version, count = hashlib.sha256(script.encode()).hexdigest()[:10], 0
        for f in sorted(site.glob("*.html")):
            (site / lang / f.name).write_text(page(f.read_text(encoding="utf-8"), lang, words, version), encoding="utf-8")
            count += 1
        print("%s：%d 頁，%d 條翻譯" % (lang, count, len(words["t"])))


if __name__ == "__main__":
    main()
