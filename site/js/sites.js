// 相關網站：學者的單位放在 people.js，其他網站放在這裡
import { mount, load } from './page.js';
import { ORGS, PEOPLE, TOPICS } from './people.js';
import { draw } from './marks.js';

// 資料原本是誰做的：[網站, 網址, 做了什麼]
const DATA = [
  ['環境', '#8FD6AC', [
    ['Global Carbon Budget', 'https://globalcarbonbudget.org/', '每個國家一年排多少二氧化碳'],
    ['英國氣象局 HadCRUT5', 'https://www.metoffice.gov.uk/hadobs/hadcrut5/', '1850 年到現在，地球變熱了多少'],
    ['英國能源學會', 'https://www.energyinst.org/statistical-review', '各國燒掉多少煤、石油和天然氣'],
    ['Ember', 'https://ember-energy.org/', '各國的電從哪裡來'],
    ['國際再生能源總署（IRENA）', 'https://www.irena.org/', '各國蓋了多少風車和太陽能板'],
    ['SatPM', 'https://www.satpm.org/', '用衛星估計各國空氣裡的 PM2.5'],
    ['聯合國國際資源小組', 'https://www.resourcepanel.org/', '每個人用掉多少原料'],
    ['聯合國糧農組織（FAO）', 'https://www.fao.org/faostat/en/', '魚群有沒有被抓過頭，也調查有多少人吃不飽'],
    ['Protected Planet', 'https://www.protectedplanet.net/', '有多少海洋受到保護'],
    ['國際自然保護聯盟紅色名錄', 'https://www.iucnredlist.org/', '哪些動物和植物快要消失']]],
  ['社會', '#FFABC8', [
    ['世界銀行貧窮與不平等平台', 'https://pip.worldbank.org/', '有多少人赤貧，貧富差距多大'],
    ['世界銀行資料庫', 'https://data.worldbank.org/', '有多少人用得到電'],
    ['聯合國世界人口推估', 'https://population.un.org/wpp/', '每個國家有多少人，能活到幾歲'],
    ['聯合國兒童死亡率推估小組', 'https://childmortality.org/', '有多少孩子活不到 5 歲'],
    ['聯合國教科文組織統計所', 'https://uis.unesco.org/', '有多少人識字、讀完國中'],
    ['世界衛生組織和聯合國兒童基金會（JMP）', 'https://washdata.org/', '有多少人喝得到安全的水'],
    ['V-Dem', 'https://www.v-dem.net/', '國會裡有多少女性'],
    ['聯合國毒品和犯罪問題辦公室', 'https://dataunodc.un.org/', '有多少人遭人殺害']]],
  ['治理與經濟', '#A5C8F3', [
    ['國際勞工組織（ILO）', 'https://ilostat.ilo.org/', '有多少人想工作卻找不到工作'],
    ['國際電信聯盟（ITU）', 'https://www.itu.int/', '有多少人能上網'],
    ['國際透明組織', 'https://www.transparency.org/en/cpi', '各國政府清不清廉'],
    ['經濟合作暨發展組織（OECD）', 'https://www.oecd.org/', '各國拿出多少錢幫助別的國家']]],
];
// 公式和規則的出處
const RULES = [
  ['聯合國氣候專家小組（IPCC）', 'https://www.ipcc.ch/', '升溫的公式就是用他們的報告'],
  ['聯合國 17 項永續發展目標', 'https://sdgs.un.org/goals', '17 個按鈕的由來，每一項目標都有詳細說明'],
  ['聯合國永續發展目標報告', 'https://unstats.un.org/sdgs/report/2026/', '每年一本，看全世界離 2030 年的目標還有多遠'],
  ['聯合國氣候變化綱要公約', 'https://unfccc.int/', '《巴黎協定》和每年的氣候大會'],
  ['經濟部能源署', 'https://www.moeaea.gov.tw/', '台灣的用電和能源統計'],
  ['美國政府的省油資訊網', 'https://www.fueleconomy.gov/', '汽車跑多遠要用多少油和電'],
];
// 還想再看更多
const MORE = [
  ['自己動手玩', '#FFD34D', [
    ['En-ROADS', 'https://en-roads.climateinteractive.org/scenario.html', '拉動各種政策的拉桿，看看 2100 年會多熱。可以當成我們「調」的進階版'],
    ['Dollar Street', 'https://www.gapminder.org/dollar-street', '看看世界各地的家庭，用什麼爐子、睡什麼床'],
    ['Gapminder 世界觀測驗', 'https://upgrader.gapminder.org/', '測一測你對世界的印象有多準'],
    ['Electricity Maps', 'https://app.electricitymaps.com/map', '看各國現在用的電，乾淨還是不乾淨'],
    ['Climate Action Tracker', 'https://climateactiontracker.org/', '比一比各國的減碳承諾夠不夠'],
    ['Global Nature Watch', 'https://globalnaturewatch.org/', '從衛星看哪裡的森林正在消失（以前叫 Global Forest Watch）'],
    ['earth', 'https://earth.nullschool.net/', '會動的地球，看現在的風和洋流']]],
  ['拿來上課', '#FFABC8', [
    ['SDG 桌遊 Go Goals!', 'https://go-goals.org/', '聯合國的免費桌遊，印出來就能玩'],
    ['聯合國給學生的資源', 'https://www.un.org/sustainabledevelopment/student-resources/', '17 項目標的書、遊戲和影片'],
    ['Our World in Data 教學資源', 'https://ourworldindata.org/teaching', '老師可以直接用的圖表和投影片'],
    ['NASA 氣候變遷', 'https://science.nasa.gov/climate-change/', '用衛星照片和數據說明地球的變化'],
    ['SDG Index', 'https://dashboards.sdgindex.org/', '比較每個國家 17 項目標的分數']]],
  ['看台灣', '#8FD6AC', [
    ['國家永續發展委員會', 'https://ncsd.ndc.gov.tw/', '台灣自己的永續發展目標和進度'],
    ['環境部氣候變遷署', 'https://www.cca.gov.tw/', '台灣的減碳政策和溫室氣體統計'],
    ['氣候變遷推估平台（TCCIP）', 'https://tccip.ncdr.nat.gov.tw/', '台灣以後會多熱、雨會怎麼下'],
    ['中央氣象署', 'https://www.cwa.gov.tw/', '台灣的天氣、氣候和地震'],
    ['空氣品質監測網', 'https://airtw.moenv.gov.tw/', '你家附近現在的空氣好不好'],
    ['台灣電力公司', 'https://www.taipower.com.tw/', '今天台灣的電從哪裡來、夠不夠用'],
    ['政府資料開放平臺', 'https://data.gov.tw/', '台灣政府公開的各種資料，都可以免費下載'],
    ['環境資訊中心', 'https://e-info.org.tw/', '每天更新的環境新聞'],
    ['我們的島', 'https://ourisland.pts.org.tw/', '公視的環境節目，用鏡頭記錄台灣的土地']]],
];
// 做這個網站用的東西
const TOOLS = [
  ['jf open 粉圓', 'https://github.com/justfont/open-huninn-font', '網站用的圓圓字型，justfont 免費開放大家使用'],
  ['Natural Earth', 'https://www.naturalearthdata.com/', '地球上的地圖，再改畫成圓圓的樣子'],
  ['GitHub', 'https://github.com/DenisChenCJ/NCKU-MyEarth', '放程式和資料的地方，也負責每週自動更新'],
  ['Microsoft Azure', 'https://azure.microsoft.com/zh-tw/products/app-service/static', '放這個網站的主機'],
  ['Claude', 'https://www.anthropic.com/', '和我們一起畫圖、寫程式的 AI'],
];

const rows = (list) => list.map(([n, href, t]) => ({ n, href, t }));
const groups = (list) => list.map(([t, c, r]) => ({ t, c, rows: rows(r) }));
const teams = Object.entries(TOPICS).map(([k, [t, c]]) => ({ t, c, orgs: Object.entries(ORGS).filter((q) => q[1][5] === k).map(([id, [mark, n, kind, href, what, , used]]) => ({
  id, n, kind, href, what, used, c, icon: draw(mark, 74), people: PEOPLE.filter((p) => p.orgs.includes(id)).map((p) => ({ n: p.n, href: 'scholars.html#' + p.id })) })) }));
const view = { teams, data: groups(DATA), rules: rows(RULES), more: groups(MORE), tools: rows(TOOLS) };
const show = (date) => mount(() => view, { date });
load('data/check.json').then((d) => show(d.checked_at_taipei.slice(0, 10))).catch(() => show(''));
