import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import {
  PlusCircle,
  Search,
  Share2,
  Download,
  Globe,
  ArrowUpRight,
  ShieldAlert,
  CheckSquare,
} from 'lucide-react';

export const Dashboard: React.FC = () => {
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

  const modules = [
    {
      title: 'Technical & On-Page Audit',
      desc: 'Inspect crawlability, title/meta tags, headings, broken links, HTTPS security, and Core Web Vitals with interactive score drill-downs.',
      icon: PlusCircle,
      color: 'text-indigo-400',
      to: '/audits/new',
      cta: 'Configure Custom Audit',
    },
    {
      title: 'Search & Rankwise Keywords',
      desc: 'Compare visibility across Google, Bing, and Yahoo with rankwise keyword positions, impressions, CTR, and quick-win optimization cues.',
      icon: Search,
      color: 'text-sky-400',
      to: '/search/comparison',
      cta: 'Open Search Insights',
    },
    {
      title: 'Off-Page & Where to Invest',
      desc: 'See which websites and apps bring visitors (LinkedIn, Google, GitHub, Reddit) and where to invest effort next to scale traffic.',
      icon: Share2,
      color: 'text-emerald-400',
      to: '/off-page',
      cta: 'Explore Referral Channels',
    },
    {
      title: 'Complete Report & Growth Plan',
      desc: 'Download the complete SEO report (HTML, Issues CSV, JSON) alongside your prioritized Off-Page, On-Page, and Technical SEO action plan.',
      icon: Download,
      color: 'text-amber-400',
      to: '/improvement-center',
      cta: 'Open Improvement Center',
    },
  ];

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
            Paste any public website URL below to crawl pages, identify technical and on-page issues, analyze referral sources, and download a complete SEO report.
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

      {/* Live SEO Analysis Capabilities */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {modules.map((mod) => {
          const Icon = mod.icon;
          return (
            <Link
              key={mod.title}
              to={mod.to}
              className="bg-slate-900/80 border border-slate-800/80 hover:border-indigo-500/50 rounded-xl p-6 transition group flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                      <Icon className={`w-4 h-4 ${mod.color}`} />
                    </div>
                    <h2 className="text-sm font-bold text-white group-hover:text-indigo-300 transition">
                      {mod.title}
                    </h2>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-slate-500 group-hover:text-indigo-400 transition" />
                </div>
                <p className="text-xs text-slate-400 leading-relaxed">{mod.desc}</p>
              </div>
              <div className="text-xs font-semibold text-indigo-400 flex items-center gap-1.5">
                <CheckSquare className="w-3.5 h-3.5" />
                <span>{mod.cta}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
};
