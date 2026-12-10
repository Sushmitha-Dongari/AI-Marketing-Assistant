const express = require('express');
const cors = require('cors');
const auditRoutes = require('./routes/auditRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.status(200).json({ status: 'ok', service: 'RankPulse AI SEO Auditor' });
});

app.use('/api', auditRoutes);

module.exports = app;