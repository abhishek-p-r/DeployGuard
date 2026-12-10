import { AlertCircle, RefreshCw } from 'lucide-react';

export default function ErrorState({
  title = 'Unable to load data',
  message = 'An error occurred while fetching data from the server.',
  onRetry = null,
}) {
  return (
    <div
      role="alert"
      className="dg-card flex flex-col items-center justify-center border-red-500/30 bg-red-950/10 px-6 py-12 text-center"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-red-500/30 bg-red-500/15 text-red-400">
        <AlertCircle className="h-6 w-6" />
      </div>
      <h3 className="mt-4 text-base font-semibold text-red-200">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-red-300/80">{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="dg-btn-secondary mt-5">
          <RefreshCw className="h-4 w-4" />
          Try Again
        </button>
      )}
    </div>
  );
}
