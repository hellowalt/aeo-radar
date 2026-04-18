import { BaseCrawler } from './base.js';
import type { CrawlResult } from '../types.js';
import * as fs from 'fs/promises';
import * as path from 'path';

export class ChatGPTCrawler extends BaseCrawler {
  get platformName() { return 'chatgpt' as const; }

  async crawl(prompt: string, runId: number, resultId: number): Promise<CrawlResult> {
    if (!this.context) throw new Error('Browser not initialized. Call init() first.');

    const page = await this.context.newPage();
    try {
      await page.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await this.waitForChallengeIfNeeded(page);

      const textarea = page.locator('#prompt-textarea').first();
      await textarea.waitFor({ state: 'visible', timeout: this.config.timeout });
      await textarea.fill(prompt);
      await page.keyboard.press('Enter');

      // Wait for streaming to start then finish
      await page.waitForSelector('[data-testid="stop-button"]', { timeout: this.config.timeout });
      await page.waitForSelector('[data-testid="stop-button"]', { state: 'hidden', timeout: this.config.timeout });

      const messages = page.locator('[data-message-author-role="assistant"]');
      const count = await messages.count();
      const rawText = await messages.nth(count - 1).innerText();

      const screenshotDir = path.join(this.config.screenshotDir!, `${runId}`);
      await fs.mkdir(screenshotDir, { recursive: true });
      const screenshotPath = path.join(screenshotDir, `${resultId}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      return {
        promptId: 0,
        llmPlatform: 'chatgpt' as const,
        rawResponseMd: rawText,
        screenshotPath: `screenshots/${runId}/${resultId}.png`,
        status: 'success',
      };
    } catch (error) {
      return {
        promptId: 0,
        llmPlatform: 'chatgpt' as const,
        rawResponseMd: null,
        screenshotPath: null,
        status: 'failed',
        errorMessage: (error as Error).message,
      };
    } finally {
      await page.close();
    }
  }
}
