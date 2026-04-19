# AEO Radar

[English](README.md) · [繁體中文](README.zh-TW.md)

[![CI](https://github.com/hellowalt/aeo-radar/actions/workflows/ci.yml/badge.svg)](https://github.com/hellowalt/aeo-radar/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-black.svg)](LICENSE)
[![Node.js](https://img.shields.io/badge/node-%E2%89%A520-black.svg)](https://nodejs.org)
[![TypeScript](https://img.shields.io/badge/typescript-5-black.svg)](https://www.typescriptlang.org/)
[![Next.js](https://img.shields.io/badge/next.js-16-black.svg)](https://nextjs.org/)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-black.svg)](CONTRIBUTING.md)

> 開源的 **AI 引擎最佳化（AEO）監測系統**。追蹤你的品牌在 AI 回答中出現的頻率、排名位置，以及是被哪些競品蓋過。

**為什麼需要這個工具**：搜尋正從「十條藍色連結」轉向「一個 AI 生成答案」。如果你的品牌沒被 AI 引用，就等於隱形——不管你 SEO 做得多好。AEO Radar 每天對你指定的關鍵字去查詢 AI 引擎，把原始回答轉成可以直接行動的儀表板。

預設目標：**ChatGPT**。架構設計成只要繼承一個 base crawler 就能加上其他引擎（Gemini、Perplexity、Claude）——看 [新增平台](#新增平台)。

![Dashboard](docs/screenshot.png)

<details>
<summary>更多畫面 — 查詢明細 · 關鍵字管理</summary>

### 查詢明細 — 每個 AI 回答，含品牌提及 / 排名 / 情緒

![Query Results](docs/screenshot-query.png)

### 關鍵字與提示詞管理

![Keywords and prompts](docs/screenshot-keywords.png)

</details>

---

## ⚠️ 免責聲明 — 使用前務必閱讀

AEO Radar 會自動操作第三方 AI 服務（預設 ChatGPT）。使用前請確認：

- **第三方服務條款**：自動化操作 ChatGPT、Gemini、Perplexity、Claude 的網頁介面可能違反對方的 ToS。你有責任自行檢視並遵守你所爬取服務的使用條款。
- **帳號風險**：被爬取的帳號有被停權或封鎖的風險。**請用專用帳號，不要用你的主力帳號。**
- **非官方授權**：本專案獨立開發，與 OpenAI、Google、Anthropic、Perplexity 及其他 AI 服務商**無任何關聯、合作或授權**。所有產品名稱為其所屬公司的商標。
- **請遵守速率限制**：使用預設的每日排程或更低頻率。短時間大量查詢會觸發反濫用系統、影響其他使用者。
- **你爬到的資料**：AI 回答可能包含第三方內容。你負責自己處理、儲存、重新發佈或公開這些內容的法律責任。
- **不保證任何事**：本專案依 [MIT License](LICENSE) 以 "as is" 方式提供。使用後果自負。

如果上述任何一條對你來說不能接受（企業、受監管產業、法務風險保守），**請改用有 API 授權的 AEO 工具**。

---

## 功能特色

- **每日 headless 爬蟲** — Playwright + stealth 插件，不需 API key，沒有每次查詢成本。
- **LLM 驅動的分析** — 每個回答都會被結構化抽取品牌提及、排名、情緒、競品、引用域名/URL。
- **極簡深色儀表板** — Next.js + Ant Design + Recharts，純灰階無彩色。KPI 卡片、趨勢線、競品表格、帶截圖的原始查詢結果。
- **單一設定檔** — 品牌、關鍵字、目標市場通通在一個檔案，整條 pipeline 自動跟著走。
- **預設 SQLite** — 零設定儲存。要換 Postgres 只要改 Prisma datasource 一行。

---

## 架構

```
┌────────────────┐     ┌────────────────┐     ┌────────────────┐     ┌──────────────────┐
│ brand.ts       │ ──▶ │  Claude CLI    │ ──▶ │ Playwright     │ ──▶ │ Claude CLI       │
│ （你的設定）   │     │  產生每關鍵字  │     │ 爬取 AI        │     │ 分析回答         │
│                │     │  4 個 prompt   │     │ 引擎           │     │ → 結構化 JSON    │
└────────────────┘     └────────────────┘     └────────────────┘     └──────────────────┘
                                                                                │
                                                                                ▼
                                                                     ┌──────────────────┐
                                                                     │ SQLite           │
                                                                     │ (5 張表)         │
                                                                     └──────────────────┘
                                                                                │
                                                                                ▼
                                                                     ┌──────────────────┐
                                                                     │ Next.js          │
                                                                     │ Dashboard        │
                                                                     └──────────────────┘
```

**每關鍵字 4 個意圖提示詞**：每個關鍵字（例如「專案管理軟體」）會展開成 recommendation / comparison / tutorial / procurement 四個變體，讓你看到整個漏斗的能見度，不只是「推薦清單」類型的查詢。

**每個回答抽取的欄位**：`brand_mentioned`、`brand_rank`、`brand_description`、`sentiment`、`sentiment_score`、`competitors[]`、`referenced_domains[]`、`referenced_urls[]`、`total_recommendations`。

---

## 前置需求

- **Node.js 20+** 與 **npm**
- **Playwright** 首次執行時會自動下載 Chromium
- **Claude CLI**（需在 `$PATH` 中）— 用來產生提示詞與分析回答。到 [claude.com/claude-code](https://www.claude.com/claude-code) 安裝。

---

## 快速上手

```bash
# 1. Clone & 安裝
git clone https://github.com/hellowalt/aeo-radar.git
cd aeo-radar
npm install
cd web && npm install && cd ..
npx playwright install chromium

# 2. 設定你的品牌
#    編輯 src/config/brand.ts — 設定 name、description、target market、keywords
$EDITOR src/config/brand.ts

# 3. 建立 SQLite 資料庫
npm run db:push

# 4. 從關鍵字產生提示詞（會呼叫 Claude CLI）
npm run seed

# 5. 跑第一次爬蟲（headless，ChatGPT 每個 prompt 約 60 秒）
npm run crawl

# 6. 啟動儀表板
npm run dashboard
# 開啟 http://localhost:3003
```

### 想先看 dashboard 長什麼樣再決定要不要跑爬蟲？

```bash
npm run db:push
npm run demo:reset     # 清空並塞入 14 天的模擬假資料
npm run dashboard
```

Demo seeder（`scripts/seed-demo.ts`）生成一個虛構的「DinoEgg 恐龍蛋孵化玩具」品牌，帶合理的趨勢變化——截圖、錄影、示範給隊友看都很方便。它不會動 `brand.ts`，也不會呼叫任何 AI 服務。

---

## 設定你的品牌

所有品牌相關內容都在**一個檔案**：`src/config/brand.ts`。

```ts
export const brand: BrandConfig = {
  name: 'Acme',
  description: '一個給小型遠端團隊用的專案管理 SaaS',
  targetMarket: '台灣繁體中文使用者',
  keywords: [
    { keyword: '專案管理軟體', category: '產品' },
    { keyword: '遠端團隊協作工具', category: '產品' },
    { keyword: '分散式團隊任務追蹤', category: '服務' },
    { keyword: '新創敏捷規劃工具', category: '服務' },
  ],
};
```

- `name` — 分析器會在 AI 回答裡找這個字串。
- `description` — 送進提示詞產生階段，讓 LLM 理解你的產品。
- `targetMarket` — 決定提示詞的語言與風格（LLM 會按市場提示走）。
- `keywords` — 4–10 個種子關鍵字是甜蜜點。太多會導致每次爬蟲跑好幾小時。

編輯完後重跑 `npm run seed` 重新產生提示詞。已經存在的關鍵字會被保留，只會補上缺的。

---

## CLI 指令

```bash
npm run crawl                  # 跑 ChatGPT 爬蟲
npm run crawl -- --visible     # 顯示瀏覽器視窗（debug）
npm run analyze <runId>        # 重新分析過去的 run（改完 analysis-template.md 之後）
npm run seed                   # 依 brand.ts 產生提示詞
npm run db:push                # 同步 Prisma schema → SQLite
npm run dashboard              # 啟動 Next.js 儀表板（3003 port）
```

---

## 排程每日爬蟲

**macOS (launchd)** — `scripts/daily-crawl.sh` 是現成範例。在 `~/Library/LaunchAgents/` 放一個 plist：

```xml
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN"
  "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
  <key>Label</key><string>com.aeo-radar.daily</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>/絕對路徑/aeo-radar/scripts/daily-crawl.sh</string>
  </array>
  <key>StartCalendarInterval</key>
  <dict><key>Hour</key><integer>11</integer><key>Minute</key><integer>0</integer></dict>
  <key>StandardOutPath</key><string>/Users/你的帳號/Library/Logs/aeo-radar/aeo-crawl.log</string>
  <key>StandardErrorPath</key><string>/Users/你的帳號/Library/Logs/aeo-radar/aeo-crawl-error.log</string>
</dict></plist>
```

> ⚠️ macOS TCC 會擋 `launchd` 開 `~/Desktop/` 底下的檔案。log 路徑請放 `~/Desktop/` 之外（例如 `~/Library/Logs/aeo-radar/`）。

**Linux (cron)**：

```
0 11 * * * /絕對路徑/aeo-radar/scripts/daily-crawl.sh >> /var/log/aeo-radar.log 2>&1
```

---

## 新增平台

預設只有 ChatGPT。加新的 AI 引擎大約 60 行程式：

1. 建立 `src/crawlers/<名字>.ts` 繼承 `BaseCrawler`。
2. 實作 `async crawl(prompt, runId, resultId)`。參考 `chatgpt.ts`。
3. 把名字加到 `src/types.ts` 的 `LLM_PLATFORMS`。
4. 在 `src/pipeline/runner.ts` 的 `createCrawler` switch 加一個 case。

實戰經驗：
- 有些引擎（例如 Gemini）會把 Chrome-for-Testing 辨識為 bot 而 silent drop submission。要繞過的話在子類別裡 override `launchChannel` 為 `'chrome'`，走使用者本機的真實 Chrome。
- Cloudflare / reCAPTCHA 等挑戰會自動偵測，並在非 headless 模式下給使用者 120 秒手動解決——看 `BaseCrawler.waitForChallengeIfNeeded`。

---

## 專案結構

```
aeo-radar/
├── src/
│   ├── cli.ts                 # 入口：run / analyze / seed
│   ├── types.ts               # 平台 enum + 共用型別
│   ├── config/brand.ts        # ← 你的品牌 / 關鍵字 / 市場
│   ├── crawlers/
│   │   ├── base.ts            # stealth、挑戰偵測、持久化 profile
│   │   └── chatgpt.ts
│   ├── pipeline/
│   │   ├── runner.ts          # 編排 prompts × platforms
│   │   └── analyzer.ts        # Claude CLI → 結構化分析
│   ├── prompts/generator.ts   # 從 brand.ts seed 提示詞
│   └── db/prisma.ts           # Prisma singleton
├── prompts/
│   ├── generator-template.md  # 提示詞產生用的 Claude template
│   └── analysis-template.md   # 回答分析用的 Claude template
├── prisma/schema.prisma       # 5 張 model — keywords / prompts / runs / results / analysis
├── scripts/
│   ├── daily-crawl.sh         # 網路偵測 + 爬蟲 loop
│   └── backfill-urls.ts       # 從過去回答重新抽取 URL
├── web/                       # Next.js 16 儀表板（3003 port）
│   └── src/
│       ├── app/               # Pages + 13 個 API route
│       ├── components/        # KPI、表格、圖表、設定
│       └── lib/theme.ts       # 灰階 design tokens
└── data/
    └── aeo.db                 # SQLite（gitignored）
```

---

## 資料庫 Schema（5 張表）

| Model | 用途 |
|---|---|
| `AeoKeyword` | 從 `brand.ts` 來的種子關鍵字 |
| `AeoPrompt` | 每關鍵字 4 個意圖的提示詞 |
| `AeoCrawlRun` | 每次 `npm run crawl` 一列 |
| `AeoResult` | 每 prompt × platform 的原始回答 + 截圖 |
| `AeoAnalysis` | LLM 抽取的品牌排名、情緒、競品、引用 URL |

詳細欄位見 `prisma/schema.prisma`。

---

## FAQ

**要付 API 錢嗎？** 不用——爬蟲走 ChatGPT 的網頁介面（免費版一天幾十個 prompt 就夠）。分析走 Claude CLI，用你現有的 Claude 訂閱。零查詢成本。

**ChatGPT 帳號會被 ban 嗎？** 爬蟲用持久 browser profile + stealth 插件，每天只發幾個查詢。實測用了幾千次沒被 ban，但不保證——要保守的話用專用帳號。

**要追幾個關鍵字？** 4–10 個最理想。每個關鍵字會變 4 個 prompt，所以 10 個關鍵字 = 40 個 prompt ≈ ChatGPT 每天跑 40 分鐘。

**能監測多個品牌嗎？** 預設不行——`brand.ts` 是單一設定。要多租戶就 fork repo 或改成用環境變數在執行時切換。

**為什麼預設只有 ChatGPT？** 讓開源版聚焦。ChatGPT 是 AI 回答引擎霸主；其他引擎都有反機器人問題。架構讓你加 Gemini / Perplexity / Claude 很簡單——看 [新增平台](#新增平台)。

---

## 同類工具比較

市面上幾個付費的 AEO / GEO 追蹤平台，供你對比參考：

| 工具 | 走法 | 代價 |
|---|---|---|
| **AEO Radar**（本專案）| 自架、Playwright 驅動網頁 UI | 自己管；沒有 SaaS 月費；ToS 灰色地帶 |
| [Otterly AI](https://otterly.ai) | 付費 SaaS，走 provider 的官方 API | API 結果和真實 UI 有落差（[他們自己的 blog](https://otterly.ai/blog/ui-api-chatgpt-perplexity/) 有寫） |
| [Peec AI](https://peec.ai) | 付費 SaaS，「UI scraping 即服務」 | 不透露怎麼繞 Cloudflare，黑盒子 |
| [Profound](https://www.tryprofound.com) | 付費 SaaS，真實使用者 panel 資料 | 只在規模化時可行；需要 panel 合作夥伴 |
| [ZipTie](https://ziptie.dev) | 付費 SaaS，以行銷團隊為目標 | 閉源；不能匯出原始資料 |

如果你想要 managed 服務、不想碰基礎設施，就付費用他們。如果你想要原始資料在自己機器上、能接受 [ToS 灰色地帶](#%EF%B8%8F-%E5%85%8D%E8%B2%AC%E8%81%B2%E6%98%8E--%E4%BD%BF%E7%94%A8%E5%89%8D%E5%8B%99%E5%BF%85%E9%96%B1%E8%AE%80)，就用這個。

---

## Roadmap

未來想加的功能。歡迎到 [GitHub Discussions](https://github.com/hellowalt/aeo-radar/discussions) 提議或投票。

- [ ] **Gemini crawler 併入 main** — `BaseCrawler` 已支援，等 selector 穩定
- [ ] **GitHub Actions 排程爬蟲** — 雲端跑，不用本機
- [ ] **Postgres adapter** — 一行 Prisma 替換，含完整文件
- [ ] **多品牌監測** — 執行時切換 brand config，一個 DB 管 N 個品牌
- [ ] **Slack / Discord 告警** — 提及率下降、新競品出現時通知
- [ ] **週報 markdown 匯出** — 直接餵進團隊的 Wiki / Notion / LLM context

---

## 背景技術筆記

[`docs/decisions/`](docs/decisions/) 裡有三份短篇技術筆記，記錄踩過的死胡同，讓你不用重踩：

- [`0001-platform-scope.md`](docs/decisions/0001-platform-scope.md) — Perplexity、Claude、Google AI Overview、Gemini 各自踩到什麼。
- [`0002-scheduling-on-macos.md`](docs/decisions/0002-scheduling-on-macos.md) — macOS TCC 讓 `launchd` 靜默失敗的陷阱。
- [`0003-citation-url-extraction.md`](docs/decisions/0003-citation-url-extraction.md) — 為什麼匿名 ChatGPT 的 `referenced_urls` 幾乎都是空的。

---

## 貢獻

歡迎 PR。幾條護欄：

- **`main` 不收品牌專屬內容**。你的 `brand.ts` 留在你的 fork 裡就好。
- **保持灰階主題**。如果真的需要 accent color，先開 issue 討論。
- **每個新平台**在 PR 描述裡要附 selector 穩定性筆記——AI 引擎 DOM 變化很頻繁。

完整貢獻指南看 [CONTRIBUTING.md](CONTRIBUTING.md)，開發手冊看 [CLAUDE.md](CLAUDE.md)。資安問題看 [SECURITY.md](SECURITY.md)。

## 社群

- **問題 / 想法** — [GitHub Discussions](../../discussions)（記得在 repo settings 打開）
- **Bug 回報** — [開 issue](../../issues/new/choose)

---

## License

[MIT](LICENSE) — 隨意用，註明一下就好。
