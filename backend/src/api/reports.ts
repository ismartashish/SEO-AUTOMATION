import { Router, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { authenticateJwt, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { EncryptedReport } from '../models/EncryptedReport';
import { ShareLink } from '../models/ShareLink';
import { Audit } from '../models/Audit';
import { CryptoService } from '../crypto/encryption';

const router = Router();

const encryptedUploadSchema = z.object({
  body: z.object({
    ciphertext: z.string().min(1),
    iv: z.string().min(1),
    salt: z.string().min(1),
    authTag: z.string().optional(),
    encryptionAlgorithm: z.string().default('AES-256-GCM'),
    kdfParams: z.object({
      name: z.string().default('PBKDF2'),
      iterations: z.number().default(100000),
      hash: z.string().default('SHA-256'),
    }).optional(),
  }),
});

const shareLinkSchema = z.object({
  body: z.object({
    encryptedKeyWrapper: z.string().min(1),
    expiryHours: z.number().min(1).max(720).default(24),
    isOneTime: z.boolean().default(false),
  }),
});

// Upload encrypted report ciphertext from browser
router.post(
  '/:auditId/encrypted-upload',
  authenticateJwt,
  validate(encryptedUploadSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { auditId } = req.params;
      const audit = await Audit.findOne({ _id: auditId, userId: req.userId });
      if (!audit) {
        res.status(404).json({ error: 'Audit not found or access denied.' });
        return;
      }

      const { ciphertext, iv, salt, authTag, encryptionAlgorithm, kdfParams } = req.body;

      const report = await EncryptedReport.findOneAndUpdate(
        { auditId },
        {
          auditId,
          userId: req.userId,
          ciphertext,
          iv,
          salt,
          authTag,
          encryptionAlgorithm: encryptionAlgorithm || 'AES-256-GCM',
          kdfParams: kdfParams || { name: 'PBKDF2', iterations: 100000, hash: 'SHA-256' },
        },
        { upsert: true, new: true }
      );

      res.status(201).json({
        message: 'Encrypted report stored securely.',
        reportId: report._id,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Fetch ciphertext for browser-side decryption
router.get(
  '/:auditId/ciphertext',
  authenticateJwt,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { auditId } = req.params;
      const report = await EncryptedReport.findOne({ auditId, userId: req.userId });

      if (!report) {
        res.status(404).json({ error: 'Encrypted report not found.' });
        return;
      }

      res.json({
        auditId: report.auditId,
        ciphertext: report.ciphertext,
        iv: report.iv,
        salt: report.salt,
        authTag: report.authTag,
        encryptionAlgorithm: report.encryptionAlgorithm,
        kdfParams: report.kdfParams,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Create expiring, secure share link
router.post(
  '/:auditId/share',
  authenticateJwt,
  validate(shareLinkSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { auditId } = req.params;
      const audit = await Audit.findOne({ _id: auditId, userId: req.userId });
      if (!audit) {
        res.status(404).json({ error: 'Audit not found.' });
        return;
      }

      const { encryptedKeyWrapper, expiryHours, isOneTime } = req.body;
      const shareId = CryptoService.generateSecureToken(16);
      const accessToken = CryptoService.generateSecureToken(32);
      const hashedToken = CryptoService.hashToken(accessToken);

      const expiresAt = new Date(Date.now() + expiryHours * 3600 * 1000);

      await ShareLink.create({
        shareId,
        auditId,
        userId: req.userId,
        encryptedKeyWrapper,
        hashedToken,
        expiresAt,
        isOneTime,
        isRevoked: false,
      });

      res.status(201).json({
        shareId,
        accessToken,
        expiresAt,
        isOneTime,
      });
    } catch (err) {
      next(err);
    }
  }
);

// Public access to shared report by shareId with token validation
router.get(
  '/share/:shareId',
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { shareId } = req.params;
      const tokenHeader = req.headers['x-share-token'] as string;

      const shareLink = await ShareLink.findOne({ shareId });
      if (!shareLink || shareLink.isRevoked || shareLink.expiresAt < new Date()) {
        res.status(404).json({ error: 'Share link has expired or been revoked.' });
        return;
      }

      if (tokenHeader && CryptoService.hashToken(tokenHeader) !== shareLink.hashedToken) {
        res.status(403).json({ error: 'Invalid share token.' });
        return;
      }

      if (shareLink.isOneTime && shareLink.redeemedAt) {
        res.status(410).json({ error: 'This one-time share link has already been redeemed.' });
        return;
      }

      const report = await EncryptedReport.findOne({ auditId: shareLink.auditId });
      if (!report) {
        res.status(404).json({ error: 'Report data not found.' });
        return;
      }

      if (shareLink.isOneTime) {
        shareLink.redeemedAt = new Date();
      }
      shareLink.viewsCount++;
      await shareLink.save();

      res.json({
        ciphertext: report.ciphertext,
        iv: report.iv,
        salt: report.salt,
        authTag: report.authTag,
        encryptionAlgorithm: report.encryptionAlgorithm,
        kdfParams: report.kdfParams,
        encryptedKeyWrapper: shareLink.encryptedKeyWrapper,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
