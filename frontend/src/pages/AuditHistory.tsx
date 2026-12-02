import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { History, ArrowUpRight, CheckCircle2, AlertCircle } from 'lucide-react';

export const AuditHistory: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchAudits = async () => {
      try {
        const res = await api.get('/audits');
        setAudits(res.data.audits || []);
      } catch (err) {
        console.error('Failed to load history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchAudits();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold text-white tracking-tight">Audit History & Comparisons</h1>
        <p className="text-sm text-slate-400 mt-1">
          Historical log of crawled domains, technical baseline changes, and regression tracking.
        </p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden shadow-xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-slate-800 text-slate-400 bg-slate-950/60">
                <th className="py-3.5 px-4">Website URL</th>
                <th className="py-3.5 px-4">Audit Date</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4">Score</th>
                <th className="py-3.5 px-4">Grade</th>
                <th className="py-3.5 px-4">Pages Crawled</th>
                <th className="py-3.5 px-4">Critical Issues</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {audits.map((a) => (
                <tr key={a._id} className="hover:bg-slate-850 transition">
                  <td className="py-3.5 px-4 font-mono font-medium text-white">{a.rootUrl}</td>
                  <td className="py-3.5 px-4 text-slate-400">{new Date(a.createdAt).toLocaleString()}</td>
                  <td className="py-3.5 px-4">
                    <span className="capitalize px-2 py-0.5 rounded text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      {a.jobStatus}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-indigo-400">
                    {a.scoreSummaries?.overall ? `${a.scoreSummaries.overall}/100` : '—'}
                  </td>
                  <td className="py-3.5 px-4 text-slate-300">{a.scoreSummaries?.grade || '—'}</td>
                  <td className="py-3.5 px-4 text-slate-400">{a.crawlTotals?.crawledPages || 0}</td>
                  <td className="py-3.5 px-4 text-rose-400 font-semibold">{a.crawlTotals?.criticalIssuesCount || 0}</td>
                  <td className="py-3.5 px-4 text-right">
                    <Link
                      to={`/audits/${a._id}/report`}
                      className="inline-flex items-center gap-1 text-indigo-400 hover:text-indigo-300 font-medium"
                    >
                      <span>View Report</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </td>
                </tr>
              ))}
              {audits.length === 0 && !loading && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-500">
                    No historical audits recorded.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
