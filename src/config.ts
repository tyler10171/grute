import dotenv from "dotenv";
dotenv.config();

export const CONFIG = {
  telegramToken: process.env.TELEGRAM_BOT_TOKEN || "",
  channelId: process.env.TELEGRAM_CHANNEL_ID || "",

  // Google News RSS 기본 URL
  googleNewsRss: "https://news.google.com/rss/search",

  // 카테고리별 최대 뉴스 수
  maxNewsPerCategory: 5,

  keywords: {
    // 주식시장 - 해외 (영어 검색)
    stockGlobal: [
      "S&P 500 stock market",
      "Nasdaq rally",
      "Dow Jones market",
      "US stock market today",
      "China stock market",
      "Japan Nikkei stock",
      "European stock market",
    ],
    // 주식시장 - 국내 (한국어 검색)
    stockDomestic: [
      "코스피 증시",
      "코스닥 시장",
      "삼성전자 주가",
      "외국인 매매 동향",
      "기관 투자 동향",
      "IPO 상장",
      "증시 전망",
    ],
    // 부동산시장 - 국내 (한국어 검색)
    realEstate: [
      "아파트 매매 가격",
      "부동산 시장 동향",
      "전세 가격",
      "분양 청약",
      "부동산 정책",
      "재건축 재개발",
      "주택 공급",
    ],
    // 시장 주요 지표 (한국어 + 영어 혼합)
    indicators: [
      "기준금리 한국은행",
      "Federal Reserve interest rate",
      "소비자물가 CPI",
      "국제유가 동향",
      "환율 원달러",
      "미국 고용지표",
      "국채 금리",
    ],
  },
};
