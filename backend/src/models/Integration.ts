import mongoose, { Document, Schema } from 'mongoose';

export interface IIntegration extends Document {
  userId: mongoose.Types.ObjectId;
  provider: 'google' | 'bing' | 'yahoo' | 'anthropic' | 'groq' | 'pagespeed' | 'ahrefs' | 'moz' | 'dataforseo';
  encryptedCredentials: {
    ciphertext: string;
    iv: string;
    tag: string;
  };
  metadata?: Record<string, any>;
  connectionStatus: 'connected' | 'disconnected' | 'error';
  tokenExpiry?: Date;
  lastSync?: Date;
  errorMessage?: string;
  createdAt: Date;
  updatedAt: Date;
}

const IntegrationSchema = new Schema<IIntegration>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    provider: {
      type: String,
      enum: ['google', 'bing', 'yahoo', 'anthropic', 'groq', 'pagespeed', 'ahrefs', 'moz', 'dataforseo'],
      required: true,
    },
    encryptedCredentials: {
      ciphertext: { type: String, required: true },
      iv: { type: String, required: true },
      tag: { type: String, required: true },
    },
    metadata: { type: Schema.Types.Mixed },
    connectionStatus: {
      type: String,
      enum: ['connected', 'disconnected', 'error'],
      default: 'disconnected',
    },
    tokenExpiry: { type: Date },
    lastSync: { type: Date },
    errorMessage: { type: String },
  },
  { timestamps: true }
);

IntegrationSchema.index({ userId: 1, provider: 1 }, { unique: true });

export const Integration = mongoose.model<IIntegration>('Integration', IntegrationSchema);
