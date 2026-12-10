import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ExternalLink,
  FolderGit2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import ConfirmDialog from '../components/ui/ConfirmDialog';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { projectService } from '../services/projectService';
import { formatDateTime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];
const STATUSES = ['Active', 'Maintenance', 'Archived'];

const EMPTY_FORM = {
  name: '',
  description: '',
  repositoryUrl: '',
  technology: '',
  environment: 'Development',
  status: 'Active',
};

export default function ProjectsPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({ search: '', environment: '', status: '', page: 1 });
  const [modalOpen, setModalOpen] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadProjects = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectService.list(filters);
      setProjects(res.data.projects);
      setMeta(res.meta);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load projects.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  const openCreateModal = () => {
    setEditingProject(null);
    setForm(EMPTY_FORM);
    setModalOpen(true);
  };

  const openEditModal = (project) => {
    setEditingProject(project);
    setForm({
      name: project.name,
      description: project.description,
      repositoryUrl: project.repositoryUrl || '',
      technology: project.technology,
      environment: project.environment,
      status: project.status,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingProject) {
        await projectService.update(editingProject._id, form);
        toast.success('Project updated successfully.');
      } else {
        await projectService.create(form);
        toast.success('Project created successfully.');
      }
      setModalOpen(false);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await projectService.remove(deleteTarget._id);
      toast.success(`Deleted "${deleteTarget.name}".`);
      setDeleteTarget(null);
      loadProjects();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white">Projects</h1>
          <p className="mt-1 text-sm text-slate-400">
            Manage services, target environments, and deployment pipelines.
          </p>
        </div>

        <button type="button" onClick={openCreateModal} className="dg-btn-primary self-start">
          <Plus className="h-4 w-4" />
          New Project
        </button>
      </div>

      {/* Filters */}
      <div className="dg-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-4">
        <div className="relative sm:col-span-2">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search by project name or stack..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="dg-input py-2 pl-10"
          />
        </div>
        <select
          value={filters.environment}
          onChange={(e) => setFilters((f) => ({ ...f, environment: e.target.value, page: 1 }))}
          className="dg-input py-2"
          aria-label="Filter by environment"
        >
          <option value="">All Environments</option>
          {ENVIRONMENTS.map((env) => (
            <option key={env} value={env}>
              {env}
            </option>
          ))}
        </select>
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
      </div>

      {loading ? (
        <LoadingState variant="cards" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadProjects} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects yet"
          description="Create your first project to manage configurations, evaluate release risks, and simulate deployments."
          action={
            <button type="button" onClick={openCreateModal} className="dg-btn-primary">
              <Plus className="h-4 w-4" />
              Create Project
            </button>
          }
        />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
            {projects.map((project) => (
              <div
                key={project._id}
                className="dg-card flex flex-col justify-between p-5 transition-colors hover:border-slate-700"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <Link
                      to={`/projects/${project._id}`}
                      className="text-base font-semibold text-white hover:text-blue-300"
                    >
                      {project.name}
                    </Link>
                    <StatusBadge label={project.status} />
                  </div>

                  <p className="mt-2 line-clamp-2 text-sm text-slate-400">{project.description}</p>

                  <div className="mt-4 flex flex-wrap items-center gap-2">
                    <StatusBadge label={project.environment} />
                    <span className="rounded-md border border-slate-700/80 bg-navy-900 px-2.5 py-0.5 text-xs text-slate-300">
                      {project.technology}
                    </span>
                  </div>

                  {project.repositoryUrl && (
                    <a
                      href={project.repositoryUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-3 inline-flex items-center gap-1 text-xs text-blue-400 hover:underline"
                    >
                      <ExternalLink className="h-3 w-3" />
                      Repository
                    </a>
                  )}
                </div>

                <div className="mt-5 flex items-center justify-between border-t border-slate-800 pt-3 text-xs text-slate-500">
                  <span>{formatDateTime(project.createdAt)}</span>
                  <div className="flex items-center gap-1">
                    <Link
                      to={`/projects/${project._id}`}
                      className="rounded-md px-2 py-1 text-blue-400 hover:bg-slate-800"
                    >
                      Details
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(project)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-100"
                      aria-label={`Edit ${project.name}`}
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(project)}
                      className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/15 hover:text-red-300"
                      aria-label={`Delete ${project.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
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

      {/* Create / Edit modal */}
      {modalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <div className="dg-card w-full max-w-lg border-slate-700 p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="text-lg font-semibold text-white">
                {editingProject ? 'Edit Project' : 'Create Project'}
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
              <div>
                <label htmlFor="proj-name" className="dg-label">
                  Project Name
                </label>
                <input
                  id="proj-name"
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  placeholder="e.g. FinPay Checkout API"
                  className="dg-input"
                />
              </div>

              <div>
                <label htmlFor="proj-desc" className="dg-label">
                  Description
                </label>
                <textarea
                  id="proj-desc"
                  required
                  rows={3}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="Briefly describe the service and deployment scope..."
                  className="dg-input"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="proj-tech" className="dg-label">
                    Technology Stack
                  </label>
                  <input
                    id="proj-tech"
                    type="text"
                    required
                    value={form.technology}
                    onChange={(e) => setForm((f) => ({ ...f, technology: e.target.value }))}
                    placeholder="Node.js / Express"
                    className="dg-input"
                  />
                </div>

                <div>
                  <label htmlFor="proj-repo" className="dg-label">
                    Repository URL (Optional)
                  </label>
                  <input
                    id="proj-repo"
                    type="url"
                    value={form.repositoryUrl}
                    onChange={(e) => setForm((f) => ({ ...f, repositoryUrl: e.target.value }))}
                    placeholder="https://github.com/org/repo"
                    className="dg-input"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="proj-env" className="dg-label">
                    Primary Environment
                  </label>
                  <select
                    id="proj-env"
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
                  <label htmlFor="proj-status" className="dg-label">
                    Project Status
                  </label>
                  <select
                    id="proj-status"
                    value={form.status}
                    onChange={(e) => setForm((f) => ({ ...f, status: e.target.value }))}
                    className="dg-input"
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="dg-btn-secondary"
                >
                  Cancel
                </button>
                <button type="submit" disabled={saving} className="dg-btn-primary">
                  {saving ? 'Saving...' : editingProject ? 'Update Project' : 'Create Project'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Project"
        description={`Are you sure you want to delete "${deleteTarget?.name}"? All associated configurations, simulated deployments, assessments, and incidents will be removed.`}
        confirmLabel="Delete Project"
        loading={deleting}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
