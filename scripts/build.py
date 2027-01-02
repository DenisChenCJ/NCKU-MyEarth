#!/usr/bin/env python3
"""從 earth.sqlite 算出首頁、能源頁和報告書要用的數字，存成 data/home.json、data/energy.json 和 data/report.json。
要靠人更新的數字寫在 manual.json，這裡也會檢查有沒有過期，存成 data/manual.json。

畫面上會跟著資料變的數字都在這裡算，網頁只負責顯示。
算出來的東西不合理就直接停下來，網站會留在上一版，不會放出錯的數字。
"""
import argparse, datetime as dt, json, os, sqlite3, sys

# ---------- 要靠人更新的數字，都寫在 manual.json ----------
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "manual.json"), encoding="utf-8") as f:
    MANUAL = json.load(f)
with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "licences.json"), encoding="utf-8") as f:
    LICENCES = json.load(f)  # 外部資料的單位和授權
HAND = {q["id"]: q["v"] for q in MANUAL["numbers"]}
BEST, LOW, HIGH = (HAND["heat"][k] for k in ("best", "low", "high"))  # 每多排 1 兆噸 CO₂ 升溫幾度
TURBINE = HAND["wind"]["yi"] * 1e8 / HAND["wind"]["count"]            # 一支大風車一年發幾度
REACTOR = HAND["nuclear"]["wan"] * 1e4 * 8760 * HAND["nuclear"]["part"] / 100  # 一部核電機組一年發幾度
PANEL = HAND["panel"]["watt"] / 1000                                  # 一片太陽能板幾瓩
POWER_PER_FUEL = HAND["swap"]["x"]                                    # 燒 1 度煤、油、氣，約等於用幾度電
TAIWAN_KM2 = HAND["area"]["km2"]                                      # 世界銀行沒有台灣的土地面積
# 自己訂的規則
BASE_YEAR = 2015                    # 聯合國訂下 17 項目標的那一年
SAME = 0.03                         # 變化不到 3% 算「差不多」

# ---------- 名稱 ----------
PLACES = dict(TWN="台灣", JPN="日本", KOR="南韓", CHN="中國", IND="印度", IDN="印尼", THA="泰國", TUR="土耳其", GBR="英國", FRA="法國",
    DEU="德國", ITA="義大利", ESP="西班牙", NLD="荷蘭", GRC="希臘", USA="美國", CAN="加拿大", MEX="墨西哥", BRA="巴西", PER="秘魯",
    EGY="埃及", ZAF="南非", KEN="肯亞", AUS="澳洲")
ENERGY_ORDER = ["TWN", "DEU", "NLD", "USA", "IND", "KEN"]
ENERGY_ORDER += [c for c in PLACES if c not in ENERGY_ORDER]
# 「調」的兩條拉桿，各放 8 個例子
KNOB_USE = ["KEN", "IND", "CRI", "WLD", "GBR", "JPN", "TWN", "USA"]
KNOB_CLEAN = ["SWE", "FRA", "ESP", "USA", "TWN", "WLD", "CHN", "ZAF"]
# 其他可能進到「資優生」名單的國家（人口五百萬以上）
MORE = dict(WLD="全世界", PAK="巴基斯坦", NGA="奈及利亞", BGD="孟加拉", RUS="俄羅斯", ETH="衣索比亞", PHL="菲律賓", COD="民主剛果", VNM="越南",
    IRN="伊朗", TZA="坦尚尼亞", MMR="緬甸", COL="哥倫比亞", SDN="蘇丹", UGA="烏干達", DZA="阿爾及利亞", ARG="阿根廷", IRQ="伊拉克", AFG="阿富汗",
    YEM="葉門", POL="波蘭", UKR="烏克蘭", MAR="摩洛哥", AGO="安哥拉", UZB="烏茲別克", MYS="馬來西亞", GHA="迦納", MOZ="莫三比克",
    SAU="沙烏地阿拉伯", MDG="馬達加斯加", CIV="象牙海岸", NPL="尼泊爾", CMR="喀麥隆", VEN="委內瑞拉", PRK="北韓", NER="尼日", MLI="馬利",
    SYR="敘利亞", BFA="布吉納法索", LKA="斯里蘭卡", MWI="馬拉威", ZMB="尚比亞", KAZ="哈薩克", CHL="智利", TCD="查德", ROU="羅馬尼亞",
    SOM="索馬利亞", GTM="瓜地馬拉", SEN="塞內加爾", ECU="厄瓜多", KHM="柬埔寨", ZWE="辛巴威", GIN="幾內亞", BEN="貝南", RWA="盧安達",
    BDI="蒲隆地", BOL="玻利維亞", TUN="突尼西亞", BEL="比利時", HTI="海地", SSD="南蘇丹", JOR="約旦", DOM="多明尼加", CUB="古巴", CZE="捷克",
    HND="宏都拉斯", ARE="阿聯", SWE="瑞典", PRT="葡萄牙", TJK="塔吉克", PNG="巴布亞紐幾內亞", AZE="亞塞拜然", HUN="匈牙利", ISR="以色列",
    AUT="奧地利", BLR="白俄羅斯", CHE="瑞士", SLE="獅子山", TGO="多哥", LAO="寮國", HKG="香港", TKM="土庫曼", LBY="利比亞", KGZ="吉爾吉斯",
    PRY="巴拉圭", NIC="尼加拉瓜", BGR="保加利亞", SRB="塞爾維亞", SLV="薩爾瓦多", COG="剛果", DNK="丹麥", SGP="新加坡", LBN="黎巴嫩",
    FIN="芬蘭", NOR="挪威", SVK="斯洛伐克", LBR="賴比瑞亞", PSE="巴勒斯坦", IRL="愛爾蘭", NZL="紐西蘭", CAF="中非", CRI="哥斯大黎加",
    OMN="阿曼", MRT="茅利塔尼亞")
NAME = {**MORE, **PLACES}
# 因為戰爭才少用能源，不能當成榜樣
NOT_A_MODEL = {"UKR"}

