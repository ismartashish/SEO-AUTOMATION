import mongoose, { Document, Schema } from 'mongoose';

export interface ICrawlConfig {
  maxPages: number;
  crawlDepth: number;
  device: 'desktop' | 'mobile';
  userAgent?: string;
  respectRobotsTxt: boolean;
  renderJavaScript: boolean;
  crawlDelayMs: number;
  maxConcurrency: number;
  includeSubdomains: boolean;
  includePatterns: string[];
  excludePatterns: string[];
  competitorDomains: string[];
  targetCountry?: string;
  targetLanguage?: string;
  targetKeywords?: string[];
}

export interface IScoreSummaries {
  overall: number;
  crawlability: number;
  indexability: number;
  onPage: number;
  technical: number;
  contentQuality: number;
  performance: number;
  security: number;
  accessibility: number;
  googleVisibility: number | null;
  bingVisibility: number | null;
  yahooVisibility: number | null;
  grade: 'Excellent' | 'Very Good' | 'Good' | 'Needs Improvement' | 'Poor' | 'Critical';
}

export interface ICrawlTotals {
  discoveredUrls: number;
  crawledPages: number;
  skippedPages: number;
  failedUrls: number;
  internalUrls: number;
  externalUrls: number;
  averageResponseTimeMs: number;
  statusCodes: Record<string, number>;
  criticalIssuesCount: number;
  highIssuesCount: number;
  mediumIssuesCount: number;
  lowIssuesCount: number;
}

export interface IAudit extends Document {
  userId: mongoose.Types.ObjectId;
  rootUrl: string;
  configuration: ICrawlConfig;
  jobStatus: 'queued' | 'crawling' | 'analyzing' | 'scoring' | 'completed' | 'failed' | 'cancelled';
  startDate?: Date;
  endDate?: Date;
  durationMs?: number;
  crawlTotals: ICrawlTotals;
  scoreSummaries: IScoreSummaries;
  integrationStates: {
    googleConnected: boolean;
    bingConnected: boolean;
    yahooConnected: boolean;
    pageSpeedAudited: boolean;
  };
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const AuditSchema = new Schema<IAudit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    rootUrl: { type: String, required: true },
    configuration: {
      maxPages: { type: Number, default: 500 },
      crawlDepth: { type: Number, default: 5 },
      device: { type: String, enum: ['desktop', 'mobile'], default: 'desktop' },
      userAgent: { type: String },
      respectRobotsTxt: { type: Boolean, default: true },
      renderJavaScript: { type: Boolean, default: true },
      crawlDelayMs: { type: Number, default: 1000 },
      maxConcurrency: { type: Number, default: 3 },
      includeSubdomains: { type: Boolean, default: false },
      includePatterns: { type: [String], default: [] },
      excludePatterns: { type: [String], default: [] },
      competitorDomains: { type: [String], default: [] },
      targetCountry: { type: String, default: 'US' },
      targetLanguage: { type: String, default: 'en' },
      targetKeywords: { type: [String], default: [] },
    },
    jobStatus: {
      type: String,
      enum: ['queued', 'crawling', 'analyzing', 'scoring', 'completed', 'failed', 'cancelled'],
      default: 'queued',
      index: true,
    },
    startDate: { type: Date },
    endDate: { type: Date },
    durationMs: { type: Number },
    crawlTotals: {
      discoveredUrls: { type: Number, default: 0 },
      crawledPages: { type: Number, default: 0 },
      skippedPages: { type: Number, default: 0 },
      failedUrls: { type: Number, default: 0 },
      internalUrls: { type: Number, default: 0 },
      externalUrls: { type: Number, default: 0 },
      averageResponseTimeMs: { type: Number, default: 0 },
      statusCodes: { type: Map, of: Number, default: {} },
      criticalIssuesCount: { type: Number, default: 0 },
      highIssuesCount: { type: Number, default: 0 },
      mediumIssuesCount: { type: Number, default: 0 },
      lowIssuesCount: { type: Number, default: 0 },
    },
    scoreSummaries: {
      overall: { type: Number, default: 0 },
      crawlability: { type: Number, default: 0 },
      indexability: { type: Number, default: 0 },
      onPage: { type: Number, default: 0 },
      technical: { type: Number, default: 0 },
      contentQuality: { type: Number, default: 0 },
      performance: { type: Number, default: 0 },
      security: { type: Number, default: 0 },
      accessibility: { type: Number, default: 0 },
      googleVisibility: { type: Number, default: null },
      bingVisibility: { type: Number, default: null },
      yahooVisibility: { type: Number, default: null },
      grade: { type: String, default: 'Needs Improvement' },
    },
    integrationStates: {
      googleConnected: { type: Boolean, default: false },
      bingConnected: { type: Boolean, default: false },
      yahooConnected: { type: Boolean, default: false },
      pageSpeedAudited: { type: Boolean, default: false },
    },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

AuditSchema.index({ userId: 1, createdAt: -1 });

export const Audit = mongoose.model<IAudit>('Audit', AuditSchema);
