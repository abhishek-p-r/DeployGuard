import { Loader2 } from 'lucide-react';

export default function LoadingState({ message = 'Loading data...', variant = 'spinner' }) {
  if (variant === 'cards') {
    return (
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div
            key={idx}
            className="dg-card h-28 animate-pulse border-slate-800/60 bg-navy-850/60 p-5"
          >
            <div className="h-3 w-24 rounded bg-slate-800" />
            <div className="mt-4 h-7 w-16 rounded bg-slate-800" />
            <div className="mt-3 h-2.5 w-32 rounded bg-slate-800/70" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex flex-col items-center justify-center gap-3 py-14 text-slate-400"
    >
      <Loader2 className="h-8 w-8 animate-spin text-blue-400" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
}