# ---------- 17 項目標用哪些資料。每項照順序找，第一個有資料的就用；數字是理想值 ----------
GOALS = {
    1: [("share-of-population-in-extreme-poverty", 0)], 2: [("prevalence-of-undernourishment", 0)],
    3: [("child-mortality", 0), ("life-expectancy", 85)],
    4: [("cross-country-literacy-rates", 100), ("completion-rate-of-lower-secondary-education", 100)],
    5: [("share-of-women-in-parliament", 50)], 6: [("proportion-using-safely-managed-drinking-water", 100)],
    7: [("share-of-the-population-with-access-to-electricity", 100), ("share-electricity-renewables", 100)],
    8: [("unemployment-rate", 0)], 9: [("share-of-individuals-using-the-internet", 100)], 10: [("gini-coefficient-wb", 0)],
    11: [("pm25-air-pollution", 0)], 12: [("material-footprint-per-capita", 0), ("domestic-material-consumption-per-capita", 0)],
    13: [("annual-co2-emissions-per-country", 0)], 14: [("fish-stocks-within-sustainable-levels", 100), ("marine-protected-areas", 100)],
    15: [("red-list-index", 1)], 16: [("homicide-rate-unodc", 0), ("ti-corruption-perception-index", 100)],
    17: [("foreign-aid-given-net", None)]}  # None：越多越好，沒有上限

IDEAL = {name: ideal for rows in GOALS.values() for name, ideal in rows}
IDEAL["co-emissions-per-capita"] = 0

n0 = lambda v: "{:,.0f}".format(v)
n1 = lambda v: "{:,.1f}".format(v)
poor_line = lambda v: "每 100 人約 %s 人赤貧" % n0(v) if v >= 1 else "每 1,000 人約 %s 人赤貧" % n0(v * 10) if v >= 0.05 else "幾乎沒有人赤貧"
tons = lambda v: (n0(v / 1e8) + " 億噸") if v >= 1e10 else (n1(v / 1e8) + " 億噸") if v >= 1e8 else (n0(v / 1e4) + " 萬噸")
# 資料名稱 → （一句話, 數字怎麼寫）
WORDS = {
    "share-of-population-in-extreme-poverty": (lambda v: poor_line(v) + "。赤貧就是一天不到 3 美元。", lambda v: n1(v) + "%"),
    "prevalence-of-undernourishment": (lambda v: "每 100 人約 %s 人長期吃不飽。" % n0(v) if v > 2.5 else "每 100 人不到 3 人長期吃不飽。", lambda v: n1(v) + "%" if v > 2.5 else "不到 2.5%"),
    "child-mortality": (lambda v: "每 1,000 個孩子有 %s 個活不到 5 歲。" % (n0(v * 10) if v >= 1 else n1(v * 10)), lambda v: (n0(v * 10) if v >= 1 else n1(v * 10)) + " 個"),
    "life-expectancy": (lambda v: "平均活到 %s 歲。" % n1(v), lambda v: n1(v) + " 歲"),
    "cross-country-literacy-rates": (lambda v: "每 100 個大人有 %s 個識字。" % n0(v), lambda v: n1(v) + "%"),
    "completion-rate-of-lower-secondary-education": (lambda v: "每 100 個年輕人有 %s 個讀完國中。" % n0(v), lambda v: n1(v) + "%"),
    "share-of-women-in-parliament": (lambda v: "每 100 個國會議員有 %s 個是女性。" % n0(v), lambda v: n1(v) + "%"),
    "proportion-using-safely-managed-drinking-water": (lambda v: "每 100 人有 %s 人喝得到安全的水。" % n0(v), lambda v: n1(v) + "%"),
    "share-of-the-population-with-access-to-electricity": (lambda v: "每 100 人有 %s 人用得到電。" % n0(v), lambda v: n1(v) + "%"),
    "share-electricity-renewables": (lambda v: "每 100 度電有 %s 度來自再生能源。" % n0(v), lambda v: n1(v) + "%"),
    "unemployment-rate": (lambda v: "每 100 個想工作的人約 %s 個沒有工作。" % n0(v), lambda v: n1(v) + "%"),
    "share-of-individuals-using-the-internet": (lambda v: "每 100 人有 %s 人上網。" % n0(v), lambda v: n1(v) + "%"),
    "gini-coefficient-wb": (lambda v: "貧富差距指數 %.2f。0 代表完全平均，越大越不平均。" % v, lambda v: "%.2f" % v),
    "pm25-air-pollution": (lambda v: "空氣裡的 PM2.5 平均 %s 微克。WHO 建議不超過 5。" % n0(v), lambda v: n1(v) + " 微克"),
    "material-footprint-per-capita": (lambda v: "每人一年用掉 %s 噸原料，包括砂石、金屬、木材和燃料。" % n1(v), lambda v: n1(v) + " 噸"),
    "domestic-material-consumption-per-capita": (lambda v: "每人一年用掉 %s 噸原料，包括砂石、金屬、木材和燃料。" % n1(v), lambda v: n1(v) + " 噸"),
    "annual-co2-emissions-per-country": (lambda v: "一年排出 %s CO₂。" % tons(v), lambda v: tons(v)),
    "fish-stocks-within-sustainable-levels": (lambda v: "每 100 個魚群有 %s 個沒被抓過頭。" % n0(v), lambda v: n1(v) + "%"),
    "marine-protected-areas": (lambda v: "%s%% 的海域設成保護區。" % n0(v), lambda v: n1(v) + "%"),
    "red-list-index": (lambda v: "物種安全分數 %.2f。滿分 1 代表都沒有滅絕危機。" % v, lambda v: "%.2f" % v),
    "homicide-rate-unodc": (lambda v: "每 10 萬人一年約 %s 人遭人殺害。" % n1(v), lambda v: n1(v) + " 人"),
    "ti-corruption-perception-index": (lambda v: "清廉分數 %s 分，滿分 100。" % n0(v), lambda v: n0(v) + " 分"),
    "foreign-aid-given-net": (lambda v: "一年對外援助 %s 億美元。" % n1(v / 1e8), lambda v: n1(v / 1e8) + " 億美元"),
}
PER = "co-emissions-per-capita"
WORDS[PER] = (lambda v: "平均每人一年排出 %s 噸 CO₂。" % n1(v), lambda v: n1(v) + " 噸")

