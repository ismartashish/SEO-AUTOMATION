import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { authenticateJwt, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ScheduledAudit } from '../models/ScheduledAudit';

const router = Router();

const scheduleSchema = z.object({
  body: z.object({
    website: z.string().url(),
    frequency: z.enum(['daily', 'weekly', 'monthly']).default('weekly'),
    configuration: z.record(z.any()).default({}),
  }),
});

router.get(
  '/',
  authenticateJwt,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const schedules = await ScheduledAudit.find({ userId: req.userId }).sort({ nextRun: 1 });
      res.json({ schedules });
    } catch (err) {
      next(err);
    }
  }
);

router.post(
  '/',
  authenticateJwt,
  validate(scheduleSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { website, frequency, configuration } = req.body;
      const nextRun = new Date();
      if (frequency === 'daily') nextRun.setDate(nextRun.getDate() + 1);
      else if (frequency === 'weekly') nextRun.setDate(nextRun.getDate() + 7);
      else if (frequency === 'monthly') nextRun.setMonth(nextRun.getMonth() + 1);

      const schedule = await ScheduledAudit.create({
        userId: req.userId,
        website,
        frequency,
        configuration,
        nextRun,
        status: 'active',
      });

      res.status(201).json({ message: 'Audit scheduled successfully.', schedule });
    } catch (err) {
      next(err);
    }
  }
);

router.delete(
  '/:id',
  authenticateJwt,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      await ScheduledAudit.findOneAndDelete({ _id: req.params.id, userId: req.userId });
      res.json({ message: 'Schedule removed.' });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
