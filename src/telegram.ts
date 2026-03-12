import TelegramBot from "node-telegram-bot-api";
import { CONFIG } from "./config";
import { NewsItem, AllNews } from "./news";
import { getMediaBias, getBiasLegend } from "./bias";

let bot: TelegramBot;

export function initBot(): TelegramBot {
  bot = new TelegramBot(CONFIG.telegramToken, { polling: false });
  return bot;
}

function formatDateTime(): string {
  const now = new Date();
  const date = now.toLocaleDateString("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long",
    timeZone: "Asia/Seoul",
  });
  const time = now.toLocaleTimeString("ko-KR", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Seoul",
  });
  return `${date} ${time}`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function formatNewsItem(item: NewsItem, index: number): string {
  const bias = getMediaBias(item.source);
  const biasTag = bias.label ? ` ${bias.emoji}${bias.label}` : "";
  const source = item.source ? ` — ${escapeHtml(item.source)}${biasTag}` : "";
  return `${index + 1}. <a href="${item.link}">${escapeHtml(item.title)}</a>${source}`;
}

function buildSection(emoji: string, title: string, items: NewsItem[]): string {
  if (items.length === 0) return "";
  let section = `${emoji} <b>${title}</b>\n\n`;
  items.forEach((item, i) => {
    section += formatNewsItem(item, i) + "\n\n";
  });
  return section;
}

async function sendMessage(text: string): Promise<void> {
  await bot.sendMessage(CONFIG.channelId, text, {
    parse_mode: "HTML",
    disable_web_page_preview: true,
  });
}

export async function sendNewsDigest(news: AllNews): Promise<void> {
  const dateStr = formatDateTime();
  const header = `📊 <b>Grute 시장 뉴스 클리핑</b>\n📅 ${dateStr}\n`;
  const legend = getBiasLegend();
  const footer = `━━━━━━━━━━━━━━━━━━━━\n📌 언론 성향: ${legend}\n🤖 Grute Bot | 매시 자동 수집`;

  // 메시지 1: 주식시장
  const stockMsg =
    header +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    buildSection("🌍", "해외 증시", news.stockGlobal) +
    buildSection("🇰🇷", "국내 증시", news.stockDomestic) +
    footer;

  // 메시지 2: 부동산 + 시장 지표
  const marketMsg =
    header +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    buildSection("🏠", "국내 부동산", news.realEstate) +
    buildSection("📈", "시장 주요 지표", news.indicators) +
    footer;

  // 각 메시지가 4000자 이내면 통합, 아니면 분리 전송
  const combined = header +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    buildSection("🌍", "해외 증시", news.stockGlobal) +
    buildSection("🇰🇷", "국내 증시", news.stockDomestic) +
    buildSection("🏠", "국내 부동산", news.realEstate) +
    buildSection("📈", "시장 주요 지표", news.indicators) +
    footer;

  if (combined.length <= 4000) {
    await sendMessage(combined);
  } else {
    await sendMessage(stockMsg);
    await sendMessage(marketMsg);
  }

  console.log("[Telegram] Grute 뉴스 클리핑 전송 완료!");
}