# ---------- 報告書 ----------
GROUPS = dict(E=[6, 7, 12, 13, 14, 15], S=[1, 2, 3, 4, 5, 10, 11], G=[8, 9, 16, 17])
# 最要緊的項目：赤貧、吃不飽、排碳只要變差，就算其他項目大多變好，也只寫「有好有壞」
VITAL = {1, 2, 13}
# 聯合國訂了明確數字的目標：看哪份資料、2030 年要到多少、到多少就算已經做到
TARGETS = {1: ("share-of-population-in-extreme-poverty", 0, 1), 2: ("prevalence-of-undernourishment", 0, 2.5), 3: ("child-mortality", 2.5, 2.5),
    6: ("proportion-using-safely-managed-drinking-water", 100, 99), 7: ("share-of-the-population-with-access-to-electricity", 100, 99)}
# 到這個程度就算做得不錯，小小的變化不當成「該改的事」
FINE = {"share-of-population-in-extreme-poverty": (-1, 3), "prevalence-of-undernourishment": (-1, 2.5), "child-mortality": (-1, 1), "homicide-rate-unodc": (-1, 2), "unemployment-rate": (-1, 3),
    "share-of-the-population-with-access-to-electricity": (1, 99), "proportion-using-safely-managed-drinking-water": (1, 99), "cross-country-literacy-rates": (1, 99)}
# 「可以看看誰」不列入的國家：數字變好是因為戰爭或危機，不是做得好
CRISIS = {"UKR", "SYR", "YEM", "VEN", "SDN", "SSD", "AFG", "LBN", "HTI", "LBY", "SOM", "PRK", "MMR", "COD", "CAF", "ZWE"}
# 薩爾瓦多的兇殺案變少，是靠緊急狀態大量抓人；阿聯的議員有一半是指派的
NOT_HERE = {("homicide-rate-unodc", "SLV"), ("share-of-women-in-parliament", "ARE"), ("marine-protected-areas", "KAZ")}
# 各國貧窮調查的方法常常換，不適合拿來比誰進步多
NO_PEER = {"share-of-population-in-extreme-poverty"}
# 這幾項只從「日子過得好」的國家和 24 國裡找，避免把經濟崩潰或資料不穩的國家當榜樣
STRICT = {PER, "domestic-material-consumption-per-capita", "share-electricity-renewables", "share-of-women-in-parliament", "homicide-rate-unodc", "cross-country-literacy-rates", "unemployment-rate", "pm25-air-pollution"}

# 這幾項本來就會一次變很多（選舉、劃保護區），其他的如果一年內突然跳一大截，多半是統計方法改了
JUMPY = {"share-of-women-in-parliament", "marine-protected-areas", "gini-coefficient-wb"}

# ---------- 能源頁 ----------
FUEL = dict(coal="煤", oil="石油", gas="天然氣")
POWER = dict(FUEL, nuclear="核能", hydro="水力", wind="風力", solar="太陽能", bioenergy="生質能")
CLEAN = ("wind", "solar", "nuclear")  # 可以拿來補的三種電
SECTOR = {"power": "發電廠", "manufacturing": "工廠", "transportation": "車、船、飛機", "buildings": "住家和商店燒的油氣", "agriculture": "農業",
    "fossil-fuel-operations": "開採和煉油", "waste": "垃圾和污水", "fluorinated-gases": "冷媒等氣體", "mineral-extraction": "採礦"}
# 為什麼做得到：人工查證過的才寫。{wind} 會換成最新的風力占比
STORY = {
    ("coal", "IRL"): ("最後一座燒煤的電廠在 2025 年 6 月停止燒煤，現在風力占發電的 {wind}%。", "愛爾蘭電力公司 ESB", "https://esb.ie/news---insights/press-releases/article/2025/06/20/after-40-years--esb-announces-that-coal-generation-has-ended-at-moneypoint-power-station"),
    ("coal", "ISR"): ("把燒煤的電廠一座座改成燒天然氣。", "MEES", "https://www.mees.com/2025/12/5/power-water/israels-coal-to-gas-powergen-conversions-gather-pace/535a3740-d1e2-11f0-8bdb-036370a937d3"),
    ("coal", "NLD"): ("2019 年立法，2030 年起不准用煤發電。", "GlobalData", "https://www.globaldata.com/media/power/netherlands-track-phase-coal-power-2030-says-globaldata/"),
    ("oil", "NOR"): ("電動車長年享有減稅，2025 年賣出的新車有 96% 是純電動車。", "歐盟替代燃料觀測站", "https://alternative-fuels-observatory.ec.europa.eu/general-information/news/norway-hits-98-ev-share-europe-enters-2026-policy-era"),
    ("oil", "CHE"): ("2008 年起對暖氣燒的油收碳費，愈來愈多房子改裝熱泵。", "瑞士政府", "https://www.admin.ch/gov/en/start/documentation/media-releases.msg-id-13369.html"),
    ("gas", "DNK"): ("瓦斯管線裡的氣，快三分之一已經換成沼氣。", "丹麥能源署 2025 年統計", "https://ens.dk/media/8424/download"),
}
NO_STORY = "https://ourworldindata.org/co2-and-greenhouse-gas-emissions"


class Data:
    """series[名稱][國家代碼][年] = 數值。世界是 WLD。"""

    def __init__(self, path):
        db = sqlite3.connect(path)
        self.s = {}
        for name, entity, code, year, value in db.execute("select series, entity, code, year, value from data"):
            code = "WLD" if entity == "World" else code if code and len(code) == 3 else None
            if code:
                self.s.setdefault(name, {}).setdefault(code, {})[year] = value
        self.sector = {}
        for name, entity, year, value in db.execute("select series, entity, year, value from data where series like 'sector:%'"):
            self.sector.setdefault(name[7:], {})[entity] = value
        self.countries = sorted(c for c in self.s["life-expectancy"] if c != "WLD")

    def of(self, name, place):
        return self.s[name].get(place, {})

    def last(self, name, place, least=0):
        d = self.of(name, place)
        y = max(d, default=None)
        return (y, d[y]) if y is not None and y >= least else (None, None)


