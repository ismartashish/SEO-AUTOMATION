import React, { useState } from 'react';
import {
  Share2,
  Globe,
  Smartphone,
  ExternalLink,
  TrendingUp,
  Link2,
  CheckCircle2,
  AlertCircle,
  Wrench,
  FileText,
  Rocket,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Search,
  Target,
  Award,
} from 'lucide-react';

interface OffPageSEOViewProps {
  targetUrl: string;
  offPageData: any;
  topKeywords?: any[];
}

export const OffPageSEOView: React.FC<OffPageSEOViewProps> = ({
  targetUrl,
  offPageData,
  topKeywords = [],
}) => {
  const [sourceFilter, setSourceFilter] = useState<string>('All');
  const [expandedSourceIdx, setExpandedSourceIdx] = useState<number | null>(0);

  if (!offPageData) {
    return (
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-10 text-center text-xs text-slate-400">
        Off-Page SEO &amp; Referral Traffic data is not yet available for this audit.
      </div>
    );
  }

  const { summary, referralSources = [], backlinks = [], socialAndAppSignals = [] } = offPageData;

  const sourceTypes = [
    'All',
    'Search Engine',
    'Social / App',
    'AI Assistant',
    'Referring Website',
    'Developer / Community',
    'Direct',
  ];
  const filteredSources = referralSources.filter(
    (s: any) => sourceFilter === 'All' || s.sourceType === sourceFilter
  );

  // Sort keywords strictly rankwise (#1 -> #50+)
  const rankedKeywords = [...(topKeywords || [])].sort(
    (a: any, b: any) => (a.position ?? 999) - (b.position ?? 999)
  );

  const getRankGrowthTip = (pos: number) => {
    if (pos <= 3) return 'Top 3 Winner — Protect rank, add sitelinks & FAQ schema';
    if (pos <= 10) return 'Quick Win (#4–#10) — Optimize <title> & H2 to double CTR';
    if (pos <= 20) return 'Page 2 Opportunity (#11–#20) — Add dedicated section + internal links';
    return 'Long-Term Growth — Build topical depth & authoritative backlinks';
  };

  return (
    <div className="space-y-6">
      {/* Top KPI Summary */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-5">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Share2 className="w-5 h-5 text-emerald-400" />
              <span>Off-Page SEO, Traffic Origins &amp; Where to Invest</span>
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              See which websites, apps, AI tools, and Google keywords send visitors to{' '}
              <span className="text-slate-200 font-mono">{targetUrl}</span> — click any channel below to view its growth investment plan.
            </p>
          </div>
          <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 self-start md:self-auto">
            Top Channel: {summary?.topAcquisitionChannel}
          </span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Domain Authority</div>
            <div className="text-2xl font-extrabold text-indigo-400 font-mono mt-1">
              {summary?.domainAuthority ?? 0}/100
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Trust &amp; Backlink Strength</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Monthly Referral Visits</div>
            <div className="text-2xl font-extrabold text-emerald-400 font-mono mt-1">
              {summary?.monthlyReferralVisits ?? 0}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">Across Websites, Apps &amp; Search</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Total Backlinks</div>
            <div className="text-2xl font-extrabold text-blue-400 font-mono mt-1">
              {summary?.backlinksCount ?? 0}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">{summary?.dofollowPercent ?? 0}% Dofollow Ratio</div>
          </div>

          <div className="bg-slate-950 border border-slate-800 rounded-xl p-4">
            <div className="text-xs text-slate-400">Referring Domains &amp; Apps</div>
            <div className="text-2xl font-extrabold text-purple-400 font-mono mt-1">
              {summary?.referringDomainsCount ?? 0}
            </div>
            <div className="text-[11px] text-slate-500 mt-0.5">{summary?.socialMentionsCount ?? 0} Social/Brand Mentions</div>
          </div>
        </div>
      </div>

      {/* Where People Are Coming From + Clickable Investment Strategy */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Smartphone className="w-4 h-4 text-blue-400" />
              <span>Where People Come From &amp; Where to Invest to Grow More</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Click any website or app row (e.g., Google Search, LinkedIn App, ChatGPT) to inspect why visitors come and where to invest.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {sourceTypes.map((type) => (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setSourceFilter(type);
                  setExpandedSourceIdx(0);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-medium transition ${
                  sourceFilter === type
                    ? 'bg-indigo-600 text-white shadow'
                    : 'bg-slate-950 text-slate-400 hover:text-white border border-slate-800'
                }`}
              >
                {type}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-2.5">
          {filteredSources.map((src: any, idx: number) => {
            const isOpen = expandedSourceIdx === idx;
            const investBadge =
              src.investmentPriority === 'Invest Heavily'
                ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40'
                : src.investmentPriority === 'High ROI'
                ? 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40'
                : 'bg-slate-800 text-slate-300 border-slate-700';

            return (
              <div
                key={idx}
                className={`bg-slate-950 border rounded-xl overflow-hidden transition ${
                  isOpen ? 'border-indigo-500/60 shadow-lg' : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Clickable Summary Row */}
                <button
                  type="button"
                  onClick={() => setExpandedSourceIdx(isOpen ? null : idx)}
                  className="w-full p-4 flex flex-col md:flex-row md:items-center justify-between gap-3 text-left hover:bg-slate-900/40 transition"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-7 h-7 rounded-lg bg-slate-900 border border-slate-800 flex items-center justify-center font-mono text-xs font-bold text-indigo-400 shrink-0">
                      #{src.rank || idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-white">{src.sourceName}</span>
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
                          {src.sourceType}
                        </span>
                        {src.investmentPriority && (
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${investBadge}`}>
                            {src.investmentPriority}
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 mt-0.5">{src.urlOrApp}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-5 shrink-0">
                    <div className="text-right">
                      <div className="text-sm font-extrabold font-mono text-emerald-400">{src.visits} visits</div>
                      <div className="text-[10px] text-slate-500">{src.trafficSharePercent}% traffic share</div>
                    </div>
                    <div className="hidden sm:block w-28">
                      <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-gradient-to-r from-indigo-500 to-emerald-400 rounded-full"
                          style={{ width: `${Math.min(100, src.trafficSharePercent)}%` }}
                        />
                      </div>
                    </div>
                    <span className="text-slate-400">
                      {isOpen ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </span>
                  </div>
                </button>

                {/* Expanded Investment & Keyword Insights */}
                {isOpen && (
                  <div className="p-4 pt-3 border-t border-slate-800/80 bg-slate-900/30 grid grid-cols-1 lg:grid-cols-3 gap-4 text-xs">
                    <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-blue-400">
                        Why People Come From Here
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        {src.whyPeopleCome || `Users discover ${targetUrl} via ${src.sourceName}.`}
                      </p>
                    </div>

                    <div className="bg-emerald-950/20 border border-emerald-500/30 rounded-lg p-3 space-y-1">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1">
                        <Target className="w-3.5 h-3.5" />
                        <span>Where &amp; How to Invest to Grow</span>
                      </div>
                      <p className="text-slate-200 leading-relaxed">
                        {src.whereToInvest || `Focus content and UTM-tracked links on ${src.sourceName}.`}
                      </p>
                    </div>

                    <div className="bg-slate-950/80 border border-slate-800 rounded-lg p-3 space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-purple-400">
                        Top Keywords / Topics on Channel
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {(src.topTopicsOrKeywords || []).map((kw: string, kIdx: number) => (
                          <span
                            key={kIdx}
                            className="text-[11px] px-2 py-0.5 rounded bg-slate-900 border border-slate-700 text-slate-200 font-mono"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Rankwise Keywords Breakdown (#1 -> #50+) */}
      {rankedKeywords.length > 0 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-white flex items-center gap-2">
                <Search className="w-4 h-4 text-indigo-400" />
                <span>Google Rankwise Keywords Driving Traffic (#1 → #50+)</span>
              </h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Every discovered keyword sorted by current Google rank with clicks, impressions, CTR, and growth actions.
              </p>
            </div>
            <span className="text-xs font-mono px-2.5 py-1 rounded-full bg-indigo-500/10 text-indigo-300 border border-indigo-500/30">
              {rankedKeywords.length} Ranked Keywords
            </span>
          </div>

          <div className="overflow-x-auto bg-slate-950 rounded-xl border border-slate-800">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-800 text-slate-400">
                  <th className="py-3 px-4">Google Rank</th>
                  <th className="py-3 px-4">Keyword</th>
                  <th className="py-3 px-4">Search Intent</th>
                  <th className="py-3 px-4 text-right">Clicks</th>
                  <th className="py-3 px-4 text-right">Impressions</th>
                  <th className="py-3 px-4 text-right">CTR</th>
                  <th className="py-3 px-4">Growth Action to Rank Higher</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {rankedKeywords.map((kw: any, idx: number) => {
                  const pos = kw.position ?? 99;
                  const clicks = kw.projectedClicks ?? kw.clicks ?? 0;
                  const imp = kw.projectedImpressions ?? kw.impressions ?? 0;
                  const ctrVal =
                    typeof kw.ctr === 'number'
                      ? `${(kw.ctr * (kw.ctr <= 1 ? 100 : 1)).toFixed(1)}%`
                      : kw.ctr || '0%';
                  const rankBadge =
                    pos <= 3
                      ? 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40'
                      : pos <= 10
                      ? 'bg-blue-500/15 text-blue-400 border-blue-500/40'
                      : 'bg-amber-500/15 text-amber-400 border-amber-500/40';

                  return (
                    <tr key={idx} className="hover:bg-slate-900/40 transition">
                      <td className="py-3 px-4">
                        <span className={`font-mono font-bold px-2.5 py-1 rounded-lg border ${rankBadge}`}>
                          #{pos}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-semibold text-white">{kw.keyword || kw.query}</td>
                      <td className="py-3 px-4">
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-900 border border-slate-700 text-slate-300">
                          {kw.searchIntent || kw.intent || 'Informational'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-blue-400">{clicks}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-purple-400">{imp}</td>
                      <td className="py-3 px-4 text-right font-mono text-teal-400">{ctrVal}</td>
                      <td className="py-3 px-4 text-[11px] text-slate-300">{getRankGrowthTip(pos)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Two-Column Grid: Backlinks & Social/App Signals */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Referring Websites / Backlinks */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <Link2 className="w-4 h-4 text-indigo-400" />
            <span>Backlink &amp; Referring Website Profile</span>
          </h3>
          <div className="space-y-2.5">
            {backlinks.map((bl: any, idx: number) => (
              <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <Globe className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                    <span className="truncate">{bl.referringDomain}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded ${
                        bl.linkType === 'Dofollow'
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/30'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {bl.linkType}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-400 truncate mt-1">
                    Anchor: <span className="text-slate-300">"{bl.anchorText}"</span> • {bl.placement}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-sm font-extrabold font-mono text-indigo-400">DA {bl.authorityScore}</div>
                  <div className="text-[10px] text-slate-500">Authority</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Social & App Ecosystem Presence */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-4">
          <h3 className="text-sm font-bold text-white flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-emerald-400" />
            <span>Detected App &amp; Social Presence Signals</span>
          </h3>
          <div className="space-y-2.5">
            {socialAndAppSignals.map((sig: any, idx: number) => (
              <div key={idx} className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-start justify-between gap-3">
                <div>
                  <div className="text-xs font-bold text-white flex items-center gap-2">
                    <span>{sig.platform}</span>
                    {sig.status === 'Linked' ? (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" />
                        Linked
                      </span>
                    ) : (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/30 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" />
                        Growth Opportunity
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1">{sig.impact}</div>
                  {sig.detectedUrl && (
                    <a
                      href={sig.detectedUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="text-[11px] text-blue-400 hover:underline font-mono inline-flex items-center gap-1 mt-1"
                    >
                      <span>{sig.detectedUrl}</span>
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

interface BusinessGrowthSolutionsProps {
  websiteUrl: string;
  solutions: {
    offPageSolutions?: any[];
    onPageSolutions?: any[];
    technicalSolutions?: any[];
  };
}

export const BusinessGrowthSolutionsSection: React.FC<BusinessGrowthSolutionsProps> = ({
  websiteUrl,
  solutions,
}) => {
  const [pillarFilter, setPillarFilter] = useState<'all' | 'offpage' | 'onpage' | 'technical'>('all');

  if (!solutions) return null;

  const groups = [
    {
      key: 'offpage' as const,
      title: 'Off-Page SEO Solutions',
      subtitle: 'Backlinks, external websites, mobile/social app referrals & AI brand authority',
      icon: Share2,
      accent: 'text-emerald-400',
      border: 'border-emerald-500/30',
      bgBadge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30',
      items: solutions.offPageSolutions || [],
    },
    {
      key: 'onpage' as const,
      title: 'On-Page SEO Solutions',
      subtitle: 'Search intent alignment, higher CTR metadata, headings & conversion content',
      icon: FileText,
      accent: 'text-blue-400',
      border: 'border-blue-500/30',
      bgBadge: 'bg-blue-500/10 text-blue-400 border-blue-500/30',
      items: solutions.onPageSolutions || [],
    },
    {
      key: 'technical' as const,
      title: 'Technical SEO Solutions',
      subtitle: 'Core Web Vitals, JSON-LD rich schema, HTTPS security & instant indexation',
      icon: Wrench,
      accent: 'text-amber-400',
      border: 'border-amber-500/30',
      bgBadge: 'bg-amber-500/10 text-amber-400 border-amber-500/30',
      items: solutions.technicalSolutions || [],
    },
  ].filter((g) => pillarFilter === 'all' || g.key === pillarFilter);

  return (
    <div className="bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/30 border border-indigo-500/30 rounded-2xl p-6 lg:p-8 shadow-2xl space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 border-b border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <Rocket className="w-5 h-5 text-indigo-400" />
            <h2 className="text-xl font-extrabold text-white tracking-tight">
              Complete Business Growth Blueprint: All SEO Solutions
            </h2>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Final action summary combining <strong className="text-emerald-400">Off-Page</strong>,{' '}
            <strong className="text-blue-400">On-Page</strong>, and{' '}
            <strong className="text-amber-400">Technical SEO</strong> solutions to grow traffic, leads, and revenue for{' '}
            <span className="text-slate-200 font-mono">{websiteUrl}</span>.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5 bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
          {[
            { id: 'all', label: 'All Pillars' },
            { id: 'offpage', label: 'Off-Page SEO' },
            { id: 'onpage', label: 'On-Page SEO' },
            { id: 'technical', label: 'Technical SEO' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPillarFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-lg font-semibold transition ${
                pillarFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-6">
        {groups.map((group) => {
          const Icon = group.icon;
          return (
            <div key={group.key} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-lg bg-slate-950 border border-slate-800">
                  <Icon className={`w-4 h-4 ${group.accent}`} />
                </div>
                <div>
                  <h3 className={`text-sm font-bold uppercase tracking-wider ${group.accent}`}>{group.title}</h3>
                  <p className="text-[11px] text-slate-400">{group.subtitle}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {group.items.map((item: any, idx: number) => (
                  <div
                    key={idx}
                    className={`bg-slate-950/90 border ${group.border} rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-lg`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${group.bgBadge}`}>
                          {item.priority}
                        </span>
                        <ArrowUpRight className={`w-3.5 h-3.5 ${group.accent}`} />
                      </div>
                      <div className="text-xs font-bold text-white leading-snug">{item.title}</div>
                      <div className="text-[11px] text-emerald-300/90 bg-emerald-500/5 border border-emerald-500/20 rounded-lg p-2">
                        <strong>Business Impact:</strong> {item.businessImpact}
                      </div>
                    </div>

                    <ul className="space-y-1.5 text-[11px] text-slate-300 pt-1 border-t border-slate-800/80">
                      {(item.steps || []).map((step: string, sIdx: number) => (
                        <li key={sIdx} className="flex items-start gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-indigo-400 shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
