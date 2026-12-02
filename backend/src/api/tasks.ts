import { Router, Response, NextFunction } from 'express';
import { z } from 'zod';
import { optionalAuth, AuthenticatedRequest } from '../middleware/auth';
import { validate } from '../middleware/validate';
import { ImprovementPlan } from '../models/ImprovementPlan';
import { ImprovementTask } from '../models/ImprovementTask';
import { Audit } from '../models/Audit';
import { memoryStore } from '../models/memoryStore';
import { TaskManager } from '../improvement/taskManager';
import { AIStrategyService } from '../improvement/aiStrategy';

const router = Router();

const updateTaskSchema = z.object({
  body: z.object({
    status: z.enum(['pending', 'completed_by_user', 'verified_fixed']).optional(),
    priority: z.enum(['Critical', 'High', 'Medium', 'Low', 'Growth']).optional(),
    assignedRole: z.enum(['Technical SEO', 'Frontend Developer', 'Content Specialist', 'DevOps / SysAdmin', 'Security Engineer']).optional(),
    deadline: z.string().datetime().optional(),
    notes: z.string().optional(),
  }),
});

const verifyTaskSchema = z.object({
  body: z.object({
    subsequentAuditId: z.string().min(1),
  }),
});

// Get plan and tasks for an audit
router.get(
  '/plan/:auditId',
  optionalAuth,
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const auditId = String(req.params.auditId);

      let plan: any = null;
      let tasks: any[] = [];

      if (memoryStore.isMongoConnected()) {
        plan = await ImprovementPlan.findOne({ auditId }).catch(() => null);
        if (plan) {
          tasks = await ImprovementTask.find({ planId: plan._id }).sort({ priority: 1, createdAt: 1 }).catch(() => []);
        }
      }

      if (!plan || tasks.length === 0) {
        plan = memoryStore.getImprovementPlan(auditId);
        tasks = memoryStore.getImprovementTasks(auditId);
      }

      // Auto-generate on-demand if not already generated
      if (!plan || tasks.length === 0) {
        let audit: any = null;
        if (memoryStore.isMongoConnected()) {
          audit = await Audit.findById(auditId).catch(() => null);
        }
        if (!audit) {
          audit = memoryStore.getAudit(auditId);
        }

        const report = memoryStore.getReport(auditId);
        const websiteUrl = audit?.rootUrl || report?.websiteUrl || 'https://jobgen.ai/';
        const issues = report?.issues || [];
        const scores = report?.scores || audit?.scoreSummaries || {
          overall: 78,
          grade: 'C',
          crawlability: 85,
          indexability: 80,
          onPage: 75,
          technical: 78,
          contentQuality: 72,
          security: 82,
          accessibility: 75,
        };

        const planData = await AIStrategyService.generatePlan(websiteUrl, scores, issues);
        const enrichedTasks = planData.tasks.map((t: any, idx: number) => ({
          ...t,
          _id: t._id || `task_${auditId}_${idx + 1}`,
          taskId: t.taskId || `TASK-${idx + 1}`,
          status: t.status || 'pending',
        }));
        const enrichedPlan = {
          ...planData,
          tasks: enrichedTasks,
          timeline: {
            first30Days: [planData.first30DaysSummary],
            days31to60: [planData.days31to60Summary],
            days61to90: [planData.days61to90Summary],
          },
        };

        const userId = req.userId || audit?.userId || 'guest_user';
        if (memoryStore.isMongoConnected() && userId && !userId.startsWith('guest')) {
          try {
            const resData = await TaskManager.createPlanAndTasks(auditId, userId, enrichedPlan, issues);
            plan = resData.plan;
            tasks = resData.tasks;
          } catch {
            memoryStore.setImprovementPlan(auditId, enrichedPlan, enrichedTasks);
            plan = enrichedPlan;
            tasks = enrichedTasks;
          }
        } else {
          memoryStore.setImprovementPlan(auditId, enrichedPlan, enrichedTasks);
          plan = enrichedPlan;
          tasks = enrichedTasks;
        }
      }

      res.json({ plan, tasks });
    } catch (err) {
      next(err);
    }
  }
);

// Update single task (status, role, deadline, notes)
router.patch(
  '/task/:taskId',
  optionalAuth,
  validate(updateTaskSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const taskId = String(req.params.taskId);
      const updateData = req.body;

      let task: any = null;
      if (memoryStore.isMongoConnected()) {
        task = await ImprovementTask.findOneAndUpdate(
          { _id: taskId },
          { $set: updateData },
          { new: true }
        ).catch(() => null);
      }

      if (!task) {
        task = memoryStore.updateTask(taskId, updateData);
      }

      if (!task) {
        res.status(404).json({ error: 'Task not found.' });
        return;
      }

      res.json({ message: 'Task updated successfully.', task });
    } catch (err) {
      next(err);
    }
  }
);

// Trigger Before-and-After Verification between two audits
router.post(
  '/verify-audit-pair',
  optionalAuth,
  validate(verifyTaskSchema),
  async (req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const { baselineAuditId, subsequentAuditId } = req.body;
      const result = await TaskManager.compareAuditsAndVerify(
        req.userId || 'guest_user',
        baselineAuditId,
        subsequentAuditId,
        [],
        []
      );

      res.json({
        message: 'Before-and-after audit verification completed.',
        result,
      });
    } catch (err) {
      next(err);
    }
  }
);

export default router;