def compare(d, place, goal, end, same=SAME):
    """這一項從 2015 年到現在，離理想值變近還是變遠。1 變好、-1 變差、0 差不多。"""
    for name, ideal in GOALS[goal]:
        x = d.of(name, place)
        base = min((y for y in x if abs(y - BASE_YEAR) <= 2), key=lambda y: (abs(y - BASE_YEAR), y), default=None)
        later = [y for y in x if base is not None and base < y <= end]
        if not later or max(later) < BASE_YEAR + 4:
            continue
        y = max(later)
        if ideal is None:
            r = -(x[y] - x[base]) / abs(x[base]) if x[base] else 0
        else:
            was, now = abs(ideal - x[base]), abs(ideal - x[y])
            if was < 1e-9:
                r = 0 if now < 1e-9 else 1
            elif now < ideal * 0.005 and was < ideal * 0.005:
                r = 0  # 本來就做到了
            else:
                r = (now - was) / was
        if WORDS[name][1](x[base]) == WORDS[name][1](x[y]):
            r = 0  # 寫出來的數字一樣，就不說它變好或變差
        return dict(name=name, state=1 if r < -same else -1 if r > same else 0, r=r, base=base, year=y, was=x[base], now=x[y])
    return None


def fine(name, v):
    """這個數字已經做得不錯了嗎？"""
    way, line = FINE.get(name, (0, 0))
    return bool(way) and way * v >= way * line


def whole(parts):
    """一組數字換成整數百分比，加起來剛好 100。"""
    t = sum(parts)
    p = [a / t * 100 for a in parts]
    q = [int(a) for a in p]
    for i in sorted(range(len(p)), key=lambda i: p[i] - q[i], reverse=True)[:100 - sum(q)]:
        q[i] += 1
    return q


