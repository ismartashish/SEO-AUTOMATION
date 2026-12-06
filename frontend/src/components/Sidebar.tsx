import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  PlusCircle,
  FileSearch,
  Search,
  CheckSquare,
  History,
  Radio,
  Settings,
  ShieldCheck,
  Share2,
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const navItems = [
    { to: '/', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/audits/new', label: 'New SEO Audit', icon: PlusCircle },
    { to: '/search/comparison', label: 'Search Engines', icon: Search },
    { to: '/off-page', label: 'Off-Page & Referrals', icon: Share2 },
    { to: '/improvement-center', label: 'Improvement Center', icon: CheckSquare },
    { to: '/history', label: 'Audit History', icon: History },
    { to: '/integrations', label: 'Integrations', icon: Radio },
    { to: '/settings', label: 'Security & E2EE', icon: ShieldCheck },
  ];

  return (
    <aside className="w-64 bg-slate-900 border-r border-slate-800 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-slate-800 flex items-center gap-3">
        <div className="w-9 h-9 rounded-lg bg-indigo-600 flex items-center justify-center text-white font-bold text-lg shadow-lg shadow-indigo-500/30">
          SE
        </div>
        <div>
          <div className="font-bold text-sm tracking-wide text-white">SEO INTEL</div>
          <div className="text-[10px] text-indigo-400 font-medium tracking-wider uppercase">Enterprise SaaS</div>
        </div>
      </div>

      <nav className="flex-1 p-4 space-y-1.5 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-all ${
                  isActive
                    ? 'bg-indigo-600/10 text-indigo-400 border border-indigo-500/20'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`
              }
            >
              <Icon className="w-4 h-4" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="p-4 border-t border-slate-800">
        <div className="bg-slate-950/70 border border-slate-800/80 rounded-lg p-3 text-xs text-slate-400">
          <div className="flex items-center gap-1.5 text-emerald-400 font-medium mb-1">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
            Crawler Operational
          </div>
          <div>Playwright + axe-core v4.10</div>
        </div>
      </div>
    </aside>
  );
};
