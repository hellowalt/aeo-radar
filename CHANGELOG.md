# Changelog

All notable changes to AEO Radar are documented here. Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versioning follows [SemVer](https://semver.org/).

---

## [Unreleased]

- GitHub Actions workflow for a serverless daily crawl.
- Additional engine crawlers (Gemini, Perplexity, Claude).
- Prisma migrations instead of `db push` for production deploys.

---

## [0.1.0] — 2026-04-18

Initial public release.

### Added
- **ChatGPT crawler** — Playwright + stealth plugin, headless by default, with Cloudflare / reCAPTCHA challenge detection and a persistent browser profile per platform.
- **Prompt generator** — takes seed keywords from `src/config/brand.ts` and produces 4 intent-specific prompts per keyword (recommendation / comparison / tutorial / procurement) via the Claude CLI.
- **Answer analyzer** — parses each AI response into structured JSON: brand mention, rank, sentiment, competitors, referenced domains, referenced URLs.
- **SQLite storage** — 5-table Prisma schema (keywords, prompts, runs, results, analysis). Zero-config on first run; migrations shipped as `prisma db push`.
- **Next.js 16 dashboard** — grayscale black & white theme with KPI cards (mention rate, avg. rank, positive sentiment, samples), trend lines, platform comparison, keyword matrix, domain chart, competitor table, raw query results with screenshots.
- **Brand configuration** — every brand-specific value (name, description, target market, keywords) lives in a single `src/config/brand.ts` file.
- **Scheduled crawl script** — `scripts/daily-crawl.sh` with a network probe (useful for machines waking from sleep before cron/launchd fires).
- **URL backfill script** — `scripts/backfill-urls.ts` re-extracts cited URLs from past runs after editing the analysis prompt.
- **MIT license.**

### Design decisions
- **ChatGPT-only by default.** The codebase supports additional engines via the `BaseCrawler` abstraction, but only ChatGPT ships in the default config to keep the OSS release focused. See the "Adding a platform" section of the README.
- **No paid API calls.** The crawler drives the ChatGPT web UI; analysis runs through the Claude CLI bundled with Claude subscriptions. Zero per-query cost.
- **SQLite over Postgres.** Zero-setup beats configurability for a single-user brand-monitoring tool. Swap the Prisma datasource if you disagree.
- **Grayscale-only dark theme.** Accent colors distract from the data. The dashboard is a near-black surface with white text and subtle gray borders — the data carries all the visual weight.