class Site:
    def __init__(self, d, today):
        self.d, self.today = d, today
        # 升溫：HadCRUT5 的年平均每年 2 月才補齊前一年，所以 3 月起才用前一年
        t = d.of("temperature-anomaly", "WLD")
        self.full = max(y for y in t if y <= (today.year - 1 if today.month >= 3 else today.year - 2))
        self.heat = {y: sum(t[k] for k in range(y - 4, y + 1)) / 5 for y in range(1950, self.full + 1)}
        self.base = round(self.heat[self.full], 2)  # 畫面上的公式用兩位小數，這裡也用同一個數字
        self.start = self.full + 1
        people = d.of("population-with-un-projections", "WLD")
        self.people = {y: people[y] / 1e9 for y in range(self.start, 2051)}
        self.total = sum(self.people.values())
        self.life = round(d.last("life-expectancy", "WLD")[1], 1)
        self.world_co2 = d.last("co-emissions-per-capita", "WLD")[1]

    def warm(self, tons, k=BEST):
        return self.base + k * tons * self.total / 1000

    # ---------- 首頁 ----------
    def goal(self, place, g):
        r = compare(self.d, place, g, self.today.year)
        if r:
            line, number = WORDS[r["name"]]
            return dict(s=r["state"], t=line(r["now"]), a=number(r["was"]), ay=r["base"], b=number(r["now"]), by=r["year"], src=r["name"])
        if place == "WLD" and g == 10:
            q = [compare(self.d, c, 10, self.today.year) for c in self.d.countries]
            q = [x for x in q if x]
            return dict(s=None, t="沒有全球總數。%d 個能比較的國家裡，%d 國的貧富差距變小了。" % (len(q), sum(x["state"] == 1 for x in q)), src=GOALS[10][0][0])
        if place == "WLD" and g == 17:
            aid = self.d.s["foreign-aid-given-net"]
            y = max(max(v) for c, v in aid.items() if c != "WLD")
            f = lambda y: sum(v.get(y, 0) for c, v in aid.items() if c != "WLD") / 1e8
            a, b = f(y - 3), f(y)
            return dict(s=None, t="沒有全球總數。有資料的國家 %d 年共援助 %s 億美元，比 %d 年的 %s 億%s。" % (y, n0(b), y - 3, n0(a), "多" if b > a * 1.01 else "少" if b < a * 0.99 else "差不多"), src=GOALS[17][0][0])
        return dict(s=None, t="目前的資料來源沒有這一項，或是沒有 2015 年以後的數字。", src=None)

    def place(self, c):
        keep = lambda name, digits: {y: round(v, digits) for y, v in sorted(self.d.of(name, c).items()) if y >= 1950}
        hunger = self.d.last("prevalence-of-undernourishment", c)[1]
        k = self.knob(c)
        return dict(n=NAME[c], kwh=k["kwh"], ci=k["ci"], life=keep("life-expectancy", 1), co2=keep("co-emissions-per-capita", 2), poor=keep("share-of-population-in-extreme-poverty", 2),
                    hun=None if hunger is None else round(hunger, 1), goals={g: self.goal(c, g) for g in GOALS})

    def knob(self, c):
        """「調」的一格：每人用多少能源、每度排多少碳、過得好不好。"""
        use, co2 = self.d.of("per-capita-energy-use", c), self.d.of("co-emissions-per-capita", c)
        y = max(k for k in use if k in co2)
        return dict(c=c, n=NAME[c], kwh=round(use[y]), ci=round(co2[y] * 1e6 / use[y], 2), y=y, poor=round(self.d.last("share-of-population-in-extreme-poverty", c)[1], 2),
                    hun=round(self.d.last("prevalence-of-undernourishment", c)[1], 1), le=round(self.d.last("life-expectancy", c)[1], 1))

    def alone(self):
        """有沒有哪一國單獨就做到「人過得好、升溫不到 1.5°C」。"""
        out = []
        for c in self.d.countries:
            poor, hunger, life, tons = (self.d.last(k, c, self.full - 8)[1] for k in ("share-of-population-in-extreme-poverty", "prevalence-of-undernourishment", "life-expectancy", "co-emissions-per-capita"))
            if None not in (poor, hunger, life, tons) and poor < 1 and hunger < 5 and life >= self.life and self.warm(tons) < 1.5:
                out.append(NAME.get(c, c))
        return out

    def home(self):
        return dict(date=self.today.isoformat(), year=self.today.year, full=self.full, start=self.start, base=self.base, best=BEST, low=LOW, high=HIGH,
                    people={y: round(v, 4) for y, v in self.people.items()}, heat={y: round(v, 2) for y, v in self.heat.items()}, life=self.life,
                    alone=self.alone(), places={c: self.place(c) for c in ["WLD"] + list(PLACES)},
                    use=sorted((self.knob(c) for c in KNOB_USE), key=lambda r: r["kwh"]), clean=sorted((self.knob(c) for c in KNOB_CLEAN), key=lambda r: r["ci"]))

    # ---------- 報告書 ----------
    def verdict(self, place, end, same=SAME):
        """環境、社會、治理各一個結論。一半以上的項目有資料才下結論。"""
        out = ""
        for goals in GROUPS.values():
            rows = {g: r for g, r in ((g, compare(self.d, place, g, end, same)) for g in goals) if r}
            q = [r["state"] for r in rows.values()]
            hurt = any(g in rows and rows[g]["state"] == -1 and not fine(rows[g]["name"], rows[g]["now"]) for g in VITAL)
            up, down = q.count(1), q.count(-1)
            # g 變好、b 變差、m 有好有壞、u 一部分變好、d 一部分變差、s 差不多、n 資料不夠
            out += "n" if len(q) * 2 <= len(goals) else "g" if up * 2 > len(q) and not hurt else "b" if down * 2 > len(q) else "m" if up and down else "u" if up else "d" if down else "s"
        return out

    def since(self, name, place):
        """2015 年前後和最新的數字。"""
        x = self.d.of(name, place)
        base = min((y for y in x if abs(y - BASE_YEAR) <= 2), key=lambda y: (abs(y - BASE_YEAR), y), default=None)
        y = max((y for y in x if y <= self.today.year), default=None)
        return (base, x[base], y, x[y]) if base is not None and y >= BASE_YEAR + 4 else None

    def target(self, place, g):
        """照 2015 年以來的速度，2030 年到不到得了。p 是現在走了幾成，q 是 2030 年會走到幾成。"""
        name, goal, done = TARGETS[g]
        y, now = self.d.last(name, place)
        if y is None or y < BASE_YEAR + 4:
            return None
        up = goal > 50
        if now >= done if up else now <= done:
            return dict(g=g, s=2, b=WORDS[name][1](now), y=y)
        q = self.since(name, place)
        if not q:
            return None
        p = (q[1] - q[3]) / (q[1] - goal) if q[1] != goal else 0
        end = p * (2030 - q[0]) / (q[2] - q[0])
        return dict(g=g, s=1 if end >= 1 else 0, p=round(max(0, p) * 100), q=round(min(1, max(0, end)) * 100), a=WORDS[name][1](q[1]), ay=q[0], b=WORDS[name][1](now), y=y, back=p < 0)

    def peers(self, name, place, now, good):
        """2015 年時和這裡現在差不多（或更差），後來明顯變好的國家，進步最多的排前面。"""
        gap, out = (lambda v: abs(IDEAL[name] - v)), []
        use = lambda c: self.d.last("per-capita-energy-use", c)[1] or 0
        for c in NAME:
            if c in (place, "WLD") or c in CRISIS or (name, c) in NOT_HERE or name in NO_PEER or self.d.of("population-with-un-projections", c).get(self.full, 0) < 5e6 or (name in STRICT and c not in good and c not in PLACES):
                continue
            if not use(place) / 4 <= use(c) <= use(place) * 4:  # 每人用的能源差太多，生活條件不一樣，不好比
                continue
            q = self.since(name, c)
            if q and IDEAL[name] > now and q[1] > now * 1.25:  # 數字越大越好的資料，起點不能比這裡現在高太多
                continue
            if q and name not in JUMPY:
                x = self.d.of(name, c)
                ys = [y for y in sorted(x) if q[0] <= y <= q[2]]
                if max(abs(x[b] - x[a]) for a, b in zip(ys, ys[1:])) > 0.6 * abs(q[3] - q[1]):
                    continue
            if q and gap(q[1]) >= gap(now) * 0.85 and gap(q[3]) < gap(now) * 0.97 and gap(q[3]) < gap(q[1]) * 0.9:
                out.append((gap(q[3]) / gap(q[1]), c, q))
        return [dict(n=NAME[c], a=WORDS[name][1](q[1]), ay=q[0], b=WORDS[name][1](q[3]), by=q[2], x=[round(q[1], 3), round(q[3], 3)]) for _, c, q in sorted(out)[:2]]

    def improve(self, place, good):
        """接下來最該改的事：變差的，或是比世界平均差的。回傳前三項。"""
        d, out = self.d, []
        for g in GOALS:
            r = compare(d, place, g, self.today.year)
            if not r or g == 17:  # 援助金額跟國家大小有關，不能直接比
                continue
            name = PER if g == 13 and place != "WLD" else r["name"]
            q = self.since(name, place)
            if not q:
                continue
            now, all_ = q[3], d.last(name, "WLD")[1]
            if fine(name, now):
                continue
            gap = lambda v: abs(IDEAL[name] - v)
            behind = gap(now) / gap(all_) - 1 if place != "WLD" and all_ is not None and gap(all_) else 0
            # 排碳和用的原料比世界平均少的國家，增加是合理的，不算該改的事
            if place != "WLD" and g in (12, 13) and behind <= 0:
                continue
            worse = max(0, gap(now) / gap(q[1]) - 1) if r["state"] == -1 and gap(q[1]) else 0
            if not worse and behind <= 0.1:
                continue
            look = {"annual-co2-emissions-per-country": PER, "material-footprint-per-capita": "domestic-material-consumption-per-capita"}.get(name, name)
            near = self.since(look, place)  # 找別國時用各國都有的那份資料
            out.append((min(worse, 0.5) * (2 if behind > 0 else 1) + min(max(behind, 0), 1), -g, dict(g=g, k=name, t=WORDS[name][0](now), a=WORDS[name][1](q[1]), ay=q[0], b=WORDS[name][1](now), by=q[2],
                        w=None if place == "WLD" or all_ is None else WORDS[name][1](all_), bad=r["state"] == -1, far=behind > 0.1, no=look in NO_PEER, lk=look, who=self.peers(look, place, near[3], good),
                        me=dict(a=WORDS[look][1](near[1]), ay=near[0], b=WORDS[look][1](near[3]), by=near[2], x=[round(near[1], 3), round(near[3], 3)]), wx=round(d.last(look, "WLD")[1], 3) if d.last(look, "WLD")[1] is not None and place != "WLD" else None)))
        return [x for _, _, x in sorted(out, key=lambda q: q[:2], reverse=True)][:4 if place == "WLD" else 3]

    def best(self, place):
        """進步最多的一項。本來就做得很好的、只看總金額的不算。"""
        out = []
        for g in GOALS:
            r = compare(self.d, place, g, self.today.year)
            if r and r["state"] == 1 and g != 17:
                if not fine(r["name"], r["was"]):
                    out.append((r["r"], g))
        return min(out)[1] if out else None

    def lines(self, place):
        """每一項從 2000 年到現在的走勢，以及全世界現在的數字。"""
        out = {}
        for g in GOALS:
            r = compare(self.d, place, g, self.today.year)
            if not r:
                continue
            x = {y: v for y, v in self.d.of(r["name"], place).items() if 2000 <= y <= self.today.year}
            a, b = min(x), max(x)
            small = lambda v: float("%.3g" % v)
            w = None if place == "WLD" else self.d.last(PER if g == 13 else r["name"], "WLD")[1]
            out[g] = dict(y=a, v=[small(x[y]) if y in x else None for y in range(a, b + 1)], w=None if w is None else WORDS[PER if g == 13 else r["name"]][1](w))
        return out

    def report(self):
        good, end, out = set(self.good()), self.today.year, {}
        for c in ["WLD"] + list(PLACES):
            v = self.verdict(c, end)
            out[c] = dict(v=v, old={y: self.verdict(c, y) for y in range(BASE_YEAR + 5, end)}, same=[self.verdict(c, end, s) == v for s in (0.01, 0.05)], best=self.best(c),
                          todo=self.improve(c, good), to=[t for t in (self.target(c, g) for g in TARGETS) if t], line=self.lines(c), per=WORDS[PER][0](self.d.last(PER, c)[1]))
        return dict(date=self.today.isoformat(), places=out)

    # ---------- 能源頁 ----------
    def good(self):
        """日子過得好的國家：人口五百萬以上、赤貧不到 1%、平均壽命不低於世界平均。"""
        out = []
        for c in self.d.countries:
            people = self.d.of("population-with-un-projections", c)
            poor = self.d.last("share-of-population-in-extreme-poverty", c, 2015)[1]
            life = self.d.last("life-expectancy", c)[1]
            if people.get(self.full, 0) >= 5e6 and poor is not None and poor < 1 and life >= self.life and c in NAME and c not in NOT_A_MODEL:
                out.append(c)
        return out

    def power(self, c, y):
        v = lambda k: self.d.of("energy:%s_electricity_per_capita_kwh" % k, c).get(y) or 0
        return {k: v(k) for k in list(POWER) + ["other_renewables_excluding_bioenergy"]}

    def power_year(self, c):
        return max(self.d.of("energy:coal_electricity_per_capita_kwh", c), default=None)

    def power_mix(self, c):
        """電從哪裡來：燒煤油氣、核能、水力、風力、太陽能、其他。"""
        p = self.power(c, self.power_year(c))
        return whole([p["coal"] + p["oil"] + p["gas"], p["nuclear"], p["hydro"], p["wind"], p["solar"], p["bioenergy"] + p["other_renewables_excluding_bioenergy"]])

    def speed(self, c, kind):
        """最近五年，這種電平均每人每年多幾度。"""
        y, v = self.power_year(c), self.d.of("energy:%s_electricity_per_capita_kwh" % kind, c)
        return ((v.get(y) or 0) - (v.get(y - 5) or 0)) / 5

    def pace(self, c):
        return self.speed(c, "wind") + self.speed(c, "solar")

    def race(self):
        """風力、太陽能、核能，各是哪一國蓋得最快（人口五百萬以上）。"""
        big = [c for c in NAME if c != "WLD" and self.d.of("population-with-un-projections", c).get(self.full, 0) >= 5e6 and (self.power_year(c) or 0) >= self.full - 1]
        top = [(max(big, key=lambda c: self.speed(c, k)), k) for k in CLEAN]
        return [dict(c=c, n=NAME[c], v=round(self.speed(c, k))) for c, k in top]

    def fuels(self, c):
        """每人一年燒掉幾度煤、油、氣。沒有能源資料的國家，用排碳量回推。"""
        e = lambda k: self.d.of("energy:%s_energy_per_capita_kwh" % k, c)
        years = [y for y in e("coal") if y in e("oil") and y >= self.full - 3]
        if not years:
            y = self.co2_year(c)
            return None, [(self.co2(c, f, y)) * 1000 / k for f, k in zip(FUEL, (0.34, 0.26, 0.20))]
        y = max(years)
        return y, [e(f).get(y) or 0 for f in FUEL]

    def energy_mix(self, c):
        y, burn = self.fuels(c)
        if y is None:
            return None
        p = self.power(c, y)
        bio = p["bioenergy"]
        clean = p["hydro"] + p["wind"] + p["solar"] + bio + p["other_renewables_excluding_bioenergy"] + (self.d.of("energy:biofuels_energy_per_capita_kwh", c).get(y) or 0)
        return whole(burn + [p["nuclear"] / 0.33, clean])

    def co2_year(self, c):
        return max(self.d.of("co2:co2_per_capita", c))

    def co2(self, c, fuel, y):
        return self.d.of("co2:%s_co2_per_capita" % fuel, c).get(y) or 0

    def sun(self, c):
        """1 瓩太陽能板一年發幾度：實際發電量除以年初和年底裝置量的平均。"""
        made, size = self.d.of("solar-energy-consumption", c), self.d.of("installed-solar-pv-capacity", c)
        years = [y for y in made if y in size and y - 1 in size and (size[y] + size[y - 1]) / 2 >= 0.05]
        return round(made[max(years)] / ((size[max(years)] + size[max(years) - 1]) / 2) * 1000) if years else None

    def stars(self, fuel, good):
        """這十年每人燒得少最多的國家，連進口商品一起算也要真的變少。"""
        floor, out = self.co2("WLD", fuel, BASE_YEAR), []
        for c in good:
            y, total = self.co2_year(c), self.d.of("co-emissions-per-capita", c)
            bought = self.d.of("co2:consumption_co2_per_capita", c)
            a, b, now = self.co2(c, fuel, BASE_YEAR), self.co2(c, fuel, y), total[max(total)]
            if y < self.full - 1 or a < floor or now >= total[BASE_YEAR] or BASE_YEAR not in bought or max(bought) == BASE_YEAR:
                continue
            out.append(dict(c=c, y=y, a=a, b=b, change=b / a - 1, bought=bought[max(bought)] / bought[BASE_YEAR] - 1, t0=total[BASE_YEAR], t1=now))
        return sorted(out, key=lambda r: r["change"])

    def star(self, fuel, r):
        c, see = r["c"], ""
        if fuel == "coal":
            a, b = self.power(c, BASE_YEAR), self.power(c, self.power_year(c))
            share = lambda p: p["coal"] / sum(p.values()) * 100
            grew = sorted(((b[k] - a[k], POWER[k]) for k in POWER), reverse=True)[:2]
            grew = [n for v, n in grew if v > 100]
            less = "降到 %.0f%%" % share(b) if share(b) >= 0.5 else "降到幾乎沒有"
            see = "每 100 度電裡，燒煤發的從 %.0f 度" % share(a) + less.replace("%", " 度") + ("，改用" + "和".join(grew) if grew else "") + "。" + ("天然氣也會排碳，只是比煤少。" if grew[:1] == ["天然氣"] else "")
        text, who, link = STORY.get((fuel, c), ("", "", NO_STORY))
        return dict(n=NAME[c], a=round(r["a"], 2), b=round(r["b"], 2), y=r["y"], p=round(-r["change"] * 100), t0=round(r["t0"], 1), t1=round(r["t1"], 1), dc=round(-r["bought"] * 100),
                    see=see, story=text.format(wind=self.power_mix(c)[3]), src="來源：" + who if who else "數字來源：Our World in Data", href=link)

    def country(self, c, sun_world):
        d, y = self.d, self.co2_year(c)
        use, tons = d.last("per-capita-energy-use", c), [self.co2(c, f, y) for f in FUEL]
        mix, latest = self.power_mix(c), lambda name: d.last(name, c, self.full - 1)[1] or 0
        s = {k: max(0, v) for k, v in d.sector[c].items() if k in SECTOR}
        reach, area = d.last("share-of-the-population-with-access-to-electricity", c)[1], d.last("land-area-km", c)[1]
        return dict(c=c, n=NAME[c], pop=round(d.of("population-with-un-projections", c)[y]), kwh=round(use[1]), y=use[0], mix=self.energy_mix(c), fos=[round(v) for v in self.fuels(c)[1]],
                    co2=[round(v, 2) for v in tons], rest=round(max(0, d.of("co2:co2_per_capita", c)[y] - sum(round(v, 2) for v in tons)), 2),
                    sec=[[SECTOR[k], round(v / sum(s.values()) * 100)] for k, v in sorted(s.items(), key=lambda q: -q[1])[:5]],
                    el=mix, pace=round(self.pace(c)), step=[round(self.speed(c, k), 1) for k in CLEAN], sun=self.sun(c) or sun_world, area=round(TAIWAN_KM2 if c == "TWN" else area), acc=100 if reach is None else round(reach),
                    ren=100 - mix[0] - mix[1], have=[round(latest("wind-generation") * 1e9 / TURBINE), round(latest("solar-energy-consumption") * 1e9), round(latest("nuclear-energy-generation") * 1e9 / REACTOR, 1)])

    def energy(self):
        d = self.d
        good = [c for c in self.good() if self.power_year(c) and d.of("per-capita-energy-use", c) and d.of("co-emissions-per-capita", c)]
        mixes = {c: self.power_mix(c) for c in good}
        # 照別國的比例：各種電的冠軍，同一國拿兩個就合在一起
        wins = [(lambda m: m[3], "風力冠軍"), (lambda m: m[4], "太陽能冠軍"), (lambda m: m[1], "核電冠軍"), (lambda m: min(m[1], m[3], m[4]), "三種最平均"), (lambda m: m[2], "水力冠軍")]
        recipes = []
        for rule, tag in wins:
            c = max(good, key=lambda c: rule(mixes[c]))
            m, same = mixes[c], next((r for r in recipes if r["c"] == c), None)
            if same:
                same["tag"] += "、" + tag
                continue
            three = [m[3], m[4], m[1]]
            recipes.append(dict(c=c, n=NAME[c], tag=tag, e=m, s=None if tag == "水力冠軍" else [round(v / sum(three), 3) for v in three]))
        fast = [dict(n=NAME[c], v=round(self.pace(c))) for c in sorted(good, key=self.pace, reverse=True)[:2]]
        use = lambda c: d.last("per-capita-energy-use", c)[1] / d.of("per-capita-energy-use", c)[BASE_YEAR]
        longer = lambda c: d.last("life-expectancy", c)[1] > d.of("life-expectancy", c)[BASE_YEAR]
        less = [dict(n=NAME[c], p=round(100 - use(c) * 100)) for c in sorted(good, key=use) if longer(c)][:2]
        top, taiwan_oil = {}, None
        for f in FUEL:
            rows = self.stars(f, good)
            top[f] = [self.star(f, r) for r in rows if r["bought"] < -SAME and r["t1"] < 2 * self.world_co2][:4]
            if f == "oil":
                t = next((r for r in rows if r["c"] == "TWN"), None)
                if t and t["change"] < -SAME and t["bought"] > SAME:
                    taiwan_oil = dict(p=round(-t["change"] * 100), q=round(t["bought"] * 100))
        sun_world = self.sun("WLD")
        return dict(date=self.today.isoformat(), base=self.base, best=BEST, total=round(self.total, 2), start=self.start, world=round(d.last("per-capita-energy-use", "WLD")[1]),
                    cap=round((1.5 - self.base) / BEST / self.total * 1000, 3), turbine=round(TURBINE), reactor=round(REACTOR), panel=PANEL, swap=POWER_PER_FUEL, hand={k: HAND[k] for k in ("wind", "panel", "nuclear", "car", "home", "ac")},
                    countries=[self.country(c, sun_world) for c in ENERGY_ORDER], top=top, recipes=recipes, fast=fast, race=self.race(), less=less, taiwanOil=taiwan_oil)


