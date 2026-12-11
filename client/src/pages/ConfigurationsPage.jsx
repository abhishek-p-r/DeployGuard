import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Pencil, Plus, Search, ShieldAlert, Sliders, Trash2, X } from 'lucide-react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { configurationService } from '../services/configurationService';
import { projectService } from '../services/projectService';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];

const EMPTY_FORM = {
  name: '',
  project: '',
  version: '1.0.0',
  environment: 'Development',
  buildCommand: 'npm run build',
  testCommand: 'npm test',
  requiredEnvVarsText: 'PORT, MONGODB_URI',
  healthCheckEndpoint: '/api/ping',
  notes: '',
  isVerified: false,
};

export default function ConfigurationsPage() {
  const { toast } = useToast();
  const navigate = useNavigate();

  const [configs, setConfigs] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ search: '', projectId: '', environment: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cfgRes, projRes] = await Promise.all([
        configurationService.list({
          search: filters.search.trim() || undefined,
          projectId: filters.projectId || undefined,
          environment: filters.environment || undefined,
          page: filters.page,
          limit: 10,
        }),
        projectService.list({ limit: 50 }),
      ]);
      setConfigs(cfgRes.data.configurations);
      setMeta(cfgRes.meta || null);
      setProjects(projRes.data.projects);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load deployment configurations.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openCreate = () => {
    setEditing(null);
    setForm({
      ...EMPTY_FORM,
      project: projects[0]?._id || '',
    });
    setModalOpen(true);
  };

  const openEdit = (cfg) => {
    setEditing(cfg);
    setForm({
      name: cfg.name,
      project: cfg.project?._id || cfg.project,
      version: cfg.version,
      environment: cfg.environment,
      buildCommand: cfg.buildCommand || '',
      testCommand: cfg.testCommand || '',
      requiredEnvVarsText: (cfg.requiredEnvVars || []).join(', '),
      healthCheckEndpoint: cfg.healthCheckEndpoint || '',
      notes: cfg.notes || '',
      isVerified: Boolean(cfg.isVerified),
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const envVars = form.requiredEnvVarsText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (envVars.some((v) => v.includes('='))) {
      toast.error('Enter uppercase variable NAMES only (e.g., JWT_SECRET), never secret values.');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name,
        project: form.project,
        version: form.version,
        environment: form.environment,
        buildCommand: form.buildCommand,
        testCommand: form.testCommand,
        requiredEnvVars: envVars,
        healthCheckEndpoint: form.healthCheckEndpoint,
        notes: form.notes,
        isVerified: form.isVerified,
      };
      if (editing) {
        await configurationService.update(editing._id, payload);
        toast.success('Configuration updated.');
      } else {
        await configurationService.create(payload);
        toast.success('Configuration created.');
      }
      setModalOpen(false);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await configurationService.remove(deleteTarget._id);
      toast.success('Configuration deleted.');
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            Deployment Configurations
          </h1>
          <p className="mt-1 text-sm text-slate-400">
            Define build/test commands, health endpoints, and environment variable contracts.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          disabled={projects.length === 0}
          className="dg-btn-primary self-start"
        >
          <Plus className="h-4 w-4" />
          New Configuration
        </button>
      </div>

      <div className="dg-card space-y-3 p-4">
        <div className="flex items-center gap-2 text-xs text-amber-300">
          <KeyRound className="h-4 w-4 shrink-0" />
          <span>Security Policy: Store environment variable NAMES only — never secret values.</span>
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <div className="relative sm:col-span-2">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              placeholder="Search configuration name or version..."
              value={filters.search}
              onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
              className="dg-input py-2 pl-10"
              aria-label="Search configurations"
            />
          </div>
          <select
            value={filters.projectId}
            onChange={(e) => setFilters((f) => ({ ...f, projectId: e.target.value, page: 1 }))}
            className="dg-input py-2"
            aria-label="Filter configurations by project"
          >
            <option value="">All Projects</option>
            {projects.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name}
              </option>
            ))}
          </select>
          <select
            value={filters.environment}
            onChange={(e) => setFilters((f) => ({ ...f, environment: e.target.value, page: 1 }))}
            className="dg-input py-2"
            aria-label="Filter configurations by environment"
          >
            <option value="">All Environments</option>
            {ENVIRONMENTS.map((env) => (
              <option key={env} value={env}>
                {env}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : configs.length === 0 ? (
        <EmptyState
          icon={Sliders}
          title="No deployment configurations found"
          description={
            projects.length === 0
              ? 'Create a project first before defining deployment configurations.'
              : 'Create a deployment configuration to evaluate release risk or run simulations.'
          }
          action={
            projects.length > 0 && (
              <button type="button" onClick={openCreate} className="dg-btn-primary">
                <Plus className="h-4 w-4" />
                Add Configuration
              </button>
            )
          }
        />
      ) : (
      <>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {configs.map((cfg) => (
            <div key={cfg._id} className="dg-card p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-base font-semibold text-white">{cfg.name}</h3>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {cfg.project?.name || 'Project'} ·{' '}
                    <span className="font-mono text-blue-300">v{cfg.version}</span>
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <StatusBadge label={cfg.environment} />
                  <StatusBadge label={cfg.isVerified ? 'Active' : 'Pending'} />
                </div>
              </div>

              <dl className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-slate-800 bg-navy-900/60 p-3 text-xs">
                <div>
                  <dt className="text-slate-500">Build Command</dt>
                  <dd className="mt-0.5 truncate font-mono text-slate-200">
                    {cfg.buildCommand || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Test Command</dt>
                  <dd className="mt-0.5 truncate font-mono text-slate-200">
                    {cfg.testCommand || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Health Endpoint</dt>
                  <dd className="mt-0.5 truncate font-mono text-slate-200">
                    {cfg.healthCheckEndpoint || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-slate-500">Required Env Names</dt>
                  <dd className="mt-0.5 truncate font-mono text-slate-200">
                    {cfg.requiredEnvVars?.length ? cfg.requiredEnvVars.join(', ') : 'None'}
                  </dd>
                </div>
              </dl>

              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                <button
                  type="button"
                  onClick={() =>
                    navigate('/risk-analyzer', {
                      state: { projectId: cfg.project?._id || cfg.project, configurationId: cfg._id },
                    })
                  }
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-400 hover:text-blue-300"
                >
                  <ShieldAlert className="h-3.5 w-3.5" />
                  Analyze Risk
                </button>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => openEdit(cfg)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
                    aria-label={`Edit ${cfg.name}`}
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(cfg)}
                    className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-300"
                    aria-label={`Delete ${cfg.name}`}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={!meta.hasPrevPage}
              onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
              className="dg-btn-secondary px-3 py-1.5 text-xs"
            >
              Previous
            </button>
            <span className="text-xs text-slate-400">
              Page {meta.page} of {meta.totalPages}
            </span>
            <button
              type="button"
              disabled={!meta.hasNextPage}
              onClick={() => setFilters((f) => ({ ...f, page: f.page + 1 }))}
              className="dg-btn-secondary px-3 py-1.5 text-xs"
            >
              Next
            </button>
          </div>
        )}
      </>
      )}

      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="dg-card w-full max-w-xl border-slate-700 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-semibold text-white">
                {editing ? 'Edit Configuration' : 'New Deployment Configuration'}
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cfg-name" className="dg-label">
                    Configuration Name
                  </label>
                  <input
                    id="cfg-name"
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder="Production API Release"
                    className="dg-input"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-project" className="dg-label">
                    Project
                  </label>
                  <select
                    id="cfg-project"
                    required
                    disabled={Boolean(editing)}
                    value={form.project}
                    onChange={(e) => setForm((f) => ({ ...f, project: e.target.value }))}
                    className="dg-input"
                  >
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cfg-version" className="dg-label">
                    Version (SemVer)
                  </label>
                  <input
                    id="cfg-version"
                    type="text"
                    required
                    value={form.version}
                    onChange={(e) => setForm((f) => ({ ...f, version: e.target.value }))}
                    placeholder="1.0.0"
                    className="dg-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-env" className="dg-label">
                    Environment
                  </label>
                  <select
                    id="cfg-env"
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

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cfg-build" className="dg-label">
                    Build Command
                  </label>
                  <input
                    id="cfg-build"
                    type="text"
                    value={form.buildCommand}
                    onChange={(e) => setForm((f) => ({ ...f, buildCommand: e.target.value }))}
                    placeholder="npm run build"
                    className="dg-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-test" className="dg-label">
                    Test Command
                  </label>
                  <input
                    id="cfg-test"
                    type="text"
                    value={form.testCommand}
                    onChange={(e) => setForm((f) => ({ ...f, testCommand: e.target.value }))}
                    placeholder="npm test"
                    className="dg-input font-mono"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="cfg-envvars" className="dg-label">
                    Required Env Variable Names (Comma-separated)
                  </label>
                  <input
                    id="cfg-envvars"
                    type="text"
                    value={form.requiredEnvVarsText}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, requiredEnvVarsText: e.target.value }))
                    }
                    placeholder="PORT, MONGODB_URI, JWT_SECRET"
                    className="dg-input font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="cfg-health" className="dg-label">
                    Health-Check Endpoint
                  </label>
                  <input
                    id="cfg-health"
                    type="text"
                    value={form.healthCheckEndpoint}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, healthCheckEndpoint: e.target.value }))
                    }
                    placeholder="/api/ping"
                    className="dg-input font-mono"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cfg-notes" className="dg-label">
                  Deployment Notes
                </label>
                <textarea
                  id="cfg-notes"
                  rows={2}
                  value={form.notes}
                  onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                  placeholder="Release notes and peer review summary..."
                  className="dg-input"
                />
              </div>

              <label className="flex items-center gap-2.5 text-sm text-slate-200">
                <input
                  type="checkbox"
                  checked={form.isVerified}
                  onChange={(e) => setForm((f) => ({ ...f, isVerified: e.target.checked }))}
                  className="h-4 w-4 rounded border-slate-600 bg-navy-950 text-blue-600"
                />
                Mark configuration as peer-verified
              </label>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="dg-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="dg-btn-primary">
                  {saving ? 'Saving...' : editing ? 'Update Configuration' : 'Save Configuration'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Configuration"
        description={`Delete configuration "${deleteTarget?.name}"?`}
        confirmLabel="Delete"
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
