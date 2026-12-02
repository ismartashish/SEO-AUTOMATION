import mongoose from 'mongoose';
import { ImprovementPlan } from '../models/ImprovementPlan';
import { ImprovementTask, IImprovementTask } from '../models/ImprovementTask';
import { AuditComparison, IIssueDiff } from '../models/AuditComparison';
import { Audit } from '../models/Audit';
import { IIssue } from '../checks/types';

export class TaskManager {
  /**
   * Persists the generated improvement plan and creates individual improvement tasks
   */
  public static async createPlanAndTasks(
    auditId: string,
    userId: string,
    planData: any,
    issues: IIssue[]
  ) {
    const existingPlan = await ImprovementPlan.findOne({ auditId });
    if (existingPlan) {
      await ImprovementTask.deleteMany({ planId: existingPlan._id });
      await ImprovementPlan.deleteOne({ _id: existingPlan._id });
    }

    const plan = await ImprovementPlan.create({
      auditId,
      userId,
      planSummary: planData.executiveSummary,
      executiveCondition: planData.websiteCondition,
      quickWins: planData.quickWins,
      timeline: {
        first30Days: [planData.first30DaysSummary],
        days31to60: [planData.days31to60Summary],
        days61to90: [planData.days61to90Summary],
      },
      priorityBreakdown: {
        criticalCount: planData.tasks.filter((t: any) => t.priority === 'Critical').length,
        highCount: planData.tasks.filter((t: any) => t.priority === 'High').length,
        mediumCount: planData.tasks.filter((t: any) => t.priority === 'Medium').length,
        lowCount: planData.tasks.filter((t: any) => t.priority === 'Low').length,
        growthCount: planData.tasks.filter((t: any) => t.priority === 'Growth').length,
      },
    });

    const tasksToInsert = planData.tasks.map((t: any) => {
      const matchingIssue = issues.find(i => t.relatedIssueIds.includes(i.id));
      return {
        taskId: t.taskId,
        planId: plan._id,
        auditId,
        userId,
        issueFingerprints: t.relatedIssueIds,
        affectedUrls: matchingIssue ? matchingIssue.affectedUrls : [],
        title: t.title,
        problem: t.problem,
        explanation: t.explanation,
        exactInstructions: t.exactInstructions,
        codeExample: t.codeExample,
        assignedRole: t.assignedRole,
        priority: t.priority,
        estimatedEffort: t.estimatedEffort,
        dependencies: t.dependencies,
        expectedImpact: t.expectedImpact,
        verificationMethod: t.verificationMethod,
        status: 'pending',
        notes: '',
      };
    });

    const createdTasks = await ImprovementTask.insertMany(tasksToInsert);
    return { plan, tasks: createdTasks };
  }

