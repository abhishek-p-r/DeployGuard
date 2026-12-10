const VARIANT_CLASSES = {
  // Deployment & stage statuses
  Successful: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Completed: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Healthy: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Operational: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Active: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Resolved: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',

  Running: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
  Investigating: 'border-blue-500/30 bg-blue-500/15 text-blue-300',
  Pending: 'border-slate-500/30 bg-slate-500/15 text-slate-300',
  Skipped: 'border-slate-600/30 bg-slate-700/20 text-slate-400',
  Archived: 'border-slate-600/30 bg-slate-700/20 text-slate-400',
  Closed: 'border-slate-600/30 bg-slate-700/20 text-slate-400',

  Failed: 'border-red-500/30 bg-red-500/15 text-red-300',
  Unhealthy: 'border-red-500/30 bg-red-500/15 text-red-300',
  Down: 'border-red-500/30 bg-red-500/15 text-red-300',
  Open: 'border-red-500/30 bg-red-500/15 text-red-300',

  Cancelled: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Degraded: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Maintenance: 'border-amber-500/30 bg-amber-500/15 text-amber-300',

  // Risk & Severity
  'Low Risk': 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  Low: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  'Moderate Risk': 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Medium: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  'High Risk': 'border-orange-500/30 bg-orange-500/15 text-orange-300',
  High: 'border-orange-500/30 bg-orange-500/15 text-orange-300',
  'Critical Risk': 'border-red-500/40 bg-red-500/20 text-red-300',
  Critical: 'border-red-500/40 bg-red-500/20 text-red-300',

  // Environments
  Development: 'border-sky-500/30 bg-sky-500/15 text-sky-300',
  Testing: 'border-violet-500/30 bg-violet-500/15 text-violet-300',
  Staging: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  Production: 'border-rose-500/30 bg-rose-500/15 text-rose-300',

  // Simulation tag
  Simulated: 'border-violet-500/30 bg-violet-500/15 text-violet-300',
};

export default function StatusBadge({ label, className = '' }) {
  const style =
    VARIANT_CLASSES[label] || 'border-slate-600/40 bg-slate-700/30 text-slate-300';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${style} ${className}`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />
      {label}
    </span>
  );
}
