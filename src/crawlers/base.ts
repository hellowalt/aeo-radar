import { BrowserContext } from 'playwright';
import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as path from 'path';
import type { CrawlResult } from '../types.js';
import { ProfileLock } from './profile-lock.js';

// Apply stealth plugin once
chromium.use(StealthPlugin());

const PROFILES_DIR = path.resolve(import.meta.dirname, '..', '..', 'auth', 'profiles');

export interface CrawlerConfig {
  headless?: boolean;
  timeout?: number;
  screenshotDir?: string;
}

export abstract class BaseCrawler {
  protected context: BrowserContext | null = null;
  protected config: CrawlerConfig;
  private profileLock: ProfileLock | null = null;

  constructor(config: CrawlerConfig = {}) {
    this.config = {
      headless: true,
      timeout: 60000,
      screenshotDir: 'data/screenshots',
      ...config,
    };
  }

  /**
   * Optional Playwright channel — e.g. 'chrome' to use the system-installed
   * Google Chrome.app instead of the bundled Chrome for Testing.
   *
   * Why: some sites (notably Gemini) fingerprint Chrome for Testing as a bot
   * and silently reject queries. Pointing Playwright at the user's real Chrome
   * binary avoids that detection without needing a logged-in account.
   *
   * Subclasses override this getter when they need a specific channel.
   * Default = undefined, which uses the bundled chromium-* build.
   */
  protected get launchChannel(): string | undefined {
    return undefined;
  }

  async init(): Promise<void> {
    const profileDir = path.join(PROFILES_DIR, this.platformName);

    // Serialize access to the same persistent profile across Node processes
    // (e.g. AEO weekly crawl + GEO probe starting in the same second).
    const lock = new ProfileLock(profileDir);
    await lock.acquire();
    this.profileLock = lock;

    try {
      this.context = await chromium.launchPersistentContext(profileDir, {
        headless: this.config.headless,
        channel: this.launchChannel,
        args: ['--disable-blink-features=AutomationControlled'],
        viewport: { width: 1280, height: 800 },
      });
    } catch (err) {
      // Launch failed — release lock so another process can use the profile.
      await this.releaseProfileLock();
      throw err;
    }
  }

  async close(): Promise<void> {
    try {
      await this.context?.close();
    } finally {
      this.context = null;
      await this.releaseProfileLock();
    }
  }

  private async releaseProfileLock(): Promise<void> {
    const lock = this.profileLock;
    this.profileLock = null;
    if (lock) {
      await lock.release();
    }
  }

  /**
   * Wait for user to manually pass a challenge (Cloudflare, reCAPTCHA, etc.)
   */
  async waitForChallengeIfNeeded(page: import('playwright').Page): Promise<boolean> {
    const challengeSelectors = [
      '#challenge-running',
      '#challenge-form',
      '.cf-browser-verification',
      'iframe[src*="challenges.cloudflare.com"]',
      '#recaptcha',
      '.g-recaptcha',
      'iframe[src*="recaptcha"]',
    ];

    let hasChallenge = false;
    for (const sel of challengeSelectors) {
      if (await page.locator(sel).count() > 0) {
        hasChallenge = true;
        break;
      }
    }

    if (!hasChallenge) return false;

    console.log('    ⚠ Challenge detected! Please solve it in the browser window...');

    const startTime = Date.now();
    while (Date.now() - startTime < 120000) {
      await page.waitForTimeout(2000);

      let stillBlocked = false;
      for (const sel of challengeSelectors) {
        if (await page.locator(sel).count() > 0) {
          stillBlocked = true;
          break;
        }
      }

      if (!stillBlocked) {
        console.log('    ✓ Challenge resolved!');
        await page.waitForTimeout(1000);
        return true;
      }
    }

    throw new Error('Challenge not resolved within 120 seconds');
  }

  abstract crawl(prompt: string, runId: number, resultId: number): Promise<CrawlResult>;

  abstract get platformName(): string;
}
