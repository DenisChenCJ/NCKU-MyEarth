#!/usr/bin/env python3
"""把世界地圖縮小成網頁用的檔案 site/map/world.json。地圖很少變，需要時才手動跑一次。

來源：Natural Earth 1:110m（公眾領域），取自 world-atlas。
輸出：{"c": [[代碼, [外框, …]], …], "b": [國界, …]}，座標是經緯度乘以 10 的整數，經度和緯度輪流放。
"""
import json, math, os, sys, urllib.request

SOURCE = "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-110m.json"
CODES = {"158": "TWN", "392": "JPN", "410": "KOR", "156": "CHN", "356": "IND", "360": "IDN", "764": "THA", "792": "TUR", "826": "GBR", "250": "FRA",
    "276": "DEU", "380": "ITA", "724": "ESP", "528": "NLD", "300": "GRC", "840": "USA", "124": "CAN", "484": "MEX", "076": "BRA", "604": "PER",
    "818": "EGY", "710": "ZAF", "404": "KEN", "036": "AUS", "010": "ICE", "304": "ICE"}


def simplify(a, tolerance):
    """拿掉幾乎在同一條線上的點，線條會比較圓、比較可愛。"""
    if len(a) < 3:
        return a
    k = math.cos(math.radians((a[0][1] + a[-1][1]) / 2)) or 0.01
    (x1, y1), (x2, y2) = (a[0][0] * k, a[0][1]), (a[-1][0] * k, a[-1][1])
    n, far, at = math.hypot(x2 - x1, y2 - y1), 0, 0
    for i in range(1, len(a) - 1):
        x, y = a[i][0] * k, a[i][1]
        e = abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / n if n > 1e-6 else math.hypot(x - x1, y - y1)
        if e > far:
            far, at = e, i
    return simplify(a[:at + 1], tolerance)[:-1] + simplify(a[at:], tolerance) if far > tolerance else [a[0], a[-1]]


def straight(a):
    """跨過換日線時，經度接著數下去（181、182…），不要從 180 跳回 -180。"""
    out = [a[0]]
    for x, y in a[1:]:
        out.append((x - 360 * round((x - out[-1][0]) / 360), y))
    return out


def fill(a, step=6):
    """太長的直線中間補點，轉到地球邊緣時才會跟著彎。"""
    out = [a[0]]
    for (x1, y1), (x2, y2) in zip(a, a[1:]):
        n = max(1, math.ceil(max(abs(x2 - x1) * max(0.15, math.cos(math.radians((y1 + y2) / 2))), abs(y2 - y1)) / step))
        out += [(x1 + (x2 - x1) * i / n, y1 + (y2 - y1) * i / n) for i in range(1, n + 1)]
    return out


def area(r):
    k = math.cos(math.radians(sum(p[1] for p in r) / len(r)))
    if abs(r[0][0] - r[-1][0]) > 180:  # 繞一整圈的南極
        return 999
    return abs(sum(r[i][0] * r[(i + 1) % len(r)][1] - r[(i + 1) % len(r)][0] * r[i][1] for i in range(len(r)))) / 2 * k


def main():
    if len(sys.argv) > 1:
        d = json.load(open(sys.argv[1]))
    else:
        d = json.load(urllib.request.urlopen(SOURCE, timeout=60))
    (sx, sy), (tx, ty) = d["transform"]["scale"], d["transform"]["translate"]
    raw = []
    for arc in d["arcs"]:
        x = y = 0
        line = []
        for p in arc:
            x, y = x + p[0], y + p[1]
            line.append((x * sx + tx, y * sy + ty))
        raw.append(straight(line))
    arcs = [fill(simplify(a, 0.9)) for a in raw]
    flat = lambda r: [round(v * 10) for p in r for v in p]

    def ring(ids, use):
        out = []
        for i in ids:
            a = use[i] if i >= 0 else use[~i][::-1]
            if out:  # 接到上一段的尾巴
                turn = 360 * round((a[0][0] - out[-1][0]) / 360)
                a = [(x - turn, y) for x, y in a]
            out += a if not out else a[1:]
        return out[:-1] if out[0] == out[-1] else out

    countries, shared = [], {}
    for g in d["objects"]["countries"]["geometries"]:
        code, rings = CODES.get(g.get("id"), ""), []
        for poly in (g["arcs"] if g["type"] == "MultiPolygon" else [g["arcs"]]):
            for i in poly[0]:
                shared[i if i >= 0 else ~i] = shared.get(i if i >= 0 else ~i, 0) + 1
            r = ring(poly[0], raw if code == "TWN" else arcs)
            rings.append((area(ring(poly[0], raw)), r))
        rings.sort(key=lambda q: -q[0])
        keep = [flat(r) for i, (a, r) in enumerate(rings) if len(r) > 2 and (a > 2.6 or (i == 0 and code not in ("", "ICE")))]
        if keep:
            countries.append([code, keep])
    borders = [flat(arcs[i]) for i, n in shared.items() if n > 1 and sum(math.dist(a, b) for a, b in zip(arcs[i], arcs[i][1:])) > 3]
    path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "site", "map", "world.json")
    with open(path, "w") as f:
        json.dump({"c": countries, "b": borders}, f, separators=(",", ":"))
    print("%d 國、%d 個點、%d 條國界、%.0f KB" % (len(countries), sum(len(r) for _, q in countries for r in q) // 2, len(borders), os.path.getsize(path) / 1000))
    missing = set(CODES.values()) - {c for c, _ in countries}
    assert not missing, missing


main()
