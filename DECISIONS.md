# Engineering & Product Decisions — AI Marketing Assistant

## 1. Key Assumptions Made & Why
- **Capping Crawl Depth at 6 Pages:** Crawling an entire e-commerce website with hundreds of product URLs would take too long for a live dashboard request. Limiting each audit to the homepage plus up to 5 internal links keeps response times fast (~5–8 seconds) while still checking multiple page templates.
- **Equal Scoring Weights (20 Points Each):** Each of the 5 metrics is worth 20 points toward the 100-point total. This makes the score transparent so a marketing manager can immediately see how each failed check reduced the score.
- **Strict Separation Between Crawler & LLM:** All metric values and the `0–100` score are calculated strictly in JavaScript (`crawler.js`). The Gemini LLM only receives the verified JSON report to write human-friendly recommendations, ensuring the AI never invents or alters numbers.
- **Graceful Offline/DB Fallbacks:** If MongoDB is disconnected or the Gemini API key is missing during testing, the backend still returns the deterministic SEO report and rule-based action items instead of crashing.

## 2. Ambiguities in the Brief & How I Resolved Them
- **Single-Page vs. Multi-Page Crawling:** The prompt asked to audit "a product website" and report which page broken links were found on, without specifying how many pages to crawl. I resolved this by extracting same-origin internal `<a href>` links from the homepage and auditing up to 6 pages per run.
- **URL Input Formatting:** Users often paste website addresses without `https://` (e.g., `boat-lifestyle.com`). I built a URL normalizer that automatically prepends `https://` and trims whitespace, while still returning a clear HTTP `400` error for genuinely invalid strings.

## 3. Three Choices I Would Revisit Later
1. **Client-Side JavaScript Rendering:** Currently, `axios` + `cheerio` parses static server HTML. For modern React/Next.js storefronts that inject tags dynamically in the browser, I would add Playwright or Puppeteer to render full JavaScript DOM content.
2. **Background Job Queue for Larger Crawls:** Instead of running all HTTP requests inside a single synchronous API call, I would use a background queue (like BullMQ with Redis) to crawl 50+ pages asynchronously with live progress updates.
3. **Full Graph Broken-Link Tracking:** Currently, internal links are collected from the homepage. Tracking every `(sourcePage, targetLink)` pair across all crawled subpages would pinpoint broken links inside deeper category pages as well.