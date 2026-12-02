import mongoose, { Document, Schema } from 'mongoose';

export interface IEncryptedReport extends Document {
  auditId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  ciphertext: string;
  iv: string;
  salt: string;
  authTag?: string;
  encryptionAlgorithm: string;
  kdfParams: {
    name: string;
    iterations: number;
    hash: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const EncryptedReportSchema = new Schema<IEncryptedReport>(
  {
    auditId: { type: Schema.Types.ObjectId, ref: 'Audit', required: true, unique: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    ciphertext: { type: String, required: true },
    iv: { type: String, required: true },
    salt: { type: String, required: true },
    authTag: { type: String },
    encryptionAlgorithm: { type: String, default: 'AES-256-GCM' },
    kdfParams: {
      name: { type: String, default: 'PBKDF2' },
      iterations: { type: Number, default: 100000 },
      hash: { type: String, default: 'SHA-256' },
    },
  },
  { timestamps: true }
);

export const EncryptedReport = mongoose.model<IEncryptedReport>('EncryptedReport', EncryptedReportSchema);
