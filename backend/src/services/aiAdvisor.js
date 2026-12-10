const { GoogleGenAI } = require('@google/genai');

async function generateActionPlan(auditData) {
  if (!process.env.GEMINI_API_KEY || process.env.GEMINI_API_KEY === 'your_gemini_api_key_here') {
    return buildFallbackPlan(auditData);
  }

  try {
    const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

    const prompt = `You are a senior MarTech SEO strategist.
Based ONLY on the verified SEO crawler report below, write a short, prioritized action list (3 to 5 bullet points) that a marketing manager can act on this week.
Do NOT invent new metrics or change the score. Be specific to the exact failures in the JSON.
Return ONLY a valid JSON array of strings, with no markdown fences or extra text.

Audit Report:
${JSON.stringify(auditData, null, 2)}`;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt
    });

    const cleaned = response.text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed.slice(0, 5);
    }
    return buildFallbackPlan(auditData);
  } catch (err) {
    console.error('Gemini API fallback triggered:', err.message);
    return buildFallbackPlan(auditData);
  }
}

function buildFallbackPlan(auditData) {
  const actions = [];
  const { titleAndMeta, brokenLinks, aiBotAccess, imageAltText, headingsAndOg } = auditData.metrics;

  if (!brokenLinks.passed) {
    actions.push(`Fix ${brokenLinks.brokenCount} broken internal link(s) returning 4xx/5xx errors immediately.`);
  }
  if (!titleAndMeta.passed) {
    actions.push('Rewrite page <title> tags (30–60 chars) and meta descriptions (70–160 chars) on failing pages.');
  }
  if (!aiBotAccess.passed) {
    actions.push('Update /robots.txt to allow OAI-SearchBot and PerplexityBot so AI search engines can cite your products.');
  }
  if (!imageAltText.passed) {
    actions.push(`Add descriptive alt text to missing product images (currently at ${imageAltText.coveragePercent}% coverage).`);
  }
  if (!headingsAndOg.passed) {
    actions.push('Ensure each page has a single <h1> headline plus og:title and og:image tags for social sharing.');
  }

  return actions.length
    ? actions
    : ['All 5 core SEO metrics passed! Monitor weekly crawl health and expand product schema markup.'];
}

module.exports = { generateActionPlan };