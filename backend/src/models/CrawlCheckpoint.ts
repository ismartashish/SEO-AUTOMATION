import mongoose, { Document, Schema } from 'mongoose';

export interface ICrawlCheckpoint extends Document {
  auditId: mongoose.Types.ObjectId;
  frontier: string[];
  crawledUrls: string[];
  discoveredCount: number;
  progressPercent: number;
  retryState: Record<string, number>;
  createdAt: Date;
  updatedAt: Date;
}

const CrawlCheckpointSchema = new Schema<ICrawlCheckpoint>(
  {
    auditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true, unique: true, index: true },
    frontier: { type: [String], default: [] },
    crawledUrls: { type: [String], default: [] },
    discoveredCount: { type: Number, default: 0 },
    progressPercent: { type: Number, default: 0 },
    retryState: { type: Map, of: Number, default: {} },
  },
  { timestamps: true }
);

export const CrawlCheckpoint = mongoose.model<ICrawlCheckpoint>('CrawlCheckpoint', CrawlCheckpointSchema);
