const axios = require('axios');
const cheerio = require('cheerio');

const HTTP_CLIENT = axios.create({
  timeout: 10000,
  headers: {
    'User-Agent': 'RankPulseSEO-Auditor/1.0 (+https://github.com/rankpulse-ai)'
  },
  validateStatus: () => true // Resolve 4xx and 5xx responses instead of throwing
});

function normalizeAndValidateUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') {
    throw new Error('URL is required and must be a string.');
  }
  const trimmed = rawUrl.trim();
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error('Invalid URL format. Example: https://www.boat-lifestyle.com');
  }

  if (!['http:', 'https:'].includes(parsed.protocol) || !parsed.hostname.includes('.')) {
    throw new Error('URL must use HTTP/HTTPS and include a valid domain.');
  }
  return parsed.href;
}

async function checkRobotsTxt(origin) {
  const res = await HTTP_CLIENT.get(`${origin}/robots.txt`);
  if (res.status >= 400 || typeof res.data !== 'string') {
    return {
      found: false,
      oaiSearchBotAllowed: true,
      perplexityBotAllowed: true,
      googlebotAllowed: true,
      passed: true,
      note: 'No robots.txt found; search and AI bots are allowed by default.'
    };
  }

  const text = res.data.toLowerCase();
  const isBlocked = (botName) => {
    const regex = new RegExp(`user-agent:\\s*${botName}[\\s\\S]*?(?=user-agent:|$)`, 'i');
    const block = text.match(regex);
    return block ? /disallow:\s*\/\s*$/m.test(block[0]) : false;
  };

  const wildcardBlocked = isBlocked('\\*');
  const oaiSearchBotAllowed = !isBlocked('oai-searchbot') && !wildcardBlocked;
  const perplexityBotAllowed = !isBlocked('perplexitybot') && !wildcardBlocked;
  const googlebotAllowed = !isBlocked('googlebot') && !wildcardBlocked;

  return {
    found: true,
    oaiSearchBotAllowed,
    perplexityBotAllowed,
    googlebotAllowed,
    passed: oaiSearchBotAllowed && perplexityBotAllowed && googlebotAllowed
  };
}

function analyzePageHtml(pageUrl, html) {
  const $ = cheerio.load(html);

  // Metric 1: Title (30-60 chars) & Meta Description (70-160 chars)
  const title = $('title').first().text().trim();
  const metaDesc = ($('meta[name="description"]').attr('content') || '').trim();
  const titleValid = title.length >= 30 && title.length <= 60;
  const metaValid = metaDesc.length >= 70 && metaDesc.length <= 160;

  // Metric 4: Image Alt Text
  const images = $('img');
  let totalImages = 0;
  let imagesWithAlt = 0;
  images.each((_, el) => {
    totalImages++;
    const alt = $(el).attr('alt');
    if (alt && alt.trim().length > 0) imagesWithAlt++;
  });

  // Metric 5: Single <h1> & Open Graph social preview tags
  const h1Count = $('h1').length;
  const hasOgTitle = Boolean(($('meta[property="og:title"]').attr('content') || '').trim());
  const hasOgImage = Boolean(($('meta[property="og:image"]').attr('content') || '').trim());

  return {
    pageUrl,
    title,
    titleLength: title.length,
    titleValid,
    metaDescription: metaDesc,
    metaDescriptionLength: metaDesc.length,
    metaValid,
    totalImages,
    imagesWithAlt,
    h1Count,
    hasOgTitle,
    hasOgImage
  };
}

