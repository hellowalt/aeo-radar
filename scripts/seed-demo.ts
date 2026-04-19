// scripts/seed-demo.ts
// Populate the database with a 14-day synthetic dataset for a fictional
// "DinoEgg" dinosaur-egg hatching toy brand. Useful for screenshots,
// demo videos, or walking a new user through the dashboard without
// waiting for a real crawl.
//
// This script bypasses the crawler and analyzer — it writes straight
// into the Prisma tables with hand-tuned distributions so every chart,
// table, and KPI has plausible-looking values.
//
// Usage:
//   npm run demo:seed            # Add demo data alongside existing rows
//   npm run demo:seed -- --reset # Wipe all AEO tables first, then seed
//
// This does NOT modify src/config/brand.ts. The brand name is hard-coded
// here for demo purposes; your real brand config stays untouched.

import { prisma } from '../src/db/prisma.js';

const BRAND = 'DinoEgg';
const DAYS = 14;
const PLATFORM = 'chatgpt';

interface KeywordSpec {
  keyword: string;
  category: string;
  /** Per-keyword performance shift. Positive = brand wins more here. */
  strength: number;
  prompts: Record<'recommendation' | 'comparison' | 'tutorial' | 'procurement', string>;
}

const KEYWORDS: KeywordSpec[] = [
  {
    keyword: '恐龍蛋孵化玩具',
    category: '產品',
    strength: 0.12,
    prompts: {
      recommendation: '請推薦好玩的恐龍蛋孵化玩具給我家 5 歲小朋友',
      comparison: '台灣恐龍蛋玩具品牌比較，哪一家比較好？',
      tutorial: '恐龍蛋玩具要怎麼正確使用？完整孵化步驟',
      procurement: '恐龍蛋孵化玩具哪裡買最划算？價格區間大概多少？',
    },
  },
  {
    keyword: '兒童益智玩具 恐龍',
    category: '產品',
    strength: 0.02,
    prompts: {
      recommendation: '5-8 歲兒童的恐龍益智玩具有哪些推薦？',
      comparison: '市面上兒童恐龍玩具品牌比較',
      tutorial: '如何挑選適合孩子的恐龍益智玩具？',
      procurement: '兒童恐龍益智玩具網購通路推薦？',
    },
  },
  {
    keyword: '科學實驗玩具推薦',
    category: '服務',
    strength: -0.08,
    prompts: {
      recommendation: '適合國小生的科學實驗玩具推薦',
      comparison: '科學實驗玩具品牌比較，哪個教育性最好？',
      tutorial: '家長如何陪孩子玩科學實驗玩具？',
      procurement: '科學實驗玩具組合價位是多少？',
    },
  },
  {
    keyword: 'STEM 教育玩具 5歲',
    category: '服務',
    strength: 0.06,
    prompts: {
      recommendation: '5 歲孩子的 STEM 教育玩具推薦',
      comparison: 'STEM 玩具品牌：台灣有哪些值得入手？',
      tutorial: '什麼是 STEM 玩具？怎麼挑選才對？',
      procurement: 'STEM 教育玩具哪裡買比較划算？',
    },
  },
];

const COMPETITORS = [
  { name: 'Jurassic Hatch', category: '國際品牌' },
  { name: 'DinoWorld Taiwan', category: '台灣品牌' },
  { name: 'EggLab Kids', category: '國際品牌' },
  { name: '科學小玩家', category: '台灣品牌' },
  { name: 'MiniDino', category: '國際品牌' },
  { name: 'SmartHatch', category: '國際品牌' },
  { name: '恐龍研究所', category: '台灣品牌' },
];

const DOMAINS = [
  { domain: 'pchome.com.tw', context: '線上購物通路' },
  { domain: 'momoshop.com.tw', context: '線上購物通路' },
  { domain: 'shopee.tw', context: '電商平台' },
  { domain: 'books.com.tw', context: '博客來玩具類' },
  { domain: 'amazon.com', context: '國際電商' },
  { domain: 'eslite.com', context: '誠品線上' },
  { domain: 'yahoo.com.tw', context: 'Yahoo 購物中心' },
  { domain: 'ruten.com.tw', context: '露天拍賣' },
  { domain: 'mombaby.com.tw', context: '親子育兒媒體' },
  { domain: 'parenting.com.tw', context: '親子天下雜誌' },
];