  /**
   * Compares a baseline audit against a subsequent audit and verifies task resolution
   */
  public static async compareAuditsAndVerify(
    userId: string,
    baselineAuditId: string,
    subsequentAuditId: string,
    baselineIssues: IIssue[],
    subsequentIssues: IIssue[]
  ) {
    const baselineAudit = await Audit.findById(baselineAuditId);
    const subsequentAudit = await Audit.findById(subsequentAuditId);

    if (!baselineAudit || !subsequentAudit) {
      throw new Error('Audit records not found for comparison.');
    }

    const baselineMap = new Map(baselineIssues.map(i => [i.id, i]));
    const subsequentMap = new Map(subsequentIssues.map(i => [i.id, i]));

    const fixedIssues: IIssueDiff[] = [];
    const remainingIssues: IIssueDiff[] = [];
    const newIssues: IIssueDiff[] = [];
    const regressedIssues: IIssueDiff[] = [];

    // Check baseline issues against subsequent
    for (const [id, baseIssue] of baselineMap.entries()) {
      const subIssue = subsequentMap.get(id);
      if (!subIssue || subIssue.affectedCount === 0) {
        fixedIssues.push({
          fingerprint: id,
          name: baseIssue.name,
          category: baseIssue.category,
          severity: baseIssue.severity,
          previousUrlCount: baseIssue.affectedCount,
          currentUrlCount: 0,
        });
      } else if (subIssue.affectedCount > baseIssue.affectedCount) {
        regressedIssues.push({
          fingerprint: id,
          name: subIssue.name,
          category: subIssue.category,
          severity: subIssue.severity,
          previousUrlCount: baseIssue.affectedCount,
          currentUrlCount: subIssue.affectedCount,
        });
      } else {
        remainingIssues.push({
          fingerprint: id,
          name: subIssue.name,
          category: subIssue.category,
          severity: subIssue.severity,
          previousUrlCount: baseIssue.affectedCount,
          currentUrlCount: subIssue.affectedCount,
        });
      }
    }

    // Check newly appeared issues
    for (const [id, subIssue] of subsequentMap.entries()) {
      if (!baselineMap.has(id)) {
        newIssues.push({
          fingerprint: id,
          name: subIssue.name,
          category: subIssue.category,
          severity: subIssue.severity,
          previousUrlCount: 0,
          currentUrlCount: subIssue.affectedCount,
        });
      }
    }

    const scoreChanges = {
      overallDiff: subsequentAudit.scoreSummaries.overall - baselineAudit.scoreSummaries.overall,
      crawlabilityDiff: subsequentAudit.scoreSummaries.crawlability - baselineAudit.scoreSummaries.crawlability,
      indexabilityDiff: subsequentAudit.scoreSummaries.indexability - baselineAudit.scoreSummaries.indexability,
      onPageDiff: subsequentAudit.scoreSummaries.onPage - baselineAudit.scoreSummaries.onPage,
      technicalDiff: subsequentAudit.scoreSummaries.technical - baselineAudit.scoreSummaries.technical,
      contentDiff: subsequentAudit.scoreSummaries.contentQuality - baselineAudit.scoreSummaries.contentQuality,
      performanceDiff: subsequentAudit.scoreSummaries.performance - baselineAudit.scoreSummaries.performance,
      securityDiff: subsequentAudit.scoreSummaries.security - baselineAudit.scoreSummaries.security,
      accessibilityDiff: subsequentAudit.scoreSummaries.accessibility - baselineAudit.scoreSummaries.accessibility,
    };

    // Save or update AuditComparison
    const comparison = await AuditComparison.findOneAndUpdate(
      { baselineAuditId, targetAuditId: subsequentAuditId },
      {
        userId,
        baselineAuditId,
        targetAuditId: subsequentAuditId,
        scoreChanges,
        fixedIssues,
        newIssues,
        regressedIssues,
        remainingIssues,
        totalFixedCount: fixedIssues.length,
        totalNewCount: newIssues.length,
      },
      { upsert: true, new: true }
    );

    // Update tasks verification status
    const tasks = await ImprovementTask.find({ auditId: baselineAuditId });
    const fixedFingerprints = new Set(fixedIssues.map(f => f.fingerprint));

    for (const task of tasks) {
      const isFixed = task.issueFingerprints.every(fp => fixedFingerprints.has(fp));
      if (isFixed) {
        task.status = 'verified_fixed';
        task.verificationResult = {
          verifiedAt: new Date(),
          subsequentAuditId: subsequentAudit._id as mongoose.Types.ObjectId,
          isFixed: true,
          remainingUrlCount: 0,
          measuredScoreChange: scoreChanges.overallDiff,
          evidence: `Verified in subsequent crawl: issue fingerprint(s) [${task.issueFingerprints.join(', ')}] resolved.`,
        };
        await task.save();
      } else if (task.status === 'completed_by_user') {
        const stillRemaining = task.issueFingerprints.some(fp => subsequentMap.has(fp));
        if (stillRemaining) {
          task.verificationResult = {
            verifiedAt: new Date(),
            subsequentAuditId: subsequentAudit._id as mongoose.Types.ObjectId,
            isFixed: false,
            remainingUrlCount: task.affectedUrls.length,
            evidence: 'Issue was marked completed by user, but subsequent crawl detected remaining occurrences.',
          };
          await task.save();
        }
      }
    }

    return { comparison, fixedCount: fixedIssues.length, newCount: newIssues.length };
  }
}
