import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertTriangle, ArrowLeft, CheckCircle2, PlayCircle } from 'lucide-react';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { extractErrorMessage } from '../services/api';
import { riskService } from '../services/riskService';
import { formatDateTime } from '../utils/formatters';

export default function RiskDetailsPage() {
  const { id } = useParams();
  const [assessment, setAssessment] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadAssessment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await riskService.getById(id);
      setAssessment(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load risk assessment.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadAssessment();
  }, [loadAssessment]);

  if (loading) return <LoadingState message="Loading risk assessment details..." />;
  if (error) return <ErrorState message={error} onRetry={loadAssessment} />;
  if (!assessment) return null;

  const snap = assessment.configurationSnapshot || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/risk-analyzer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Risk Analyzer
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-white">
              {assessment.project?.name} — Risk Report
            </h1>
            <StatusBadge label={assessment.category} />
          </div>
          <p className="mt-1 text-xs text-slate-400">
            Evaluated on {formatDateTime(assessment.createdAt)} by{' '}
            {assessment.assessedBy?.name || 'User'}
          </p>
        </div>

        <Link to="/simulator" className="dg-btn-primary self-start">
          <PlayCircle className="h-4 w-4" />
          Open Simulator
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="dg-card p-6">
          <p className="text-xs uppercase tracking-wider text-slate-400">Risk Score</p>
          <p className="mt-2 font-mono text-5xl font-extrabold text-white">
            {assessment.score}
            <span className="text-lg font-normal text-slate-500"> / 100</span>
          </p>
          <div
            className={`mt-4 rounded-lg border p-3 text-xs ${
              assessment.policyAllowed
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                : 'border-red-500/30 bg-red-500/10 text-red-200'
            }`}
          >
            {assessment.policyReason}
          </div>

          <h3 className="mt-6 border-t border-slate-800 pt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
            Evaluated Configuration Snapshot
          </h3>
          <dl className="mt-3 space-y-2 text-xs">
            <div className="flex justify-between">
              <dt className="text-slate-500">Config Name</dt>
              <dd className="text-slate-200">{snap.name || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Version</dt>
              <dd className="font-mono text-slate-200">{snap.version || '—'}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Environment</dt>
              <dd className="text-slate-200">{snap.environment}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-slate-500">Verified</dt>
              <dd className="text-slate-200">{snap.isVerified ? 'Yes' : 'No'}</dd>
            </div>
          </dl>
        </div>

        <div className="dg-card space-y-4 p-6 lg:col-span-2">
          <h2 className="text-base font-semibold text-white">
            Detected Issues ({assessment.issues?.length || 0})
          </h2>

          {assessment.issues?.length === 0 ? (
            <p className="rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-4 text-sm text-emerald-300">
              No issues detected. All policy checks passed.
            </p>
          ) : (
            <div className="space-y-3">
              {assessment.issues.map((issue) => (
                <div
                  key={issue.ruleId}
                  className="rounded-xl border border-slate-800 bg-navy-900/70 p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm font-semibold text-white">
                      <AlertTriangle className="h-4 w-4 text-amber-400" />
                      {issue.title}
                    </span>
                    <StatusBadge label={issue.severity} />
                  </div>
                  <p className="mt-2 text-xs text-slate-300">{issue.whyItMatters}</p>
                  <p className="mt-1.5 text-xs text-blue-300">
                    <strong>Action:</strong> {issue.recommendedAction}
                  </p>
                </div>
              ))}
            </div>
          )}

          {assessment.passedChecks?.length > 0 && (
            <div className="border-t border-slate-800 pt-4">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                Passed Rules
              </h3>
              <div className="mt-2 flex flex-wrap gap-2">
                {assessment.passedChecks.map((item) => (
                  <span
                    key={item.ruleId}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300"
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    {item.title}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
