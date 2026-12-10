import { useState, useEffect } from 'react';
import axios from 'axios';

const API_BASE = 'http://localhost:5000/api';

export default function App() {
  const [url, setUrl] = useState('https://www.boat-lifestyle.com');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [report, setReport] = useState(null);
  const [history, setHistory] = useState([]);

  useEffect(() => {
    fetchHistory();
  }, []);

  const fetchHistory = async () => {
    try {
      const res = await axios.get(`${API_BASE}/audits`);
      setHistory(res.data);
    } catch {
      // Ignore if backend is starting up
    }
  };

  const handleAudit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setReport(null);

    try {
      const res = await axios.post(`${API_BASE}/audit`, { url });
      setReport(res.data);
      fetchHistory();
    } catch (err) {
      setError(err.response?.data?.error || 'Something went wrong while auditing.');
    } finally {
      setLoading(false);
    }
  };

  const scoreColor =
    !report ? '#f8fafc' : report.overallScore >= 80 ? '#10b981' : report.overallScore >= 50 ? '#f59e0b' : '#ef4444';

  return (
    <div style={{ width: '100%', minHeight: '100vh', backgroundColor: '#0b1120', padding: '32px 48px' }}>
      {/* Top Header Bar */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          flexDirection:'column',
          textAlign:'center',
          borderBottom: '1px solid #1e293b',
          paddingBottom: '20px',
          marginBottom: '28px'
        }}
      >
        <div >
          <h1 style={{ fontSize: '30px', fontWeight: 700, color: '#f8fafc', letterSpacing: '-0.5px' }}>
            AI <span style={{ color: '#6366f1' }}>Marketing Assistant</span>
          </h1>
          <p style={{ marginTop: '6px', fontSize: '14px', color: '#94a3b8' }}>
            AI Marketing Intelligence & SEO Audit Engine
          </p>
        </div>
        
      </header>

      {/* Full-Width Search Input Bar */}
      <form onSubmit={handleAudit} style={{ display: 'flex', gap: '14px', marginBottom: '28px' }}>
        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Enter product website URL (e.g. https://www.boat-lifestyle.com)"
          style={{
            flex: 1,
            padding: '14px 18px',
            fontSize: '15px',
            borderRadius: '10px',
            border: '1px solid #334155',
            backgroundColor: '#111827',
            color: '#f8fafc',
            outline: 'none'
          }}
        />
        <button
          type="submit"
          disabled={loading}
          style={{
            padding: '14px 28px',
            fontSize: '15px',
            fontWeight: 600,
            borderRadius: '10px',
            border: 'none',
            backgroundColor: loading ? '#475569' : '#6366f1',
            color: '#ffffff',
            cursor: loading ? 'not-allowed' : 'pointer',
            boxShadow: loading ? 'none' : '0 4px 14px rgba(99, 102, 241, 0.35)'
          }}
        >
          {loading ? 'Crawling Site...' : 'Run SEO Audit'}
        </button>
      </form>

      {error && (
        <div
          style={{
            padding: '14px 18px',
            backgroundColor: '#450a0a',
            border: '1px solid #991b1b',
            color: '#fca5a5',
            borderRadius: '10px',
            marginBottom: '24px'
          }}
        >
          <strong>Error:</strong> {error}
        </div>
      )}

      {report && (
        <div>
          {/* Top Row: Score Card + AI Action Plan */}
          <div style={{ display: 'grid', gridTemplateColumns: '240px 1fr', gap: '20px', marginBottom: '28px' }}>
            <div
              style={{
                padding: '28px 20px',
                borderRadius: '14px',
                border: '1px solid #1e293b',
                backgroundColor: '#111827',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'center',
                alignItems: 'center'
              }}
            >
              <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '1px', color: '#94a3b8' }}>
                OVERALL SEO SCORE
              </span>
              <div style={{ fontSize: '60px', fontWeight: 800, color: scoreColor, lineHeight: 1.1, margin: '10px 0' }}>
                {report.overallScore}
              </div>
              <span style={{ fontSize: '13px', color: '#64748b' }}>out of 100</span>
            </div>

            <div
              style={{
                padding: '24px 28px',
                borderRadius: '14px',
                border: '1px solid #312e81',
                backgroundColor: '#111827'
              }}
            >
              <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#a5b4fc', marginBottom: '14px' }}>
                AI Prioritized Action Plan (This Week)
              </h3>
              <ol style={{ paddingLeft: '20px', color: '#e2e8f0', lineHeight: 1.7, fontSize: '14.5px' }}>
                {report.actionPlan.map((item, idx) => (
                  <li key={idx} style={{ marginBottom: '8px' }}>
                    {item}
                  </li>
                ))}
              </ol>
            </div>
          </div>

          {/* 5 Metrics Grid (Full Width) */}
          <h2 style={{ fontSize: '18px', fontWeight: 600, color: '#f8fafc', marginBottom: '14px' }}>
            5 SEO Metrics Breakdown
          </h2>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
              gap: '16px',
              marginBottom: '32px'
            }}
          >
            <MetricCard
              title="1. Title & Meta Description"
              passed={report.metrics.titleAndMeta.passed}
              detail={`${report.metrics.titleAndMeta.pagesPassed} / ${report.metrics.titleAndMeta.pagesChecked} pages pass length rules (Title 30–60, Meta 70–160 chars).`}
            />
            <MetricCard
              title="2. Broken Internal Links"
              passed={report.metrics.brokenLinks.passed}
              detail={`${report.metrics.brokenLinks.brokenCount} broken link(s) found across ${report.metrics.brokenLinks.checkedCount} crawled pages.`}
            />
            <MetricCard
              title="3. AI Search Bot Access"
              passed={report.metrics.aiBotAccess.passed}
              detail={`ChatGPT: ${report.metrics.aiBotAccess.oaiSearchBotAllowed ? 'Allowed' : 'Blocked'} | Perplexity: ${report.metrics.aiBotAccess.perplexityBotAllowed ? 'Allowed' : 'Blocked'}`}
            />
            <MetricCard
              title="4. Image Alt-Text Coverage"
              passed={report.metrics.imageAltText.passed}
              detail={`${report.metrics.imageAltText.coveragePercent}% coverage (${report.metrics.imageAltText.imagesWithAlt}/${report.metrics.imageAltText.totalImages} images have alt text).`}
            />
            <MetricCard
              title="5. H1 & Social Open Graph"
              passed={report.metrics.headingsAndOg.passed}
              detail={`${report.metrics.headingsAndOg.pagesPassed} / ${report.metrics.headingsAndOg.pagesChecked} pages have a single <h1> plus og:title & og:image.`}
            />
          </div>

          {/* Page-level Details Table */}
          <h3 style={{ fontSize: '18px', fontWeight: 600, color: '#f8fafc', marginBottom: '12px' }}>
            Crawled Pages Details
          </h3>
          <div style={{ overflowX: 'auto', border: '1px solid #1e293b', borderRadius: '12px', backgroundColor: '#111827' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '14px' }}>
              <thead style={{ backgroundColor: '#1e293b', textAlign: 'left', color: '#cbd5e1' }}>
                <tr>
                  <th style={{ padding: '12px 16px' }}>Page URL</th>
                  <th style={{ padding: '12px 16px' }}>Title Length</th>
                  <th style={{ padding: '12px 16px' }}>Meta Desc Length</th>
                </tr>
              </thead>
              <tbody>
                {report.metrics.titleAndMeta.pages.map((p, idx) => (
                  <tr key={idx} style={{ borderTop: '1px solid #1e293b' }}>
                    <td style={{ padding: '12px 16px', color: '#e2e8f0', wordBreak: 'break-all' }}>{p.url}</td>
                    <td style={{ padding: '12px 16px', color: p.titlePass ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                      {p.titleLength} chars ({p.titlePass ? 'Pass' : 'Fail'})
                    </td>
                    <td style={{ padding: '12px 16px', color: p.metaPass ? '#10b981' : '#f59e0b', fontWeight: 600 }}>
                      {p.metaLength} chars ({p.metaPass ? 'Pass' : 'Fail'})
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {history.length > 0 && (
        <div style={{ marginTop: '36px', paddingTop: '20px', borderTop: '1px solid #1e293b' }}>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#94a3b8', marginBottom: '10px' }}>
            Recent Audits (MongoDB History)
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {history.map((item) => (
              <span
                key={item._id}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  backgroundColor: '#111827',
                  border: '1px solid #1e293b',
                  fontSize: '13px',
                  color: '#cbd5e1'
                }}
              >
                {item.url} — <strong style={{ color: '#a5b4fc' }}>{item.overallScore}/100</strong>
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function MetricCard({ title, passed, detail }) {
  return (
    <div
      style={{
        padding: '20px',
        borderRadius: '12px',
        border: '1px solid #1e293b',
        backgroundColor: '#111827',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between'
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', marginBottom: '10px' }}>
        <strong style={{ fontSize: '15px', color: '#f8fafc', lineHeight: 1.3 }}>{title}</strong>
        <span
          style={{
            padding: '4px 10px',
            borderRadius: '999px',
            fontSize: '11px',
            fontWeight: 700,
            whiteSpace: 'nowrap',
            backgroundColor: passed ? '#064e3b' : '#451a03',
            color: passed ? '#34d399' : '#fbbf24',
            border: `1px solid ${passed ? '#059669' : '#b45309'}`
          }}
        >
          {passed ? 'PASS' : 'NEEDS WORK'}
        </span>
      </div>
      <p style={{ fontSize: '13.5px', color: '#94a3b8', lineHeight: 1.5 }}>{detail}</p>
    </div>
  );
}