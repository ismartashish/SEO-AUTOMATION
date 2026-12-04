import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { Globe, Settings, Play, ShieldAlert, Cpu } from 'lucide-react';

export const NewAudit: React.FC = () => {
  const navigate = useNavigate();
  const [rootUrl, setRootUrl] = useState('');
  const [maxPages, setMaxPages] = useState(100);
  const [crawlDepth, setCrawlDepth] = useState(3);
  const [device, setDevice] = useState<'desktop' | 'mobile'>('desktop');
  const [respectRobotsTxt, setRespectRobotsTxt] = useState(true);
  const [renderJavaScript, setRenderJavaScript] = useState(true);
  const [crawlDelayMs, setCrawlDelayMs] = useState(500);
  const [maxConcurrency, setMaxConcurrency] = useState(3);
  const [competitorDomains, setCompetitorDomains] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      let formattedUrl = rootUrl.trim();
      if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
        formattedUrl = `https://${formattedUrl}`;
      }

      const competitors = competitorDomains
        .split('\n')
        .map(s => s.trim())
        .filter(Boolean);

      const res = await api.post('/audits', {
        rootUrl: formattedUrl,
        maxPages: Number(maxPages),
        crawlDepth: Number(crawlDepth),
        device,
        respectRobotsTxt,
        renderJavaScript,
        crawlDelayMs: Number(crawlDelayMs),
        maxConcurrency: Number(maxConcurrency),
        competitorDomains: competitors,
      });

      const auditId = res.data?.auditId;
      if (!auditId || typeof auditId !== 'string') {
        throw new Error('Invalid server response: missing auditId. Check backend API connection.');
      }
      navigate(`/audits/${auditId}/progress`);
    } catch (err: any) {
      setError(err.response?.data?.error || err.message || 'Failed to start audit. Check target URL and SSRF constraints.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Generate Complete SEO Audit</h1>
        <p className="text-sm text-slate-400 mt-1">
          Autonomous multi-engine audit, crawler indexing, axe-core WCAG analysis, and 30/60/90-day AI roadmap.
        </p>
      </div>

      {error && (
        <div className="p-4 bg-rose-950/60 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
          <ShieldAlert className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xl">
        {/* Target URL */}
        <div>
          <label className="block text-sm font-semibold text-white mb-2">Target Website URL *</label>
          <div className="relative">
            <Globe className="w-5 h-5 text-slate-500 absolute left-4 top-3.5" />
            <input
              type="text"
              required
              value={rootUrl}
              onChange={(e) => setRootUrl(e.target.value)}
              placeholder="https://example.com"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-12 pr-4 py-3 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500 transition shadow-inner font-mono"
            />
          </div>
          <p className="text-xs text-slate-500 mt-1.5">
            Target domain must resolve to a public IP. Private networks and localhost are blocked by SSRF protection.
          </p>
        </div>

        {/* Crawl Limits & Device Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-4 border-t border-slate-800">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Crawl Pages</label>
            <input
              type="number"
              min={1}
              max={1000}
              value={maxPages}
              onChange={(e) => setMaxPages(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Crawl Depth</label>
            <input
              type="number"
              min={1}
              max={8}
              value={crawlDepth}
              onChange={(e) => setCrawlDepth(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Auditing Device</label>
            <select
              value={device}
              onChange={(e) => setDevice(e.target.value as any)}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            >
              <option value="desktop">Desktop (1280x800)</option>
              <option value="mobile">Mobile (iPhone / 375x667)</option>
            </select>
          </div>
        </div>

        {/* Concurrency & Delays */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Crawl Delay (ms)</label>
            <input
              type="number"
              min={0}
              max={5000}
              step={100}
              value={crawlDelayMs}
              onChange={(e) => setCrawlDelayMs(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">Max Concurrent Requests</label>
            <input
              type="number"
              min={1}
              max={5}
              value={maxConcurrency}
              onChange={(e) => setMaxConcurrency(Number(e.target.value))}
              className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-indigo-500"
            />
          </div>
        </div>

        {/* Toggles */}
        <div className="pt-4 border-t border-slate-800 space-y-3">
          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={respectRobotsTxt}
              onChange={(e) => setRespectRobotsTxt(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-950 border-slate-800 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-300">Respect robots.txt Disallow directives (Recommended)</span>
          </label>

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={renderJavaScript}
              onChange={(e) => setRenderJavaScript(e.target.checked)}
              className="w-4 h-4 rounded text-indigo-600 bg-slate-950 border-slate-800 focus:ring-indigo-500"
            />
            <span className="text-xs text-slate-300">
              Enable Headless Browser JavaScript Rendering (Playwright DOM Execution)
            </span>
          </label>
        </div>

        {/* Competitor Domains */}
        <div className="pt-4 border-t border-slate-800">
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Competitor Domains (Optional, 1 per line)</label>
          <textarea
            rows={2}
            value={competitorDomains}
            onChange={(e) => setCompetitorDomains(e.target.value)}
            placeholder="competitor-a.com&#10;competitor-b.com"
            className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs text-white focus:outline-none focus:border-indigo-500 font-mono"
          />
        </div>

        <button
          type="submit"
          disabled={loading || !rootUrl}
          className="w-full py-3.5 px-6 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm tracking-wide uppercase transition flex items-center justify-center gap-2 shadow-xl shadow-indigo-600/30 disabled:opacity-50"
        >
          <Play className="w-4 h-4 fill-current" />
          <span>{loading ? 'Initializing Crawl...' : 'GENERATE COMPLETE SEO AUDIT'}</span>
        </button>
      </form>
    </div>
  );
};
