import mongoose, { Document, Schema } from 'mongoose';

export interface IIssueDiff {
  fingerprint: string;
  name: string;
  category: string;
  severity: string;
  previousUrlCount: number;
  currentUrlCount: number;
}

export interface IAuditComparison extends Document {
  userId: mongoose.Types.ObjectId;
  baselineAuditId: mongoose.Types.ObjectId;
  targetAuditId: mongoose.Types.ObjectId;
  scoreChanges: {
    overallDiff: number;
    crawlabilityDiff: number;
    indexabilityDiff: number;
    onPageDiff: number;
    technicalDiff: number;
    contentDiff: number;
    performanceDiff: number;
    securityDiff: number;
    accessibilityDiff: number;
  };
  fixedIssues: IIssueDiff[];
  newIssues: IIssueDiff[];
  regressedIssues: IIssueDiff[];
  remainingIssues: IIssueDiff[];
  totalFixedCount: number;
  totalNewCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const IssueDiffSchema = new Schema<IIssueDiff>(
  {
    fingerprint: { type: String, required: true },
    name: { type: String, required: true },
    category: { type: String, required: true },
    severity: { type: String, required: true },
    previousUrlCount: { type: Number, default: 0 },
    currentUrlCount: { type: Number, default: 0 },
  },
  { _id: false }
);

const AuditComparisonSchema = new Schema<IAuditComparison>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    baselineAuditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true },
    targetAuditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true },
    scoreChanges: {
      overallDiff: { type: Number, default: 0 },
      crawlabilityDiff: { type: Number, default: 0 },
      indexabilityDiff: { type: Number, default: 0 },
      onPageDiff: { type: Number, default: 0 },
      technicalDiff: { type: Number, default: 0 },
      contentDiff: { type: Number, default: 0 },
      performanceDiff: { type: Number, default: 0 },
      securityDiff: { type: Number, default: 0 },
      accessibilityDiff: { type: Number, default: 0 },
    },
    fixedIssues: [IssueDiffSchema],
    newIssues: [IssueDiffSchema],
    regressedIssues: [IssueDiffSchema],
    remainingIssues: [IssueDiffSchema],
    totalFixedCount: { type: Number, default: 0 },
    totalNewCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

AuditComparisonSchema.index({ baselineAuditId: 1, targetAuditId: 1 }, { unique: true });

export const AuditComparison = mongoose.model<IAuditComparison>('AuditComparison', AuditComparisonSchema);
