# Citation URL extraction: what works and what doesn't

The analyzer stores a `referenced_urls` field on every analysis row. In practice this array is almost always empty for ChatGPT. This note records why, so nobody re-investigates the same dead end.

## What we wanted

A dashboard section listing the **full URLs** an AI answer cited — not just the domain — so a user can click through to the original source.

## What we tried

### Attempt 1 — extract URLs from the raw markdown response

The analyzer already captured the raw response text and extracted domains via the LLM analysis prompt. We added a `referenced_urls` field to the same prompt asking for fully-qualified `https://…` URLs, wrote a backfill script, and re-ran it against a historical run (32 ChatGPT + Gemini results).

Result: **0 URLs extracted.** The Claude CLI wasn't misbehaving — the raw responses genuinely didn't contain any full URLs. Brand/source names appeared as bare text (`example.com`), never as linked URLs.

### Attempt 2 — inspect the DOM for `<a href>` attributes

Hypothesis: the crawler uses `page.locator(...).innerText()`, which strips all `<a href>` attributes. If the citations exist in the HTML as real anchors, switching to `innerHTML` or `locator('a').evaluateAll(...)` would recover them.

We wrote `scripts/inspect-chatgpt-dom.ts`: send one query anonymously, dump the assistant message's `outerHTML`, enumerate every `<a>` tag, and check a list of citation-like element selectors (`cite`, `[data-citation]`, `sup`, `[class*="citation"]`, etc.).

Result on an anonymous ChatGPT session:

```
HTML length:        10735
<a> tag count:      0
citation candidates: (none)
```

Zero `<a>` elements. What looked like clickable citations in the UI were spans like:

```html
<span class="hover:entity-accent entity-underline inline cursor-pointer">
  <span>BrandName</span>
</span>
```

This is ChatGPT's **entity highlighting** feature — underlining a brand name makes it *look* clickable, but there is no underlying `href`. It's a styling affordance, not a link.

### Why logged-in ChatGPT is different

When ChatGPT triggers **web search mode** (logged-in user, query type the model decides needs the web), real citation chips appear at the bottom of the response with previewable title + URL. Web search mode is gated on:

1. An authenticated session.
2. A query the model classifies as time-sensitive or factual (news, travel, current events). Product-recommendation queries tend to use the training-data path and surface no citations.

An anonymous crawler on a product-recommendation prompt will never see URL citations, regardless of how you extract.

## What's in the repo

Even though URL extraction rarely fires on anonymous ChatGPT, the infrastructure is intentionally kept in place:

- **DB column** `aeo_analysis.referenced_urls` (defaults to `'[]'`).
- **Analyzer template** extracts full URLs when they exist.
- **`scripts/inspect-chatgpt-dom.ts`** — standalone DOM inspector for re-checking selectors when ChatGPT's UI changes.
- **`scripts/backfill-urls.ts`** — re-extracts URLs for a given `runId` without touching the rest of the analysis row.

These cost nothing to carry, and they pay off for:

- Future crawlers that do hit logged-in / web-search mode.
- Engines that natively return structured citations (Perplexity's Sonar API is the obvious example).
- Gemini queries in domains where it cites sources.

## If you want to revive this for logged-in ChatGPT

1. Seed a persistent profile (`auth/profiles/chatgpt/`) by running the crawler in `--visible` mode once and logging in manually.
2. Change the prompt to something the model will search for (news / travel / current-events style).
3. Re-run the DOM inspector: `npx tsx scripts/inspect-chatgpt-dom.ts`.
4. If citation chips appear, decide how to extract them: direct DOM anchors, React state, or `page.route()` intercepting the search-result API call.
5. Then teach the crawler to capture that structured data alongside `innerText`.

Account-ban risk applies once you're logged in. Use an account you're willing to lose.
