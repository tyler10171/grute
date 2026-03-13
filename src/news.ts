import Parser from "rss-parser";
import { CONFIG } from "./config";

const parser = new Parser({
  headers: { "User-Agent": "Mozilla/5.0" },
  timeout: 10000,
});

export type Category = "stockGlobal" | "stockDomestic" | "realEstate" | "indicators";

export interface NewsItem {
  title: string;
  link: string;
  source: string;
  pubDate: string;
  category: Category;
}

function cleanHtml(text: string): string {
  return text
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\n/g, " ")
    .trim();
}

function extractSource(title: string): string {
  const match = title.match(/\s-\s(.+)$/);
  return match ? match[1].trim() : "";
}

// 영어 키워드인지 판단
function isEnglishKeyword(keyword: string): boolean {
  return /^[a-zA-Z0-9\s&]+$/.test(keyword);
}

async function fetchGoogleNews(
  keyword: string,
  category: Category
): Promise<NewsItem[]> {
  try {
    const query = encodeURIComponent(keyword);
    const isEn = isEnglishKeyword(keyword);
    const hl = isEn ? "en" : "ko";
    const gl = isEn ? "US" : "KR";
    const url = `${CONFIG.googleNewsRss}?q=${query}+when:1d&hl=${hl}&gl=${gl}&ceid=${gl}:${hl}`;

    const feed = await parser.parseURL(url);
    const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });

    return (feed.items || [])
      .filter((item) => {
        if (!item.pubDate) return true;
        const pubDate = new Date(item.pubDate).toLocaleDateString("en-CA", { timeZone: "Asia/Seoul" });
        return pubDate === today;
      })
      .slice(0, 3)
      .map((item) => ({
        title: cleanHtml(item.title || ""),
        link: item.link || "",
        source: item.creator || extractSource(item.title || ""),
        pubDate: item.pubDate || "",
        category,
      }));
  } catch (error) {
    console.error(`[News] ${keyword} 검색 실패:`, error);
    return [];
  }
}

function deduplicateNews(items: NewsItem[]): NewsItem[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    const key = item.title.replace(/[^가-힣a-zA-Z0-9]/g, "").substring(0, 30);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

async function fetchCategory(
  keywords: string[],
  category: Category
): Promise<NewsItem[]> {
  const promises = keywords.map((kw) => fetchGoogleNews(kw, category));
  const results = await Promise.allSettled(promises);
  const news = results
    .filter((r): r is PromiseFulfilledResult<NewsItem[]> => r.status === "fulfilled")
    .flatMap((r) => r.value);
  return deduplicateNews(news).slice(0, CONFIG.maxNewsPerCategory);
}

export interface AllNews {
  stockGlobal: NewsItem[];
  stockDomestic: NewsItem[];
  realEstate: NewsItem[];
  indicators: NewsItem[];
}

export async function fetchAllNews(): Promise<AllNews> {
  console.log("[News] 뉴스 수집 시작...");

  const [stockGlobal, stockDomestic, realEstate, indicators] = await Promise.all([
    fetchCategory(CONFIG.keywords.stockGlobal, "stockGlobal"),
    fetchCategory(CONFIG.keywords.stockDomestic, "stockDomestic"),
    fetchCategory(CONFIG.keywords.realEstate, "realEstate"),
    fetchCategory(CONFIG.keywords.indicators, "indicators"),
  ]);

  console.log(
    `[News] 수집 완료 - 해외증시: ${stockGlobal.length}건, 국내증시: ${stockDomestic.length}건, 부동산: ${realEstate.length}건, 지표: ${indicators.length}건`
  );

  return { stockGlobal, stockDomestic, realEstate, indicators };
}
