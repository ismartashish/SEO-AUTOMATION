import mongoose, { Document, Schema } from 'mongoose';

export interface IShareLink extends Document {
  shareId: string;
  auditId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  encryptedKeyWrapper: string;
  hashedToken: string;
  expiresAt: Date;
  isRevoked: boolean;
  isOneTime: boolean;
  redeemedAt?: Date;
  viewsCount: number;
  createdAt: Date;
  updatedAt: Date;
}

const ShareLinkSchema = new Schema<IShareLink>(
  {
    shareId: { type: String, required: true, unique: true, index: true },
    auditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    encryptedKeyWrapper: { type: String, required: true },
    hashedToken: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }, // TTL index
    isRevoked: { type: Boolean, default: false },
    isOneTime: { type: Boolean, default: false },
    redeemedAt: { type: Date },
    viewsCount: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const ShareLink = mongoose.model<IShareLink>('ShareLink', ShareLinkSchema);
