const mongoose = require('mongoose');

const auditSchema = new mongoose.Schema(
  {
    url: { type: String, required: true },
    overallScore: { type: Number, required: true },
    metrics: {
      titleAndMeta: { type: Object, required: true },
      brokenLinks: { type: Object, required: true },
      aiBotAccess: { type: Object, required: true },
      imageAltText: { type: Object, required: true },
      headingsAndOg: { type: Object, required: true }
    },
    actionPlan: { type: [String], default: [] }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Audit', auditSchema);