import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { RefreshCw, Share2 } from 'lucide-react';
import {
  OffPageSEOView,
  BusinessGrowthSolutionsSection,
} from '../components/OffPageAndSolutionsView';
import { DownloadReportButton } from '../components/DownloadReportButton';

export const OffPageDashboard: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [offPageData, setOffPageData] = useState<any>(null);
  const [topKeywords, setTopKeywords] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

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
    const fetchOffPage = async () => {
      setLoading(true);
      try {
        const [offRes, gRes] = await Promise.all([
          api.get(`/search/offpage/${selectedAuditId}`),
          api.get(`/search/google/${selectedAuditId}`).catch(() => ({ data: null })),
        ]);
        setOffPageData(offRes.data);
        setTopKeywords(gRes.data?.topKeywords || []);
      } catch (err) {
        console.error('Failed to load Off-Page SEO data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchOffPage();
  }, [selectedAuditId]);

  const currentAudit = audits.find((a) => a._id === selectedAuditId);
  const targetUrl = currentAudit?.rootUrl || 'https://ismartashish.github.io/portfolio/';

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <Share2 className="w-6 h-6 text-emerald-400" />
            <span>Off-Page SEO &amp; Traffic Source Intelligence</span>
          </h1>
          <p className="text-sm text-slate-400 mt-1">
            Discover which websites, mobile apps, social platforms, and backlinks send traffic — plus full growth solutions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedAuditId}
            onChange={(e) => setSelectedAuditId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500"
          >
            {audits.map((a) => (
              <option key={a._id} value={a._id}>
                {a.rootUrl} ({new Date(a.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>

          {selectedAuditId && (
            <DownloadReportButton auditId={selectedAuditId} label="Download SEO Report" showFormats />
          )}
        </div>
      </div>

      {loading && (
        <div className="p-16 text-center space-y-3 bg-slate-900/40 rounded-2xl border border-slate-800">
          <RefreshCw className="w-6 h-6 text-emerald-400 animate-spin mx-auto" />
          <div className="text-xs text-slate-300">Analyzing referring websites, mobile apps, and backlink signals...</div>
        </div>
      )}

      {!loading && offPageData && (
        <>
          <OffPageSEOView targetUrl={targetUrl} offPageData={offPageData} topKeywords={topKeywords} />
          <BusinessGrowthSolutionsSection
            websiteUrl={targetUrl}
            solutions={offPageData.businessGrowthSolutions}
          />
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div className="text-xs text-slate-300">
              <span className="font-bold text-white">Save Off-Page &amp; Business Growth Report:</span> Download the complete SEO audit report including all referral sources and recommendations.
            </div>
            <DownloadReportButton auditId={selectedAuditId} label="Download Complete SEO Report" showFormats />
          </div>
        </>
      )}

      {!loading && audits.length === 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-xs text-slate-400">
          Run an audit from Dashboard or New SEO Audit first to track Off-Page SEO &amp; referral sources.
        </div>
      )}
    </div>
  );
};
