import { Link } from 'react-router-dom';
import {
  Activity,
  AlertOctagon,
  ArrowRight,
  CheckCircle2,
  GitBranch,
  PlayCircle,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Terminal,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const CAPABILITIES = [
  {
    icon: ShieldAlert,
    title: 'Explainable Risk Analyzer',
    description:
      'Deterministic 0–100 scoring across missing env var names, health endpoints, test coverage, and semver rules with clear remediation guidance.',
    accent: 'text-blue-400 border-blue-500/25 bg-blue-500/10',
  },
  {
    icon: PlayCircle,
    title: '6-Stage Pipeline Simulator',
    description:
      'Step through configuration validation, build, test, security checks, deployment, and health verification with persisted stage logs.',
    accent: 'text-violet-400 border-violet-500/25 bg-violet-500/10',
  },
  {
    icon: RotateCcw,
    title: 'Atomic Version Rollbacks',
    description:
      'Safely revert to previously successful release versions while preserving complete deployment history and audit trails.',
    accent: 'text-cyan-400 border-cyan-500/25 bg-cyan-500/10',
  },
  {
    icon: Activity,
    title: 'Simulated Health Telemetry',
    description:
      'Inspect simulated CPU, memory, uptime, and service latency trends over time to spot degraded releases early.',
    accent: 'text-emerald-400 border-emerald-500/25 bg-emerald-500/10',
  },
  {
    icon: AlertOctagon,
    title: 'Automated Incident Workflow',
    description:
      'Failed simulated deployments automatically open linked incidents so teams can investigate, document root causes, and resolve.',
    accent: 'text-amber-400 border-amber-500/25 bg-amber-500/10',
  },
  {
    icon: GitBranch,
    title: 'Role-Based Access Control',
    description:
      'JWT-authenticated Developer and Admin workspaces with ownership checks, bcrypt password hashing, and sanitized secret handling.',
    accent: 'text-rose-400 border-rose-500/25 bg-rose-500/10',
  },
];

const PIPELINE_PREVIEW = [
  '1. Configuration validation',
  '2. Build simulation',
  '3. Test simulation',
  '4. Security/configuration checks',
  '5. Deployment simulation',
  '6. Health-check simulation',
];

export default function LandingPage() {
  const { isAuthenticated } = useAuth();

  return (
    <div className="relative overflow-hidden">
      {/* Ambient background glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-gradient-to-tr from-blue-600/20 via-violet-600/15 to-transparent blur-3xl"
      />

      {/* Hero section */}
      <section className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pt-24">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1 text-xs font-medium text-blue-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Educational Deployment Risk & Rollback Simulation Platform
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Evaluate release risk{' '}
              <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                before you deploy.
              </span>
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              DeployGuard helps engineering teams validate deployment configurations, compute
              explainable risk scores, simulate 6-stage release pipelines, and practice safe
              version rollbacks in an isolated educational simulation environment.
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <Link
                to={isAuthenticated ? '/dashboard' : '/register'}
                className="dg-btn-primary px-6 py-3 text-base"
              >
                {isAuthenticated ? 'Go to Dashboard' : 'Create Free Account'}
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/login" className="dg-btn-secondary px-6 py-3 text-base">
                Sign In to Workspace
              </Link>
            </div>

            <p className="mt-5 text-xs text-slate-400">
              Note: DeployGuard simulates deployment pipelines, health telemetry, and rollbacks
              for educational evaluation — no live cloud infrastructure is provisioned.
            </p>
          </div>

          {/* Interactive preview card */}
          <div className="lg:col-span-5">
            <div className="dg-card border-slate-700/80 bg-navy-900/90 p-6">
              <div className="flex items-center justify-between border-b border-slate-800 pb-4">
                <div className="flex items-center gap-2">
                  <Terminal className="h-4 w-4 text-blue-400" />
                  <span className="text-sm font-semibold text-slate-100">
                    Deterministic Risk & Pipeline Gate
                  </span>
                </div>
                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-medium text-emerald-300">
                  Score: 15 / 100 (Low)
                </span>
              </div>

              <div className="mt-4 space-y-2.5">
                {PIPELINE_PREVIEW.map((stage) => (
                  <div
                    key={stage}
                    className="flex items-center justify-between rounded-lg border border-slate-800/80 bg-navy-850/80 px-3.5 py-2.5 text-xs"
                  >
                    <span className="font-mono text-slate-200">{stage}</span>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Simulated OK
                    </span>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-lg border border-blue-500/20 bg-blue-500/5 p-3 text-xs text-slate-300">
                <strong className="text-blue-300">Explainable Policy:</strong> Every assessment
                details why each configuration gap matters and what corrective step to take.
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Capabilities grid */}
      <section className="mx-auto max-w-7xl border-t border-slate-800/70 px-4 py-16 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <h2 className="text-2xl font-bold tracking-tight text-white sm:text-3xl">
            Built for reliable release engineering
          </h2>
          <p className="mt-2 text-sm text-slate-400">
            Every module connects directly to Express REST APIs and MongoDB persistence.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="dg-card p-6 transition-colors hover:border-slate-700">
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-xl border ${cap.accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-4 text-base font-semibold text-slate-100">{cap.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{cap.description}</p>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