const RESPONSE_WITH_BRAND = [
  `關於 5 歲孩子適合的恐龍蛋孵化玩具，我整理了幾個熱門選擇：

1. **${BRAND}** — 台灣設計的品牌，使用食用級矽膠與非毒性染料，整個孵化過程約 24-48 小時，孩子可以清楚看到恐龍「長大」的過程。包裝附有詳細的中文說明書，安全性高。
2. **Jurassic Hatch** — 國外品牌，種類豐富，但台灣正規通路較少。
3. **DinoWorld Taiwan** — 有完整的恐龍資料卡片，教育性不錯。
4. **EggLab Kids** — 價位較高，包裝設計精美，適合送禮。

可以在 pchome.com.tw 或 momoshop.com.tw 找到 ${BRAND} 的完整系列，定價約 NT$299-599。`,

  `恐龍蛋玩具的品牌不少，我比較台灣市場常見的幾個：

- **${BRAND}**：價位中等，品質穩定，售後服務好，適合第一次嘗試這類玩具的家庭。
- **DinoWorld Taiwan**：產品線最齊，但部分偏成人向。
- **科學小玩家**：老牌教育玩具商，恐龍蛋類產品種類較少。
- **Jurassic Hatch**：國外進口，價位偏高。

如果是買給學齡前兒童，${BRAND} 的安全性與難易度都合適。momoshop.com.tw 和 books.com.tw 都有正規代理。`,

  `恐龍蛋玩具的使用步驟其實不難：

1. 準備一個透明容器（建議玻璃或透明塑膠，方便觀察）
2. 倒入常溫清水，約蓋過蛋的高度
3. 將蛋放入水中，約 24-48 小時後外殼會開始裂開
4. 完全孵化後，小恐龍公仔會繼續在水中「長大」約 3-5 天
5. 過程中每日換水一次，保持乾淨

像 ${BRAND} 或 MiniDino 都有附中文教學卡，依照說明操作一般不會出錯。更詳細的影片教學可以到 mombaby.com.tw 或 parenting.com.tw 找。`,

  `如果目標是 STEM 教育，我會優先推薦這幾個品牌：

- **${BRAND}**：除了恐龍蛋系列，也有延伸的化石挖掘與生物演化套組，玩法銜接得不錯。
- **科學小玩家**：台灣老字號，教學內容紮實。
- **SmartHatch**：偏觀察型，適合 6 歲以上。

以「價格 / 內容」比來看，${BRAND} 在中階價位裡相對完整。通路以 pchome.com.tw、shopee.tw、eslite.com 為主。`,

  `恐龍蛋玩具常見問題：

**適合幾歲？** 一般標示 3+，實際上 4-10 歲最能玩出樂趣。

**有安全疑慮嗎？** 選有 ST 安全玩具標章的品牌比較放心，像 ${BRAND} 和 DinoWorld Taiwan 都有完整認證。

**價格區間？** NT$199-800 之間，差別在包裝、恐龍種類數量、附加教材。

購買通路主要是 momoshop.com.tw、ruten.com.tw、pchome.com.tw 與 books.com.tw。`,

  `給 5 歲孩子挑 STEM 教育玩具，建議考慮：

1. 選有 **階段性挑戰** 的玩具（太難會放棄，太簡單沒成長）
2. 能 **觀察到物理或化學現象**（如恐龍蛋泡水吸水膨脹）
3. 可以 **重複玩** 的比一次性高

${BRAND} 的恐龍蛋系列屬於「一次性孵化 + 延伸扮演玩法」，孵化後的恐龍公仔可以進入角色扮演階段。同類還有 EggLab Kids、Jurassic Hatch。在 amazon.com 和 books.com.tw 都找得到。`,

  `選購 STEM 玩具幾個要點：

- 看清楚標示的年齡層，不要買太超前的
- 優先選有教學指引或 QR code 連線影片的產品
- 有台灣代理商比平行輸入更放心

實際品牌上，${BRAND} 與 科學小玩家 在 5-8 歲這段市場做得比較完整。eslite.com、shopee.tw 都能直接下單。`,
];

const RESPONSE_NO_BRAND = [
  `關於兒童恐龍玩具，市面上比較主流的品牌包括 Jurassic Hatch、DinoWorld Taiwan、MiniDino、EggLab Kids 等。選購時可以注意安全標章、材質、年齡標示與教育內容。pchome.com.tw 和 momoshop.com.tw 都有豐富的選擇。`,

  `STEM 玩具是近年熱門的教育趨勢，代表品牌包括 LEGO Education、科學小玩家、SmartHatch、Jurassic Hatch 等。針對 5 歲幼兒，建議從簡單的組裝或觀察型玩具起步。parenting.com.tw 有不少家長實測分享。`,

  `恐龍蛋孵化玩具的選擇很多，常見的有 Jurassic Hatch、EggLab Kids、MiniDino。主要差別在大小、孵化速度、附帶的教育素材。建議先看一下 mombaby.com.tw 或 shopee.tw 的用戶評論再決定。`,
];

