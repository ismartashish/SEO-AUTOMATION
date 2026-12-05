import React, { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Loader2, Globe, CheckCircle2, ShieldCheck, Activity, AlertCircle, RefreshCw } from 'lucide-react';
import { api, API_BASE } from '../services/api';
import { isStaticMode } from '../services/clientSeoEngine';

export const LiveProgress: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [progress, setProgress] = useState<any>({
    progressPercent: 5,
    currentUrl: 'Initiating crawler & checking security rules...',
    discoveredCount: 0,
    crawledCount: 0,
    remainingCount: 0,
    failedCount: 0,
    phase: 'initializing',
  });
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isNavigatingRef = useRef(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setElapsedSeconds(s => s + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!id || id === 'undefined' || id === 'null') {
      setErrorMessage('Invalid audit ID. The backend API could not be reached — please launch a new audit.');
      return;
    }

    let eventSource: EventSource | null = null;
    let pollInterval: any = null;

    const onAuditCompleted = () => {
      if (isNavigatingRef.current) return;
      isNavigatingRef.current = true;
      if (eventSource) eventSource.close();
      if (pollInterval) clearInterval(pollInterval);
      setProgress((prev: any) => ({ ...prev, progressPercent: 100, phase: 'completed' }));
      setTimeout(() => {
        navigate(`/audits/${id}/report`);
      }, 1000);
    };

    // 1. Setup Server-Sent Events (SSE) only when connected to live Node backend
    const useLocalMode = isStaticMode() || id.startsWith('local_');
    if (!useLocalMode) {
      try {
        const token = localStorage.getItem('accessToken');
        const sseUrl = token && token !== 'null'
          ? `${API_BASE}/audits/${id}/progress?token=${token}`
          : `${API_BASE}/audits/${id}/progress`;
        eventSource = new EventSource(sseUrl);

        eventSource.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            setProgress((prev: any) => ({ ...prev, ...data }));

            if (data.status === 'completed' || data.progressPercent === 100) {
              onAuditCompleted();
            } else if (data.status === 'failed') {
              setErrorMessage(data.error || 'Crawl failed to complete.');
              if (eventSource) eventSource.close();
              if (pollInterval) clearInterval(pollInterval);
            }
          } catch (err) {
            console.error('Error parsing SSE progress:', err);
          }
        };

        eventSource.onerror = () => {
          // Soft error: don't navigate away; fallback polling below will track the job
          if (eventSource) {
            eventSource.close();
            eventSource = null;
          }
        };
      } catch {
        // SSE not available, rely on polling
      }
    }

    // 2. Resilient Polling Fallback
    pollInterval = setInterval(async () => {
      if (isNavigatingRef.current) return;
      try {
        const res = await api.get(`/audits/${id}`);
        const audit = res.data?.audit;
        if (!audit) return;

        if (audit.jobStatus === 'completed') {
          onAuditCompleted();
        } else if (audit.jobStatus === 'failed') {
          setErrorMessage(audit.errorMessage || 'Audit job encountered an error.');
          if (eventSource) eventSource.close();
          if (pollInterval) clearInterval(pollInterval);
        } else if (audit.jobStatus === 'crawling') {
          setProgress((prev: any) => ({
            ...prev,
            phase: 'crawling',
            progressPercent: Math.max(prev.progressPercent, 45),
            currentUrl: prev.currentUrl || audit.rootUrl,
          }));
        } else if (audit.jobStatus === 'analyzing') {
          setProgress((prev: any) => ({
            ...prev,
            phase: 'analyzing',
            progressPercent: Math.max(prev.progressPercent, 85),
            currentUrl: 'Computing SEO algorithms & generating search reports...',
          }));
        }
      } catch (err: any) {
        if (err.response?.status === 404) {
          // If audit not found, server may have restarted
          setErrorMessage('Audit job not found. Please launch a new audit.');
          if (pollInterval) clearInterval(pollInterval);
        }
      }
    }, useLocalMode ? 500 : 1500);

    return () => {
      if (eventSource) eventSource.close();
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [id, navigate]);

  if (errorMessage) {
    return (
      <div className="max-w-2xl mx-auto space-y-6 pt-12">
        <div className="bg-rose-950/40 border border-rose-800 rounded-2xl p-8 text-center space-y-4 shadow-2xl">
          <div className="inline-flex p-3 rounded-2xl bg-rose-500/10 text-rose-400">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-xl font-bold text-white">Audit Encountered an Issue</h2>
          <p className="text-sm text-rose-300 max-w-md mx-auto">{errorMessage}</p>
          <div className="pt-4">
            <button
              onClick={() => navigate('/')}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-sm transition shadow-lg shadow-indigo-600/30"
            >
              <RefreshCw className="w-4 h-4" />
              <span>Back to Dashboard</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 pt-8">
      <div className="text-center space-y-2">
        <div className="inline-flex p-3 rounded-2xl bg-indigo-600/10 border border-indigo-500/20 text-indigo-400 mb-2">
          <Loader2 className="w-8 h-8 animate-spin" />
        </div>
        <h1 className="text-2xl font-bold text-white tracking-tight">Audit In Progress</h1>
        <p className="text-xs text-slate-400 font-mono">Job ID: {id}</p>
      </div>

      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-6 shadow-2xl">
        {/* Progress Bar */}
        <div>
          <div className="flex items-center justify-between text-xs mb-2">
            <span className="text-slate-400 font-medium capitalize">
              Phase: <strong className="text-indigo-400">{progress.phase}</strong>
            </span>
            <span className="text-white font-bold">{progress.progressPercent}%</span>
          </div>
          <div className="w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
            <div
              className="h-full bg-gradient-to-r from-indigo-500 to-indigo-600 transition-all duration-500 ease-out"
              style={{ width: `${progress.progressPercent}%` }}
            ></div>
          </div>
        </div>

        {/* Current URL ticker */}
        <div className="bg-slate-950 border border-slate-800/80 rounded-xl p-4 flex items-center gap-3">
          <Globe className="w-4 h-4 text-indigo-400 shrink-0" />
          <div className="text-xs font-mono text-slate-300 truncate">
            {progress.currentUrl}
          </div>
        </div>

        {/* Metrics Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-2">
          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-white">{progress.discoveredCount}</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold mt-1">Discovered</div>
          </div>
          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-emerald-400">{progress.crawledCount}</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold mt-1">Crawled</div>
          </div>
          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-slate-300">{progress.remainingCount}</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold mt-1">Queued</div>
          </div>
          <div className="bg-slate-950/50 border border-slate-800/80 rounded-xl p-4 text-center">
            <div className="text-2xl font-bold text-indigo-400">{elapsedSeconds}s</div>
            <div className="text-[11px] text-slate-500 uppercase font-semibold mt-1">Elapsed Time</div>
          </div>
        </div>

        {/* Crawler Pipeline Indicators */}
        <div className="pt-4 border-t border-slate-800 space-y-2 text-xs">
          <div className="flex items-center gap-2 text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>SSRF & Domain Rebinding Protections Enforced</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>robots.txt, XML Sitemaps, and llms.txt Analyzed</span>
          </div>
          <div className="flex items-center gap-2 text-slate-400">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>DOM Rendered with Playwright & WCAG Accessibility Evaluated</span>
          </div>
        </div>
      </div>
    </div>
  );
};
