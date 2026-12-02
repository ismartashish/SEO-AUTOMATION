import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { IAudit, ICrawlConfig, IScoreSummaries, ICrawlTotals } from './Audit';

/**
 * In-Memory & Local JSON Fallback Store when MongoDB is not running.
 * Ensures the application works out-of-the-box and persists across ts-node-dev restarts.
 */

const STORAGE_FILE = path.resolve(__dirname, '../../../.local_datastore.json');

class MemoryDataStore {
  private audits = new Map<string, any>();
  private users = new Map<string, any>();
  private improvementPlans = new Map<string, any>();
  private improvementTasks = new Map<string, any[]>();
  private reports = new Map<string, any>();
  private integrations = new Map<string, any>();

  constructor() {
    this.loadFromDisk();
  }

  private loadFromDisk(): void {
    try {
      if (fs.existsSync(STORAGE_FILE)) {
        const raw = fs.readFileSync(STORAGE_FILE, 'utf-8');
        const data = JSON.parse(raw);
        if (data.audits) {
          for (const [k, v] of Object.entries(data.audits)) {
            const item: any = v;
            if (item.createdAt) item.createdAt = new Date(item.createdAt);
            if (item.updatedAt) item.updatedAt = new Date(item.updatedAt);
            this.audits.set(k, item);
          }
        }
        if (data.reports) {
          for (const [k, v] of Object.entries(data.reports)) {
            this.reports.set(k, v);
          }
        }
        if (data.improvementPlans) {
          for (const [k, v] of Object.entries(data.improvementPlans)) {
            this.improvementPlans.set(k, v);
          }
        }
        if (data.improvementTasks) {
          for (const [k, v] of Object.entries(data.improvementTasks)) {
            this.improvementTasks.set(k, v as any[]);
          }
        }
        if (data.integrations) {
          for (const [k, v] of Object.entries(data.integrations)) {
            this.integrations.set(k, v);
          }
        }
      }
    } catch (err: any) {
      console.warn('[MemoryStore] Failed to load local cache file:', err.message);
    }
  }

  private saveToDisk(): void {
    try {
      const data = {
        audits: Object.fromEntries(this.audits),
        reports: Object.fromEntries(this.reports),
        improvementPlans: Object.fromEntries(this.improvementPlans),
        improvementTasks: Object.fromEntries(this.improvementTasks),
        integrations: Object.fromEntries(this.integrations),
      };
      fs.writeFileSync(STORAGE_FILE, JSON.stringify(data, null, 2), 'utf-8');
    } catch (err: any) {
      console.warn('[MemoryStore] Failed to persist cache to disk:', err.message);
    }
  }

  public isMongoConnected(): boolean {
    return mongoose.connection.readyState === 1;
  }

  // Audits
  public createAudit(data: any): any {
    const id = new mongoose.Types.ObjectId().toString();
    const doc = {
      _id: id,
      ...data,
      crawlTotals: data.crawlTotals || {
        discoveredUrls: 0,
        crawledPages: 0,
        skippedPages: 0,
        failedUrls: 0,
        internalUrls: 0,
        externalUrls: 0,
        averageResponseTimeMs: 0,
        statusCodes: {},
        criticalIssuesCount: 0,
        highIssuesCount: 0,
        mediumIssuesCount: 0,
        lowIssuesCount: 0,
      },
      scoreSummaries: data.scoreSummaries || {
        overall: 0,
        crawlability: 0,
        indexability: 0,
        onPage: 0,
        technical: 0,
        contentQuality: 0,
        performance: 0,
        security: 0,
        accessibility: 0,
        googleVisibility: null,
        bingVisibility: null,
        yahooVisibility: null,
        grade: 'Needs Improvement',
      },
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    this.audits.set(id, doc);
    this.saveToDisk();
    return doc;
  }

  public getAudit(id: string): any {
    return this.audits.get(id) || null;
  }

  public updateAudit(id: string, updates: any): any {
    const existing = this.audits.get(id);
    if (!existing) return null;
    const updated = { ...existing, ...updates, updatedAt: new Date() };
    this.audits.set(id, updated);
    this.saveToDisk();
    return updated;
  }

  public listAudits(userId?: string): any[] {
    const all = Array.from(this.audits.values());
    if (!userId || userId.startsWith('guest')) {
      return all.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return all
      .filter(a => a.userId === userId || a.userId?.toString() === userId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  // Reports
  public setReport(auditId: string, reportData: any): void {
    this.reports.set(auditId, reportData);
    this.saveToDisk();
  }

  public getReport(auditId: string): any {
    return this.reports.get(auditId) || null;
  }

  // Improvement Plans & Tasks
  public setImprovementPlan(auditId: string, plan: any, tasks: any[]): void {
    const safeTasks = (tasks || []).map((t: any, idx: number) => ({
      ...t,
      _id: t._id || t.taskId || `task_${auditId}_${idx + 1}`,
      taskId: t.taskId || `TASK-${idx + 1}`,
      status: t.status || 'pending',
    }));
    this.improvementPlans.set(auditId, plan);
    this.improvementTasks.set(auditId, safeTasks);
    this.saveToDisk();
  }

  public getImprovementPlan(auditId: string): any {
    return this.improvementPlans.get(auditId) || null;
  }

  public getImprovementTasks(auditId: string): any[] {
    return this.improvementTasks.get(auditId) || [];
  }

  public updateTask(taskId: string, updates: any): any {
    for (const [auditId, tasks] of this.improvementTasks.entries()) {
      const idx = tasks.findIndex(t => t._id === taskId || t.taskId === taskId);
      if (idx !== -1) {
        tasks[idx] = { ...tasks[idx], ...updates, updatedAt: new Date() };
        this.improvementTasks.set(auditId, tasks);
        this.saveToDisk();
        return tasks[idx];
      }
    }
    return null;
  }

  // Integrations (OAuth & API credentials)
  public setIntegration(userId: string, provider: string, data: any): any {
    const key = `${userId}:${provider}`;
    const doc = { ...data, userId, provider, lastSync: new Date() };
    this.integrations.set(key, doc);
    this.saveToDisk();
    return doc;
  }

  public getIntegration(userId: string | undefined, provider: string): any {
    if (userId) {
      const exact = this.integrations.get(`${userId}:${provider}`);
      if (exact) return exact;
    }
    // Fallback to guest_user or any stored integration for this provider in local dev mode
    const guest = this.integrations.get(`guest_user:${provider}`);
    if (guest) return guest;
    for (const [k, v] of this.integrations.entries()) {
      if (k.endsWith(`:${provider}`)) return v;
    }
    return null;
  }

  public listIntegrations(userId?: string): any[] {
    const result: any[] = [];
    for (const val of this.integrations.values()) {
      if (!userId || val.userId === userId || val.userId === 'guest_user') {
        const { encryptedCredentials, ...safe } = val;
        result.push(safe);
      }
    }
    return result;
  }

  public deleteIntegration(userId: string, provider: string): void {
    this.integrations.delete(`${userId}:${provider}`);
    this.saveToDisk();
  }
}

export const memoryStore = new MemoryDataStore();