def check(home, energy, report):
    """算出來的數字合不合理。不合理就停下來，網站留在上一版。"""
    bad = []
    need = lambda ok, text: ok or bad.append(text)
    need(1.0 < home["base"] < 2.0, "目前升溫 %s" % home["base"])
    need(150 < energy["total"] < 260, "人口總和 %s" % energy["total"])
    need(set(home["heat"]) >= set(range(1950, home["full"] + 1)), "升溫資料缺年份")
    w = home["places"]["WLD"]
    need(65 < home["life"] < 85 and 3 < max(w["co2"].items())[1] < 7, "世界平均不合理")
    need(sum(g["s"] is not None for g in w["goals"].values()) >= 13, "世界的 17 項缺太多")
    for c, p in home["places"].items():
        need(p["life"] and p["co2"], "%s 缺壽命或碳排" % p["n"])
        need(all(40 < v < 95 for y, v in p["life"].items() if y >= 1990), "%s 壽命不合理" % p["n"])
        need(all(0 <= v < 45 for v in p["co2"].values()), "%s 碳排不合理" % p["n"])
    need(len(home["use"]) == len(home["clean"]) == 8, "拉桿少了國家")
    need(len(energy["countries"]) == 24, "能源頁少了國家")
    for k in energy["countries"]:
        need(1000 < k["kwh"] < 200000 and sum(k["co2"]) > 0 and len(k["sec"]) == 5 and 500 < k["sun"] < 2800, "%s 的能源數字不合理" % k["n"])
        same = home["places"][k["c"]]["co2"]
        need(abs(sum(k["co2"]) + k["rest"] - same[max(same)]) < 0.1, "%s 兩頁的碳排對不起來" % k["n"])
        need(sum(k["el"]) == 100 and (k["mix"] is None or sum(k["mix"]) == 100), "%s 的比例加起來不是 100" % k["n"])
    need(all(len(energy["top"][f]) >= 3 for f in FUEL), "資優生不到三名")
    need(len(energy["race"]) == 3 and all(50 < r["v"] < 5000 for r in energy["race"]), "三種能源最快的國家算不出來")
    need(sum(r["s"] is not None for r in energy["recipes"]) >= 3 and len(energy["fast"]) == len(energy["less"]) == 2, "照抄的比例不夠")
    for c, p in report["places"].items():
        need(len(p["v"]) == 3 and len(p["line"]) == sum(g["a"] is not None for g in home["places"][c]["goals"].values() if "a" in g), "%s 報告書的項目和首頁對不起來" % c)
        need(len(p["to"]) >= 2 and len(p["old"]) >= 5, "%s 報告書缺資料" % c)
    need(len(report["places"]) == 25 and len(report["places"]["WLD"]["to"]) == 5, "報告書少了國家或目標")
    return bad


