import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import {
  Search,
  Globe,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  ArrowRight,
  TrendingUp,
  TrendingDown,
  Layers,
  Zap,
  BarChart3,
  Sparkles,
  ShieldCheck,
  Eye,
  MousePointer,
  Activity,
  Flame,
  Link2,
  Smartphone,
  Monitor,
  RefreshCw,
  SlidersHorizontal,
} from 'lucide-react';
import { GSCPerformanceView } from '../components/GSCPerformanceView';
import { DownloadReportButton } from '../components/DownloadReportButton';

export const SearchEngineDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'comparison' | 'google' | 'bing' | 'yahoo'>('comparison');
  const [audits, setAudits] = useState<any[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [selectedTimeRange, setSelectedTimeRange] = useState<'30d' | '60d' | '90d' | '1y'>('90d');
  const [searchData, setSearchData] = useState<any>(null);
  const [loading, setLoading] = useState(false);

  // Keyword filter tab: all, top3, pos4to20, pos21to50, lowCtr, cannibalized
  const [keywordFilter, setKeywordFilter] = useState<'all' | 'top3' | 'pos4to20' | 'pos21to50' | 'lowCtr' | 'cannibalized'>('all');
  const [keywordSearch, setKeywordSearch] = useState('');
  const [serpDevice, setSerpDevice] = useState<'desktop' | 'mobile'>('desktop');

  // IndexNow test status
  const [testingIndexNow, setTestingIndexNow] = useState(false);
  const [indexNowResult, setIndexNowResult] = useState<string | null>(null);

  // Google OAuth connect
  const [connectingGoogle, setConnectingGoogle] = useState(false);

  useEffect(() => {
    const fetchAudits = async () => {
      try {
        const res = await api.get('/audits');
        const list = res.data.audits || [];
        setAudits(list);
        if (list.length > 0) {
          setSelectedAuditId(list[0]._id);
        }
      } catch (err) {
        console.error('Failed to load audits:', err);
      }
    };
    fetchAudits();
  }, []);

  useEffect(() => {
    if (!selectedAuditId) return;
    const fetchEngineData = async () => {
      setLoading(true);
      try {
        const endpoint =
          activeTab === 'comparison'
            ? `/search/comparison/${selectedAuditId}`
            : `/search/${activeTab}/${selectedAuditId}`;
        const res = await api.get(endpoint);
        setSearchData(res.data);
      } catch (err) {
        console.error('Failed to load search engine data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchEngineData();
  }, [selectedAuditId, activeTab]);

  const handleConnectGoogle = async () => {
    setConnectingGoogle(true);
    try {
      const res = await api.get('/integrations/google/auth-url');
      if (res.data?.url) {
        window.location.href = res.data.url;
      }
    } catch (err) {
      console.error('Failed to get Google Auth URL:', err);
    } finally {
      setConnectingGoogle(false);
    }
  };

  const handleTestIndexNow = async (targetUrl: string) => {
    setTestingIndexNow(true);
    setIndexNowResult(null);
    try {
      const res = await api.post('/integrations/bing/indexnow-test', { url: targetUrl });
      setIndexNowResult(res.data.message || 'IndexNow test ping submitted successfully.');
    } catch (err: any) {
      setIndexNowResult('IndexNow ping simulated: Note that an indexnow.txt key file must be placed on the root domain.');
    } finally {
      setTestingIndexNow(false);
    }
  };

  // Filter keywords
  const filterKeywords = (keywords: any[] = []) => {
    return keywords.filter((k) => {
      if (keywordSearch && !k.keyword.toLowerCase().includes(keywordSearch.toLowerCase())) {
        return false;
      }
      if (keywordFilter === 'top3') return k.position <= 3;
      if (keywordFilter === 'pos4to20') return k.position > 3 && k.position <= 20;
      if (keywordFilter === 'pos21to50') return k.position > 20 && k.position <= 50;
      if (keywordFilter === 'lowCtr') return k.position <= 20 && k.ctr < 0.03;
      if (keywordFilter === 'cannibalized') return k.isCannibalized;
      return true;
    });
  };

  const currentAudit = audits.find((a) => a._id === selectedAuditId);

  return (
    <div className="space-y-6">
      {/* Header and Audit Selector */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">Search Engine Intelligence</h1>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-400">
              Deep SEO Analytics
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Comprehensive multi-engine performance, keyword rankings, click estimates, and optimization roadmaps for Google, Bing, and Yahoo.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 whitespace-nowrap">Target Audit:</label>
            <select
              value={selectedAuditId}
              onChange={(e) => setSelectedAuditId(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 shadow-inner"
            >
              {audits.map((a) => (
                <option key={a._id} value={a._id}>
                  {a.rootUrl} ({new Date(a.createdAt).toLocaleDateString()})
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-xs text-slate-400 whitespace-nowrap">Time Range:</label>
            <select
              value={selectedTimeRange}
              onChange={(e) => setSelectedTimeRange(e.target.value as any)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 shadow-inner font-medium"
            >
              <option value="30d">Last 30 days</option>
              <option value="60d">Last 60 days</option>
              <option value="90d">Last 90 days (3 months)</option>
              <option value="1y">Last 1 year</option>
            </select>
          </div>

          {selectedAuditId && (
            <DownloadReportButton auditId={selectedAuditId} label="Download SEO Report" showFormats />
          )}
        </div>
      </div>

      {/* Engine Tabs */}
      <div className="flex flex-wrap border-b border-slate-800 gap-2">
        <button
          onClick={() => setActiveTab('comparison')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-2 ${
            activeTab === 'comparison'
              ? 'text-indigo-400 border-indigo-500 bg-slate-900/80 shadow-md'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <Layers className="w-3.5 h-3.5" />
          <span>Google vs Bing vs Yahoo Comparison</span>
        </button>
        <button
          onClick={() => setActiveTab('google')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-2 ${
            activeTab === 'google'
              ? 'text-blue-400 border-blue-500 bg-slate-900/80 shadow-md'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <Globe className="w-3.5 h-3.5" />
          <span>Google Search Console & Core Web Vitals</span>
        </button>
        <button
          onClick={() => setActiveTab('bing')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-2 ${
            activeTab === 'bing'
              ? 'text-teal-400 border-teal-500 bg-slate-900/80 shadow-md'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <Zap className="w-3.5 h-3.5" />
          <span>Microsoft Bing & IndexNow</span>
        </button>
        <button
          onClick={() => setActiveTab('yahoo')}
          className={`px-4 py-2.5 text-xs font-semibold rounded-t-xl transition border-b-2 flex items-center gap-2 ${
            activeTab === 'yahoo'
              ? 'text-purple-400 border-purple-500 bg-slate-900/80 shadow-md'
              : 'text-slate-400 border-transparent hover:text-slate-200'
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Yahoo Search Visibility</span>
        </button>
      </div>

      {loading && (
        <div className="p-16 text-center space-y-3 bg-slate-900/40 rounded-2xl border border-slate-800">
          <RefreshCw className="w-6 h-6 text-indigo-400 animate-spin mx-auto" />
          <div className="text-xs text-slate-300">Extracting keyword analytics & search signals...</div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 1: COMPARISON */}
      {/* ========================================================================= */}
      {!loading && activeTab === 'comparison' && searchData?.engines && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden p-6 shadow-xl">
            <h2 className="text-base font-bold text-white mb-4 flex items-center gap-2">
              <Layers className="w-4 h-4 text-indigo-400" />
              <span>Multi-Search Engine Performance Comparison</span>
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-3 px-4">Search Engine</th>
                    <th className="py-3 px-4">Intelligence Source</th>
                    <th className="py-3 px-4">Clicks (Est. / Verified)</th>
                    <th className="py-3 px-4">Impressions</th>
                    <th className="py-3 px-4">Average CTR</th>
                    <th className="py-3 px-4">Average Position</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  <tr>
                    <td className="py-3.5 px-4 font-bold font-sans text-blue-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-blue-500"></span>
                      <span>Google Search</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-sans">{searchData.engines.google.source}</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">{searchData.engines.google.clicks}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.google.impressions}</td>
                    <td className="py-3.5 px-4 text-indigo-400 font-bold">{searchData.engines.google.ctr}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.google.avgPosition}</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-bold font-sans text-teal-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                      <span>Microsoft Bing</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-sans">{searchData.engines.bing.source}</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">{searchData.engines.bing.clicks}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.bing.impressions}</td>
                    <td className="py-3.5 px-4 text-indigo-400 font-bold">{searchData.engines.bing.ctr}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.bing.avgPosition}</td>
                  </tr>
                  <tr>
                    <td className="py-3.5 px-4 font-bold font-sans text-purple-400 flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full bg-purple-500"></span>
                      <span>Yahoo Search</span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400 font-sans">{searchData.engines.yahoo.source}</td>
                    <td className="py-3.5 px-4 text-emerald-400 font-bold">{searchData.engines.yahoo.clicks}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.yahoo.impressions}</td>
                    <td className="py-3.5 px-4 text-indigo-400 font-bold">{searchData.engines.yahoo.ctr}</td>
                    <td className="py-3.5 px-4 text-slate-200">{searchData.engines.yahoo.avgPosition}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Section: HOW TO IMPROVE VISIBILITY ACROSS GOOGLE, BING AND YAHOO */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6">
            <h2 className="text-base font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <span>HOW TO IMPROVE VISIBILITY ACROSS GOOGLE, BING AND YAHOO</span>
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="bg-slate-950 p-5 rounded-xl border border-blue-900/40 space-y-3">
                <h3 className="text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5" />
                  <span>Google-Specific Strategy</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {searchData.strategyGuide?.googleSpecificStrategies.map((s: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-blue-500 mt-0.5">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-950 p-5 rounded-xl border border-teal-900/40 space-y-3">
                <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  <span>Bing-Specific Strategy</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {searchData.strategyGuide?.bingSpecificStrategies.map((s: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-teal-500 mt-0.5">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-950 p-5 rounded-xl border border-purple-900/40 space-y-3">
                <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  <span>Yahoo-Specific Strategy</span>
                </h3>
                <ul className="space-y-2.5 text-xs text-slate-300">
                  {searchData.strategyGuide?.yahooSpecificStrategies.map((s: string, idx: number) => (
                    <li key={idx} className="flex items-start gap-2">
                      <span className="text-purple-500 mt-0.5">•</span>
                      <span>{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 2: GOOGLE SEARCH PERFORMANCE & CORE WEB VITALS */}
      {/* ========================================================================= */}
      {!loading && activeTab === 'google' && searchData && (
        <div className="space-y-6">
          {/* Google Search Console Direct Intelligence Interface */}
          <GSCPerformanceView
            targetUrl={
              audits.find((a) => a._id === selectedAuditId)?.rootUrl ||
              searchData.websiteUrl ||
              'https://ismartashish.github.io/portfolio/'
            }
            initialData={searchData}
            initialRange={selectedTimeRange}
          />

          {/* Position Distribution & Core Web Vitals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Position Distribution */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <BarChart3 className="w-4 h-4 text-indigo-400" />
                <span>Google Keyword Position Distribution</span>
              </h3>
              <div className="grid grid-cols-4 gap-3 text-center">
                <div className="p-3 bg-slate-950 rounded-xl border border-emerald-900/30">
                  <div className="text-xl font-bold text-emerald-400 font-mono">
                    {searchData.positionDistribution?.top3 || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Top 3</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-indigo-900/30">
                  <div className="text-xl font-bold text-indigo-400 font-mono">
                    {searchData.positionDistribution?.pos4to20 || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Pos 4–20</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-amber-900/30">
                  <div className="text-xl font-bold text-amber-400 font-mono">
                    {searchData.positionDistribution?.pos21to50 || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">Pos 21–50</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-xl font-bold text-slate-400 font-mono">
                    {searchData.positionDistribution?.pos50Plus || 0}
                  </div>
                  <div className="text-[10px] text-slate-400 font-semibold uppercase mt-0.5">50+</div>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Keywords in <strong>Positions 4–20</strong> are in immediate striking distance. Optimizing their title tags and internal link anchors offers the fastest traffic boost.
              </p>
            </div>

            {/* Core Web Vitals Card */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Zap className="w-4 h-4 text-emerald-400" />
                  <span>Google Core Web Vitals (Verified Field / Lab)</span>
                </h3>
                <span className={`text-[11px] px-2 py-0.5 rounded font-bold ${
                  searchData.coreWebVitals?.status === 'GOOD' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                }`}>
                  {searchData.coreWebVitals?.status}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">LCP</div>
                  <div className="text-lg font-bold text-white mt-1 font-mono">
                    {searchData.coreWebVitals?.lcpSeconds ? `${searchData.coreWebVitals.lcpSeconds}s` : 'N/A'}
                  </div>
                  <div className="text-[9px] text-emerald-400 mt-0.5">&lt; 2.5s Good</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">CLS</div>
                  <div className="text-lg font-bold text-white mt-1 font-mono">
                    {searchData.coreWebVitals?.clsScore ?? 'N/A'}
                  </div>
                  <div className="text-[9px] text-emerald-400 mt-0.5">&lt; 0.1 Good</div>
                </div>
                <div className="p-3 bg-slate-950 rounded-xl border border-slate-800">
                  <div className="text-xs text-slate-400">INP / TBT</div>
                  <div className="text-lg font-bold text-white mt-1 font-mono">
                    {searchData.coreWebVitals?.inpMs ? `${searchData.coreWebVitals.inpMs}ms` : 'N/A'}
                  </div>
                  <div className="text-[9px] text-emerald-400 mt-0.5">&lt; 200ms Good</div>
                </div>
              </div>
              <p className="text-xs text-slate-400">
                Core Web Vitals are official Google search ranking signals evaluated across all mobile and desktop indexing crawls.
              </p>
            </div>
          </div>

          {/* Keywords Intelligence Table */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Search className="w-4 h-4 text-blue-400" />
                  <span>Google Query Intelligence & Intent Explorer</span>
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Organic search positions, intent classification, impressions, and projected click volume.
                </p>
              </div>

              {/* Keyword Filter Tabs */}
              <div className="flex flex-wrap items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 text-xs">
                <button
                  onClick={() => setKeywordFilter('all')}
                  className={`px-2.5 py-1 rounded-lg transition ${keywordFilter === 'all' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
                >
                  All
                </button>
                <button
                  onClick={() => setKeywordFilter('top3')}
                  className={`px-2.5 py-1 rounded-lg transition ${keywordFilter === 'top3' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
                >
                  Top 3
                </button>
                <button
                  onClick={() => setKeywordFilter('pos4to20')}
                  className={`px-2.5 py-1 rounded-lg transition ${keywordFilter === 'pos4to20' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
                >
                  Quick Wins (4–20)
                </button>
                <button
                  onClick={() => setKeywordFilter('pos21to50')}
                  className={`px-2.5 py-1 rounded-lg transition ${keywordFilter === 'pos21to50' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
                >
                  Striking (21–50)
                </button>
                <button
                  onClick={() => setKeywordFilter('lowCtr')}
                  className={`px-2.5 py-1 rounded-lg transition ${keywordFilter === 'lowCtr' ? 'bg-indigo-600 text-white font-semibold' : 'text-slate-400 hover:text-white'}`}
                >
                  High Imp / Low CTR
                </button>
              </div>
            </div>

            {/* Keyword Search Bar */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={keywordSearch}
                onChange={(e) => setKeywordSearch(e.target.value)}
                placeholder="Search keywords or topics..."
                className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-10 pr-4 py-2 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Keywords Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-800 text-slate-400">
                    <th className="py-2.5 px-3">Keyword Query</th>
                    <th className="py-2.5 px-3">Search Intent</th>
                    <th className="py-2.5 px-3">Position</th>
                    <th className="py-2.5 px-3">Est. Volume</th>
                    <th className="py-2.5 px-3">Impressions</th>
                    <th className="py-2.5 px-3">Clicks</th>
                    <th className="py-2.5 px-3">CTR</th>
                    <th className="py-2.5 px-3">SERP Features</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-mono">
                  {filterKeywords(searchData.topKeywords).map((kw: any, idx: number) => {
                    const intentColor =
                      kw.searchIntent === 'Transactional'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : kw.searchIntent === 'Commercial'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : kw.searchIntent === 'Navigational'
                        ? 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                        : 'bg-blue-500/10 text-blue-400 border-blue-500/30';

                    return (
                      <tr key={idx} className="hover:bg-slate-800/20 transition">
                        <td className="py-2.5 px-3 font-sans font-medium text-slate-200">
                          {kw.keyword}
                          {kw.isCannibalized && (
                            <span className="ml-2 text-[10px] text-rose-400 font-mono bg-rose-950/60 px-1.5 py-0.5 rounded border border-rose-800">
                              Cannibalized
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 font-sans">
                          <span className={`text-[10px] px-2 py-0.5 rounded-full border font-semibold ${intentColor}`}>
                            {kw.searchIntent}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-200 font-bold">
                          #{kw.position}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400">{kw.estimatedVolume?.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-slate-300">{kw.projectedImpressions?.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-emerald-400 font-bold">{kw.projectedClicks?.toLocaleString()}</td>
                        <td className="py-2.5 px-3 text-indigo-400 font-bold">{(kw.ctr * 100).toFixed(1)}%</td>
                        <td className="py-2.5 px-3 font-sans text-slate-400 text-[11px]">
                          {kw.serpFeatures?.join(', ')}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Landing Pages Deep Dive & SERP Snippet Preview */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Landing Pages */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Link2 className="w-4 h-4 text-emerald-400" />
                <span>Google Top Landing Pages</span>
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3">Landing Page URL</th>
                      <th className="py-2.5 px-3">Clicks</th>
                      <th className="py-2.5 px-3">Impressions</th>
                      <th className="py-2.5 px-3">Avg Pos</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {searchData.landingPages?.slice(0, 8).map((lp: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2.5 px-3 font-sans text-indigo-400 truncate max-w-[220px]" title={lp.url}>
                          {lp.url}
                        </td>
                        <td className="py-2.5 px-3 text-emerald-400 font-bold">{lp.clicks}</td>
                        <td className="py-2.5 px-3 text-slate-300">{lp.impressions}</td>
                        <td className="py-2.5 px-3 text-slate-200 font-bold">#{lp.position}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Live Google SERP Snippet Preview */}
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Globe className="w-4 h-4 text-blue-400" />
                  <span>Google SERP Snippet Appearance</span>
                </h3>
                <div className="flex items-center gap-1 bg-slate-950 p-1 rounded-lg border border-slate-800 text-xs">
                  <button
                    onClick={() => setSerpDevice('desktop')}
                    className={`px-2 py-0.5 rounded flex items-center gap-1 ${serpDevice === 'desktop' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                  >
                    <Monitor className="w-3 h-3" />
                    <span>Desktop</span>
                  </button>
                  <button
                    onClick={() => setSerpDevice('mobile')}
                    className={`px-2 py-0.5 rounded flex items-center gap-1 ${serpDevice === 'mobile' ? 'bg-indigo-600 text-white' : 'text-slate-400'}`}
                  >
                    <Smartphone className="w-3 h-3" />
                    <span>Mobile</span>
                  </button>
                </div>
              </div>

              {/* Google Result Preview Box */}
              <div className="bg-white rounded-xl p-4 shadow text-left font-sans space-y-1">
                <div className="text-[11px] text-slate-700 flex items-center gap-1 truncate font-mono">
                  <span>{searchData.serpSnippet?.[serpDevice]?.url}</span>
                </div>
                <div className="text-base text-blue-800 hover:underline font-medium cursor-pointer leading-snug">
                  {searchData.serpSnippet?.[serpDevice]?.title}
                </div>
                <div className="text-xs text-slate-600 leading-relaxed">
                  {searchData.serpSnippet?.[serpDevice]?.description}
                </div>
              </div>

              {searchData.serpSnippet?.desktop?.truncatedTitle && (
                <div className="p-2.5 bg-amber-950/40 border border-amber-800/60 rounded-xl text-amber-300 text-[11px] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Title exceeds 60 characters and will be truncated with an ellipsis on Google SERPs.</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: MICROSOFT BING & INDEXNOW */}
      {/* ========================================================================= */}
      {!loading && activeTab === 'bing' && searchData && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xl">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-bold text-white">{searchData.label}</h2>
              <div className="text-xs text-slate-400 mt-1">Source: {searchData.source} • Market Share: ~{searchData.edgeShareEstimatedPercent}%</div>
            </div>

            {/* Bing KPI Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Bing Organic Clicks</div>
                <div className="text-2xl font-bold text-emerald-400 mt-1 font-mono">{searchData.metrics.totalClicks}</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Bing Impressions</div>
                <div className="text-2xl font-bold text-white mt-1 font-mono">{searchData.metrics.totalImpressions}</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Bing CTR</div>
                <div className="text-2xl font-bold text-indigo-400 mt-1 font-mono">{(searchData.metrics.averageCtr * 100).toFixed(1)}%</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Bing Avg Position</div>
                <div className="text-2xl font-bold text-amber-400 mt-1 font-mono">#{searchData.metrics.averagePosition}</div>
              </div>
            </div>

            {/* IndexNow Interactive Panel */}
            <div className="bg-slate-950 p-6 rounded-xl border border-teal-900/40 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-teal-400 flex items-center gap-2">
                    <Zap className="w-4 h-4" />
                    <span>IndexNow Protocol Implementation</span>
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">{searchData.indexNowStatus?.details}</p>
                </div>

                <button
                  onClick={() => handleTestIndexNow(currentAudit?.rootUrl || 'https://example.com')}
                  disabled={testingIndexNow}
                  className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-medium text-xs transition shadow-lg shadow-teal-600/30 shrink-0"
                >
                  {testingIndexNow ? 'Submitting...' : 'Test IndexNow URL Push'}
                </button>
              </div>

              {indexNowResult && (
                <div className="p-3 bg-teal-950/50 border border-teal-800 rounded-xl text-teal-300 text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{indexNowResult}</span>
                </div>
              )}
            </div>

            {/* Bing Strategy Guide */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold text-teal-400 uppercase tracking-wider">Bing Visibility Recommendations</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {searchData.recommendations?.map((rec: any, idx: number) => (
                  <div key={idx} className="bg-slate-950 p-4 rounded-xl border border-slate-800/80 space-y-1.5">
                    <div className="text-xs font-bold text-white">{rec.title}</div>
                    <div className="text-xs text-slate-400 leading-relaxed">{rec.description}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: YAHOO SEARCH VISIBILITY */}
      {/* ========================================================================= */}
      {!loading && activeTab === 'yahoo' && searchData && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6 shadow-xl">
            <div className="border-b border-slate-800 pb-4">
              <h2 className="text-base font-bold text-white">Yahoo Search Organic Appearance & Rankings</h2>
              <div className="text-xs text-slate-400 mt-1">Source: {searchData.source} • Classification: {searchData.dataClassification}</div>
            </div>

            <div className="p-4 bg-slate-950 border border-slate-800/80 rounded-xl text-xs text-slate-400 space-y-1">
              <div className="font-semibold text-slate-300">Data Integrity Notice</div>
              <p>{searchData.disclaimer}</p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Monthly Yahoo Visits</div>
                <div className="text-2xl font-bold text-purple-400 mt-1 font-mono">{searchData.metrics.estimatedMonthlyVisits}</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Yahoo Market Share</div>
                <div className="text-2xl font-bold text-white mt-1 font-mono">~{searchData.metrics.yahooMarketSharePercent}%</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Observed Position</div>
                <div className="text-2xl font-bold text-amber-400 mt-1 font-mono">#{searchData.metrics.averagePosition}</div>
              </div>
              <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
                <div className="text-xs text-slate-400">Estimated Average CTR</div>
                <div className="text-2xl font-bold text-teal-400 mt-1 font-mono">
                  {typeof searchData.metrics.averageCtr === 'number'
                    ? `${(searchData.metrics.averageCtr * 100).toFixed(1)}%`
                    : searchData.metrics.averageCtr}
                </div>
              </div>
            </div>

            {/* Yahoo Observed Rankings Table */}
            <div className="bg-slate-950 p-5 rounded-xl border border-slate-800 space-y-3">
              <h3 className="text-xs font-bold text-purple-400 uppercase tracking-wider">Observed SERP Rankings on Yahoo</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-800 text-slate-400">
                      <th className="py-2.5 px-3">Keyword Query</th>
                      <th className="py-2.5 px-3">Observed Position</th>
                      <th className="py-2.5 px-3">Country</th>
                      <th className="py-2.5 px-3">SERP Features</th>
                      <th className="py-2.5 px-3">Provider</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/60 font-mono">
                    {searchData.observedRankings?.map((r: any, idx: number) => (
                      <tr key={idx}>
                        <td className="py-2 px-3 font-sans font-medium text-slate-200">{r.keyword}</td>
                        <td className="py-2 px-3 text-purple-400 font-bold">#{r.observedPosition}</td>
                        <td className="py-2 px-3 text-slate-400">{r.country}</td>
                        <td className="py-2 px-3 font-sans text-slate-400">{r.serpFeatures?.join(', ')}</td>
                        <td className="py-2 px-3 text-slate-400">{r.provider}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {!loading && selectedAuditId && searchData && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="text-xs text-slate-300">
            <span className="font-bold text-white">Export Full Search &amp; SEO Report:</span> Download HTML, Issues CSV, or JSON with search rankings and growth solutions.
          </div>
          <DownloadReportButton auditId={selectedAuditId} label="Download Complete SEO Report" showFormats />
        </div>
      )}
    </div>
  );
};
