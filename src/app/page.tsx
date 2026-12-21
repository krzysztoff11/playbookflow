import Link from "next/link";
import { Layers, CheckCircle2, BarChart3, Lock, ArrowRight, ShieldCheck } from "lucide-react";

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[#0b0e14] text-slate-100">
      <div className="mx-auto max-w-4xl px-6 py-16">
        <div className="inline-flex items-center gap-2 rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs font-medium text-indigo-300">
          <Layers className="h-3.5 w-3.5" /> PlaybookFlow by KrisFal Tools
        </div>

        <h1 className="mt-5 text-4xl font-bold tracking-tight text-white sm:text-5xl">
          Turn messy Notion docs into{" "}
          <span className="bg-gradient-to-r from-indigo-400 to-cyan-400 bg-clip-text text-transparent">
            interactive SOP playbooks
          </span>
          .
        </h1>

        <p className="mt-4 max-w-2xl text-base leading-relaxed text-slate-400">
          Built for paid communities, coaching programs, and agencies. Let members
          check off step-by-step action paths directly inside their community hub
          while you track drop-off rates with zero PII.
        </p>

        <div className="mt-8 flex flex-wrap gap-3">
          <Link
            href="/discover"
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-500 to-cyan-500 px-5 py-3 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 hover:opacity-95"
          >
            Open Interactive Demo <ArrowRight className="h-4 w-4" />
          </Link>
          <Link
            href="/experiences/demo_workspace"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-5 py-3 text-sm font-semibold text-slate-200 hover:border-slate-700"
          >
            Preview Experience View
          </Link>
        </div>

        <div className="mt-14 grid gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              Actionable Checklists
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Members check off steps, see remaining time estimates, and open
              Loom/doc resources without leaving their hub.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <BarChart3 className="h-5 w-5 text-cyan-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              Drop-Off Funnel Analytics
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Instantly spot which onboarding or SOP step causes members to stall
              — with zero personal data stored.
            </p>
          </div>
          <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
            <Lock className="h-5 w-5 text-indigo-400" />
            <h2 className="mt-3 text-sm font-semibold text-white">
              Sequential Phase Gating
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-400">
              Unlock Phase 2 only after Phase 1 is 100% complete, plus 1-click
              JSON template import/export.
            </p>
          </div>
        </div>

        <footer className="mt-14 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800/80 pt-6 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-500" /> Privacy-first · Zero PII stored
          </span>
          <span>Works with Whop · Built by KrisFal Tools</span>
        </footer>
      </div>
    </main>
  );
}
