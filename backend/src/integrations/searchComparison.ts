import { IGoogleSearchData } from './google/adapter';
import { IBingSearchData } from './bing/adapter';
import { IYahooSearchData } from './yahoo/adapter';

export interface ISearchEngineComparison {
  engines: {
    google: {
      name: string;
      source: string;
      connected: boolean;
      clicks: string | number;
      impressions: string | number;
      ctr: string | number;
      avgPosition: string | number;
    };
    bing: {
      name: string;
      source: string;
      connected: boolean;
      clicks: string | number;
      impressions: string | number;
      ctr: string | number;
      avgPosition: string | number;
    };
    yahoo: {
      name: string;
      source: string;
      connected: boolean;
      clicks: string | number;
      impressions: string | number;
      ctr: string | number;
      avgPosition: string | number;
    };
  };
  strategyGuide: {
    commonImprovements: string[];
    googleSpecificStrategies: string[];
    bingSpecificStrategies: string[];
    yahooSpecificStrategies: string[];
    prioritizedCombinedStrategy: string[];
  };
}

export class SearchComparisonEngine {
  public static compare(
    google: IGoogleSearchData,
    bing: IBingSearchData,
    yahoo: IYahooSearchData
  ): ISearchEngineComparison {
    return {
      engines: {
        google: {
          name: 'Google Search',
          source: google.source,
          connected: google.isConnected,
          clicks: google.metrics.totalClicks ?? 'N/A',
          impressions: google.metrics.totalImpressions ?? 'N/A',
          ctr: google.metrics.averageCtr !== null ? `${(google.metrics.averageCtr * 100).toFixed(1)}%` : 'N/A',
          avgPosition: google.metrics.averagePosition ?? 'N/A',
        },
        bing: {
          name: 'Microsoft Bing Search',
          source: bing.source,
          connected: bing.isConnected,
          clicks: bing.metrics.totalClicks ?? 'N/A',
          impressions: bing.metrics.totalImpressions ?? 'N/A',
          ctr: bing.metrics.averageCtr !== null ? `${(bing.metrics.averageCtr * 100).toFixed(1)}%` : 'N/A',
          avgPosition: bing.metrics.averagePosition ?? 'N/A',
        },
        yahoo: {
          name: 'Yahoo Search',
          source: yahoo.source,
          connected: yahoo.isConnected,
          clicks: yahoo.metrics.totalClicks,
          impressions: yahoo.metrics.totalImpressions,
          ctr: typeof yahoo.metrics.averageCtr === 'number'
            ? `${(yahoo.metrics.averageCtr * 100).toFixed(1)}%`
            : yahoo.metrics.averageCtr,
          avgPosition: typeof yahoo.metrics.averagePosition === 'number'
            ? `#${yahoo.metrics.averagePosition}`
            : yahoo.metrics.averagePosition,
        },
      },
      strategyGuide: {
        commonImprovements: [
          'Ensure strict HTTPS and modern TLS 1.2+ encryption across all pages.',
          'Enforce fast Core Web Vitals (LCP < 2.5s, CLS < 0.1, INP < 200ms).',
          'Deploy accurate, unique <title> tags (30–60 chars) and meta descriptions (70–160 chars).',
          'Provide clean semantic HTML with exactly one primary H1 heading per page.',
          'Maintain an up-to-date, error-free XML Sitemap declared in robots.txt.',
          'Eliminate broken 4xx links, redirect chains, and duplicate URL variations with canonical tags.',
        ],
        googleSpecificStrategies: [
          'Optimize for Google Helpful Content guidelines and E-E-A-T (Experience, Expertise, Authoritativeness, Trustworthiness).',
          'Implement JSON-LD Schema.org structured data to unlock Google Rich Snippets (Breadcrumbs, Articles, FAQs, Products).',
          'Audit and fix mobile usability issues using Google Search Console URL inspection tools.',
          'Refine high-impression, low-CTR keywords ranking in positions 4–20 for immediate traffic gains.',
        ],
        bingSpecificStrategies: [
          'Deploy the IndexNow protocol with root API key verification for real-time URL push indexing on Bing.',
          'Ensure straightforward keyword matching in exact URL slugs and headings (Bing weights on-page lexical matches strongly).',
          'Leverage Microsoft Clarity integration for user session recording and behavioral engagement signals.',
          'Verify social meta tags and OpenGraph markup heavily utilized by Bing search snippets.',
        ],
        yahooSpecificStrategies: [
          'Optimize metadata clarity and title branding for Yahoo search result presentation.',
          'Strengthen high-authority domain references and quality contextual backlinks.',
          'Ensure compatibility with Yahoo content syndication and partner network guidelines.',
          'Audit Yahoo SERP feature opportunities including local pack and direct answer summaries.',
        ],
        prioritizedCombinedStrategy: [
          '1. Resolve all Critical crawlability and indexability blockers (4xx errors, noindex leaks, broken canonicals).',
          '2. Deploy IndexNow to accelerate both Bing and participating search indexing.',
          '3. Add structured JSON-LD schema across top commercial and informational templates for rich search snippets.',
          '4. Optimize title tags and meta descriptions on the top 20 landing pages across all 3 search engines.',
          '5. Expand thin content (<300 words) to satisfy search intent and capture secondary long-tail queries.',
        ],
      },
    };
  }
}
