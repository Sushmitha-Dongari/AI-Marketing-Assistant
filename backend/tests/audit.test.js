const request = require('supertest');
const app = require('../src/app');
const { normalizeAndValidateUrl } = require('../src/services/crawler');

// Mock axios HTTP client inside crawler so tests are deterministic and fast
jest.mock('axios', () => {
  const mockGet = jest.fn((url) => {
    if (url.endsWith('/robots.txt')) {
      return Promise.resolve({
        status: 200,
        data: 'User-agent: *\nAllow: /\n'
      });
    }
    if (url.includes('/dead-link')) {
      return Promise.resolve({ status: 404, data: 'Not Found' });
    }
    if (url.includes('unreachable.example.com')) {
      return Promise.resolve({ status: 503, data: 'Service Unavailable' });
    }
    return Promise.resolve({
      status: 200,
      data: `<!DOCTYPE html>
      <html>
        <head>
          <title>Best Wireless Earbuds & Smartwatches Online Store</title>
          <meta name="description" content="Shop premium wireless earbuds, headphones, and smartwatches with fast delivery and 1-year warranty across India.">
          <meta property="og:title" content="Best Wireless Earbuds Store">
          <meta property="og:image" content="https://example.com/banner.jpg">
        </head>
        <body>
          <h1>Top Audio Gear</h1>
          <img src="/earbuds.jpg" alt="Wireless Earbuds">
          <a href="/dead-link">Broken Promo</a>
        </body>
      </html>`
    });
  });

  return {
    create: () => ({ get: mockGet })
  };
});

describe('RankPulse SEO Audit API', () => {
  // Test 1: Valid input
  test('1. POST /api/audit returns structured 5-metric SEO report for a valid product URL', async () => {
    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'https://example-store.com' });

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('overallScore');
    expect(typeof res.body.overallScore).toBe('number');
    expect(res.body.metrics).toHaveProperty('titleAndMeta');
    expect(res.body.metrics).toHaveProperty('brokenLinks');
    expect(res.body.metrics.brokenLinks.brokenCount).toBe(1);
    expect(Array.isArray(res.body.actionPlan)).toBe(true);
  });

  // Test 2: Invalid input (missing URL)
  test('2. POST /api/audit returns 400 when URL is missing', async () => {
    const res = await request(app).post('/api/audit').send({});
    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty('error');
  });

  // Test 3: Invalid input (malformed URL)
  test('3. POST /api/audit returns 400 for malformed URL string', async () => {
    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'not a valid url@@@' });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/Invalid URL/i);
  });

  // Test 4: Invalid/unreachable website (HTTP 5xx)
  test('4. POST /api/audit returns 502 when target website returns 503', async () => {
    const res = await request(app)
      .post('/api/audit')
      .send({ url: 'https://unreachable.example.com' });

    expect(res.status).toBe(502);
    expect(res.body.error).toMatch(/Unable to fetch homepage/i);
  });

  // Test 5: Edge case (URL without https:// prefix gets normalized automatically)
  test('5. Edge Case: normalizeAndValidateUrl prepends https:// when protocol is omitted', () => {
    const normalized = normalizeAndValidateUrl('  boat-lifestyle.com  ');
    expect(normalized).toBe('https://boat-lifestyle.com/');
  });
});