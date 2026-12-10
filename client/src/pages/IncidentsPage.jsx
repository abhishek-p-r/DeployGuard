import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, Plus, X } from 'lucide-react';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { incidentService } from '../services/incidentService';
import { projectService } from '../services/projectService';
import { formatDateTime } from '../utils/formatters';

const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
const STATUSES = ['Open', 'Investigating', 'Resolved', 'Closed'];

export default function IncidentsPage() {
  const { toast } = useToast();
  const [incidents, setIncidents] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [filters, setFilters] = useState({ status: '', severity: '', page: 1 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({
    projectId: '',
    title: '',
    description: '',
    severity: 'High',
  });
  const [saving, setSaving] = useState(false);

  const [editTarget, setEditTarget] = useState(null);
  const [editForm, setEditForm] = useState({
    status: 'Open',
    severity: 'High',
    resolutionNotes: '',
  });

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [incRes, projRes] = await Promise.all([
        incidentService.list({ ...filters, limit: 10 }),
        projectService.list({ limit: 50 }),
      ]);
      setIncidents(incRes.data.incidents);
      setMeta(incRes.meta);
      setProjects(projRes.data.projects);
      setCreateForm((f) => ({ ...f, projectId: f.projectId || projRes.data.projects[0]?._id || '' }));
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load incidents.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await incidentService.create(createForm);
      toast.success('Incident recorded.');
      setCreateOpen(false);
      setCreateForm((f) => ({ ...f, title: '', description: '' }));
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const openEditModal = (inc) => {
    setEditTarget(inc);
    setEditForm({
      status: inc.status,
      severity: inc.severity,
      resolutionNotes: inc.resolutionNotes || '',
    });
  };

  const handleUpdate = async (e) => {
    e.preventDefault();
    if (!editTarget) return;
    setSaving(true);
    try {
      await incidentService.update(editTarget._id, editForm);
      toast.success('Incident updated.');
      setEditTarget(null);
      loadData();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Incident Management</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track automatically opened deployment failure incidents, assign severity, and record
            resolutions.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          disabled={projects.length === 0}
          className="dg-btn-primary self-start"
        >
          <Plus className="h-4 w-4" />
          Report Incident
        </button>
      </div>

      {/* Filters */}
      <div className="dg-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2">
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value, page: 1 }))}
          className="dg-input py-2"
          aria-label="Filter by status"
        >
          <option value="">All Statuses</option>
          {STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>

        <select
          value={filters.severity}
          onChange={(e) => setFilters((f) => ({ ...f, severity: e.target.value, page: 1 }))}
          className="dg-input py-2"
          aria-label="Filter by severity"
        >
          <option value="">All Severities</option>
          {SEVERITIES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : incidents.length === 0 ? (
        <EmptyState
          icon={AlertOctagon}
          title="No incidents recorded"
          description="Failed simulated deployments automatically open incidents here, or you can manually log an incident."
        />
      ) : (
        <div className="space-y-4">
          {incidents.map((inc) => (
            <div key={inc._id} className="dg-card p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-base font-semibold text-white">{inc.title}</h3>
                    <StatusBadge label={inc.severity} />
                    <StatusBadge label={inc.status} />
                  </div>
                  <p className="mt-1 text-xs text-slate-400">
                    {inc.project?.name} · Opened {formatDateTime(inc.createdAt)}
                    {inc.deployment && (
                      <>
                        {' · '}
                        <Link
                          to={`/deployments/${inc.deployment._id}`}
                          className="font-mono text-blue-400 hover:underline"
                        >
                          {inc.deployment.deploymentCode}
                        </Link>
                      </>
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => openEditModal(inc)}
                  className="dg-btn-secondary px-3 py-1.5 text-xs"
                >
                  Update / Resolve
                </button>
              </div>

              <p className="mt-3 text-sm text-slate-300">{inc.description}</p>

              {inc.resolutionNotes && (
                <div className="mt-3 rounded-lg border border-emerald-500/25 bg-emerald-500/10 p-3 text-xs text-emerald-200">
                  <strong>Resolution Notes:</strong> {inc.resolutionNotes}
                </div>
              )}
            </div>
          ))}

          {meta && meta.totalPages > 1 && (
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={!meta.hasPrevPage}
                onClick={() => setFilters((f) => ({ ...f, page: f.page - 1 }))}
                className="dg-btn-secondary px-3 py-1.5 text-xs"
              >
                Prev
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
        </div>
      )}

      {/* Create Incident modal */}
      {createOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="dg-card w-full max-w-lg border-slate-700 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-semibold text-white">Report New Incident</h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleCreate} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="inc-proj" className="dg-label">
                    Project
                  </label>
                  <select
                    id="inc-proj"
                    value={createForm.projectId}
                    onChange={(e) => setCreateForm((f) => ({ ...f, projectId: e.target.value }))}
                    className="dg-input"
                  >
                    {projects.map((p) => (
                      <option key={p._id} value={p._id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="inc-sev" className="dg-label">
                    Severity
                  </label>
                  <select
                    id="inc-sev"
                    value={createForm.severity}
                    onChange={(e) => setCreateForm((f) => ({ ...f, severity: e.target.value }))}
                    className="dg-input"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="inc-title" className="dg-label">
                  Incident Title
                </label>
                <input
                  id="inc-title"
                  type="text"
                  required
                  value={createForm.title}
                  onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Elevated 5xx rate in Staging"
                  className="dg-input"
                />
              </div>

              <div>
                <label htmlFor="inc-desc" className="dg-label">
                  Description
                </label>
                <textarea
                  id="inc-desc"
                  rows={3}
                  required
                  value={createForm.description}
                  onChange={(e) => setCreateForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Describe impact and observed symptoms..."
                  className="dg-input"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="dg-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="dg-btn-primary">
                  {saving ? 'Creating...' : 'Create Incident'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Update Incident modal */}
      {editTarget && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="dg-card w-full max-w-lg border-slate-700 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-semibold text-white">Manage Incident</h2>
              <button
                type="button"
                onClick={() => setEditTarget(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-800"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleUpdate} className="mt-4 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="edit-status" className="dg-label">
                    Status
                  </label>
                  <select
                    id="edit-status"
                    value={editForm.status}
                    onChange={(e) => setEditForm((f) => ({ ...f, status: e.target.value }))}
                    className="dg-input"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label htmlFor="edit-sev" className="dg-label">
                    Severity
                  </label>
                  <select
                    id="edit-sev"
                    value={editForm.severity}
                    onChange={(e) => setEditForm((f) => ({ ...f, severity: e.target.value }))}
                    className="dg-input"
                  >
                    {SEVERITIES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label htmlFor="edit-notes" className="dg-label">
                  Resolution / Investigation Notes
                </label>
                <textarea
                  id="edit-notes"
                  rows={3}
                  value={editForm.resolutionNotes}
                  onChange={(e) =>
                    setEditForm((f) => ({ ...f, resolutionNotes: e.target.value }))
                  }
                  placeholder="Document root cause and mitigation steps..."
                  className="dg-input"
                />
              </div>

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditTarget(null)}
                  className="dg-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="dg-btn-primary">
                  {saving ? 'Updating...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