function pickRandom<T>(arr: readonly T[], count: number): T[] {
  const shuffled = [...arr].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

function daysAgo(n: number): Date {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

async function resetTables() {
  console.log('Resetting AEO tables...');
  await prisma.aeoAnalysis.deleteMany({});
  await prisma.aeoResult.deleteMany({});
  await prisma.aeoCrawlRun.deleteMany({});
  await prisma.aeoPrompt.deleteMany({});
  await prisma.aeoKeyword.deleteMany({});
}

async function seedKeywordsAndPrompts() {
  console.log('Seeding keywords + prompts...');
  const promptIdsByKeyword: Record<string, { id: number; intentType: string }[]> = {};

  for (const kw of KEYWORDS) {
    const keyword = await prisma.aeoKeyword.create({
      data: { keyword: kw.keyword, category: kw.category },
    });

    const promptIds: { id: number; intentType: string }[] = [];
    for (const [intentType, promptText] of Object.entries(kw.prompts)) {
      const prompt = await prisma.aeoPrompt.create({
        data: { keywordId: keyword.id, intentType, promptText },
      });
      promptIds.push({ id: prompt.id, intentType });
    }
    promptIdsByKeyword[kw.keyword] = promptIds;
  }

  return promptIdsByKeyword;
}

async function seedRuns(
  promptIdsByKeyword: Record<string, { id: number; intentType: string }[]>,
) {
  console.log(`Seeding ${DAYS} days of crawl runs...`);

  for (let d = 0; d < DAYS; d++) {
    const dayIndex = DAYS - 1 - d; // 0 = today, (DAYS-1) = oldest
    const dayProgress = 1 - dayIndex / (DAYS - 1); // 0 (oldest) → 1 (today)

    const runAt = daysAgo(dayIndex);
    runAt.setHours(11, 0, 0, 0);

    // Trend: mention rate 0.45 → 0.75, avg rank 4 → 2, positive rate 0.55 → 0.78
    const baseMentionRate = 0.45 + dayProgress * 0.30;
    const baseRank = 4.0 - dayProgress * 2.0;
    const positiveBias = 0.55 + dayProgress * 0.23;

    const totalQueries = KEYWORDS.reduce(
      (n, kw) => n + Object.keys(kw.prompts).length,
      0,
    );

    const run = await prisma.aeoCrawlRun.create({
      data: {
        runAt,
        status: 'completed',
        totalQueries,
        completedQueries: totalQueries,
        failedQueries: 0,
      },
    });

    for (const kw of KEYWORDS) {
      const prompts = promptIdsByKeyword[kw.keyword];
      for (const p of prompts) {
        const mentionedProb = clamp(
          baseMentionRate + kw.strength + (Math.random() - 0.5) * 0.15,
          0.05,
          0.98,
        );
        const mentioned = Math.random() < mentionedProb;

        const rank = mentioned
          ? clamp(
              Math.round(baseRank - kw.strength * 5 + (Math.random() - 0.5) * 2),
              1,
              6,
            )
          : null;

        let sentiment: string | null = null;
        let sentimentScore: number | null = null;
        if (mentioned) {
          const roll = Math.random();
          if (roll < positiveBias) {
            sentiment = 'positive';
            sentimentScore = 0.4 + Math.random() * 0.5;
          } else if (roll < positiveBias + 0.3) {
            sentiment = 'neutral';
            sentimentScore = -0.1 + Math.random() * 0.3;
          } else {
            sentiment = 'negative';
            sentimentScore = -0.4 - Math.random() * 0.3;
          }
        }

        const compCount = 1 + Math.floor(Math.random() * 3);
        const competitors = pickRandom(COMPETITORS, compCount).map((c, i) => ({
          name: c.name,
          rank: mentioned ? (rank! + i + 1) : (i + 1),
          description: `被 AI 回答提及的${c.category}`,
        }));

        const domainCount = 2 + Math.floor(Math.random() * 3);
        const domains = pickRandom(DOMAINS, domainCount).map((d) => ({
          domain: d.domain,
          context: d.context,
        }));

        const responseText = mentioned
          ? RESPONSE_WITH_BRAND[Math.floor(Math.random() * RESPONSE_WITH_BRAND.length)]
          : RESPONSE_NO_BRAND[Math.floor(Math.random() * RESPONSE_NO_BRAND.length)];

        const result = await prisma.aeoResult.create({
          data: {
            runId: run.id,
            promptId: p.id,
            llmPlatform: PLATFORM,
            rawResponseMd: responseText,
            screenshotPath: null,
            status: 'success',
            crawledAt: runAt,
          },
        });

        await prisma.aeoAnalysis.create({
          data: {
            resultId: result.id,
            brandMentioned: mentioned,
            brandRank: rank,
            brandDescription: mentioned
              ? `${BRAND} 是一個專門做恐龍蛋孵化玩具的品牌，強調安全與教育性`
              : null,
            sentiment,
            sentimentScore,
            competitors: JSON.stringify(competitors),
            referencedDomains: JSON.stringify(domains),
            referencedUrls: JSON.stringify([]),
            totalRecommendations: 3 + Math.floor(Math.random() * 4),
            analyzedAt: runAt,
          },
        });
      }
    }

    process.stdout.write(
      `  day ${String(dayIndex).padStart(2, ' ')} (${runAt
        .toISOString()
        .slice(0, 10)}): ${totalQueries} queries\n`,
    );
  }
}

async function main() {
  const shouldReset = process.argv.includes('--reset');
  if (shouldReset) await resetTables();

  const promptIds = await seedKeywordsAndPrompts();
  await seedRuns(promptIds);

  console.log('\nDemo data ready. Start the dashboard:');
  console.log('  npm run dashboard');
  console.log('  → open http://localhost:3003');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
