import mongoose, { Document, Schema } from 'mongoose';

export interface IImprovementPlan extends Document {
  auditId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  planSummary: string;
  executiveCondition: string;
  quickWins: string[];
  timeline: {
    first30Days: string[];
    days31to60: string[];
    days61to90: string[];
  };
  priorityBreakdown: {
    criticalCount: number;
    highCount: number;
    mediumCount: number;
    lowCount: number;
    growthCount: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ImprovementPlanSchema = new Schema<IImprovementPlan>(
  {
    auditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    planSummary: { type: String, required: true },
    executiveCondition: { type: String, required: true },
    quickWins: { type: [String], default: [] },
    timeline: {
      first30Days: { type: [String], default: [] },
      days31to60: { type: [String], default: [] },
      days61to90: { type: [String], default: [] },
    },
    priorityBreakdown: {
      criticalCount: { type: Number, default: 0 },
      highCount: { type: Number, default: 0 },
      mediumCount: { type: Number, default: 0 },
      lowCount: { type: Number, default: 0 },
      growthCount: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const ImprovementPlan = mongoose.model<IImprovementPlan>('ImprovementPlan', ImprovementPlanSchema);
