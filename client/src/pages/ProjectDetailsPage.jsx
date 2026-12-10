import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, PlayCircle, ShieldAlert, Sliders } from 'lucide-react';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { formatDateTime } from '../utils/formatters';

export default function ProjectDetailsPage() {
  const { id } = useParams();
  const { toast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [updatingEnv, setUpdatingEnv] = useState(false);

  const loadDetails = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.getById(id);
      setData(res);
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load project details.'));
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const toggleEnvironmentSetting = async (envName, field) => {
    if (!data?.project) return;
    setUpdatingEnv(true);
    try {
      const nextEnvs = data.project.configuredEnvironments.map((item) =>
        item.environment === envName ? { ...item, [field]: !item[field] } : item
      );
      const updated = await projectService.update(id, { configuredEnvironments: nextEnvs });
      setData((prev) => ({ ...prev, project: updated }));
      toast.success(`Updated ${envName} environment settings.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setUpdatingEnv(false);
    }
  };

  if (loading) return <LoadingState message="Loading project workspace..." />;
  if (error) return <ErrorState message={error} onRetry={loadDetails} />;
  if (!data?.project) return null;

  const { project, configurations, recentDeployments } = data;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Projects
          </Link>
          <div className="mt-2 flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-white">{project.name}</h1>
            <StatusBadge label={project.status} />
            <StatusBadge label={project.environment} />
          </div>
          <p className="mt-1 text-sm text-slate-400">{project.description}</p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to="/risk-analyzer" className="dg-btn-secondary">
            <ShieldAlert className="h-4 w-4" />
            Analyze Risk
          </Link>
          <Link to="/simulator" className="dg-btn-primary">
            <PlayCircle className="h-4 w-4" />
            Simulate Deployment
          </Link>
        </div>
      </div>

      {/* Environment matrix */}
      <div className="dg-card p-5">
        <div className="flex items-center justify-between border-b border-slate-800 pb-3">
          <h2 className="flex items-center gap-2 text-base font-semibold text-white">
            <Sliders className="h-4 w-4 text-blue-400" />
            Configured Environments
          </h2>
          <span className="text-xs text-slate-400">Stack: {project.technology}</span>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {project.configuredEnvironments.map((envCfg) => (
            <div
              key={envCfg.environment}
              className="rounded-xl border border-slate-800 bg-navy-900/70 p-4"
            >
              <div className="flex items-center justify-between">
                <StatusBadge label={envCfg.environment} />
                <span className="font-mono text-xs text-slate-300">
                  {envCfg.currentVersion ? `v${envCfg.currentVersion}` : 'Not deployed'}
                </span>
              </div>

              <div className="mt-4 space-y-2 text-xs text-slate-300">
                <label className="flex items-center justify-between">
                  <span>Environment Enabled</span>
                  <input
                    type="checkbox"
                    disabled={updatingEnv}
                    checked={envCfg.enabled}
                    onChange={() => toggleEnvironmentSetting(envCfg.environment, 'enabled')}
                    className="h-4 w-4 rounded border-slate-600 bg-navy-950 text-blue-600"
                  />
                </label>
                <label className="flex items-center justify-between">
                  <span>Auto-Rollback Flag</span>
                  <input
                    type="checkbox"
                    disabled={updatingEnv}
                    checked={envCfg.autoRollbackEnabled}
                    onChange={() =>
                      toggleEnvironmentSetting(envCfg.environment, 'autoRollbackEnabled')
                    }
                    className="h-4 w-4 rounded border-slate-600 bg-navy-950 text-blue-600"
                  />
                </label>
              </div>
              <p className="mt-3 text-[11px] text-slate-500">
                Last deployed: {formatDateTime(envCfg.lastDeployedAt)}
              </p>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="dg-card p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-white">Deployment Configurations</h3>
            <Link to="/configurations" className="text-xs text-blue-400 hover:underline">
              Manage all
            </Link>
          </div>
          {configurations.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No configurations created for this project yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/70">
              {configurations.map((cfg) => (
                <li key={cfg._id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <p className="font-medium text-slate-100">{cfg.name}</p>
                    <p className="text-xs text-slate-400">
                      v{cfg.version} · {cfg.environment} · {cfg.requiredEnvVars.length} env vars
                    </p>
                  </div>
                  <StatusBadge label={cfg.isVerified ? 'Active' : 'Pending'} />
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="dg-card p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h3 className="text-sm font-semibold text-white">Recent Simulated Deployments</h3>
            <Link to="/deployments" className="text-xs text-blue-400 hover:underline">
              View history
            </Link>
          </div>
          {recentDeployments.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500">
              No simulated deployments executed yet.
            </p>
          ) : (
            <ul className="divide-y divide-slate-800/70">
              {recentDeployments.map((dep) => (
                <li key={dep._id} className="flex items-center justify-between py-3 text-sm">
                  <div>
                    <Link
                      to={`/deployments/${dep._id}`}
                      className="font-mono font-medium text-blue-300 hover:underline"
                    >
                      {dep.deploymentCode} (v{dep.version})
                    </Link>
                    <p className="text-xs text-slate-400">
                      {dep.environment} · Risk {dep.riskScore}/100 · {formatDateTime(dep.createdAt)}
                    </p>
                  </div>
                  <StatusBadge label={dep.status} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
