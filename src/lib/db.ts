import { neon } from "@neondatabase/serverless";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import type { Playbook, PlaybookAnalytics, PlaybookStep } from "./types";
import { BUILTIN_TEMPLATES } from "./templates";

const LOCAL_DB_PATH = path.join(process.cwd(), ".playbookflow-local.json");

interface LocalStore {
  playbooks: Playbook[];
  progress: Array<{
    experienceId: string;
    playbookId: string;
    stepId: string;
    userId: string;
    completedAt: string;
  }>;
}

let schemaInitialized = false;

function hasPostgres(): boolean {
  return Boolean(process.env.DATABASE_URL && process.env.DATABASE_URL.trim().length > 0);
}

function getSql() {
  return neon(process.env.DATABASE_URL!);
}

async function ensureSchema() {
  if (!hasPostgres() || schemaInitialized) return;
  const sql = getSql();
  await sql`
    CREATE TABLE IF NOT EXISTS pf_playbooks (
      id TEXT PRIMARY KEY,
      experience_id TEXT NOT NULL,
      title TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      category TEXT NOT NULL DEFAULT 'General',
      sequential_lock BOOLEAN NOT NULL DEFAULT FALSE,
      steps_json TEXT NOT NULL DEFAULT '[]',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_pf_playbooks_exp ON pf_playbooks (experience_id);
  `;
  await sql`
    CREATE TABLE IF NOT EXISTS pf_progress (
      experience_id TEXT NOT NULL,
      playbook_id TEXT NOT NULL,
      step_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      completed_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      PRIMARY KEY (experience_id, playbook_id, step_id, user_id)
    );
  `;
  await sql`
    CREATE INDEX IF NOT EXISTS idx_pf_progress_exp ON pf_progress (experience_id, user_id);
  `;
  schemaInitialized = true;
}

async function readLocalStore(): Promise<LocalStore> {
  try {
    const raw = await fs.readFile(LOCAL_DB_PATH, "utf8");
    return JSON.parse(raw) as LocalStore;
  } catch {
    return { playbooks: [], progress: [] };
  }
}

async function writeLocalStore(store: LocalStore): Promise<void> {
  try {
    await fs.writeFile(LOCAL_DB_PATH, JSON.stringify(store, null, 2), "utf8");
  } catch {
    // On read-only serverless filesystems without DATABASE_URL, keep graceful fallback
  }
}

function buildStarterPlaybook(experienceId: string): Playbook {
  const tpl = BUILTIN_TEMPLATES[0];
  const now = new Date().toISOString();
  return {
    id: `pb_${crypto.randomBytes(6).toString("hex")}`,
    experienceId,
    title: tpl.title,
    subtitle: tpl.subtitle,
    category: tpl.category,
    sequentialLock: tpl.sequentialLock,
    steps: tpl.steps.map((s, idx) => ({
      ...s,
      id: `st_${crypto.randomBytes(5).toString("hex")}`,
      orderIndex: idx,
    })),
    createdAt: now,
    updatedAt: now,
  };
}

