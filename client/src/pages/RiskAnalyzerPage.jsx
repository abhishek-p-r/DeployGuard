import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import DataTable from '../components/ui/DataTable';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { configurationService } from '../services/configurationService';
import { projectService } from '../services/projectService';
import { riskService } from '../services/riskService';
import { formatDateTime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];

export default function RiskAnalyzerPage() {
  const { toast } = useToast();
  const location = useLocation();

  const [projects, setProjects] = useState([]);
  const [configs, setConfigs] = useState([]);
  const [history, setHistory] = useState([]);
  const [historyMeta, setHistoryMeta] = useState(null);
  const [page, setPage] = useState(1);

  const [loading, setLoading] = useState(true);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');

  const [mode, setMode] = useState(location.state?.configurationId ? 'saved' : 'saved');
  const [form, setForm] = useState({
    projectId: location.state?.projectId || '',
    configurationId: location.state?.configurationId || '',
    name: '',
    version: '1.0.0',
    environment: 'Production',
    buildCommand: 'npm run build',
    testCommand: 'npm test',
    requiredEnvVarsText: 'PORT, MONGODB_URI',
    healthCheckEndpoint: '/api/ping',
    notes: '',
    isVerified: false,
  });

  const [latestResult, setLatestResult] = useState(null);

  const loadWorkspace = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, cfgRes, histRes] = await Promise.all([
        projectService.list({ limit: 50 }),
        configurationService.list({ limit: 50 }),
        riskService.getHistory({ page, limit: 8 }),
      ]);
      const projList = projRes.data.projects;
      const cfgList = cfgRes.data.configurations;
      setProjects(projList);
      setConfigs(cfgList);
      setHistory(histRes.data.assessments);
      setHistoryMeta(histRes.meta);

      setForm((prev) => {
        const defaultProject = prev.projectId || projList[0]?._id || '';
        const matchingCfg = cfgList.find(
          (c) => (c.project?._id || c.project) === defaultProject
        );
        return {
          ...prev,
          projectId: defaultProject,
          configurationId: prev.configurationId || matchingCfg?._id || '',
        };
      });
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load risk analyzer workspace.'));
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const projectConfigs = configs.filter(
    (c) => (c.project?._id || c.project) === form.projectId
  );

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (!form.projectId) {
      toast.error('Please select a project first.');
      return;
    }

    setAnalyzing(true);
    try {
      let payload;
      if (mode === 'saved' && form.configurationId) {
        payload = {
          projectId: form.projectId,
          configurationId: form.configurationId,
        };
      } else {
        payload = {
          projectId: form.projectId,
          name: form.name || 'Custom Risk Check',
          version: form.version,
          environment: form.environment,
          buildCommand: form.buildCommand,
          testCommand: form.testCommand,
          requiredEnvVars: form.requiredEnvVarsText
            .split(',')
            .map((v) => v.trim())
            .filter(Boolean),
          healthCheckEndpoint: form.healthCheckEndpoint,
          notes: form.notes,
          isVerified: form.isVerified,
        };
      }

      const assessment = await riskService.analyze(payload);
      setLatestResult(assessment);
      toast.success(`Risk evaluation completed: ${assessment.score}/100 (${assessment.category})`);
      const histRes = await riskService.getHistory({ page: 1, limit: 8 });
      setPage(1);
      setHistory(histRes.data.assessments);
      setHistoryMeta(histRes.meta);
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setAnalyzing(false);
    }
  };

  if (loading) return <LoadingState message="Loading Smart Risk Analyzer..." />;
  if (error) return <ErrorState message={error} onRetry={loadWorkspace} />;

  const scoreColor =
    !latestResult
      ? 'text-slate-300'
      : latestResult.score <= 24
        ? 'text-emerald-400'
        : latestResult.score <= 49
          ? 'text-amber-400'
          : latestResult.score <= 74
            ? 'text-orange-400'
            : 'text-red-400';

  const historyColumns = [
    {
      key: 'project',
      label: 'Project',
      render: (r) => <span className="font-medium text-white">{r.project?.name || '—'}</span>,
    },
    {
      key: 'config',
      label: 'Configuration',
      render: (r) => (
        <div>
          <p className="text-slate-200">{r.configurationSnapshot?.name || 'Custom Check'}</p>
          <p className="font-mono text-xs text-slate-400">
            v{r.configurationSnapshot?.version || '—'} · {r.configurationSnapshot?.environment}
          </p>
        </div>
      ),
    },
    {
      key: 'score',
      label: 'Score',
      render: (r) => <span className="font-mono font-bold text-white">{r.score}/100</span>,
    },
    {
      key: 'category',
      label: 'Risk Tier',
      render: (r) => <StatusBadge label={r.category} />,
    },
    {
      key: 'policy',
      label: 'Policy Gate',
      render: (r) => (
        <span
          className={`text-xs font-semibold ${
            r.policyAllowed ? 'text-emerald-400' : 'text-red-400'
          }`}
        >
          {r.policyAllowed ? 'Allowed' : 'Blocked'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      label: 'Evaluated',
      render: (r) => <span className="text-xs text-slate-400">{formatDateTime(r.createdAt)}</span>,
    },
    {
      key: 'actions',
      label: '',
      render: (r) => (
        <Link
          to={`/risk-analyzer/${r._id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
        >
          <Eye className="h-3.5 w-3.5" />
          Details
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-white">
          Smart Deployment Risk Analyzer
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Deterministic rule-based evaluation (0–100) with explainable findings and remediation steps.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <form onSubmit={handleAnalyze} className="dg-card space-y-4 p-6 lg:col-span-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <Sparkles className="h-4 w-4 text-blue-400" />
              Evaluation Input
            </h2>
            <div className="inline-flex rounded-lg border border-slate-700 bg-navy-900 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => setMode('saved')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  mode === 'saved' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Saved Config
              </button>
              <button
                type="button"
                onClick={() => setMode('custom')}
                className={`rounded-md px-2.5 py-1 font-medium ${
                  mode === 'custom' ? 'bg-blue-600 text-white' : 'text-slate-400'
                }`}
              >
                Custom Test
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="risk-project" className="dg-label">
              Project
            </label>
            <select
              id="risk-project"
              value={form.projectId}
              onChange={(e) => {
                const nextProjectId = e.target.value;
                const nextCfg = configs.find(
                  (c) => (c.project?._id || c.project) === nextProjectId
                );
                setForm((f) => ({
                  ...f,
                  projectId: nextProjectId,
                  configurationId: nextCfg?._id || '',
                }));
              }}
              className="dg-input"
            >
              <option value="">Select a project...</option>
              {projects.map((p) => (
                <option key={p._id} value={p._id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {mode === 'saved' ? (
            <div>
              <label htmlFor="risk-config" className="dg-label">
                Saved Deployment Configuration
              </label>
              <select
                id="risk-config"
                value={form.configurationId}
                onChange={(e) => setForm((f) => ({ ...f, configurationId: e.target.value }))}
                className="dg-input"
              >
                <option value="">Select configuration...</option>
                {projectConfigs.map((c) => (
                  <option key={c._id} value={c._id}>
                    {c.name} (v{c.version} · {c.environment})
                  </option>
                ))}
              </select>
              {projectConfigs.length === 0 && (
                <p className="mt-2 text-xs text-amber-300">
                  No saved configurations for this project. Switch to &ldquo;Custom Test&rdquo; or
                  create one in Configurations.
                </p>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-ver" className="dg-label">
                    Version
                  </label>
                  <input
                    id="custom-ver"
                    type="text"
                    value={form.version}
                    onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
                    className="dg-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-env" className="dg-label">
                    Environment
                  </label>
                  <select
                    id="custom-env"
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
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="custom-build" className="dg-label">
                    Build Command
                  </label>
                  <input
                    id="custom-build"
                    type="text"
                    value={form.buildCommand}
                    onChange={(e) => setForm((f) => ({ ...f, buildCommand: e.target.value }))}
                    className="dg-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="custom-test" className="dg-label">
                    Test Command
                  </label>
                  <input
                    id="custom-test"
                    type="text"
                    value={form.testCommand}
                    onChange={(e) => setForm((f) => ({ ...f, testCommand: e.target.value }))}
                    className="dg-input font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="custom-envvars" className="dg-label">
                  Env Variable Names (Comma-separated)
                </label>
                <input
                  id="custom-envvars"
                  type="text"
                  value={form.requiredEnvVarsText}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, requiredEnvVarsText: e.target.value }))
                  }
                  className="dg-input font-mono"
                />
              </div>

              <div>
                <label htmlFor="custom-health" className="dg-label">
                  Health-Check Endpoint
                </label>
                <input
                  id="custom-health"
                  type="text"
                  value={form.healthCheckEndpoint}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, healthCheckEndpoint: e.target.value }))
                  }
                  className="dg-input font-mono"
                />
              </div>

              <div>
                <label htmlFor="custom-notes" className="dg-label">
                  Notes
                </label>
                <input
                  id="custom-notes"
                  type="text"
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Release summary..."
                  className="dg-input"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-slate-300">
                <input
                  type="checkbox"
                  checked={form.isVerified}
                  onChange={(e) => setForm((f) => ({ ...f, isVerified: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-600 bg-navy-900 text-blue-600"
                />
                Configuration verified by reviewer
              </label>
            </div>
          )}

          <button
            type="submit"
            disabled={analyzing || projects.length === 0}
            className="dg-btn-primary w-full"
          >
            <ShieldAlert className="h-4 w-4" />
            {analyzing ? 'Evaluating Risk...' : 'Run Deterministic Risk Analysis'}
          </button>
        </form>

        {/* Results pane */}
        <div className="dg-card p-6 lg:col-span-7">
          {!latestResult ? (
            <div className="flex h-full min-h-[320px] flex-col items-center justify-center text-center">
              <ShieldCheck className="h-12 w-12 text-blue-500/50" />
              <h3 className="mt-3 text-base font-semibold text-slate-200">
                Ready to Evaluate Release Configuration
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-400">
                Select a saved configuration or switch to Custom Test to compute an explainable
                risk score across 8 deterministic safety rules.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
                <div>
                  <p className="text-xs uppercase tracking-wider text-slate-400">
                    Overall Risk Score
                  </p>
                  <div className="mt-1 flex items-baseline gap-3">
                    <span className={`text-4xl font-extrabold font-mono ${scoreColor}`}>
                      {latestResult.score}
                    </span>
                    <span className="text-sm text-slate-500">/ 100</span>
                    <StatusBadge label={latestResult.category} />
                  </div>
                </div>

                <div
                  className={`rounded-xl border px-4 py-2.5 text-xs font-medium ${
                    latestResult.policyAllowed
                      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-200'
                      : 'border-red-500/30 bg-red-500/10 text-red-200'
                  }`}
                >
                  {latestResult.policyReason}
                </div>
              </div>

              {/* Progress bar */}
              <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                <div
                  className={`h-full transition-all duration-300 ${
                    latestResult.score <= 24
                      ? 'bg-emerald-500'
                      : latestResult.score <= 49
                        ? 'bg-amber-500'
                        : latestResult.score <= 74
                          ? 'bg-orange-500'
                          : 'bg-red-500'
                  }`}
                  style={{ width: `${Math.max(4, latestResult.score)}%` }}
                />
              </div>

              {/* Detected Issues */}
              <div>
                <h3 className="text-sm font-semibold text-white">
                  Detected Issues ({latestResult.issues.length})
                </h3>
                {latestResult.issues.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-sm text-emerald-300">
                    All 8 deterministic safety checks passed with zero detected risks.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {latestResult.issues.map((issue) => (
                      <div
                        key={issue.ruleId}
                        className="rounded-xl border border-slate-800 bg-navy-900/70 p-4"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-amber-400" />
                            <span className="text-sm font-semibold text-slate-100">
                              {issue.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs text-slate-400">
                              +{issue.points} pts
                            </span>
                            <StatusBadge label={issue.severity} />
                          </div>
                        </div>
                        <p className="mt-2 text-xs text-slate-300">
                          <strong className="text-slate-200">Why it matters:</strong>{' '}
                          {issue.whyItMatters}
                        </p>
                        <p className="mt-1 text-xs text-blue-300">
                          <strong>Recommended action:</strong> {issue.recommendedAction}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Passed checks */}
              {latestResult.passedChecks?.length > 0 && (
                <div>
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                    Passed Checks ({latestResult.passedChecks.length})
                  </h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {latestResult.passedChecks.map((check) => (
                      <span
                        key={check.ruleId}
                        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs text-emerald-300"
                      >
                        <CheckCircle2 className="h-3 w-3" />
                        {check.title}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* History table */}
      <div>
        <h2 className="mb-3 text-lg font-semibold text-white">Assessment History</h2>
        <DataTable
          columns={historyColumns}
          rows={history}
          pagination={historyMeta}
          onPageChange={setPage}
          emptyMessage="No risk assessments have been recorded yet."
        />
      </div>
    </div>
  );
}
