import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  PlusCircle,
  FileSearch,
  AlertTriangle,
  CheckCircle2,
  TrendingUp,
  Globe,
  ArrowUpRight,
  ShieldAlert,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export const Dashboard: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [quickUrl, setQuickUrl] = useState('');
  const [quickLoading, setQuickLoading] = useState(false);
  const [quickError, setQuickError] = useState('');
  const navigate = useNavigate();

  const handleQuickAudit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickUrl.trim()) return;
    setQuickError('');
    setQuickLoading(true);

    try {
      let formattedUrl = quickUrl.trim();
      if (!formattedUrl.startsWith('http://') && !formattedUrl.startsWith('https://')) {
        formattedUrl = `https://${formattedUrl}`;
      }

      const res = await api.post('/audits', {
        rootUrl: formattedUrl,
        maxPages: 50,
        crawlDepth: 3,
        device: 'desktop',
        respectRobotsTxt: true,
        renderJavaScript: true,
        crawlDelayMs: 500,
        maxConcurrency: 3,
        competitorDomains: [],
      });

      const auditId = res.data?.auditId;
      if (!auditId || typeof auditId !== 'string') {
        throw new Error('Invalid server response: missing auditId. Check backend API connection.');
      }

      navigate(`/audits/${auditId}/progress`);
    } catch (err: any) {
      setQuickError(err.response?.data?.error || err.message || 'Failed to start audit.');
    } finally {
      setQuickLoading(false);
    }
  };

  useEffect(() => {
    const fetchAudits = async () => {
      try {
        const res = await api.get('/audits');
        setAudits(res.data.audits || []);
      } catch (err) {
        console.error('Failed to load audits:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAudits();
  }, []);

  const totalAudits = audits.length;
  const completedAudits = audits.filter(a => a.jobStatus === 'completed').length;
  const avgScore = completedAudits > 0
    ? Math.round(audits.filter(a => a.jobStatus === 'completed').reduce((acc, a) => acc + (a.scoreSummaries?.overall || 0), 0) / completedAudits)
    : 0;

  const totalCriticalIssues = audits.reduce((acc, a) => acc + (a.crawlTotals?.criticalIssuesCount || 0), 0);
  const totalHighIssues = audits.reduce((acc, a) => acc + (a.crawlTotals?.highIssuesCount || 0), 0);
  const totalUrlsCrawled = audits.reduce((acc, a) => acc + (a.crawlTotals?.crawledPages || 0), 0);

  const chartData = audits
    .filter(a => a.jobStatus === 'completed')
    .slice(0, 7)
    .reverse()
    .map(a => ({
      name: new URL(a.rootUrl).hostname.replace('www.', ''),
      score: a.scoreSummaries?.overall || 0,
      issues: (a.crawlTotals?.criticalIssuesCount || 0) + (a.crawlTotals?.highIssuesCount || 0),
    }));

  return (
    <div className="space-y-8">
      {/* Instant 1-Click Audit Hero Bar */}
      <div className="bg-gradient-to-r from-indigo-950/60 via-slate-900 to-slate-900 border border-indigo-500/30 rounded-2xl p-6 lg:p-8 shadow-2xl space-y-4">
        <div>
          <h1 className="text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <span>Instant SEO Audit & Search Intelligence</span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/40">
              1-Click
            </span>
          </h1>
          <p className="text-sm text-slate-300 mt-1">
            Just paste any public website link. The system will crawl the pages, detect all issues, and generate your 30/60/90-day improvement plan.
          </p>
        </div>

        {quickError && (
          <div className="p-3 bg-rose-950/50 border border-rose-800 text-rose-300 text-xs rounded-xl flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{quickError}</span>
          </div>
        )}

        <form onSubmit={handleQuickAudit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Globe className="w-5 h-5 text-indigo-400 absolute left-4 top-3.5" />
            <input
              type="text"
              required
              value={quickUrl}
              onChange={(e) => setQuickUrl(e.target.value)}
              placeholder="e.g. https://ismartashish.github.io/portfolio/"
              className="w-full bg-slate-950 border border-slate-700 rounded-xl pl-12 pr-4 py-3.5 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-400 font-mono shadow-inner transition"
            />
          </div>
          <button
            type="submit"
            disabled={quickLoading || !quickUrl.trim()}
            className="px-6 py-3.5 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-xl shadow-lg shadow-indigo-600/30 transition disabled:opacity-50 shrink-0 flex items-center justify-center gap-2"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{quickLoading ? 'Starting Crawl...' : 'GENERATE COMPLETE SEO AUDIT'}</span>
          </button>
        </form>
      </div>

      {/* Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Average SEO Score</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{avgScore}</span>
            <span className="text-xs text-slate-500">/ 100</span>
          </div>
          <div className="mt-2 text-xs text-indigo-400">Weighted Technical Baseline</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Completed Audits</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{completedAudits}</span>
            <span className="text-xs text-slate-500">of {totalAudits} jobs</span>
          </div>
          <div className="mt-2 text-xs text-emerald-400">100% crawl completion</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>Critical Issues</span>
            <ShieldAlert className="w-4 h-4 text-rose-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-rose-400">{totalCriticalIssues}</span>
            <span className="text-xs text-amber-400 font-medium">{totalHighIssues} High</span>
          </div>
          <div className="mt-2 text-xs text-rose-400/90">Requires immediate fix</div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800/80 rounded-xl p-5">
          <div className="flex items-center justify-between text-slate-400 text-xs font-medium">
            <span>URLs Analyzed</span>
            <Globe className="w-4 h-4 text-blue-400" />
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-3xl font-extrabold text-white">{totalUrlsCrawled}</span>
            <span className="text-xs text-slate-500">HTML documents</span>
          </div>
          <div className="mt-2 text-xs text-blue-400">Rendered & Audited</div>
        </div>
      </div>

      {/* Chart & Recent Audits */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-slate-900 border border-slate-800 rounded-xl p-6">
          <h2 className="text-base font-semibold text-white mb-4">Recent Audit SEO Score Trends</h2>
          {chartData.length > 0 ? (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                  <XAxis dataKey="name" stroke="#64748b" fontSize={11} />
                  <YAxis stroke="#64748b" domain={[0, 100]} fontSize={11} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px' }}
                    itemStyle={{ color: '#818cf8' }}
                  />
                  <Bar dataKey="score" fill="#6366f1" radius={[4, 4, 0, 0]} name="Overall Score" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <div className="h-64 flex flex-col items-center justify-center text-slate-500 text-xs">
              <FileSearch className="w-8 h-8 mb-2 opacity-50" />
              <span>No audit score history available yet. Run your first audit.</span>
            </div>
          )}
        </div>

        {/* Quick Launch / Recent list */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-6 flex flex-col">
          <h2 className="text-base font-semibold text-white mb-4">Recent Audits</h2>
          <div className="flex-1 space-y-3 overflow-y-auto max-h-64">
            {audits.slice(0, 5).map((a) => (
              <Link
                key={a._id}
                to={`/audits/${a._id}/report`}
                className="block p-3 rounded-lg bg-slate-950 border border-slate-800/80 hover:border-indigo-500/50 transition group"
              >
                <div className="flex items-center justify-between">
                  <div className="font-medium text-xs text-slate-200 group-hover:text-indigo-400 truncate max-w-[180px]">
                    {a.rootUrl}
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-slate-500 group-hover:text-indigo-400" />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                  <span>Score: {a.scoreSummaries?.overall || '—'}/100</span>
                  <span className="capitalize">{a.jobStatus}</span>
                </div>
              </Link>
            ))}
            {audits.length === 0 && (
              <div className="text-center py-8 text-xs text-slate-500">No audits found.</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
