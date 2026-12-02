export type IssueCategory =
  | 'Crawlability'
  | 'Indexability'
  | 'OnPage'
  | 'Content'
  | 'Technical'
  | 'Security'
  | 'Performance'
  | 'Accessibility'
  | 'StructuredData';

export type IssueSeverity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export interface IIssue {
  id: string; // Issue Fingerprint e.g. ERR_TITLE_MISSING
  category: IssueCategory;
  severity: IssueSeverity;
  name: string;
  explanation: string;
  whyItMatters: string;
  searchEngineRelevance: string;
  recommendedSolution: string;
  implementationSteps: string[];
  difficulty: 'Low' | 'Medium' | 'High';
  priority: number; // 1 to 100 (100 = highest)
  affectedUrls: string[];
  affectedCount: number;
  evidence: string[];
}

export interface IPageMetadata {
  title?: string;
  titleLength: number;
  description?: string;
  descriptionLength: number;
  h1: string[];
  h2Count: number;
  h3Count: number;
  h4Count: number;
  canonical?: string;
  robotsDirectives: string[];
  xRobotsHeader?: string;
  viewport?: string;
  charset?: string;
  language?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogUrl?: string;
  twitterCard?: string;
  favicon?: string;
  structuredDataTypes: string[];
}

export interface IPageContentStats {
  wordCount: number;
  textToHtmlRatio: number;
  readingEaseScore: number;
  isThinContent: boolean;
  topKeywords: Array<{ word: string; count: number; density: number }>;
  bigrams: Array<{ phrase: string; count: number }>;
  trigrams: Array<{ phrase: string; count: number }>;
  contentHash: string;
}

export interface IPageLink {
  href: string;
  normalizedUrl: string;
  text: string;
  isInternal: boolean;
  isNofollow: boolean;
  isSponsored: boolean;
  isUgc: boolean;
}

export interface IPageImage {
  src: string;
  alt?: string;
  hasAlt: boolean;
  isDecorative: boolean;
  width?: number;
  height?: number;
  hasDimensions: boolean;
  isLazyLoaded: boolean;
  format?: string;
}

export interface IAccessibilityViolation {
  id: string;
  impact: 'minor' | 'moderate' | 'serious' | 'critical';
  description: string;
  help: string;
  helpUrl: string;
  nodesCount: number;
  selectors: string[];
}

export interface ICrawledPage {
  url: string;
  normalizedUrl: string;
  statusCode: number;
  statusText: string;
  contentType: string;
  responseTimeMs: number;
  depth: number;
  isInternal: boolean;
  redirectChain: string[];
  finalUrl?: string;
  htmlSize: number;
  headers: Record<string, string>;
  metadata: IPageMetadata;
  content: IPageContentStats;
  links: IPageLink[];
  images: IPageImage[];
  structuredData: any[];
  accessibilityViolations: IAccessibilityViolation[];
  rawHtml?: string;
  renderedDom?: string;
  issues: string[]; // Issue IDs present on this page
  error?: string;
}

export interface IRobotsTxtResult {
  exists: boolean;
  url: string;
  statusCode: number;
  sizeBytes: number;
  rawContent: string;
  sitemapsDeclared: string[];
  userAgentRules: Array<{
    userAgent: string;
    disallow: string[];
    allow: string[];
    crawlDelay?: number;
  }>;
  hasErrors: boolean;
  errorMessages: string[];
}

export interface ISitemapsResult {
  declaredInRobots: string[];
  discoveredSitemaps: string[];
  totalUrlsListed: number;
  validSitemapCount: number;
  sitemapDetails: Array<{
    url: string;
    statusCode: number;
    sizeBytes: number;
    urlCount: number;
    isIndex: boolean;
    childSitemaps?: string[];
    errors: string[];
  }>;
  supplementaryFiles: {
    llmsTxt: { exists: boolean; statusCode: number; sizeBytes: number; url: string };
    adsTxt: { exists: boolean; statusCode: number; sizeBytes: number; url: string };
    securityTxt: { exists: boolean; statusCode: number; sizeBytes: number; url: string };
    humansTxt: { exists: boolean; statusCode: number; sizeBytes: number; url: string };
  };
}
