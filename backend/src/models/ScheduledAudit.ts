import mongoose, { Document, Schema } from 'mongoose';
import { ICrawlConfig } from './Audit';

export interface IScheduledAudit extends Document {
  userId: mongoose.Types.ObjectId;
  website: string;
  configuration: ICrawlConfig;
  frequency: 'daily' | 'weekly' | 'monthly';
  nextRun: Date;
  lastRun?: Date;
  status: 'active' | 'paused' | 'disabled';
  lastAuditId?: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const ScheduledAuditSchema = new Schema<IScheduledAudit>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    website: { type: String, required: true },
    configuration: { type: Schema.Types.Mixed, required: true },
    frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
    nextRun: { type: Date, required: true, index: true },
    lastRun: { type: Date },
    status: { type: String, enum: ['active', 'paused', 'disabled'], default: 'active' },
    lastAuditId: { type: Schema.Types.ObjectId, ref: 'Audit' },
  },
  { timestamps: true }
);

export const ScheduledAudit = mongoose.model<IScheduledAudit>('ScheduledAudit', ScheduledAuditSchema);
