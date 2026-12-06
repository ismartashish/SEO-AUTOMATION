import React, { useState } from 'react';
import { Download, Loader2, Check } from 'lucide-react';
import { api } from '../services/api';
import { exportClientReport } from '../services/clientSeoEngine';

interface DownloadReportButtonProps {
  auditId?: string;
  report?: any;
  label?: string;
  showFormats?: boolean;
  className?: string;
}

export const DownloadReportButton: React.FC<DownloadReportButtonProps> = ({
  auditId,
  report: initialReport,
  label = 'Download SEO Report',
  showFormats = false,
  className = '',
}) => {
  const [downloading, setDownloading] = useState<string | null>(null);
  const [savedFormat, setSavedFormat] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleDownload = async (format: 'html' | 'json' | 'csv-issues' | 'csv-urls') => {
    if (!initialReport && !auditId) return;
    setError(null);
    setDownloading(format);
    try {
      let reportData = initialReport;
      if (!reportData && auditId) {
        const res = await api.get(`/audits/${auditId}/report`);
        reportData = res.data?.report || res.data;
      }
      if (!reportData) {
        throw new Error('Report data not available yet.');
      }
      exportClientReport(reportData, format);
      setSavedFormat(format);
      setTimeout(() => setSavedFormat(null), 2500);
    } catch (err: any) {
      console.error('Failed to download SEO report:', err);
      setError(err?.response?.data?.error || 'Could not download report');
      setTimeout(() => setError(null), 3500);
    } finally {
      setDownloading(null);
    }
  };

  const disabled = (!initialReport && !auditId) || downloading !== null;

  return (
    <div className={`inline-flex flex-wrap items-center gap-2 ${className}`}>
      <button
        type="button"
        onClick={() => handleDownload('html')}
        disabled={disabled}
        className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/25 transition disabled:opacity-50"
      >
        {downloading === 'html' ? (
          <Loader2 className="w-4 h-4 animate-spin" />
        ) : savedFormat === 'html' ? (
          <Check className="w-4 h-4" />
        ) : (
          <Download className="w-4 h-4" />
        )}
        <span>{savedFormat === 'html' ? 'SEO Report Downloaded' : label}</span>
      </button>

      {showFormats && (
        <>
          <button
            type="button"
            onClick={() => handleDownload('csv-issues')}
            disabled={disabled}
            title="Download Issues CSV"
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50"
          >
            {downloading === 'csv-issues' ? 'Saving...' : savedFormat === 'csv-issues' ? 'CSV Saved' : 'Issues CSV'}
          </button>
          <button
            type="button"
            onClick={() => handleDownload('json')}
            disabled={disabled}
            title="Download Complete JSON Report"
            className="px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-xs font-semibold uppercase tracking-wider transition disabled:opacity-50"
          >
            {downloading === 'json' ? 'Saving...' : savedFormat === 'json' ? 'JSON Saved' : 'JSON'}
          </button>
        </>
      )}

      {error && <span className="text-[11px] text-rose-400">{error}</span>}
    </div>
  );
};
