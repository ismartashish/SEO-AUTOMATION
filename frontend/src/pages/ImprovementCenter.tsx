import React, { useState, useEffect } from 'react';
import { api } from '../services/api';
import { DownloadReportButton } from '../components/DownloadReportButton';
import {
  CheckSquare,
  Clock,
  CheckCircle2,
  AlertCircle,
  Calendar,
  User,
  ShieldCheck,
  RefreshCw,
  Plus,
  Sparkles,
  Layers,
  ArrowRight,
  Filter,
  Check,
  Search,
} from 'lucide-react';

export const ImprovementCenter: React.FC = () => {
  const [audits, setAudits] = useState<any[]>([]);
  const [selectedAuditId, setSelectedAuditId] = useState<string>('');
  const [plan, setPlan] = useState<any>(null);
  const [tasks, setTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [viewMode, setViewMode] = useState<'kanban' | 'timeline'>('kanban');
  const [selectedRole, setSelectedRole] = useState<string>('All');
  const [selectedPriority, setSelectedPriority] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState<string>('');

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

  const fetchTasksForAudit = async (auditId: string) => {
    if (!auditId) return;
    setLoading(true);
    try {
      const res = await api.get(`/improvement/plan/${auditId}`);
      if (res.data?.tasks && res.data.tasks.length > 0) {
        setPlan(res.data.plan);
        setTasks(res.data.tasks);
      } else {
        // Auto-generate if empty
        await handleGeneratePlan(auditId);
      }
    } catch {
      // Auto-generate on 404/failure
      await handleGeneratePlan(auditId);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedAuditId) {
      fetchTasksForAudit(selectedAuditId);
    }
  }, [selectedAuditId]);

  const handleGeneratePlan = async (auditId?: string) => {
    const targetId = auditId || selectedAuditId;
    if (!targetId) return;
    setGenerating(true);
    try {
      const res = await api.post(`/audits/${targetId}/improvement-plan`);
      if (res.data?.tasks) {
        setPlan(res.data.plan || res.data);
        setTasks(res.data.tasks);
      } else {
        const fetchRes = await api.get(`/improvement/plan/${targetId}`);
        setPlan(fetchRes.data.plan);
        setTasks(fetchRes.data.tasks || []);
      }
    } catch (err) {
      console.error('Failed to generate plan:', err);
    } finally {
      setGenerating(false);
    }
  };

  const handleUpdateStatus = async (taskId: string, newStatus: string) => {
    try {
      await api.patch(`/improvement/task/${taskId}`, { status: newStatus });
      setTasks(prev =>
        prev.map(t => (t._id === taskId || t.taskId === taskId ? { ...t, status: newStatus } : t))
      );
    } catch (err) {
      console.error('Failed to update task status:', err);
    }
  };

  const filteredTasks = tasks.filter(t => {
    if (selectedRole !== 'All' && t.assignedRole !== selectedRole) return false;
    if (selectedPriority !== 'All' && t.priority !== selectedPriority) return false;
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      const matchTitle = (t.title || '').toLowerCase().includes(q);
      const matchInst = (t.exactInstructions || '').toLowerCase().includes(q);
      const matchRole = (t.assignedRole || '').toLowerCase().includes(q);
      return matchTitle || matchInst || matchRole;
    }
    return true;
  });

  const completedCount = tasks.filter(t => t.status === 'completed_by_user' || t.status === 'verified_fixed').length;
  const verifiedCount = tasks.filter(t => t.status === 'verified_fixed').length;
  const criticalCount = tasks.filter(t => t.priority === 'Critical').length;
  const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

  // Group tasks for 30/60/90 day timeline
  const phase1Tasks = tasks.filter(t => t.priority === 'Critical' || t.priority === 'High').slice(0, 4);
  const phase2Tasks = tasks.filter(t => t.priority === 'Medium' || (t.priority === 'High' && !phase1Tasks.includes(t))).slice(0, 4);
  const phase3Tasks = tasks.filter(t => t.priority === 'Growth' || t.priority === 'Low' || (!phase1Tasks.includes(t) && !phase2Tasks.includes(t))).slice(0, 4);

  return (
    <div className="space-y-6 font-sans">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-bold text-white tracking-tight">SEO Strategy & Improvement Center</h1>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30">
              Automated Roadmap
            </span>
          </div>
          <p className="text-sm text-slate-400 mt-1">
            Actionable 30/60/90-day roadmap, task delegation, and subsequent crawl verification.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedAuditId}
            onChange={(e) => setSelectedAuditId(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-indigo-500 shadow-inner"
          >
            {audits.map((a) => (
              <option key={a._id} value={a._id}>
                {a.rootUrl} ({new Date(a.createdAt).toLocaleDateString()})
              </option>
            ))}
          </select>

          <button
            onClick={() => handleGeneratePlan()}
            disabled={generating || loading}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-medium text-xs transition shadow-md disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${generating ? 'animate-spin' : ''}`} />
            <span>{generating ? 'Regenerating...' : 'Regenerate Plan'}</span>
          </button>

          {selectedAuditId && (
            <DownloadReportButton auditId={selectedAuditId} label="Download SEO Report" />
          )}
        </div>
      </div>

      {/* Progress & Summary Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Total Action Tasks</div>
          <div className="text-3xl font-extrabold text-white mt-1.5 font-mono">{tasks.length}</div>
          <div className="text-[11px] text-slate-400 mt-1">Prioritized 30/60/90-day roadmap</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="text-xs text-rose-400 font-semibold uppercase tracking-wider">Critical Priority</div>
          <div className="text-3xl font-extrabold text-rose-400 mt-1.5 font-mono">{criticalCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Immediate blocker fixes</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="text-xs text-emerald-400 font-semibold uppercase tracking-wider">Completed by User</div>
          <div className="text-3xl font-extrabold text-emerald-400 mt-1.5 font-mono">{completedCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">{progressPercent}% roadmap execution</div>
        </div>
        <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-5 shadow-lg">
          <div className="text-xs text-indigo-400 font-semibold uppercase tracking-wider">Verified in Live Crawl</div>
          <div className="text-3xl font-extrabold text-indigo-400 mt-1.5 font-mono">{verifiedCount}</div>
          <div className="text-[11px] text-slate-400 mt-1">Confirmed fixed by crawler</div>
        </div>
      </div>

      {/* View Switcher & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-800 pb-2">
        <div className="flex gap-2">
          <button
            onClick={() => setViewMode('kanban')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              viewMode === 'kanban'
                ? 'text-white bg-indigo-600 shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            Kanban Board ({filteredTasks.length})
          </button>
          <button
            onClick={() => setViewMode('timeline')}
            className={`px-4 py-2 text-xs font-bold rounded-xl transition ${
              viewMode === 'timeline'
                ? 'text-white bg-indigo-600 shadow-md shadow-indigo-600/30'
                : 'text-slate-400 hover:text-white bg-slate-900/60'
            }`}
          >
            30 / 60 / 90-Day Timeline
          </button>
        </div>

        {/* Filter controls */}
        {viewMode === 'kanban' && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search tasks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="bg-slate-950 border border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500"
              />
            </div>

            <select
              value={selectedRole}
              onChange={(e) => setSelectedRole(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Roles</option>
              <option value="Technical SEO">Technical SEO</option>
              <option value="Frontend Developer">Frontend Developer</option>
              <option value="Security Engineer">Security Engineer</option>
              <option value="DevOps / SysAdmin">DevOps / SysAdmin</option>
              <option value="Content Specialist">Content Specialist</option>
            </select>

            <select
              value={selectedPriority}
              onChange={(e) => setSelectedPriority(e.target.value)}
              className="bg-slate-950 border border-slate-800 rounded-xl px-2.5 py-1.5 text-xs text-slate-300 focus:outline-none focus:border-indigo-500"
            >
              <option value="All">All Priorities</option>
              <option value="Critical">Critical</option>
              <option value="High">High</option>
              <option value="Medium">Medium</option>
              <option value="Growth">Growth</option>
            </select>
          </div>
        )}
      </div>

      {/* Loading state */}
      {(loading || generating) && (
        <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-16 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-indigo-400 animate-spin mx-auto" />
          <div className="text-sm font-semibold text-white">Synthesizing 30/60/90-Day SEO Improvement Plan...</div>
          <p className="text-xs text-slate-400">Prioritizing technical fixes, schema deployment, and ranking growth tasks.</p>
        </div>
      )}

      {/* Empty State Fallback with one-click generation */}
      {!loading && !generating && tasks.length === 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-12 text-center text-slate-400 space-y-4">
          <CheckSquare className="w-12 h-12 mx-auto text-indigo-400 opacity-60" />
          <div className="text-lg font-bold text-white">Ready to Generate Action Plan</div>
          <p className="text-xs max-w-md mx-auto text-slate-400">
            Generate an evidence-based 30/60/90-day task roadmap with code snippets, assigned team roles, and automated crawl verification.
          </p>
          <button
            onClick={() => handleGeneratePlan()}
            className="px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition shadow-lg shadow-indigo-600/30 flex items-center gap-2 mx-auto"
          >
            <Sparkles className="w-4 h-4" />
            <span>Generate SEO Improvement Plan Now</span>
          </button>
        </div>
      )}

      {/* Kanban View */}
      {!loading && !generating && tasks.length > 0 && viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Column 1: Pending */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-2">
                <Clock className="w-4 h-4 text-slate-400" />
                <span>Pending Action ({filteredTasks.filter(t => t.status === 'pending').length})</span>
              </span>
            </div>
            <div className="space-y-3.5">
              {filteredTasks.filter(t => t.status === 'pending').map(task => (
                <div key={task._id || task.taskId} className="bg-slate-950 border border-slate-800/90 hover:border-slate-700 rounded-xl p-4 space-y-2.5 shadow-md transition">
                  <div className="flex items-center justify-between">
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      task.priority === 'Critical'
                        ? 'bg-rose-500/10 text-rose-400 border border-rose-500/30'
                        : task.priority === 'High'
                        ? 'bg-amber-500/10 text-amber-400 border border-amber-500/30'
                        : task.priority === 'Growth'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                        : 'bg-blue-500/10 text-blue-400 border border-blue-500/30'
                    }`}>
                      {task.priority}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono bg-slate-900 px-2 py-0.5 rounded-md border border-slate-800">
                      {task.assignedRole}
                    </span>
                  </div>

                  <div className="text-xs font-bold text-white tracking-tight">{task.title}</div>
                  <div className="text-[11px] text-slate-400 line-clamp-3 leading-relaxed whitespace-pre-line">
                    {task.exactInstructions}
                  </div>

                  {task.codeExample && (
                    <div className="bg-slate-900 border border-slate-800 rounded-lg p-2 text-[10px] font-mono text-indigo-300 truncate">
                      {task.codeExample}
                    </div>
                  )}

                  <button
                    onClick={() => handleUpdateStatus(task._id || task.taskId, 'completed_by_user')}
                    className="w-full mt-2 py-1.5 px-3 bg-slate-900 hover:bg-emerald-600/20 text-slate-300 hover:text-emerald-400 border border-slate-800 hover:border-emerald-500/40 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
                  >
                    <Check className="w-3.5 h-3.5" />
                    <span>Mark as Completed</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Column 2: Completed by User */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                <span>Completed by User ({filteredTasks.filter(t => t.status === 'completed_by_user').length})</span>
              </span>
            </div>
            <div className="space-y-3.5">
              {filteredTasks.filter(t => t.status === 'completed_by_user').map(task => (
                <div key={task._id || task.taskId} className="bg-slate-950 border border-emerald-900/40 rounded-xl p-4 space-y-2.5 shadow-md">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                      Completed
                    </span>
                    <span className="text-[11px] text-slate-500">{task.assignedRole}</span>
                  </div>
                  <div className="text-xs font-bold text-white line-through opacity-80">{task.title}</div>
                  <div className="text-[11px] text-emerald-400/90 font-medium">Awaiting subsequent crawl for automated verification.</div>
                  <button
                    onClick={() => handleUpdateStatus(task._id || task.taskId, 'pending')}
                    className="w-full mt-2 py-1.5 px-3 bg-slate-900 hover:bg-slate-800 text-slate-400 rounded-xl text-xs transition"
                  >
                    Revert to Pending
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Column 3: Verified Fixed */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <span className="text-xs font-bold uppercase tracking-wider text-indigo-400 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-indigo-400" />
                <span>Verified Fixed in Crawl ({filteredTasks.filter(t => t.status === 'verified_fixed').length})</span>
              </span>
            </div>
            <div className="space-y-3.5">
              {filteredTasks.filter(t => t.status === 'verified_fixed').map(task => (
                <div key={task._id || task.taskId} className="bg-slate-950 border border-indigo-900/40 rounded-xl p-4 space-y-2.5 shadow-md">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-400">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Verified Fixed</span>
                  </div>
                  <div className="text-xs font-bold text-white">{task.title}</div>
                  <div className="text-[11px] text-slate-400">{task.verificationResult?.evidence || 'Zero occurrences found in live crawl.'}</div>
                </div>
              ))}
              {filteredTasks.filter(t => t.status === 'verified_fixed').length === 0 && (
                <div className="text-center py-8 text-xs text-slate-500 border border-dashed border-slate-800 rounded-xl">
                  Run a subsequent crawl to automatically verify completed tasks.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 30 / 60 / 90-Day Timeline Roadmap View */}
      {!loading && !generating && tasks.length > 0 && viewMode === 'timeline' && plan && (
        <div className="space-y-6">
          {/* Phase 1: First 30 Days */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-indigo-600/10 border border-indigo-500/30 flex items-center justify-center text-indigo-400 font-bold text-xs">
                  01
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">First 30 Days: Technical Foundation & Security</h3>
                  <p className="text-xs text-slate-400">{plan.first30DaysSummary || 'Fix all Critical and High crawling, indexability, HSTS security headers, and structured schema tags.'}</p>
                </div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-rose-500/10 text-rose-400 border border-rose-500/30">
                Phase 1 Priority
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {phase1Tasks.map((t: any) => (
                <div key={t._id || t.taskId} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{t.title}</span>
                    <span className="text-[10px] text-indigo-400 font-mono bg-indigo-500/10 px-2 py-0.5 rounded">{t.assignedRole}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{t.problem}</p>
                  <div className="text-[10px] text-emerald-400 font-medium">Impact: {t.expectedImpact}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Phase 2: Days 31–60 */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-blue-600/10 border border-blue-500/30 flex items-center justify-center text-blue-400 font-bold text-xs">
                  02
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Days 31–60: Content & On-Page Optimization</h3>
                  <p className="text-xs text-slate-400">{plan.days31to60Summary || 'Optimize title tags for striking-distance keywords (pos 4–20), improve Core Web Vitals, and add OpenGraph tags.'}</p>
                </div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/30">
                Phase 2 Growth
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {phase2Tasks.map((t: any) => (
                <div key={t._id || t.taskId} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{t.title}</span>
                    <span className="text-[10px] text-blue-400 font-mono bg-blue-500/10 px-2 py-0.5 rounded">{t.assignedRole}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{t.problem}</p>
                  <div className="text-[10px] text-emerald-400 font-medium">Impact: {t.expectedImpact}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Phase 3: Days 61–90 */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 lg:p-8 space-y-4 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-purple-600/10 border border-purple-500/30 flex items-center justify-center text-purple-400 font-bold text-xs">
                  03
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Days 61–90: Authority & Generative Search</h3>
                  <p className="text-xs text-slate-400">{plan.days61to90Summary || 'Deploy IndexNow instant indexing, capture Google Generative AI Overview citations, and build domain authority.'}</p>
                </div>
              </div>
              <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-purple-500/10 text-purple-400 border border-purple-500/30">
                Phase 3 Scale
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {phase3Tasks.map((t: any) => (
                <div key={t._id || t.taskId} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-white">{t.title}</span>
                    <span className="text-[10px] text-purple-400 font-mono bg-purple-500/10 px-2 py-0.5 rounded">{t.assignedRole}</span>
                  </div>
                  <p className="text-[11px] text-slate-400 line-clamp-2">{t.problem}</p>
                  <div className="text-[10px] text-emerald-400 font-medium">Impact: {t.expectedImpact}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
