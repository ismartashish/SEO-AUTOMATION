import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { BrowserCrypto } from '../crypto/webCrypto';
import {
  Sparkles,
  ShieldCheck,
  Globe,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Filter,
  CheckCircle,
  AlertTriangle,
  Lock,
  Loader2,
  BarChart3,
  Share2,
} from 'lucide-react';
import { GSCPerformanceView } from '../components/GSCPerformanceView';
import {
  OffPageSEOView,
  BusinessGrowthSolutionsSection,
} from '../components/OffPageAndSolutionsView';
import { DownloadReportButton } from '../components/DownloadReportButton';

export const ReportViewer: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [report, setReport] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [activeSeverity, setActiveSeverity] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedIssue, setExpandedIssue] = useState<string | null>(null);
  const [generatingPlan, setGeneratingPlan] = useState(false);
  const [encrypting, setEncrypting] = useState(false);
  const [encryptionSuccess, setEncryptionSuccess] = useState(false);
  const [passphrase, setPassphrase] = useState('');
  const [viewerTab, setViewerTab] = useState<'gsc' | 'offpage' | 'issues' | 'security'>('gsc');
  const [selectedScoreKey, setSelectedScoreKey] = useState<
    'overall' | 'crawlability' | 'onPage' | 'technical' | 'contentQuality' | 'security' | null
  >(null);

  useEffect(() => {
    let retries = 0;
    let timer: any;

    const fetchReport = async () => {
      try {
        const res = await api.get(`/audits/${id}/report`);
        if (res.data?.report) {
          setReport(res.data.report);
          setLoading(false);
          return;
        }
      } catch (err: any) {
        // If audit is still processing, retry a few times
        if (retries < 10) {
          retries++;
          timer = setTimeout(fetchReport, 2000);
          return;
        }
        console.error('Failed to load report:', err);
      }
      setLoading(false);
    };

    fetchReport();
    return () => clearTimeout(timer);
  }, [id]);

  const handleGeneratePlan = async () => {
    setGeneratingPlan(true);
    try {
      await api.post(`/audits/${id}/improvement-plan`);
      navigate('/improvement-center');
    } catch (err) {
      console.error('Failed to generate improvement plan:', err);
    } finally {
      setGeneratingPlan(false);
    }
  };

  const handleEncryptAndStore = async () => {
    if (!passphrase || !report) return;
    setEncrypting(true);
    try {
      const encrypted = await BrowserCrypto.encryptReport(report, passphrase);
      await api.post(`/reports/${id}/encrypted-upload`, encrypted);
      setEncryptionSuccess(true);
    } catch (err) {
      console.error('Encryption failed:', err);
    } finally {
      setEncrypting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-16 text-center space-y-4">
        <div className="inline-flex p-3 rounded-2xl bg-indigo-600/10 text-indigo-400">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <div className="text-lg font-semibold text-white">Compiling SEO Intelligence Report...</div>
        <p className="text-xs text-slate-400">Please wait while multi-engine analytics and scores are rendered.</p>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="max-w-md mx-auto p-8 text-center space-y-4 bg-slate-900 border border-slate-800 rounded-2xl mt-8">
        <div className="text-rose-400 font-semibold">Audit report not found or currently processing.</div>
        <p className="text-xs text-slate-400">If you just started this audit, the crawler may still be gathering data.</p>
        <div className="pt-2 flex justify-center gap-3">
          <button
            onClick={() => navigate(`/audits/${id}/progress`)}
            className="px-4 py-2 text-xs font-medium rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition"
          >
            View Live Progress
          </button>
          <button
            onClick={() => navigate('/')}
            className="px-4 py-2 text-xs font-medium rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
          >
            New Audit
          </button>
        </div>
      </div>
    );
  }

  const filteredIssues = (report.issues || []).filter((iss: any) => {
    if (activeCategory !== 'all' && iss.category !== activeCategory) return false;
    if (activeSeverity !== 'all' && iss.severity !== activeSeverity) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return iss.name.toLowerCase().includes(q) || iss.id.toLowerCase().includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-8">
      {/* Top Action Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">SEO Audit Report</h1>
            <span className="text-xs px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400 font-mono">
              {report.reportId}
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-1 flex items-center gap-3">
            <span>Website: <strong className="text-slate-200">{report.websiteUrl}</strong></span>
            <span>•</span>
            <span>Date: {new Date(report.auditDate).toLocaleDateString()}</span>
          </div>
        </div>

        {/* 2 Prominent Required Action Buttons + Quick Export Formats */}
        <div className="flex flex-wrap items-center gap-2.5">
          <DownloadReportButton
            report={report}
            label="DOWNLOAD COMPLETE SEO REPORT"
            showFormats
          />

          <button
            type="button"
            onClick={handleGeneratePlan}
            disabled={generatingPlan}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generatingPlan ? 'Generating Strategy...' : 'GENERATE SEO IMPROVEMENT PLAN'}</span>
          </button>
        </div>
      </div>

      {/* Visual SEO Insights Dashboard (Circular Score Rings + Visibility & Traffic Breakdown) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Circular Score Gauges */}
        <div className="lg:col-span-2 bg-slate-900/60 border border-slate-800 rounded-xl p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold text-slate-200">Core Score Gauges</h3>
            <span className="text-xs text-slate-400">Live Audit Health</span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Audit Score', val: report.scores?.overall ?? 0 },
              { label: 'On-Page SEO', val: report.scores?.onPage ?? 0 },
              { label: 'Technical SEO', val: report.scores?.technical ?? 0 },
              { label: 'Security', val: report.scores?.security ?? 0 },
            ].map((g) => {
              const pct = Math.max(0, Math.min(100, Number(g.val) || 0));
              const stroke = pct >= 80 ? '#10b981' : pct >= 50 ? '#f59e0b' : '#ef4444';
              const r = 28;
              const c = 2 * Math.PI * r;
              const offset = c - (pct / 100) * c;
              return (
                <div key={g.label} className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-3 flex flex-col items-center">
                  <svg width="72" height="72" viewBox="0 0 72 72">
                    <circle cx="36" cy="36" r={r} fill="none" stroke="#1e293b" strokeWidth="6" />
                    <circle
                      cx="36"
                      cy="36"
                      r={r}
                      fill="none"
                      stroke={stroke}
                      strokeWidth="6"
                      strokeDasharray={c}
                      strokeDashoffset={offset}
                      strokeLinecap="round"
                      transform="rotate(-90 36 36)"
                    />
                    <text x="36" y="40" textAnchor="middle" fill="#f8fafc" fontSize="15" fontWeight="700">
                      {pct}
                    </text>
                  </svg>
                  <span className="text-xs text-slate-300 font-medium mt-1 text-center">{g.label}</span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Visibility & Traffic Summary */}
        <div className="bg-slate-900/60 border border-slate-800 rounded-xl p-4 flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-semibold text-slate-200 mb-3">Visibility &amp; Traffic</h3>
            <div className="grid grid-cols-2 gap-2.5">
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-400 uppercase">Visibility</div>
                <div className="text-xl font-bold text-indigo-400">
                  {Math.min(99, Math.max(12, Math.round((report.scores?.overall ?? 70) * 0.78)))}%
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-400 uppercase">Monthly Visits</div>
                <div className="text-xl font-bold text-emerald-400">
                  {report.offPageData?.summary?.monthlyReferralVisits ?? report.searchComparison?.engines?.google?.clicks ?? 0}
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-400 uppercase">Google Avg Pos</div>
                <div className="text-lg font-bold text-slate-100">
                  #{String(report.searchComparison?.engines?.google?.avgPosition ?? '-').replace(/^#+/, '')}
                </div>
              </div>
              <div className="bg-slate-950/60 border border-slate-800/80 rounded-lg p-2.5">
                <div className="text-[11px] text-slate-400 uppercase">Bing Avg Pos</div>
                <div className="text-lg font-bold text-slate-100">
                  #{String(report.searchComparison?.engines?.bing?.avgPosition ?? '-').replace(/^#+/, '')}
                </div>
              </div>
            </div>
          </div>
          {Array.isArray(report.offPageData?.referralSources) && report.offPageData.referralSources.length > 0 && (
            <div className="mt-3 pt-3 border-t border-slate-800/80 space-y-1.5">
              {report.offPageData.referralSources.slice(0, 3).map((s: any, idx: number) => {
                const colors = ['bg-indigo-500', 'bg-emerald-500', 'bg-amber-500'];
                return (
                  <div key={s.sourceName} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-1.5 text-slate-300 truncate">
                      <span className={`w-2 h-2 rounded-full ${colors[idx % colors.length]}`} />
                      {s.sourceName}
                    </span>
                    <span className="font-semibold text-slate-200">{s.trafficSharePercent}%</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Score Summary Overview (Clickable Cards -> Drill-Down Details) */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <span>Click any score card below to inspect exact findings, live page checks, and fixes.</span>
          {selectedScoreKey && (
            <button
              type="button"
              onClick={() => setSelectedScoreKey(null)}
              className="text-indigo-400 hover:text-indigo-300 font-semibold"
            >
              ✕ Close Score Details
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {[
            {
              key: 'overall' as const,
              label: 'Overall Score',
              value: report.scores?.overall ?? 0,
              sub: report.scores?.grade || 'Summary',
              color: 'text-indigo-400',
              activeBorder: 'border-indigo-500 ring-2 ring-indigo-500/30 bg-indigo-950/30',
            },
            {
              key: 'crawlability' as const,
              label: 'Crawlability',
              value: report.scores?.crawlability ?? 0,
              sub: 'Weight: 10%',
              color: 'text-emerald-400',
              activeBorder: 'border-emerald-500 ring-2 ring-emerald-500/30 bg-emerald-950/30',
            },
            {
              key: 'onPage' as const,
              label: 'On-Page SEO',
              value: report.scores?.onPage ?? 0,
              sub: 'Weight: 20%',
              color: 'text-blue-400',
              activeBorder: 'border-blue-500 ring-2 ring-blue-500/30 bg-blue-950/30',
            },
            {
              key: 'technical' as const,
              label: 'Technical SEO',
              value: report.scores?.technical ?? 0,
              sub: 'Weight: 15%',
              color: 'text-amber-400',
              activeBorder: 'border-amber-500 ring-2 ring-amber-500/30 bg-amber-950/30',
            },
            {
              key: 'contentQuality' as const,
              label: 'Content Quality',
              value: report.scores?.contentQuality ?? 0,
              sub: 'Weight: 15%',
              color: 'text-purple-400',
              activeBorder: 'border-purple-500 ring-2 ring-purple-500/30 bg-purple-950/30',
            },
            {
              key: 'security' as const,
              label: 'Security',
              value: report.scores?.security ?? 0,
              sub: 'Weight: 10%',
              color: 'text-teal-400',
              activeBorder: 'border-teal-500 ring-2 ring-teal-500/30 bg-teal-950/30',
            },
          ].map((card) => {
            const isSelected = selectedScoreKey === card.key;
            return (
              <button
                key={card.key}
                type="button"
                onClick={() => setSelectedScoreKey(isSelected ? null : card.key)}
                className={`bg-slate-900 border rounded-xl p-4 text-center transition cursor-pointer hover:border-slate-600 hover:-translate-y-0.5 ${
                  isSelected ? card.activeBorder : 'border-slate-800'
                }`}
              >
                <div className={`text-3xl font-extrabold ${card.color}`}>{card.value}</div>
                <div className="text-[11px] font-semibold text-slate-300 uppercase tracking-wider mt-1">
                  {card.label}
                </div>
                <div className="text-[10px] text-slate-500 mt-0.5">{card.sub}</div>
                <div className="text-[10px] text-indigo-400/90 mt-1.5 font-medium flex items-center justify-center gap-0.5">
                  <span>{isSelected ? 'Hide details' : 'View details'}</span>
                  {isSelected ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                </div>
              </button>
            );
          })}
        </div>

        {/* Expanded Score Detail Drawer */}
        {selectedScoreKey && (() => {
          const allIssues = report.issues || [];
          const pagesList = report.pages || [];
          const avgWords =
            pagesList.length > 0
              ? Math.round(
                  pagesList.reduce((acc: number, p: any) => acc + (p.content?.wordCount || 0), 0) /
                    pagesList.length
                )
              : 0;

          const detailConfig: Record<
            'overall' | 'crawlability' | 'onPage' | 'technical' | 'contentQuality' | 'security',
            {
              title: string;
              score: number;
              description: string;
              metrics: Array<{ label: string; value: string }>;
              issues: any[];
              jumpCategory: string;
            }
          > = {
            overall: {
              title: 'Overall SEO Health Breakdown',
              score: report.scores?.overall ?? 0,
              description:
                'Weighted aggregate across Crawlability (10%), Indexability (10%), On-Page SEO (20%), Technical SEO (15%), Content Quality (15%), Security (10%), Accessibility (10%), and Performance (10%).',
              metrics: [
                { label: 'Grade', value: report.scores?.grade || 'N/A' },
                { label: 'Total Issues', value: `${allIssues.length} detected` },
                { label: 'Indexability', value: `${report.scores?.indexability ?? 0}/100` },
                { label: 'Accessibility', value: `${report.scores?.accessibility ?? 0}/100` },
              ],
              issues: allIssues.slice(0, 6),
              jumpCategory: 'all',
            },
            crawlability: {
              title: 'Crawlability Diagnostics (Weight: 10%)',
              score: report.scores?.crawlability ?? 0,
              description:
                'Measures whether Googlebot, Bingbot, and crawlers can access pages cleanly without 4xx/5xx server errors or robots.txt blocks.',
              metrics: [
                { label: 'Pages Crawled', value: `${report.totals?.crawledPages ?? pagesList.length}` },
                { label: 'robots.txt', value: report.robotsTxt?.exists ? 'Found & Valid' : 'Missing / Inaccessible' },
                { label: 'Failed URLs', value: `${report.totals?.failedUrls ?? 0}` },
                { label: 'Avg Response', value: `${report.totals?.averageResponseTimeMs ?? 0} ms` },
              ],
              issues: allIssues.filter((i: any) => i.category === 'Crawlability'),
              jumpCategory: 'Crawlability',
            },
            onPage: {
              title: 'On-Page SEO Diagnostics (Weight: 20%)',
              score: report.scores?.onPage ?? 0,
              description:
                'Evaluates <title> tags, <meta name="description">, H1/H2 heading structure, and keyword relevance across crawled pages.',
              metrics: [
                {
                  label: 'Pages With Title',
                  value: `${pagesList.filter((p: any) => p.metadata?.title).length}/${pagesList.length || 1}`,
                },
                {
                  label: 'Pages With Meta Desc',
                  value: `${pagesList.filter((p: any) => p.metadata?.description).length}/${pagesList.length || 1}`,
                },
                {
                  label: 'Single H1 Pages',
                  value: `${pagesList.filter((p: any) => (p.metadata?.h1?.length || 0) === 1).length}/${pagesList.length || 1}`,
                },
                { label: 'On-Page Issues', value: `${allIssues.filter((i: any) => i.category === 'OnPage').length}` },
              ],
              issues: allIssues.filter((i: any) => i.category === 'OnPage'),
              jumpCategory: 'OnPage',
            },
            technical: {
              title: 'Technical & Structured Data Diagnostics (Weight: 15%)',
              score: report.scores?.technical ?? 0,
              description:
                'Covers canonical tags, XML sitemaps, mobile viewport tags, JSON-LD Schema.org entities, and indexability directives.',
              metrics: [
                { label: 'Valid Sitemaps', value: `${report.sitemaps?.validSitemapCount ?? 0}` },
                { label: 'Sitemap URLs', value: `${report.sitemaps?.totalUrlsListed ?? 0}` },
                { label: 'Indexability Score', value: `${report.scores?.indexability ?? 0}/100` },
                {
                  label: 'Technical Issues',
                  value: `${allIssues.filter((i: any) => ['Technical', 'Indexability', 'StructuredData'].includes(i.category)).length}`,
                },
              ],
              issues: allIssues.filter((i: any) =>
                ['Technical', 'Indexability', 'StructuredData'].includes(i.category)
              ),
              jumpCategory: 'Technical',
            },
            contentQuality: {
              title: 'Content Quality Diagnostics (Weight: 15%)',
              score: report.scores?.contentQuality ?? 0,
              description:
                'Checks page depth, word count (>= 300 words recommended), thin-content warnings, and duplicate content signals.',
              metrics: [
                { label: 'Avg Word Count', value: `${avgWords} words/page` },
                {
                  label: 'Thin Pages (<300w)',
                  value: `${pagesList.filter((p: any) => (p.content?.wordCount || 0) < 300).length}`,
                },
                { label: 'Pages Analyzed', value: `${pagesList.length || 1}` },
                { label: 'Content Issues', value: `${allIssues.filter((i: any) => i.category === 'Content').length}` },
              ],
              issues: allIssues.filter((i: any) => i.category === 'Content'),
              jumpCategory: 'Content',
            },
            security: {
              title: 'Security & Trust Header Diagnostics (Weight: 10%)',
              score: report.scores?.security ?? 0,
              description:
                'Checks HTTPS encryption, Strict-Transport-Security (HSTS), Content-Security-Policy, X-Frame-Options, and X-Content-Type-Options.',
              metrics: [
                {
                  label: 'HTTPS Protocol',
                  value: String(report.websiteUrl || '').startsWith('https://') ? 'Enabled' : 'Not Enforced',
                },
                {
                  label: 'Security Issues',
                  value: `${allIssues.filter((i: any) => i.category === 'Security').length}`,
                },
                { label: 'Category Score', value: `${report.scores?.security ?? 0}/100` },
                { label: 'Impact on SEO', value: 'Direct Ranking Signal' },
              ],
              issues: allIssues.filter((i: any) => i.category === 'Security'),
              jumpCategory: 'Security',
            },
          };

          const activeDetail = detailConfig[selectedScoreKey];
          const barColor =
            activeDetail.score >= 80
              ? 'bg-emerald-500'
              : activeDetail.score >= 50
              ? 'bg-amber-500'
              : 'bg-rose-500';

          return (
            <div className="bg-slate-900 border border-indigo-500/40 rounded-2xl p-6 shadow-2xl space-y-5">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 border-b border-slate-800 pb-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-3">
                    <h3 className="text-lg font-bold text-white">{activeDetail.title}</h3>
                    <span className="text-xs font-mono font-bold px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
                      {activeDetail.score}/100
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">{activeDetail.description}</p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory(activeDetail.jumpCategory);
                      setViewerTab('issues');
                    }}
                    className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
                  >
                    Open in Issues Explorer
                  </button>
                  <button
                    type="button"
                    onClick={handleGeneratePlan}
                    className="px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-xs font-bold text-white transition"
                  >
                    Fix in Improvement Plan
                  </button>
                </div>
              </div>

              {/* Score Progress Bar */}
              <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
                <div
                  className={`h-full ${barColor} transition-all duration-300`}
                  style={{ width: `${Math.min(100, Math.max(4, activeDetail.score))}%` }}
                />
              </div>

              {/* Live Telemetry Metrics */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                {activeDetail.metrics.map((m, idx) => (
                  <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3">
                    <div className="text-[11px] text-slate-400">{m.label}</div>
                    <div className="text-sm font-bold text-white mt-0.5 font-mono">{m.value}</div>
                  </div>
                ))}
              </div>

              {/* Category-Specific Issues & Exact Fixes */}
              <div className="space-y-2.5">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {activeDetail.issues.length > 0
                    ? `Actionable Findings Affecting This Score (${activeDetail.issues.length})`
                    : 'No Major Issues Found in This Category'}
                </div>

                {activeDetail.issues.length > 0 ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeDetail.issues.map((iss: any) => (
                      <div key={iss.id} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-bold text-white">{iss.name}</span>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded border ${
                              iss.severity === 'Critical'
                                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                                : iss.severity === 'High'
                                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                                : 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                            }`}
                          >
                            {iss.severity}
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-400">{iss.explanation}</p>
                        <div className="text-[11px] text-emerald-300 bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-2">
                          <strong>Recommended Fix:</strong> {iss.recommendedSolution}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-xl p-4 text-xs text-emerald-300 flex items-center gap-2">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>All automated checks in this category passed cleanly on the audited pages!</span>
                  </div>
                )}
              </div>
            </div>
          );
        })()}
      </div>

      {/* Interactive Module Navigation Bar (Simplified UI/UX) */}
      <div className="flex flex-wrap border-b border-slate-800 gap-2">
        <button
          onClick={() => setViewerTab('gsc')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'gsc'
              ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-blue-400" />
          <span>1. Search Performance &amp; Keywords</span>
        </button>

        <button
          onClick={() => setViewerTab('offpage')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'offpage'
              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Share2 className="w-4 h-4 text-emerald-400" />
          <span>2. Off-Page &amp; Where to Invest</span>
        </button>

        <button
          onClick={() => setViewerTab('issues')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'issues'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>3. Issues &amp; Fixes ({filteredIssues.length})</span>
        </button>

        <button
          onClick={() => setViewerTab('security')}
          className={`flex items-center gap-2 px-4 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'security'
              ? 'border-teal-500 text-teal-400 bg-teal-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Lock className="w-4 h-4 text-teal-400" />
          <span>4. Security Vault (E2EE)</span>
        </button>
      </div>

      {/* Tab 1: Google Search Console Performance */}
      {viewerTab === 'gsc' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <DownloadReportButton report={report} label="Download SEO Report" showFormats />
          </div>
          <GSCPerformanceView
            targetUrl={report.websiteUrl}
            initialData={report.googleSearchData}
          />
        </div>
      )}

      {/* Tab 2: Off-Page SEO & Referral Sources */}
      {viewerTab === 'offpage' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <DownloadReportButton report={report} label="Download SEO Report" showFormats />
          </div>
          <OffPageSEOView
            targetUrl={report.websiteUrl}
            offPageData={report.offPageData}
            topKeywords={report.googleSearchData?.topKeywords || []}
          />
        </div>
      )}

      {/* Tab 3: Browser-Side E2EE Section */}
      {viewerTab === 'security' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
          <div className="flex items-center gap-2 mb-2">
            <Lock className="w-4 h-4 text-indigo-400" />
            <h2 className="text-sm font-bold text-white uppercase tracking-wider">End-to-End Client Encryption (E2EE)</h2>
          </div>
          <p className="text-xs text-slate-400 mb-4">
            Encrypt this audit report in your browser using WebCrypto AES-256-GCM. The plaintext and passphrase are never sent to the server.
          </p>

          {encryptionSuccess ? (
            <div className="p-3 bg-emerald-950/60 border border-emerald-800 text-emerald-300 text-xs rounded-xl flex items-center gap-2">
              <CheckCircle className="w-4 h-4" />
              <span>Report encrypted and securely stored in encrypted vault.</span>
            </div>
          ) : (
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="password"
                value={passphrase}
                onChange={(e) => setPassphrase(e.target.value)}
                placeholder="Enter client encryption passphrase"
                className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
              <button
                onClick={handleEncryptAndStore}
                disabled={encrypting || !passphrase}
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-xl text-xs font-semibold transition disabled:opacity-50"
              >
                {encrypting ? 'Encrypting...' : 'Encrypt & Persist'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Issues Explorer with Filter Controls */}
      {viewerTab === 'issues' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-white">Detected SEO Issues ({filteredIssues.length})</h2>
            <p className="text-xs text-slate-400">Prioritized checklist with affected URLs and exact implementation instructions.</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <DownloadReportButton report={report} label="Download SEO Report" />
            <select
              value={activeSeverity}
              onChange={(e) => setActiveSeverity(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">All Severities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Low">Low</option>
            </select>

            <select
              value={activeCategory}
              onChange={(e) => setActiveCategory(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 focus:outline-none"
            >
              <option value="all">All Categories</option>
              <option value="Crawlability">Crawlability</option>
              <option value="Indexability">Indexability</option>
              <option value="OnPage">On-Page</option>
              <option value="Technical">Technical</option>
              <option value="Content">Content</option>
              <option value="Security">Security</option>
              <option value="Accessibility">Accessibility</option>
            </select>

            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search issues..."
              className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-slate-300 placeholder-slate-500 focus:outline-none"
            />
          </div>
        </div>

        {/* Issue Cards */}
        <div className="space-y-3">
          {filteredIssues.map((iss: any) => {
            const isExpanded = expandedIssue === iss.id;
            const badgeClass =
              iss.severity === 'Critical'
                ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                : iss.severity === 'High'
                ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                : iss.severity === 'Medium'
                ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30'
                : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';

            return (
              <div
                key={iss.id}
                className="bg-slate-950 border border-slate-800/80 rounded-xl overflow-hidden transition"
              >
                <div
                  onClick={() => setExpandedIssue(isExpanded ? null : iss.id)}
                  className="p-4 flex items-center justify-between cursor-pointer hover:bg-slate-900/40"
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded border ${badgeClass}`}>
                      {iss.severity}
                    </span>
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-900 border border-slate-800 text-slate-400">
                      {iss.category}
                    </span>
                    <span className="text-sm font-semibold text-white">{iss.name}</span>
                  </div>

                  <div className="flex items-center gap-4 text-xs text-slate-400">
                    <span>
                      <strong className="text-slate-200">{iss.affectedCount}</strong> page(s)
                    </span>
                    {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </div>
                </div>

                {isExpanded && (
                  <div className="p-4 pt-0 border-t border-slate-900 space-y-4 bg-slate-900/20 text-xs">
                    <div>
                      <div className="text-slate-400 font-semibold mb-1">Problem & Evidence:</div>
                      <div className="text-slate-300">{iss.explanation}</div>
                    </div>

                    <div>
                      <div className="text-slate-400 font-semibold mb-1">Why It Matters:</div>
                      <div className="text-slate-300">{iss.whyItMatters}</div>
                    </div>

                    <div>
                      <div className="text-indigo-400 font-semibold mb-1">Recommended Solution:</div>
                      <div className="text-slate-200 bg-slate-950 p-3 rounded-lg border border-slate-800">
                        {iss.recommendedSolution}
                      </div>
                    </div>

                    <div>
                      <div className="text-slate-400 font-semibold mb-1">Affected URLs ({iss.affectedUrls.length}):</div>
                      <div className="max-h-32 overflow-y-auto space-y-1 bg-slate-950 p-3 rounded-lg border border-slate-800 font-mono text-[11px] text-slate-400">
                        {iss.affectedUrls.map((u: string, idx: number) => (
                          <div key={idx} className="truncate">{u}</div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}

          {filteredIssues.length === 0 && (
            <div className="text-center py-10 text-xs text-slate-500">
              No issues match the selected filters.
            </div>
          )}
        </div>
      </div>
      )}

      {/* Final Concluding Report Section: All Off-Page, On-Page & Technical SEO Solutions for Business Growth */}
      {report.offPageData?.businessGrowthSolutions && (
        <BusinessGrowthSolutionsSection
          websiteUrl={report.websiteUrl}
          solutions={report.offPageData.businessGrowthSolutions}
        />
      )}

      {/* Bottom Report Download Bar */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 shadow-xl">
        <div>
          <h3 className="text-sm font-bold text-white">Ready to share or archive this SEO audit?</h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Download the complete HTML SEO report, Issues CSV, or JSON dataset for {report.websiteUrl}.
          </p>
        </div>
        <DownloadReportButton report={report} label="DOWNLOAD COMPLETE SEO REPORT" showFormats />
      </div>
    </div>
  );
};
