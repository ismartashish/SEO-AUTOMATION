import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { api, API_BASE } from '../services/api';
import { exportClientReport, isStaticMode } from '../services/clientSeoEngine';
import { BrowserCrypto } from '../crypto/webCrypto';
import {
  Download,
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

  const handleExport = (format: 'html' | 'json' | 'csv-issues' | 'csv-urls') => {
    if (isStaticMode() || String(id).startsWith('local_')) {
      exportClientReport(report, format);
      return;
    }
    window.open(`${API_BASE}/audits/${id}/export/${format}`, '_blank');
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

        {/* 2 Prominent Required Action Buttons */}
        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => handleExport('html')}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-semibold uppercase tracking-wider transition"
          >
            <Download className="w-4 h-4 text-indigo-400" />
            <span>DOWNLOAD COMPLETE SEO REPORT</span>
          </button>

          <button
            onClick={handleGeneratePlan}
            disabled={generatingPlan}
            className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold uppercase tracking-wider shadow-lg shadow-indigo-600/30 transition disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4" />
            <span>{generatingPlan ? 'Generating Strategy...' : 'GENERATE SEO IMPROVEMENT PLAN'}</span>
          </button>
        </div>
      </div>

      {/* Score Summary Overview */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-indigo-400">{report.scores?.overall || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Overall Score</div>
          <div className="text-[10px] text-slate-500 mt-0.5">{report.scores?.grade}</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-emerald-400">{report.scores?.crawlability || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Crawlability</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Weight: 10%</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-blue-400">{report.scores?.onPage || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">On-Page SEO</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Weight: 20%</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-amber-400">{report.scores?.technical || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Technical SEO</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Weight: 15%</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-purple-400">{report.scores?.contentQuality || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Content Quality</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Weight: 15%</div>
        </div>
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-4 text-center">
          <div className="text-3xl font-extrabold text-teal-400">{report.scores?.security || 0}</div>
          <div className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider mt-1">Security</div>
          <div className="text-[10px] text-slate-500 mt-0.5">Weight: 10%</div>
        </div>
      </div>

      {/* Interactive Module Navigation Bar */}
      <div className="flex flex-wrap border-b border-slate-800 gap-2">
        <button
          onClick={() => setViewerTab('gsc')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'gsc'
              ? 'border-blue-500 text-blue-400 bg-blue-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <BarChart3 className="w-4 h-4 text-blue-400" />
          <span>Google Search Console & Performance</span>
        </button>

        <button
          onClick={() => setViewerTab('offpage')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'offpage'
              ? 'border-emerald-500 text-emerald-400 bg-emerald-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Share2 className="w-4 h-4 text-emerald-400" />
          <span>Off-Page SEO & Referrals (Websites & Apps)</span>
        </button>

        <button
          onClick={() => setViewerTab('issues')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'issues'
              ? 'border-indigo-500 text-indigo-400 bg-indigo-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-amber-400" />
          <span>Detected SEO Issues ({filteredIssues.length})</span>
        </button>

        <button
          onClick={() => setViewerTab('security')}
          className={`flex items-center gap-2 px-5 py-3 text-xs font-bold uppercase tracking-wider border-b-2 transition ${
            viewerTab === 'security'
              ? 'border-teal-500 text-teal-400 bg-teal-500/10 rounded-t-xl'
              : 'border-transparent text-slate-400 hover:text-slate-200 hover:border-slate-700'
          }`}
        >
          <Lock className="w-4 h-4 text-teal-400" />
          <span>Client E2EE Security Vault</span>
        </button>
      </div>

      {/* Tab 1: Google Search Console Performance */}
      {viewerTab === 'gsc' && (
        <GSCPerformanceView
          targetUrl={report.websiteUrl}
          initialData={report.googleSearchData}
        />
      )}

      {/* Tab 2: Off-Page SEO & Referral Sources */}
      {viewerTab === 'offpage' && (
        <OffPageSEOView
          targetUrl={report.websiteUrl}
          offPageData={report.offPageData}
        />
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
    </div>
  );
};
