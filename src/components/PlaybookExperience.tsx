"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  Circle,
  Lock,
  ExternalLink,
  Clock,
  Sparkles,
  Plus,
  Trash2,
  BarChart3,
  BookOpen,
  Settings2,
  Download,
  Upload,
  Trophy,
  AlertTriangle,
  Crown,
  Layers,
} from "lucide-react";
import type { ExperienceBootstrap, Playbook, PlaybookStep } from "@/lib/types";
import { BUILTIN_TEMPLATES, type PlaybookTemplate } from "@/lib/templates";

interface Props {
  initialData: ExperienceBootstrap;
}

const FREE_MAX_PLAYBOOKS = 1;
const FREE_MAX_STEPS = 10;

export default function PlaybookExperience({ initialData }: Props) {
  const [playbooks, setPlaybooks] = useState<Playbook[]>(initialData.playbooks);
  const [selectedId, setSelectedId] = useState<string>(
    initialData.playbooks[0]?.id ?? ""
  );
  const [completedSet, setCompletedSet] = useState<Set<string>>(
    () => new Set(initialData.completedStepIds)
  );
  const [analytics, setAnalytics] = useState(initialData.analytics);
  const [mode, setMode] = useState<"member" | "studio" | "analytics">("member");
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [showImportModal, setShowImportModal] = useState(false);
  const [importJson, setImportJson] = useState("");

  const isAdmin = initialData.accessLevel === "admin";
  const isPro = initialData.isPro;

  const activePlaybook = useMemo(
    () => playbooks.find((p) => p.id === selectedId) ?? playbooks[0],
    [playbooks, selectedId]
  );

  function notify(msg: string) {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  }

  // Group steps by phase preserving order
  const phases = useMemo(() => {
    if (!activePlaybook) return [];
    const map = new Map<string, PlaybookStep[]>();
    for (const s of activePlaybook.steps) {
      const key = s.phase || "Phase 1";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(s);
    }
    return Array.from(map.entries()).map(([name, steps]) => ({ name, steps }));
  }, [activePlaybook]);

  const progressStats = useMemo(() => {
    if (!activePlaybook || activePlaybook.steps.length === 0) {
      return { done: 0, total: 0, pct: 0, remainingMinutes: 0 };
    }
    const total = activePlaybook.steps.length;
    let done = 0;
    let remainingMinutes = 0;
    for (const s of activePlaybook.steps) {
      if (completedSet.has(s.id)) done++;
      else remainingMinutes += s.estimatedMinutes || 0;
    }
    return {
      done,
      total,
      pct: Math.round((done / total) * 100),
      remainingMinutes,
    };
  }, [activePlaybook, completedSet]);

  async function handleToggleStep(step: PlaybookStep, locked: boolean) {
    if (!activePlaybook || locked) return;
    const nextCompleted = !completedSet.has(step.id);

    // Optimistic update
    const next = new Set(completedSet);
    if (nextCompleted) next.add(step.id);
    else next.delete(step.id);
    setCompletedSet(next);

    try {
      const res = await fetch("/api/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId: initialData.experienceId,
          playbookId: activePlaybook.id,
          stepId: step.id,
          userId: initialData.userId,
          completed: nextCompleted,
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.analytics) setAnalytics(data.analytics);
      }
    } catch {
      // Keep optimistic state in demo/offline
    }
  }

  async function persistPlaybook(updated: Playbook, toastMessage?: string) {
    setSaving(true);
    try {
      const res = await fetch("/api/playbooks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          experienceId: initialData.experienceId,
          playbook: updated,
        }),
      });
      if (!res.ok) throw new Error("Save failed");
      const data = await res.json();
      setPlaybooks(data.playbooks);
      if (data.analytics) setAnalytics(data.analytics);
      setSelectedId(updated.id);
      if (toastMessage) notify(toastMessage);
    } catch {
      notify("Could not save changes — please try again.");
    } finally {
      setSaving(false);
    }
  }

  async function handleCreateFromTemplate(tpl: PlaybookTemplate) {
    if (!isPro && playbooks.length >= FREE_MAX_PLAYBOOKS) {
      notify("Free plan includes 1 playbook. Upgrade to Pro for unlimited playbooks.");
      return;
    }
    const now = new Date().toISOString();
    const newPb: Playbook = {
      id: `pb_${Math.random().toString(36).slice(2, 10)}`,
      experienceId: initialData.experienceId,
      title: tpl.title,
      subtitle: tpl.subtitle,
      category: tpl.category,
      sequentialLock: isPro ? tpl.sequentialLock : false,
      steps: tpl.steps.map((s, idx) => ({
        ...s,
        id: `st_${Math.random().toString(36).slice(2, 9)}`,
        orderIndex: idx,
      })),
      createdAt: now,
      updatedAt: now,
    };
    await persistPlaybook(newPb, `Imported "${tpl.title}"`);
  }

  async function handleDeletePlaybook(playbookId: string) {
    if (playbooks.length <= 1) {
      notify("At least one playbook is required.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(
        `/api/playbooks?experienceId=${encodeURIComponent(
          initialData.experienceId
        )}&playbookId=${encodeURIComponent(playbookId)}`,
        { method: "DELETE" }
      );
      if (res.ok) {
        const data = await res.json();
        setPlaybooks(data.playbooks);
        setSelectedId(data.playbooks[0]?.id ?? "");
        if (data.analytics) setAnalytics(data.analytics);
        notify("Playbook deleted.");
      }
    } finally {
      setSaving(false);
    }
  }

  function handleAddStep() {
    if (!activePlaybook) return;
    if (!isPro && activePlaybook.steps.length >= FREE_MAX_STEPS) {
      notify(`Free plan supports up to ${FREE_MAX_STEPS} steps per playbook. Upgrade to Pro for unlimited.`);
      return;
    }
    const lastPhase =
      activePlaybook.steps[activePlaybook.steps.length - 1]?.phase ?? "Phase 1: Setup";
    const newStep: PlaybookStep = {
      id: `st_${Math.random().toString(36).slice(2, 9)}`,
      phase: lastPhase,
      title: "New Action Step",
      description: "Describe the exact action members should complete here.",
      estimatedMinutes: 5,
      required: true,
      orderIndex: activePlaybook.steps.length,
    };
    const updated: Playbook = {
      ...activePlaybook,
      steps: [...activePlaybook.steps, newStep],
    };
    setPlaybooks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function updateLocalPlaybook(patch: Partial<Playbook>) {
    if (!activePlaybook) return;
    const updated = { ...activePlaybook, ...patch };
    setPlaybooks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function updateLocalStep(stepId: string, patch: Partial<PlaybookStep>) {
    if (!activePlaybook) return;
    const updated: Playbook = {
      ...activePlaybook,
      steps: activePlaybook.steps.map((s) =>
        s.id === stepId ? { ...s, ...patch } : s
      ),
    };
    setPlaybooks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function removeLocalStep(stepId: string) {
    if (!activePlaybook) return;
    const updated: Playbook = {
      ...activePlaybook,
      steps: activePlaybook.steps.filter((s) => s.id !== stepId),
    };
    setPlaybooks((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
  }

  function handleExportJson() {
    if (!activePlaybook) return;
    const payload = {
      title: activePlaybook.title,
      subtitle: activePlaybook.subtitle,
      category: activePlaybook.category,
      sequentialLock: activePlaybook.sequentialLock,
      steps: activePlaybook.steps.map((s) => ({
        phase: s.phase,
        title: s.title,
        description: s.description,
        estimatedMinutes: s.estimatedMinutes,
        resourceUrl: s.resourceUrl,
        resourceLabel: s.resourceLabel,
        required: s.required,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activePlaybook.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.playbook.json`;
    a.click();
    URL.revokeObjectURL(url);
    notify("Exported playbook JSON.");
  }

  async function handleImportJsonSubmit() {
    try {
      const parsed = JSON.parse(importJson) as Partial<PlaybookTemplate>;
      if (!parsed.title || !Array.isArray(parsed.steps) || parsed.steps.length === 0) {
        notify("Invalid JSON: must include 'title' and non-empty 'steps' array.");
        return;
      }
      await handleCreateFromTemplate({
        key: "imported",
        title: parsed.title,
        subtitle: parsed.subtitle ?? "Imported interactive playbook",
        category: parsed.category ?? "SOP",
        sequentialLock: Boolean(parsed.sequentialLock),
        steps: parsed.steps.map((s) => ({
          phase: s.phase || "Phase 1",
          title: s.title || "Untitled Step",
          description: s.description || "",
          estimatedMinutes: Number(s.estimatedMinutes) || 5,
          resourceUrl: s.resourceUrl,
          resourceLabel: s.resourceLabel,
          required: s.required !== false,
        })),
      });
      setShowImportModal(false);
      setImportJson("");
    } catch {
      notify("Could not parse JSON. Check syntax and try again.");
    }
  }

  const activeAnalytics = activePlaybook ? analytics[activePlaybook.id] : undefined;

  return (
    <div className="min-h-screen bg-[#0b0e14] text-slate-100">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#0b0e14]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-cyan-500 shadow-lg shadow-indigo-500/20">
              <Layers className="h-5 w-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold tracking-tight text-white">
                  PlaybookFlow
                </span>
                {initialData.isDemoMode && (
                  <span className="rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2 py-0.5 text-[10px] font-medium text-cyan-300">
                    Interactive Preview
                  </span>
                )}
                {isPro ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-400/30 bg-amber-400/10 px-2 py-0.5 text-[10px] font-medium text-amber-300">
                    <Crown className="h-3 w-3" /> Pro
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2 py-0.5 text-[10px] font-medium text-slate-300">
                    Free Plan
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400">
                Interactive SOPs &amp; Member Action Paths
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAdmin && (
              <div className="inline-flex rounded-lg border border-slate-800 bg-slate-900/90 p-1">
                <button
                  type="button"
                  onClick={() => setMode("member")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    mode === "member"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <BookOpen className="h-3.5 w-3.5" /> Member View
                </button>
                <button
                  type="button"
                  onClick={() => setMode("studio")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    mode === "studio"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <Settings2 className="h-3.5 w-3.5" /> Creator Studio
                </button>
                <button
                  type="button"
                  onClick={() => setMode("analytics")}
                  className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                    mode === "analytics"
                      ? "bg-indigo-600 text-white shadow"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5" /> Analytics
                </button>
              </div>
            )}

            {isAdmin && !isPro && (
              <a
                href={initialData.proCheckoutUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-indigo-500 to-cyan-500 px-3 py-1.5 text-xs font-semibold text-white shadow-md shadow-indigo-500/20 hover:opacity-95"
              >
                <Sparkles className="h-3.5 w-3.5" /> Upgrade Pro ($29.99/mo)
              </a>
            )}
          </div>
        </div>
      </header>

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-4 right-4 z-50 rounded-xl border border-indigo-500/40 bg-slate-900/95 px-4 py-2.5 text-xs font-medium text-indigo-100 shadow-2xl">
          {toast}
        </div>
      )}

      <main className="mx-auto max-w-5xl px-4 py-6">
        {/* Playbook Selector Pills */}
        <div className="mb-6 flex flex-wrap items-center gap-2">
          {playbooks.map((pb) => {
            const active = pb.id === activePlaybook?.id;
            return (
              <button
                key={pb.id}
                type="button"
                onClick={() => setSelectedId(pb.id)}
                className={`rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition ${
                  active
                    ? "border-indigo-500/70 bg-indigo-500/15 text-white"
                    : "border-slate-800 bg-slate-900/60 text-slate-400 hover:border-slate-700 hover:text-slate-200"
                }`}
              >
                <span className="block font-semibold">{pb.title}</span>
                <span className="text-[10px] text-slate-400">
                  {pb.category} · {pb.steps.length} steps
                </span>
              </button>
            );
          })}
        </div>

        {/* MEMBER VIEW */}
        {mode === "member" && activePlaybook && (
          <div className="space-y-6">
            {/* Hero Progress Card */}
            <section className="rounded-2xl border border-slate-800 bg-gradient-to-br from-slate-900 via-slate-900 to-indigo-950/40 p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-500/15 px-2.5 py-0.5 text-[11px] font-medium text-indigo-300">
                    {activePlaybook.category}
                  </span>
                  <h1 className="mt-2 text-2xl font-bold tracking-tight text-white">
                    {activePlaybook.title}
                  </h1>
                  <p className="mt-1 text-sm text-slate-400">
                    {activePlaybook.subtitle}
                  </p>
                </div>

                <div className="flex items-center gap-4 rounded-xl border border-slate-800/80 bg-slate-950/60 px-4 py-3">
                  <div>
                    <div className="text-2xl font-bold text-white">
                      {progressStats.pct}%
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {progressStats.done}/{progressStats.total} completed
                    </div>
                  </div>
                  <div className="h-8 w-px bg-slate-800" />
                  <div>
                    <div className="flex items-center gap-1 text-sm font-semibold text-cyan-300">
                      <Clock className="h-4 w-4" />
                      {progressStats.remainingMinutes} min
                    </div>
                    <div className="text-[11px] text-slate-400">remaining</div>
                  </div>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mt-5">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400 transition-all duration-300"
                    style={{ width: `${progressStats.pct}%` }}
                  />
                </div>
              </div>

              {progressStats.pct === 100 && progressStats.total > 0 && (
                <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3 text-sm text-emerald-200">
                  <Trophy className="h-5 w-5 text-emerald-400 shrink-0" />
                  <span>
                    <strong>Playbook complete!</strong> You finished every step in{" "}
                    {activePlaybook.title}.
                  </span>
                </div>
              )}
            </section>

            {/* Phases & Steps */}
            <div className="space-y-5">
              {phases.map((phase, phaseIdx) => {
                const prevPhasesDone = phases
                  .slice(0, phaseIdx)
                  .every((p) => p.steps.every((s) => completedSet.has(s.id)));
                const phaseLocked =
                  activePlaybook.sequentialLock && phaseIdx > 0 && !prevPhasesDone;
                const phaseDoneCount = phase.steps.filter((s) =>
                  completedSet.has(s.id)
                ).length;

                return (
                  <section
                    key={phase.name}
                    className={`rounded-2xl border p-5 transition ${
                      phaseLocked
                        ? "border-slate-800/60 bg-slate-900/30 opacity-65"
                        : "border-slate-800 bg-slate-900/60"
                    }`}
                  >
                    <div className="mb-4 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        {phaseLocked && <Lock className="h-4 w-4 text-slate-500" />}
                        <h2 className="text-sm font-semibold text-white">
                          {phase.name}
                        </h2>
                      </div>
                      <span className="text-xs text-slate-400">
                        {phaseLocked
                          ? "Complete previous phase to unlock"
                          : `${phaseDoneCount}/${phase.steps.length} done`}
                      </span>
                    </div>

                    <div className="space-y-2.5">
                      {phase.steps.map((step) => {
                        const done = completedSet.has(step.id);
                        return (
                          <div
                            key={step.id}
                            className={`group flex items-start gap-3.5 rounded-xl border p-4 transition ${
                              done
                                ? "border-emerald-500/25 bg-emerald-500/5"
                                : "border-slate-800/80 bg-slate-950/40 hover:border-indigo-500/40"
                            }`}
                          >
                            <button
                              type="button"
                              disabled={phaseLocked}
                              onClick={() => handleToggleStep(step, phaseLocked)}
                              aria-label={`Mark "${step.title}" as ${
                                done ? "incomplete" : "complete"
                              }`}
                              className="mt-0.5 shrink-0 text-indigo-400 transition hover:scale-105 disabled:cursor-not-allowed"
                            >
                              {done ? (
                                <CheckCircle2 className="h-5 w-5 text-emerald-400" />
                              ) : (
                                <Circle className="h-5 w-5 text-slate-500 group-hover:text-indigo-400" />
                              )}
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`text-sm font-medium ${
                                    done
                                      ? "text-slate-400 line-through"
                                      : "text-slate-100"
                                  }`}
                                >
                                  {step.title}
                                </span>
                                {step.required && (
                                  <span className="rounded bg-slate-800 px-1.5 py-0.5 text-[10px] font-medium text-slate-300">
                                    Required
                                  </span>
                                )}
                                <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                                  <Clock className="h-3 w-3" />
                                  {step.estimatedMinutes}m
                                </span>
                              </div>
                              {step.description && (
                                <p className="mt-1 text-xs leading-relaxed text-slate-400">
                                  {step.description}
                                </p>
                              )}
                              {step.resourceUrl && (
                                <a
                                  href={step.resourceUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-cyan-400 hover:text-cyan-300"
                                >
                                  {step.resourceLabel || "Open Resource"}
                                  <ExternalLink className="h-3 w-3" />
                                </a>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        )}

        {/* CREATOR STUDIO */}
        {mode === "studio" && isAdmin && activePlaybook && (
          <div className="space-y-6">
            {/* Template Library Bar */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold text-white">
                    1-Click Playbook Templates &amp; JSON Import
                  </h2>
                  <p className="text-xs text-slate-400">
                    Start from a proven community SOP or import a JSON template pack.
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Upload className="h-3.5 w-3.5" /> Import JSON
                  </button>
                  <button
                    type="button"
                    onClick={handleExportJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-700"
                  >
                    <Download className="h-3.5 w-3.5" /> Export JSON
                  </button>
                </div>
              </div>

              <div className="mt-4 grid gap-3 sm:grid-cols-3">
                {BUILTIN_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.key}
                    type="button"
                    disabled={saving}
                    onClick={() => handleCreateFromTemplate(tpl)}
                    className="rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 text-left transition hover:border-indigo-500/50"
                  >
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-indigo-500/15 px-2 py-0.5 text-[10px] font-medium text-indigo-300">
                        {tpl.category}
                      </span>
                      <Plus className="h-4 w-4 text-slate-400" />
                    </div>
                    <div className="mt-2 text-xs font-semibold text-white">
                      {tpl.title}
                    </div>
                    <div className="mt-1 text-[11px] text-slate-400">
                      {tpl.steps.length} steps
                    </div>
                  </button>
                ))}
              </div>
            </section>

            {/* Editor Card */}
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-sm font-semibold text-white">
                  Edit Playbook: {activePlaybook.title}
                </h2>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleDeletePlaybook(activePlaybook.id)}
                    className="inline-flex items-center gap-1 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-300 hover:bg-rose-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Delete
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      persistPlaybook(activePlaybook, "Playbook saved!")
                    }
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {saving ? "Saving..." : "Save Playbook"}
                  </button>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-400">
                    Title
                  </span>
                  <input
                    type="text"
                    value={activePlaybook.title}
                    onChange={(e) => updateLocalPlaybook({ title: e.target.value })}
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </label>
                <label className="block">
                  <span className="text-[11px] font-medium text-slate-400">
                    Category
                  </span>
                  <input
                    type="text"
                    value={activePlaybook.category}
                    onChange={(e) =>
                      updateLocalPlaybook({ category: e.target.value })
                    }
                    className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                  />
                </label>
              </div>

              <label className="block">
                <span className="text-[11px] font-medium text-slate-400">
                  Subtitle
                </span>
                <input
                  type="text"
                  value={activePlaybook.subtitle}
                  onChange={(e) =>
                    updateLocalPlaybook({ subtitle: e.target.value })
                  }
                  className="mt-1 w-full rounded-lg border border-slate-800 bg-slate-950 px-3 py-2 text-xs text-white focus:border-indigo-500 focus:outline-none"
                />
              </label>

              <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950/60 px-4 py-3">
                <div>
                  <div className="text-xs font-medium text-white">
                    Sequential Phase Lock{" "}
                    {!isPro && (
                      <span className="ml-1 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">
                        Pro
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Require members to complete Phase 1 before unlocking Phase 2.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={activePlaybook.sequentialLock}
                  disabled={!isPro}
                  onChange={(e) =>
                    updateLocalPlaybook({ sequentialLock: e.target.checked })
                  }
                  className="h-4 w-4 accent-indigo-500"
                />
              </label>

              {/* Steps Editor */}
              <div className="space-y-3 pt-2">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Steps ({activePlaybook.steps.length}
                    {!isPro ? ` / ${FREE_MAX_STEPS} Free` : ""})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddStep}
                    className="inline-flex items-center gap-1 rounded-lg border border-indigo-500/40 bg-indigo-500/15 px-3 py-1.5 text-xs font-medium text-indigo-200 hover:bg-indigo-500/25"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Step
                  </button>
                </div>

                {activePlaybook.steps.map((step, i) => (
                  <div
                    key={step.id}
                    className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-indigo-300">
                        Step #{i + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeLocalStep(step.id)}
                        className="text-xs text-slate-500 hover:text-rose-400"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="Phase name"
                        value={step.phase}
                        onChange={(e) =>
                          updateLocalStep(step.id, { phase: e.target.value })
                        }
                        className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Step title"
                        value={step.title}
                        onChange={(e) =>
                          updateLocalStep(step.id, { title: e.target.value })
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                    <textarea
                      rows={2}
                      placeholder="Step instructions..."
                      value={step.description}
                      onChange={(e) =>
                        updateLocalStep(step.id, { description: e.target.value })
                      }
                      className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-slate-200"
                    />
                    <div className="grid gap-2.5 sm:grid-cols-3">
                      <input
                        type="number"
                        min={1}
                        max={240}
                        value={step.estimatedMinutes}
                        onChange={(e) =>
                          updateLocalStep(step.id, {
                            estimatedMinutes: Number(e.target.value) || 5,
                          })
                        }
                        placeholder="Minutes"
                        className="rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="url"
                        placeholder="Resource URL (optional, e.g. Loom/Doc)"
                        value={step.resourceUrl ?? ""}
                        onChange={(e) =>
                          updateLocalStep(step.id, {
                            resourceUrl: e.target.value || undefined,
                          })
                        }
                        className="sm:col-span-2 rounded-lg border border-slate-800 bg-slate-900 px-2.5 py-1.5 text-xs text-white"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ANALYTICS VIEW (ZERO PII) */}
        {mode === "analytics" && isAdmin && activePlaybook && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="text-xs text-slate-400">Active Members</div>
                <div className="mt-1 text-2xl font-bold text-white">
                  {activeAnalytics?.activeMembers ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Zero-PII anonymous IDs only
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="text-xs text-slate-400">Avg. Completion Rate</div>
                <div className="mt-1 text-2xl font-bold text-cyan-300">
                  {activeAnalytics?.avgCompletionRate ?? 0}%
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Across {activePlaybook.steps.length} steps
                </div>
              </div>
              <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
                <div className="text-xs text-slate-400">100% Finishers</div>
                <div className="mt-1 text-2xl font-bold text-emerald-400">
                  {activeAnalytics?.completedAllCount ?? 0}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">
                  Completed every step
                </div>
              </div>
            </div>

            {activeAnalytics?.biggestDropoffStep && (
              <div className="flex items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-xs text-amber-200">
                <AlertTriangle className="h-5 w-5 text-amber-400 shrink-0" />
                <div>
                  <strong>Biggest drop-off step:</strong>{" "}
                  {activeAnalytics.biggestDropoffStep.title} (
                  {activeAnalytics.biggestDropoffStep.completionRate}% completion).
                  Consider shortening instructions or adding a quick Loom link.
                </div>
              </div>
            )}

            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="mb-4 text-sm font-semibold text-white">
                Step-by-Step Completion Funnel
              </h2>
              <div className="space-y-3">
                {(activeAnalytics?.steps ?? []).map((st, idx) => (
                  <div key={st.stepId} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate text-slate-200">
                        {idx + 1}. {st.title}
                      </span>
                      <span className="shrink-0 font-mono text-slate-400">
                        {st.completedCount} ({st.completionRate}%)
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-cyan-400"
                        style={{ width: `${st.completionRate}%` }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>
          </div>
        )}
      </main>

      {/* JSON Import Modal */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-5 shadow-2xl">
            <h3 className="text-sm font-semibold text-white">
              Import Playbook JSON
            </h3>
            <p className="mt-1 text-xs text-slate-400">
              Paste a PlaybookFlow JSON template (from our GitHub library or an
              exported playbook).
            </p>
            <textarea
              rows={8}
              value={importJson}
              onChange={(e) => setImportJson(e.target.value)}
              placeholder='{"title":"My SOP","category":"Operations","steps":[{"phase":"Phase 1","title":"Step 1","description":"...","estimatedMinutes":5,"required":true}]}'
              className="mt-3 w-full rounded-xl border border-slate-800 bg-slate-950 p-3 font-mono text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
            />
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowImportModal(false)}
                className="rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-300"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleImportJsonSubmit}
                className="rounded-lg bg-indigo-600 px-4 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500"
              >
                Import Playbook
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
