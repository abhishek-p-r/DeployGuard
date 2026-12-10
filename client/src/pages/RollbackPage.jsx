import { useCallback, useEffect, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import DataTable from '../components/ui/DataTable';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { rollbackService } from '../services/rollbackService';
import { formatDateTime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];

export default function RollbackPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [candidates, setCandidates] = useState([]);
  const [rollbacks, setRollbacks] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);

  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [selectedEnv, setSelectedEnv] = useState('Production');
  const [selectedTarget, setSelectedTarget] = useState(null);
  const [reason, setReason] = useState('');

  const [loading, setLoading] = useState(true);
  const [executing, setExecuting] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, candList, rbRes] = await Promise.all([
        projectService.list({ limit: 50 }),
        rollbackService.getCandidates({
          projectId: selectedProjectId || undefined,
          environment: selectedEnv || undefined,
        }),
        rollbackService.list({ page, limit: 10 }),
      ]);

      const projList = projRes.data.projects;
      setProjects(projList);
      setCandidates(candList);
      setRollbacks(rbRes.data.rollbacks);
      setMeta(rbRes.meta);

      if (!selectedProjectId && projList.length > 0) {
        setSelectedProjectId(projList[0]._id);
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load rollback management data.'));
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, selectedEnv, page]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const activeProject = projects.find((p) => p._id === selectedProjectId);
  const currentEnvInfo = activeProject?.configuredEnvironments?.find(
    (e) => e.environment === selectedEnv
  );

  const handleConfirmRollback = async () => {
    if (!selectedTarget) return;
    if (reason.trim().length < 5) {
      toast.error('Please enter a rollback reason (at least 5 characters).');
      return;
    }

    setExecuting(true);
    try {
      await rollbackService.create({
        projectId: selectedTarget.project?._id || selectedProjectId,
        environment: selectedTarget.environment,
        targetDeploymentId: selectedTarget._id,
        reason: reason.trim(),
      });
      toast.success(
        `Simulated rollback to v${selectedTarget.version} (${selectedTarget.environment}) completed!`
      );
      setSelectedTarget(null);
      setReason('');
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setExecuting(false);
    }
  };

  const historyColumns = [
    {
      key: 'project',
      label: 'Project',
      render: (r) => <span className="font-medium text-white">{r.project?.name || '—'}</span>,
    },
    {
      key: 'environment',
      label: 'Environment',
      render: (r) => <StatusBadge label={r.environment} />,
    },
    {
      key: 'versions',
      label: 'Version Change',
      render: (r) => (
        <span className="font-mono text-xs">
          <span className="text-slate-400">v{r.fromVersion}</span> →{' '}
          <span className="font-semibold text-cyan-300">v{r.toVersion}</span>
        </span>
      ),
    },
    {
      key: 'reason',
      label: 'Reason',
      render: (r) => <span className="max-w-xs truncate text-xs text-slate-300">{r.reason}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (r) => <StatusBadge label={r.status} />,
    },
    {
      key: 'initiatedBy',
      label: 'Initiated By',
      render: (r) => <span className="text-xs text-slate-300">{r.initiatedBy?.name || '—'}</span>,
    },
    {
      key: 'createdAt',
      label: 'Executed',
      render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-2.5">
          <h1 className="text-2xl font-bold tracking-tight text-white">Rollback Management</h1>
          <StatusBadge label="Simulated" />
        </div>
        <p className="mt-1 text-sm text-slate-400">
          Safely revert an environment to a previously Successful deployment version. Full
          deployment history is preserved intact.
        </p>
      </div>

      {/* Target selector */}
      <div className="dg-card p-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="rb-project" className="dg-label">
              Project
            </label>
            <select
              id="rb-project"
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
              className="dg-input"
            >
              <option value="">All Accessible Projects</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="rb-env" className="dg-label">
              Environment
            </label>
            <select
              id="rb-env"
              value={selectedEnv}
              onChange={(e) => setSelectedEnv(e.target.value)}
              className="dg-input"
            >
              {ENVIRONMENTS.map((env) => (
                <option key={env} value={env}>
                  {env}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col justify-center rounded-xl border border-slate-800 bg-navy-900/70 px-4 py-3">
            <span className="text-xs text-slate-400">Active Simulated Version</span>
            <span className="mt-0.5 font-mono text-base font-bold text-cyan-300">
              {currentEnvInfo?.currentVersion ? `v${currentEnvInfo.currentVersion}` : 'None'}
            </span>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState message="Loading rollback candidates..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <div>
            <h2 className="mb-3 flex items-center gap-2 text-base font-semibold text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
              Eligible Previously Successful Versions ({candidates.length})
            </h2>

            {candidates.length === 0 ? (
              <EmptyState
                icon={RotateCcw}
                title="No eligible rollback versions"
                description="Only previously Successful deployments for the selected project and environment can be targeted for a simulated rollback."
              />
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {candidates.map((dep) => (
                  <div key={dep._id} className="dg-card flex flex-col justify-between p-4">
                    <div>
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-sm font-bold text-white">
                          v{dep.version}
                        </span>
                        <StatusBadge label={dep.status} />
                      </div>
                      <p className="mt-1 text-xs text-slate-300">{dep.project?.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-slate-500">
                        {dep.deploymentCode} · {dep.environment}
                      </p>
                      <p className="mt-2 text-xs text-slate-400">
                        Completed: {formatDateTime(dep.completedAt || dep.createdAt)}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTarget(dep);
                        setReason('');
                      }}
                      className="dg-btn-secondary mt-4 w-full text-xs"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Simulated Rollback to v{dep.version}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <h2 className="mb-3 text-base font-semibold text-white">Rollback Audit History</h2>
            <DataTable
              columns={historyColumns}
              rows={rollbacks}
              pagination={meta}
              onPageChange={setPage}
              emptyMessage="No simulated rollbacks have been executed yet."
            />
          </div>
        </>
      )}

      <ConfirmDialog
        open={Boolean(selectedTarget)}
        title="Confirm Simulated Rollback"
        description={`Revert ${selectedTarget?.project?.name || 'project'} (${selectedTarget?.environment}) to previously successful version v${selectedTarget?.version} (${selectedTarget?.deploymentCode})? Historical deployment records will be preserved.`}
        confirmLabel="Execute Simulated Rollback"
        variant="primary"
        loading={executing}
        onCancel={() => setSelectedTarget(null)}
        onConfirm={handleConfirmRollback}
      >
        <div>
          <label htmlFor="rb-reason" className="dg-label">
            Rollback Reason (Required)
          </label>
          <textarea
            id="rb-reason"
            rows={2}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="e.g. Elevated latency after v1.2.0 deployment; reverting to verified v1.1.0."
            className="dg-input"
          />
        </div>
      </ConfirmDialog>
    </div>
  );
}