export async function listPlaybooks(experienceId: string): Promise<Playbook[]> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT id, experience_id, title, subtitle, category, sequential_lock, steps_json, created_at, updated_at
      FROM pf_playbooks
      WHERE experience_id = ${experienceId}
      ORDER BY created_at ASC
    `;
    if (rows.length === 0) {
      const starter = buildStarterPlaybook(experienceId);
      await savePlaybook(starter);
      return [starter];
    }
    return rows.map((r) => ({
      id: String(r.id),
      experienceId: String(r.experience_id),
      title: String(r.title),
      subtitle: String(r.subtitle ?? ""),
      category: String(r.category ?? "General"),
      sequentialLock: Boolean(r.sequential_lock),
      steps: JSON.parse(String(r.steps_json || "[]")) as PlaybookStep[],
      createdAt: new Date(String(r.created_at)).toISOString(),
      updatedAt: new Date(String(r.updated_at)).toISOString(),
    }));
  }

  const store = await readLocalStore();
  let found = store.playbooks.filter((p) => p.experienceId === experienceId);
  if (found.length === 0) {
    const starter = buildStarterPlaybook(experienceId);
    store.playbooks.push(starter);
    await writeLocalStore(store);
    found = [starter];
  }
  return found;
}

export async function savePlaybook(playbook: Playbook): Promise<Playbook> {
  const normalized: Playbook = {
    ...playbook,
    updatedAt: new Date().toISOString(),
    steps: playbook.steps.map((s, idx) => ({
      ...s,
      id: s.id || `st_${crypto.randomBytes(5).toString("hex")}`,
      orderIndex: idx,
    })),
  };

  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    await sql`
      INSERT INTO pf_playbooks (id, experience_id, title, subtitle, category, sequential_lock, steps_json, created_at, updated_at)
      VALUES (
        ${normalized.id},
        ${normalized.experienceId},
        ${normalized.title},
        ${normalized.subtitle},
        ${normalized.category},
        ${normalized.sequentialLock},
        ${JSON.stringify(normalized.steps)},
        ${normalized.createdAt},
        ${normalized.updatedAt}
      )
      ON CONFLICT (id) DO UPDATE SET
        title = EXCLUDED.title,
        subtitle = EXCLUDED.subtitle,
        category = EXCLUDED.category,
        sequential_lock = EXCLUDED.sequential_lock,
        steps_json = EXCLUDED.steps_json,
        updated_at = EXCLUDED.updated_at
    `;
    return normalized;
  }

  const store = await readLocalStore();
  const idx = store.playbooks.findIndex((p) => p.id === normalized.id);
  if (idx >= 0) {
    store.playbooks[idx] = normalized;
  } else {
    store.playbooks.push(normalized);
  }
  await writeLocalStore(store);
  return normalized;
}

export async function deletePlaybook(experienceId: string, playbookId: string): Promise<void> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    await sql`DELETE FROM pf_progress WHERE experience_id = ${experienceId} AND playbook_id = ${playbookId}`;
    await sql`DELETE FROM pf_playbooks WHERE experience_id = ${experienceId} AND id = ${playbookId}`;
    return;
  }

  const store = await readLocalStore();
  store.playbooks = store.playbooks.filter(
    (p) => !(p.experienceId === experienceId && p.id === playbookId)
  );
  store.progress = store.progress.filter(
    (pr) => !(pr.experienceId === experienceId && pr.playbookId === playbookId)
  );
  await writeLocalStore(store);
}

export async function getUserCompletedSteps(
  experienceId: string,
  userId: string
): Promise<string[]> {
  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    const rows = await sql`
      SELECT step_id FROM pf_progress
      WHERE experience_id = ${experienceId} AND user_id = ${userId}
    `;
    return rows.map((r) => String(r.step_id));
  }

  const store = await readLocalStore();
  return store.progress
    .filter((p) => p.experienceId === experienceId && p.userId === userId)
    .map((p) => p.stepId);
}

export async function toggleStepProgress(params: {
  experienceId: string;
  playbookId: string;
  stepId: string;
  userId: string;
  completed: boolean;
}): Promise<string[]> {
  const { experienceId, playbookId, stepId, userId, completed } = params;

  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    if (completed) {
      await sql`
        INSERT INTO pf_progress (experience_id, playbook_id, step_id, user_id)
        VALUES (${experienceId}, ${playbookId}, ${stepId}, ${userId})
        ON CONFLICT (experience_id, playbook_id, step_id, user_id) DO NOTHING
      `;
    } else {
      await sql`
        DELETE FROM pf_progress
        WHERE experience_id = ${experienceId}
          AND playbook_id = ${playbookId}
          AND step_id = ${stepId}
          AND user_id = ${userId}
      `;
    }
    return getUserCompletedSteps(experienceId, userId);
  }

  const store = await readLocalStore();
  const existsIdx = store.progress.findIndex(
    (p) =>
      p.experienceId === experienceId &&
      p.playbookId === playbookId &&
      p.stepId === stepId &&
      p.userId === userId
  );
  if (completed && existsIdx === -1) {
    store.progress.push({
      experienceId,
      playbookId,
      stepId,
      userId,
      completedAt: new Date().toISOString(),
    });
  } else if (!completed && existsIdx >= 0) {
    store.progress.splice(existsIdx, 1);
  }
  await writeLocalStore(store);
  return getUserCompletedSteps(experienceId, userId);
}

export async function getExperienceAnalytics(
  experienceId: string,
  playbooks: Playbook[]
): Promise<Record<string, PlaybookAnalytics>> {
  let rows: Array<{ playbookId: string; stepId: string; userId: string }> = [];

  if (hasPostgres()) {
    await ensureSchema();
    const sql = getSql();
    const dbRows = await sql`
      SELECT playbook_id, step_id, user_id
      FROM pf_progress
      WHERE experience_id = ${experienceId}
    `;
    rows = dbRows.map((r) => ({
      playbookId: String(r.playbook_id),
      stepId: String(r.step_id),
      userId: String(r.user_id),
    }));
  } else {
    const store = await readLocalStore();
    rows = store.progress
      .filter((p) => p.experienceId === experienceId)
      .map((p) => ({
        playbookId: p.playbookId,
        stepId: p.stepId,
        userId: p.userId,
      }));
  }

  const result: Record<string, PlaybookAnalytics> = {};

  for (const pb of playbooks) {
    const pbRows = rows.filter((r) => r.playbookId === pb.id);
    const uniqueUsers = new Set(pbRows.map((r) => r.userId));
    const activeMembers = uniqueUsers.size;

    const userStepCounts = new Map<string, number>();
    const stepCounts = new Map<string, number>();

    for (const r of pbRows) {
      userStepCounts.set(r.userId, (userStepCounts.get(r.userId) ?? 0) + 1);
      stepCounts.set(r.stepId, (stepCounts.get(r.stepId) ?? 0) + 1);
    }

    const totalSteps = pb.steps.length || 1;
    let completedAllCount = 0;
    let sumPct = 0;

    for (const u of uniqueUsers) {
      const cnt = userStepCounts.get(u) ?? 0;
      if (cnt >= pb.steps.length && pb.steps.length > 0) completedAllCount++;
      sumPct += Math.min(100, Math.round((cnt / totalSteps) * 100));
    }

    const stepStats = pb.steps.map((s) => {
      const count = stepCounts.get(s.id) ?? 0;
      const rate = activeMembers > 0 ? Math.round((count / activeMembers) * 100) : 0;
      return {
        stepId: s.id,
        title: s.title,
        phase: s.phase,
        completedCount: count,
        completionRate: rate,
      };
    });

    let biggestDropoffStep: PlaybookAnalytics["biggestDropoffStep"] = undefined;
    if (activeMembers > 0 && stepStats.length > 0) {
      const sorted = [...stepStats].sort((a, b) => a.completionRate - b.completionRate);
      biggestDropoffStep = {
        stepId: sorted[0].stepId,
        title: sorted[0].title,
        completionRate: sorted[0].completionRate,
      };
    }

    result[pb.id] = {
      playbookId: pb.id,
      activeMembers,
      completedAllCount,
      avgCompletionRate: activeMembers > 0 ? Math.round(sumPct / activeMembers) : 0,
      biggestDropoffStep,
      steps: stepStats,
    };
  }

  return result;
}
