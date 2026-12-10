import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Ban,
  CheckCircle2,
  Clock,
  PlayCircle,
  Terminal,
  XCircle,
} from 'lucide-react';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { configurationService } from '../services/configurationService';
import { deploymentService } from '../services/deploymentService';
import { projectService } from '../services/projectService';
import { formatDateTime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];
const SCENARIOS = [
  {
    value: 'success',
    label: 'Standard Success (All 6 Stages Pass)',
  },
  {
    value: 'validation_failure',
    label: 'Validation Failure (Missing Config Stage 1 Fail)',
  },
  {
    value: 'test_failure',
    label: 'Test Failure (Regression Suite Stage 3 Fail)',
  },
  {
    value: 'healthcheck_failure',
    label: 'Health-Check Failure (HTTP 503 Stage 6 Fail)',
  },
];

export default function DeploymentSimulatorPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    projectId: '',
    environment: 'Staging',
    configurationId: '',
    version: '1.0.0',
    scenario: 'success',
  });

  const [running, setRunning] = useState(false);
  const [activeDeployment, setActiveDeployment] = useState(null);
  const [stageLogs, setStageLogs] = useState([]);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, cfgRes] = await Promise.all([
        projectService.list({ limit: 50 }),
        configurationService.list({ limit: 50 }),
      ]);
      const projList = projRes.data.projects;
      const cfgList = cfgRes.data.configurations;
      setProjects(projList);
      setConfigs(cfgList);

      if (projList.length > 0) {
        const firstProj = projList[0];
        const matchingCfg = cfgList.find(
          (c) => (c.project?._id || c.project) === firstProj._id
        );
        setForm((prev) => ({
          ...prev,
          projectId: prev.projectId || firstProj._id,
          configurationId: prev.configurationId || matchingCfg?._id || '',
          version: matchingCfg?.version || prev.version,
          environment: matchingCfg?.environment || prev.environment,
        }));
      }
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to load simulator dependencies.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const projectConfigs = configs.filter(
    (c) => (c.project?._id || c.project) === form.projectId
  );

  const handleQueueAndSimulate = async (e) => {
    e.preventDefault();
    if (!form.projectId) {
      toast.error('Select a project first.');
      return;
    }
    setRunning(true);
    try {
      const created = await deploymentService.create({
        projectId: form.projectId,
        configurationId: form.configurationId || undefined,
        version: form.version,
        environment: form.environment,
        scenario: form.scenario,
      });
      setActiveDeployment(created.deployment);
      setStageLogs(created.stageLogs || []);

      const simulated = await deploymentService.simulate(created.deployment._id, {
        scenario: form.scenario,
      });
      setActiveDeployment(simulated.deployment);
      setStageLogs(simulated.stageLogs || []);

      if (simulated.deployment.status === 'Successful') {
        toast.success(
          `Simulated pipeline ${simulated.deployment.deploymentCode} succeeded!`
        );
      } else {
        toast.warning(
          `Simulated pipeline ${simulated.deployment.deploymentCode} failed and opened an incident.`
        );
      }
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const handleQueueOnly = async () => {
    if (!form.projectId) return;
    setRunning(true);
    try {
      const created = await deploymentService.create({
        projectId: form.projectId,
        configurationId: form.configurationId || undefined,
        version: form.version,
        environment: form.environment,
        scenario: form.scenario,
      });
      setActiveDeployment(created.deployment);
      setStageLogs(created.stageLogs || []);
      toast.info(`Queued deployment ${created.deployment.deploymentCode}.`);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  const handleCancelQueued = async () => {
    if (!activeDeployment) return;
    setRunning(true);
    try {
      const res = await deploymentService.cancel(activeDeployment._id);
      setActiveDeployment(res.deployment);
      setStageLogs(res.stageLogs || []);
      toast.info('Queued deployment cancelled.');
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setRunning(false);
    }
  };

  if (loading) return <LoadingState message="Preparing deployment pipeline simulator..." />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Deployment Pipeline Simulator
            </h1>
            <StatusBadge label="Simulated" />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Execute deterministic 6-stage release pipelines with backend-controlled state transitions
            and persisted logs. No real cloud infrastructure is provisioned.
          </p>
        </div>

        <Link to="/deployments" className="dg-btn-secondary">
          View Deployment History
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Controls */}
        <form onSubmit={handleQueueAndSimulate} className="dg-card space-y-4 p-6 lg:col-span-5">
          <h2 className="border-b border-slate-800 pb-3 text-base font-semibold text-white">
            Pipeline Parameters
          </h2>

          <div>
            <label htmlFor="sim-project" className="dg-label">
              Project
            </label>
            <select
              id="sim-project"
              value={form.projectId}
              onChange={(e) => {
                const pid = e.target.value;
                const matching = configs.find((c) => (c.project?._id || c.project) === pid);
                setForm((f) => ({
                  ...f,
                  projectId: pid,
                  configurationId: matching?._id || '',
                  version: matching?.version || f.version,
                  environment: matching?.environment || f.environment,
                }));
              }}
              className="dg-input"
            >
              <option value="">Select project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="sim-config" className="dg-label">
              Deployment Configuration
            </label>
            <select
              id="sim-config"
              value={form.configurationId}
              onChange={(e) => {
                const cid = e.target.value;
                const cfg = configs.find((c) => c._id === cid);
                setForm((f) => ({
                  ...f,
                  configurationId: cid,
                  version: cfg?.version || f.version,
                  environment: cfg?.environment || f.environment,
                }));
              }}
              className="dg-input"
            >
              <option value="">No configuration (triggers validation warning/fail)</option>
              {projectConfigs.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.name} (v{c.version} · {c.environment})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="sim-env" className="dg-label">
                Target Environment
              </label>
              <select
                id="sim-env"
                value={form.environment}
                onChange={(e) => setForm((f) => ({ ...f, environment: e.target.value }))}
                className="dg-input"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env} value={env}>
                    {env}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sim-ver" className="dg-label">
                Release Version
              </label>
              <input
                id="sim-ver"
                type="text"
                required
                value={form.version}
                onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
                className="dg-input font-mono"
              />
            </div>
          </div>

          <div>
            <label htmlFor="sim-scenario" className="dg-label">
              Deterministic Simulation Scenario
            </label>
            <select
              id="sim-scenario"
              value={form.scenario}
              onChange={(e) => setForm((f) => ({ ...f, scenario: e.target.value }))}
              className="dg-input"
            >
              {SCENARIOS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-2.5 pt-2">
            <button
              type="submit"
              disabled={running || projects.length === 0}
              className="dg-btn-primary w-full"
            >
              <PlayCircle className="h-4 w-4" />
              {running ? 'Running Simulation...' : 'Run Simulated Deployment'}
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={running || projects.length === 0}
                onClick={handleQueueOnly}
                className="dg-btn-secondary text-xs"
              >
                <Clock className="h-3.5 w-3.5" />
                Queue Only
              </button>
              <button
                type="button"
                disabled={
                  running ||
                  !activeDeployment ||
                  !['Pending', 'Running'].includes(activeDeployment.status)
                }
                onClick={handleCancelQueued}
                className="dg-btn-danger text-xs"
              >
                <Ban className="h-3.5 w-3.5" />
                Cancel Queued
              </button>
            </div>
          </div>
        </form>

        {/* Pipeline stages + terminal logs */}
        <div className="dg-card space-y-5 p-6 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-semibold text-white">
                {activeDeployment
                  ? `Pipeline ${activeDeployment.deploymentCode}`
                  : '6-Stage Execution Console'}
              </h2>
              {activeDeployment && (
                <p className="text-xs text-slate-400">
                  Version <span className="font-mono text-blue-300">v{activeDeployment.version}</span>{' '}
                  · {activeDeployment.environment} · Risk {activeDeployment.riskScore}/100
                </p>
              )}
            </div>
            {activeDeployment && <StatusBadge label={activeDeployment.status} />}
          </div>

          {!activeDeployment ? (
            <div className="flex min-h-[280px] flex-col items-center justify-center text-center">
              <Terminal className="h-11 w-11 text-slate-600" />
              <p className="mt-3 text-sm font-medium text-slate-300">
                No active simulation run in console
              </p>
              <p className="mt-1 max-w-sm text-xs text-slate-500">
                Choose a scenario and click &ldquo;Run Simulated Deployment&rdquo; to step through
                all 6 pipeline stages and persist logs to MongoDB.
              </p>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {stageLogs.map((stage) => (
                  <div
                    key={stage._id || stage.stageOrder}
                    className="flex items-center justify-between rounded-lg border border-slate-800 bg-navy-900/70 px-3.5 py-2.5"
                  >
                    <div className="flex items-center gap-2.5">
                      {stage.status === 'Successful' ? (
                        <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                      ) : stage.status === 'Failed' ? (
                        <XCircle className="h-4 w-4 text-red-400" />
                      ) : (
                        <Clock className="h-4 w-4 text-slate-400" />
                      )}
                      <span className="text-xs font-medium text-slate-200">
                        {stage.stageOrder}. {stage.stageName}
                      </span>
                    </div>
                    <StatusBadge label={stage.status} />
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-slate-800 bg-navy-950 p-4 font-mono text-xs">
                <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-2 text-slate-400">
                  <span>Simulated Execution Logs</span>
                  <span>{formatDateTime(activeDeployment.completedAt || activeDeployment.createdAt)}</span>
                </div>
                <div className="max-h-72 space-y-1.5 overflow-y-auto">
                  {stageLogs.flatMap((stage) =>
                    (stage.logs || []).map((entry, idx) => (
                      <div
                        key={`${stage.stageOrder}-${idx}`}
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
                        <span className="text-slate-500">[{stage.stageName}]</span> {entry.message}
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  to={`/deployments/${activeDeployment._id}`}
                  className="text-xs font-medium text-blue-400 hover:underline"
                >
                  Open full deployment record →
                </Link>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
