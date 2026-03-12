import { fetchAllNews } from "./news";
import { initBot, sendNewsDigest } from "./telegram";
import { CONFIG } from "./config";
import { filterNewOnly, markAsSent } from "./history";

async function runOnce(): Promise<void> {
  console.log("=".repeat(50));
  console.log(`[${new Date().toLocaleString("ko-KR")}] Grute 뉴스 클리핑 시작`);

  try {
    const news = await fetchAllNews();

    // 오늘 이미 보낸 뉴스 제외
    news.stockGlobal = filterNewOnly(news.stockGlobal);
    news.stockDomestic = filterNewOnly(news.stockDomestic);
    news.realEstate = filterNewOnly(news.realEstate);
    news.indicators = filterNewOnly(news.indicators);

    const total =
      news.stockGlobal.length +
      news.stockDomestic.length +
      news.realEstate.length +
      news.indicators.length;

    if (total === 0) {
      console.log("[Info] 새로운 뉴스가 없습니다 (이미 발송된 뉴스만 수집됨).");
      return;
    }

    console.log(`[News] 신규 뉴스: ${total}건`);
    await sendNewsDigest(news);

    // 보낸 뉴스 기록
    const allTitles = [
      ...news.stockGlobal,
      ...news.stockDomestic,
      ...news.realEstate,
      ...news.indicators,
    ].map((n) => n.title);
    markAsSent(allTitles);

    console.log("[완료] 클리핑 전송 성공!");
  } catch (error) {
    console.error("[에러] 클리핑 전송 실패:", error);
  }
}

function msUntilNextHour(): number {
  const now = new Date();
  const next = new Date(now);
  next.setHours(next.getHours() + 1, 0, 0, 0);
  return next.getTime() - now.getTime();
}

function getKSTHour(): number {
  return Number(
    new Date().toLocaleString("en-US", {
      hour: "numeric",
      hour12: false,
      timeZone: "Asia/Seoul",
    })
  );
}

async function scheduleLoop(): Promise<void> {
  const hour = getKSTHour();

  if (hour >= 7 && hour <= 22) {
    await runOnce();
  } else {
    console.log(
      `[${new Date().toLocaleString("ko-KR")}] 야간 시간 (07~22시 외) - 스킵`
    );
  }

  const wait = msUntilNextHour();
  const minutes = Math.round(wait / 60000);
  console.log(`[다음 실행] ${minutes}분 후\n`);

  setTimeout(scheduleLoop, wait);
}

// 실행 모드 분기
const args = process.argv.slice(2);

if (args.includes("--now")) {
  console.log("🚀 즉시 실행 모드");
  initBot();
  runOnce().then(() => process.exit(0));
} else {
  console.log("📊 Grute 스케줄 모드로 시작합니다.");
  console.log(`   봇 토큰: ${CONFIG.telegramToken.substring(0, 10)}...`);
  console.log(`   채널: ${CONFIG.channelId}`);
  console.log("   발송 시간: 매 시간 정각 (07:00 ~ 22:00 KST)");
  console.log("=".repeat(50));

  initBot();
  scheduleLoop();
}
