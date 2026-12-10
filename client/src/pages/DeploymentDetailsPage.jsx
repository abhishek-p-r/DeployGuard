import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Clock, RotateCcw, XCircle } from 'lucide-react';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { extractErrorMessage } from '../services/api';
import { deploymentService } from '../services/deploymentService';
import { formatDateTime, formatDuration } from '../utils/formatters';

export default function DeploymentDetailsPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDeployment = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await deploymentService.getById(id);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load deployment details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDeployment();
  }, [loadDeployment]);

  if (loading) return <LoadingState message="Loading deployment logs..." />;
  if (error) return <ErrorState message={error} onRetry={loadDeployment} />;
  if (!data?.deployment) return null;

  const { deployment, stageLogs, incidents } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/deployments"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Deployment History
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="font-mono text-2xl font-bold text-white">
              {deployment.deploymentCode}
            </h1>
            <StatusBadge label={deployment.status} />
            <StatusBadge label={deployment.environment} />
            <StatusBadge label="Simulated" />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            {deployment.project?.name} · v{deployment.version} · Risk Score{' '}
            <strong className="text-white">{deployment.riskScore}/100</strong>
          </p>
        </div>

        {deployment.status === 'Successful' && (
          <Link to="/rollbacks" className="dg-btn-secondary self-start">
            <RotateCcw className="h-4 w-4" />
            Manage Rollbacks
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="dg-card p-4">
          <p className="text-xs text-slate-400">Started</p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {formatDateTime(deployment.startedAt || deployment.createdAt)}
          </p>
        </div>
        <div className="dg-card p-4">
          <p className="text-xs text-slate-400">Completed</p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {formatDateTime(deployment.completedAt)}
          </p>
        </div>
        <div className="dg-card p-4">
          <p className="text-xs text-slate-400">Duration</p>
          <p className="mt-1 font-mono text-sm font-medium text-slate-100">
            {formatDuration(deployment.startedAt, deployment.completedAt)}
          </p>
        </div>
        <div className="dg-card p-4">
          <p className="text-xs text-slate-400">Triggered By</p>
          <p className="mt-1 text-sm font-medium text-slate-100">
            {deployment.triggeredBy?.name || '—'}
          </p>
        </div>
      </div>

      {deployment.failureReason && (
        <div className="rounded-xl border border-red-500/35 bg-red-500/10 p-4 text-sm text-red-200">
          <strong>Failure Reason:</strong> {deployment.failureReason}
        </div>
      )}

      {/* Stage breakdown */}
      <div className="dg-card space-y-4 p-6">
        <h2 className="text-base font-semibold text-white">Stage Execution Logs</h2>
        <div className="space-y-3">
          {stageLogs.map((stage) => (
            <div
              key={stage._id}
              className="rounded-xl border border-slate-800 bg-navy-900/70 p-4"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  {stage.status === 'Successful' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : stage.status === 'Failed' ? (
                    <XCircle className="h-4 w-4 text-red-400" />
                  ) : (
                    <Clock className="h-4 w-4 text-slate-400" />
                  )}
                  <span className="text-sm font-semibold text-slate-100">
                    Stage {stage.stageOrder}: {stage.stageName}
                  </span>
                </div>
                <StatusBadge label={stage.status} />
              </div>

              <div className="mt-3 space-y-1 rounded-lg bg-navy-950 p-3 font-mono text-xs">
                {(stage.logs || []).map((entry, idx) => (
                  <div
                    key={idx}
                    className={
                      entry.level === 'ERROR'
                        ? 'text-red-400'
                        : entry.level === 'SUCCESS'
                          ? 'text-emerald-400'
                          : entry.level === 'WARN'
                            ? 'text-amber-300'
                            : 'text-slate-300'
                    }
                  >
                    {entry.message}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {incidents?.length > 0 && (
        <div className="dg-card p-6">
          <h2 className="text-base font-semibold text-white">Linked Incidents</h2>
          <ul className="mt-3 divide-y divide-slate-800">
            {incidents.map((inc) => (
              <li key={inc._id} className="flex items-center justify-between py-3">
                <div>
                  <p className="text-sm font-medium text-white">{inc.title}</p>
                  <p className="text-xs text-slate-400">{inc.description}</p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge label={inc.severity} />
                  <StatusBadge label={inc.status} />
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
