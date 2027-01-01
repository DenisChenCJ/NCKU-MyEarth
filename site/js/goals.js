// 聯合國的 17 項目標：編號、名稱、圖示、顏色，以及每份資料的中文名稱。首頁、報告書和公式頁共用
export const TILES = {
  E: [[6, '淨水', 'M12 3C8 9 6 12 6 15a6 6 0 0 0 12 0c0-3-2-6-6-12Z'],
    [7, '能源', 'M13 2 5 14h6l-1 8 8-12h-6l1-8Z'],
    [12, '消費', 'M3 5h3l2.5 10h9L20 8H7M10 19.5h.01M17 19.5h.01'],
    [13, '氣候', 'M10 14V5a2 2 0 0 1 4 0v9a4 4 0 1 1-4 0ZM12 9v8'],
    [14, '海洋', 'M3 12c4-6 10-6 14 0-4 6-10 6-14 0ZM17 12l4-4v8l-4-4ZM7.5 11h.01'],
    [15, '陸地', 'M12 3 6 11h3l-4 6h14l-4-6h3L12 3ZM12 17v4']],
  S: [[1, '貧窮', 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18ZM12 7v10M15 9.2c-1-1.4-6-1.4-6 .9s6 1.4 6 3.8-5 2.4-6 .9'],
    [2, '飢餓', 'M3 12h18a9 9 0 0 1-18 0ZM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4'],
    [3, '健康', 'M12 20C5 15 3 11.5 3 8.5a4.5 4.5 0 0 1 9-1 4.5 4.5 0 0 1 9 1c0 3-2 6.5-9 11.5Z'],
    [4, '教育', 'M12 6c-3-2-6-2-9-1v13c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1ZM12 6v13'],
    [5, '性別', 'M12 14a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM12 14v7M9 18h6'],
    [10, '不平等', 'M12 4v16M8 20h8M5 7h14M5 7l-2.5 6h5L5 7ZM19 7l-2.5 6h5L19 7Z'],
    [11, '城市', 'M4 21V9h7v12M11 21V4h9v17M3 21h18M14 8h3M14 12h3M14 16h3M7 13h1M7 17h1']],
  G: [[8, '就業', 'M3 8h18v12H3ZM9 8V5h6v3M3 13h18'],
    [9, '創新', 'M9 17c0-3-3-4-3-8a6 6 0 0 1 12 0c0 4-3 5-3 8ZM10 21h4'],
    [16, '和平', 'M3 9l9-6 9 6ZM5 9v9M10 9v9M14 9v9M19 9v9M3 20h18'],
    [17, '夥伴', 'M9 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10ZM15 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10Z']],
};
export const TILE_INK = { E: '#1F7656', S: '#C2326F', G: '#2B589F' };
export const LOOKS = {
  1: ['#1F7656', 'M9 13.5V5M5.5 8.5L9 5L12.5 8.5', '比 2015 年好'],
  '-1': ['#C24A1C', 'M9 4.5V13M5.5 9.5L9 13L12.5 9.5', '比 2015 年差'],
  0: ['#5B6B7A', 'M5.5 7H12.5M5.5 11H12.5', '和 2015 年差不多'],
  null: ['#7C8D9B', 'M6.6 7a2.4 2.4 0 1 1 3.6 2.1c-.8.5-1.2.9-1.2 1.7M9 13.4h.01', '沒有資料可以比'],
};

// 資料的中文名稱
export const TITLE = {
  'temperature-anomaly': '全球平均溫度', 'annual-co2-emissions-per-country': '一年排出的二氧化碳', 'co-emissions-per-capita': '每人一年排出的二氧化碳', 'population-with-un-projections': '人口，到 2100 年的推估',
  'life-expectancy': '平均壽命', 'share-of-population-in-extreme-poverty': '赤貧人口的比例', 'prevalence-of-undernourishment': '長期吃不飽的人口比例', 'child-mortality': '每 1,000 個孩子有幾個活不到 5 歲',
  'cross-country-literacy-rates': '識字的大人比例', 'completion-rate-of-lower-secondary-education': '讀完國中的比例', 'share-of-women-in-parliament': '國會議員裡的女性比例', 'proportion-using-safely-managed-drinking-water': '喝得到安全飲水的人口比例',
  'share-of-the-population-with-access-to-electricity': '用得到電的人口比例', 'share-electricity-renewables': '電裡面再生能源的比例', 'unemployment-rate': '失業率', 'share-of-individuals-using-the-internet': '會上網的人口比例', 'gini-coefficient-wb': '貧富差距指數',
  'pm25-air-pollution': '空氣中的 PM2.5', 'material-footprint-per-capita': '每人一年用掉的原料', 'domestic-material-consumption-per-capita': '每人一年用掉的原料（國內）', 'fish-stocks-within-sustainable-levels': '沒有被抓過頭的魚群比例', 'marine-protected-areas': '設成保護區的海域比例',
  'red-list-index': '物種安全分數（紅色名錄指數）', 'homicide-rate-unodc': '每 10 萬人有幾人遭人殺害', 'ti-corruption-perception-index': '清廉分數', 'foreign-aid-given-net': '對外援助的金額',
  'per-capita-energy-use': '每人一年用掉的能源', 'wind-generation': '風力發電量', 'solar-energy-consumption': '太陽能發電量', 'nuclear-energy-generation': '核能發電量', 'installed-solar-pv-capacity': '太陽能板的總裝置量',
  'cumulative-installed-wind-energy-capacity-gigawatts': '風車的總裝置量', 'land-area-km': '土地面積',
};