def manual(date):
    """要靠人更新的清單：把數字填進句子裡，過了該確認的時間就標出來。"""
    month, late = date[:7], []
    show = lambda v: format(v, ",") if isinstance(v, int) and v >= 10000 else str(v)
    def stamp(q, text):
        over = bool(q["next"]) and month >= q["next"]
        if over:
            late.append(text)
        return dict(n=text, checked=q["checked"], next=q["next"], late=over)
    numbers = []
    for q in MANUAL["numbers"]:
        fill = lambda s: s.format(**{k: show(v) for k, v in q["v"].items()})
        numbers.append(dict(stamp(q, fill(q["n"])), use=q["use"], tip=q["tip"], src=[[fill(s), link] for s, link in q["src"]]))
    words = [dict(stamp(q, q["n"]), when=q["when"]) for q in MANUAL["words"]]
    for text in late:
        print("::warning::該有人再確認一次：%s（改 scripts/manual.json）" % text)
    return dict(date=date, numbers=numbers, words=words)


def licences(names):
    """外部資料是誰的、怎麼規定。每一項資料都要查得到單位，少了就停下來。"""
    groups, owners = LICENCES["groups"], LICENCES["series"]
    known = {r["id"]: r["n"] for g in groups for r in g["rows"]}
    owner = lambda name: owners.get(name) or owners.get(name.split(":")[0] + ":")
    bad = ["%s 沒有寫是哪個單位的（改 scripts/licences.json）" % n for n in names if not owner(n)]
    bad += ["licences.json 沒有 %s 這個單位" % i for ids in owners.values() for i in ids if i not in known]
    bad += ["%s 沒有用在任何資料" % n for i, n in known.items() if not any(i in ids for ids in owners.values())]
    return dict(groups=groups, by={n: [known[i] for i in ids] for n, ids in owners.items()} if not bad else {}), bad


def main():
    a = argparse.ArgumentParser()
    a.add_argument("--db", default="earth.sqlite")
    a.add_argument("--out", default="data")
    a.add_argument("--date", default="", help="資料日期 YYYY-MM-DD，預設讀 check.json")
    a = a.parse_args()
    if not a.date:
        with open(os.path.join(a.out, "check.json"), encoding="utf-8") as f:
            a.date = json.load(f)["checked_at_taipei"][:10]
    site = Site(Data(a.db), dt.date.fromisoformat(a.date))
    home, energy, report = site.home(), site.energy(), site.report()
    rules, missing = licences(sorted(site.d.s))
    bad = check(home, energy, report) + missing
    if bad:
        print("::error::網站的數字沒過檢查：" + "；".join(bad[:10]))
        return 1
    for name, body in (("home", home), ("energy", energy), ("report", report), ("manual", manual(a.date)), ("licences", rules)):
        path = os.path.join(a.out, name + ".json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(body, f, ensure_ascii=False, separators=(",", ":"))
        print("%s %.0f KB" % (path, os.path.getsize(path) / 1000))
    return 0


if __name__ == "__main__":
    sys.exit(main())
