const express = require('express');
const mongoose = require('mongoose');
const Audit = require('../models/Audit');
const { runSeoAudit } = require('../services/crawler');
const { generateActionPlan } = require('../services/aiAdvisor');

const router = express.Router();

// POST /api/audit - Run SEO audit on a product website URL
router.post('/audit', async (req, res) => {
  try {
    const { url } = req.body;
    if (!url || typeof url !== 'string' || !url.trim()) {
      return res.status(400).json({
        error: 'Please provide a valid website URL in the request body (e.g. { "url": "https://www.boat-lifestyle.com" }).'
      });
    }

    const auditResult = await runSeoAudit(url);
    const actionPlan = await generateActionPlan(auditResult);

    const fullReport = {
      ...auditResult,
      actionPlan
    };

    // Save to MongoDB only if database connection is active
    if (mongoose.connection.readyState === 1) {
      const saved = await Audit.create(fullReport);
      return res.status(200).json(saved);
    }

    return res.status(200).json(fullReport);
  } catch (err) {
    const isClientError =
      err.message.includes('Invalid URL') ||
      err.message.includes('URL is required') ||
      err.message.includes('URL must use HTTP');

    return res.status(isClientError ? 400 : 502).json({
      error: err.message || 'Failed to audit the requested website.'
    });
  }
});

// GET /api/audits - Get recent saved audits
router.get('/audits', async (_req, res) => {
  try {
    if (mongoose.connection.readyState !== 1) {
      return res.status(200).json([]);
    }
    const history = await Audit.find().sort({ createdAt: -1 }).limit(10);
    return res.status(200).json(history);
  } catch (err) {
    return res.status(500).json({ error: 'Failed to fetch audit history.' });
  }
});

module.exports = router;