async function runSeoAudit(rawUrl) {
  const startUrl = normalizeAndValidateUrl(rawUrl);
  const origin = new URL(startUrl).origin;

  const homeRes = await HTTP_CLIENT.get(startUrl);
  if (homeRes.status >= 400 || typeof homeRes.data !== 'string') {
    throw new Error(`Unable to fetch homepage (HTTP ${homeRes.status}).`);
  }

  // Extract internal links from homepage
  const $home = cheerio.load(homeRes.data);
  const internalLinksSet = new Set([startUrl]);

  $home('a[href]').each((_, el) => {
    const href = $home(el).attr('href');
    if (!href || href.startsWith('#') || href.startsWith('mailto:') || href.startsWith('tel:')) return;
    try {
      const resolved = new URL(href, startUrl);
      resolved.hash = '';
      if (resolved.origin === origin) {
        internalLinksSet.add(resolved.href);
      }
    } catch {
      // Ignore malformed hrefs
    }
  });

  // Crawl up to 6 internal pages (homepage + 5 subpages) to keep audit fast
  const pagesToCrawl = Array.from(internalLinksSet).slice(0, 6);
  const pageReports = [];
  const brokenLinks = [];

  for (const link of pagesToCrawl) {
    const res = link === startUrl ? homeRes : await HTTP_CLIENT.get(link);
    if (res.status >= 400) {
      brokenLinks.push({
        brokenUrl: link,
        statusCode: res.status,
        foundOn: startUrl
      });
    } else if (typeof res.data === 'string' && res.data.includes('<html')) {
      pageReports.push(analyzePageHtml(link, res.data));
    }
  }

  // Metric 1 summary
  const passingTitleMetaPages = pageReports.filter((p) => p.titleValid && p.metaValid).length;
  const titleAndMeta = {
    passed: pageReports.length > 0 && passingTitleMetaPages === pageReports.length,
    pagesChecked: pageReports.length,
    pagesPassed: passingTitleMetaPages,
    pages: pageReports.map((p) => ({
      url: p.pageUrl,
      title: p.title,
      titleLength: p.titleLength,
      titlePass: p.titleValid,
      metaDescription: p.metaDescription,
      metaLength: p.metaDescriptionLength,
      metaPass: p.metaValid
    }))
  };

  // Metric 2 summary
  const brokenLinksMetric = {
    passed: brokenLinks.length === 0,
    checkedCount: pagesToCrawl.length,
    brokenCount: brokenLinks.length,
    broken: brokenLinks
  };

  // Metric 3 summary
  const aiBotAccess = await checkRobotsTxt(origin);

  // Metric 4 summary
  const totalImages = pageReports.reduce((sum, p) => sum + p.totalImages, 0);
  const imagesWithAlt = pageReports.reduce((sum, p) => sum + p.imagesWithAlt, 0);
  const altCoveragePercent = totalImages === 0 ? 100 : Math.round((imagesWithAlt / totalImages) * 100);
  const imageAltText = {
    passed: altCoveragePercent >= 80,
    totalImages,
    imagesWithAlt,
    coveragePercent: altCoveragePercent
  };

  // Metric 5 summary
  const pagesWithValidH1AndOg = pageReports.filter(
    (p) => p.h1Count === 1 && p.hasOgTitle && p.hasOgImage
  ).length;
  const headingsAndOg = {
    passed: pageReports.length > 0 && pagesWithValidH1AndOg === pageReports.length,
    pagesPassed: pagesWithValidH1AndOg,
    pagesChecked: pageReports.length,
    details: pageReports.map((p) => ({
      url: p.pageUrl,
      h1Count: p.h1Count,
      hasOgTitle: p.hasOgTitle,
      hasOgImage: p.hasOgImage
    }))
  };

  // Deterministic Overall Score (20 points per metric = 100 max)
  const score1 = pageReports.length ? Math.round((passingTitleMetaPages / pageReports.length) * 20) : 0;
  const score2 = brokenLinks.length === 0 ? 20 : Math.max(0, 20 - brokenLinks.length * 10);
  const score3 = aiBotAccess.passed ? 20 : 0;
  const score4 = Math.round((altCoveragePercent / 100) * 20);
  const score5 = pageReports.length ? Math.round((pagesWithValidH1AndOg / pageReports.length) * 20) : 0;

  const overallScore = score1 + score2 + score3 + score4 + score5;

  return {
    url: startUrl,
    overallScore,
    metrics: {
      titleAndMeta,
      brokenLinks: brokenLinksMetric,
      aiBotAccess,
      imageAltText,
      headingsAndOg
    }
  };
}

module.exports = { runSeoAudit, normalizeAndValidateUrl };