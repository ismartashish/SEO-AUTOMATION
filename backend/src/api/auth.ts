import { Router, Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { User } from '../models/User';
import { config } from '../config';
import { validate } from '../middleware/validate';
import { authenticateJwt, AuthenticatedRequest } from '../middleware/auth';
import { CryptoService } from '../crypto/encryption';

const router = Router();

const registerSchema = z.object({
  body: z.object({
    name: z.string().min(2).max(100),
    email: z.string().email(),
    password: z.string().min(8, 'Password must be at least 8 characters long'),
  }),
});

const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

// Helper for cookie options
const getCookieOptions = () => ({
  httpOnly: true,
  secure: config.env === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
});

router.post('/register', validate(registerSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { name, email, password } = req.body;
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      res.status(409).json({ error: 'A user with this email address already exists.' });
      return;
    }

    const salt = await bcrypt.genSalt(12);
    const passwordHash = await bcrypt.hash(password, salt);

    const user = await User.create({
      name,
      email: email.toLowerCase(),
      passwordHash,
      roles: ['user'],
    });

    const accessToken = jwt.sign({ userId: user._id.toString() }, config.jwt.accessSecret, {
      expiresIn: '15m',
    });
    const refreshToken = jwt.sign({ userId: user._id.toString() }, config.jwt.refreshSecret, {
      expiresIn: '7d',
    });

    user.refreshTokenHash = CryptoService.hashToken(refreshToken);
    await user.save();

    res.cookie('refreshToken', refreshToken, getCookieOptions());
    res.status(201).json({
      message: 'Registration successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/login', validate(loginSchema), async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase() });

    if (!user) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      res.status(401).json({ error: 'Invalid email or password.' });
      return;
    }

    const accessToken = jwt.sign({ userId: user._id.toString() }, config.jwt.accessSecret, {
      expiresIn: '15m',
    });
    const refreshToken = jwt.sign({ userId: user._id.toString() }, config.jwt.refreshSecret, {
      expiresIn: '7d',
    });

    user.refreshTokenHash = CryptoService.hashToken(refreshToken);
    await user.save();

    res.cookie('refreshToken', refreshToken, getCookieOptions());
    res.json({
      message: 'Login successful',
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
      },
      accessToken,
    });
  } catch (err) {
    next(err);
  }
});

router.post('/refresh', async (req: Request, res: Response, next: NextFunction): Promise<void> => {
  try {
    const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
    if (!refreshToken) {
      res.status(401).json({ error: 'Refresh token required.' });
      return;
    }

    let decoded: { userId: string };
    try {
      decoded = jwt.verify(refreshToken, config.jwt.refreshSecret) as { userId: string };
    } catch {
      res.status(401).json({ error: 'Invalid or expired refresh token.' });
      return;
    }

    const user = await User.findById(decoded.userId);
    if (!user || !user.refreshTokenHash) {
      res.status(401).json({ error: 'User session not found.' });
      return;
    }

    // Verify token hash
    const incomingHash = CryptoService.hashToken(refreshToken);
    if (incomingHash !== user.refreshTokenHash) {
      // Possible token reuse attack detected! Revoke all tokens
      user.refreshTokenHash = undefined;
      await user.save();
      res.clearCookie('refreshToken');
      res.status(401).json({ error: 'Invalid session token reuse detected. Please log in again.' });
      return;
    }

    // Token rotation: Issue NEW access token and NEW refresh token
    const newAccessToken = jwt.sign({ userId: user._id.toString() }, config.jwt.accessSecret, {
      expiresIn: '15m',
    });
    const newRefreshToken = jwt.sign({ userId: user._id.toString() }, config.jwt.refreshSecret, {
      expiresIn: '7d',
    });

    user.refreshTokenHash = CryptoService.hashToken(newRefreshToken);
    await user.save();

    res.cookie('refreshToken', newRefreshToken, getCookieOptions());
    res.json({
      accessToken: newAccessToken,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        roles: user.roles,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', authenticateJwt, async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
  try {
    if (req.user) {
      req.user.refreshTokenHash = undefined;
      await req.user.save();
    }
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out successfully.' });
  } catch (err) {
    next(err);
  }
});

router.get('/me', authenticateJwt, async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  res.json({
    user: {
      id: req.user!._id,
      name: req.user!.name,
      email: req.user!.email,
      roles: req.user!.roles,
    },
  });
});

export default router;
