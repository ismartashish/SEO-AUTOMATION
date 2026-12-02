import mongoose, { Document, Schema } from 'mongoose';

export type TaskStatus = 'pending' | 'completed_by_user' | 'verified_fixed';
export type TaskPriority = 'Critical' | 'High' | 'Medium' | 'Low' | 'Growth';
export type ResponsibleRole = 'Technical SEO' | 'Frontend Developer' | 'Content Specialist' | 'DevOps / SysAdmin' | 'Security Engineer';

export interface IImprovementTask extends Document {
  taskId: string;
  planId: mongoose.Types.ObjectId;
  auditId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  issueFingerprints: string[];
  affectedUrls: string[];
  title: string;
  problem: string;
  explanation: string;
  exactInstructions: string;
  codeExample?: string;
  assignedRole: ResponsibleRole;
  priority: TaskPriority;
  estimatedEffort: 'Low' | 'Medium' | 'High';
  dependencies: string[];
  expectedImpact: string;
  verificationMethod: string;
  deadline?: Date;
  status: TaskStatus;
  notes: string;
  verificationResult?: {
    verifiedAt: Date;
    subsequentAuditId: mongoose.Types.ObjectId;
    isFixed: boolean;
    remainingUrlCount: number;
    measuredScoreChange?: number;
    evidence: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const ImprovementTaskSchema = new Schema<IImprovementTask>(
  {
    taskId: { type: String, required: true, index: true },
    planId: { type: Schema.Types.ObjectId, ref: 'ImprovementPlan', required: true, index: true },
    auditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    issueFingerprints: { type: [String], default: [] },
    affectedUrls: { type: [String], default: [] },
    title: { type: String, required: true },
    problem: { type: String, required: true },
    explanation: { type: String, required: true },
    exactInstructions: { type: String, required: true },
    codeExample: { type: String },
    assignedRole: {
      type: String,
      enum: ['Technical SEO', 'Frontend Developer', 'Content Specialist', 'DevOps / SysAdmin', 'Security Engineer'],
      default: 'Technical SEO',
    },
    priority: {
      type: String,
      enum: ['Critical', 'High', 'Medium', 'Low', 'Growth'],
      default: 'Medium',
      index: true,
    },
    estimatedEffort: {
      type: String,
      enum: ['Low', 'Medium', 'High'],
      default: 'Medium',
    },
    dependencies: { type: [String], default: [] },
    expectedImpact: { type: String, required: true },
    verificationMethod: { type: String, required: true },
    deadline: { type: Date },
    status: {
      type: String,
      enum: ['pending', 'completed_by_user', 'verified_fixed'],
      default: 'pending',
      index: true,
    },
    notes: { type: String, default: '' },
    verificationResult: {
      verifiedAt: { type: Date },
      subsequentAuditId: { type: Schema.Types.ObjectId, ref: 'Audit' },
      isFixed: { type: Boolean },
      remainingUrlCount: { type: Number },
      measuredScoreChange: { type: Number },
      evidence: { type: String },
    },
  },
  { timestamps: true }
);

ImprovementTaskSchema.index({ planId: 1, status: 1 });
ImprovementTaskSchema.index({ userId: 1, deadline: 1 });

export const ImprovementTask = mongoose.model<IImprovementTask>('ImprovementTask', ImprovementTaskSchema);
