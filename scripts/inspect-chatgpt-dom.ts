// scripts/inspect-chatgpt-dom.ts
// Run one ChatGPT query and dump the HTML of the assistant message, plus
// extract all <a> tags with their href. Used to verify whether citations
// are clickable links (with real href) or plain text.
//
// Usage: npx tsx scripts/inspect-chatgpt-dom.ts

import { ChatGPTCrawler } from '../src/crawlers/chatgpt.js';
import { chromium } from 'playwright-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import * as path from 'path';

chromium.use(StealthPlugin());

const PROMPT = 'Recommend the best project management software for a remote team of 10 people.';

async function main() {
  const profileDir = path.resolve('auth/profiles/chatgpt');
  const context = await chromium.launchPersistentContext(profileDir, {
    headless: true,
    args: ['--disable-blink-features=AutomationControlled'],
    viewport: { width: 1280, height: 800 },
  });

  const page = await context.newPage();
  try {
    console.log('Loading chatgpt.com...');
    await page.goto('https://chatgpt.com/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForTimeout(2000);

    const textarea = page.locator('#prompt-textarea').first();
    await textarea.waitFor({ state: 'visible', timeout: 60000 });
    console.log('Sending prompt...');
    await textarea.fill(PROMPT);
    await page.keyboard.press('Enter');

    await page.waitForSelector('[data-testid="stop-button"]', { timeout: 60000 });
    await page.waitForSelector('[data-testid="stop-button"]', { state: 'hidden', timeout: 120000 });
    console.log('Response finished.');

    const messages = page.locator('[data-message-author-role="assistant"]');
    const count = await messages.count();
    const lastMsg = messages.nth(count - 1);

    // Dump HTML
    const html = await lastMsg.evaluate(el => el.outerHTML);
    console.log('\n=== HTML length ===');
    console.log(html.length);

    // Extract all <a> tags + href
    const anchors = await lastMsg.evaluate(el => {
      const as = Array.from(el.querySelectorAll('a'));
      return as.map(a => ({
        text: a.textContent?.trim().slice(0, 80) || '',
        href: a.getAttribute('href') || '',
        outer: a.outerHTML.slice(0, 200),
      }));
    });
    console.log('\n=== <a> tag count ===');
    console.log(anchors.length);
    console.log('\n=== <a> tag samples (first 10) ===');
    for (const a of anchors.slice(0, 10)) {
      console.log(`  text="${a.text}" href="${a.href}"`);
    }

    // Also check for citation chips / superscript markers
    const citationCandidates = await lastMsg.evaluate(el => {
      const selectors = [
        'cite', '[role="link"]', '[data-citation]', 'sup',
        '[class*="citation"]', '[class*="cite"]', '[data-testid*="citation"]',
      ];
      const found: Array<{ sel: string; count: number; sample: string }> = [];
      for (const sel of selectors) {
        const nodes = el.querySelectorAll(sel);
        if (nodes.length > 0) {
          found.push({
            sel,
            count: nodes.length,
            sample: (nodes[0] as HTMLElement).outerHTML.slice(0, 200),
          });
        }
      }
      return found;
    });
    console.log('\n=== citation element candidates ===');
    for (const c of citationCandidates) {
      console.log(`  ${c.sel}: count=${c.count} sample=${c.sample}`);
    }

    // Save full HTML to file for manual inspection
    const { writeFileSync } = await import('fs');
    writeFileSync('/tmp/chatgpt-inspect.html', html);
    console.log('\nFull HTML saved to /tmp/chatgpt-inspect.html');

    // Also save innerText for comparison
    const innerText = await lastMsg.evaluate(el => (el as HTMLElement).innerText);
    writeFileSync('/tmp/chatgpt-inspect.txt', innerText);
    console.log('innerText saved to /tmp/chatgpt-inspect.txt');
  } finally {
    await context.close();
  }
}

main().catch(e => { console.error(e); process.exit(1); });
