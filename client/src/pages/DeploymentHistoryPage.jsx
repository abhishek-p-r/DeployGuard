import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Eye, Plus, Search } from 'lucide-react';
import DataTable from '../components/ui/DataTable';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import { extractErrorMessage } from '../services/api';
import { deploymentService } from '../services/deploymentService';
import { projectService } from '../services/projectService';
import { formatDateTime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];
const STATUSES = ['Pending', 'Running', 'Successful', 'Failed', 'Cancelled'];

export default function DeploymentHistoryPage() {
  const [deployments, setDeployments] = useState([]);
  const [projects, setProjects] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [filters, setFilters] = useState({
    search: '',
    projectId: '',
    environment: '',
    status: '',
    sortBy: 'createdAt',
    sortOrder: 'desc',
    page: 1,
  });

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [depRes, projRes] = await Promise.all([
        deploymentService.list({ ...filters, limit: 10 }),
        projectService.list({ limit: 50 }),
      ]);
      setDeployments(depRes.data.deployments);
      setMeta(depRes.meta);
      setProjects(projRes.data.projects);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load deployment history.'));
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const columns = [
    {
      key: 'deploymentCode',
      label: 'Deployment ID',
      render: (row) => (
        <Link
          to={`/deployments/${row._id}`}
          className="font-mono font-semibold text-blue-300 hover:underline"
        >
          {row.deploymentCode}
        </Link>
      ),
    },
    {
      key: 'project',
      label: 'Project',
      render: (row) => <span className="font-medium text-white">{row.project?.name || '—'}</span>,
    },
    {
      key: 'version',
      label: 'Version',
      render: (row) => <span className="font-mono text-slate-200">v{row.version}</span>,
    },
    {
      key: 'environment',
      label: 'Environment',
      render: (row) => <StatusBadge label={row.environment} />,
    },
    {
      key: 'riskScore',
      label: 'Risk Score',
      render: (row) => <span className="font-mono text-slate-200">{row.riskScore}/100</span>,
    },
    {
      key: 'status',
      label: 'Status',
      render: (row) => <StatusBadge label={row.status} />,
    },
    {
      key: 'startedAt',
      label: 'Started',
      render: (row) => (
        <span className="text-xs text-slate-400">
          {formatDateTime(row.startedAt || row.createdAt)}
        </span>
      ),
    },
    {
      key: 'completedAt',
      label: 'Completed',
      render: (row) => (
        <span className="text-xs text-slate-400">{formatDateTime(row.completedAt)}</span>
      ),
    },
    {
      key: 'triggeredBy',
      label: 'Triggered By',
      render: (row) => <span className="text-xs text-slate-300">{row.triggeredBy?.name || '—'}</span>,
    },
    {
      key: 'actions',
      label: '',
      render: (row) => (
        <Link
          to={`/deployments/${row._id}`}
          className="inline-flex items-center gap-1 text-xs font-medium text-blue-400 hover:text-blue-300"
        >
          <Eye className="h-3.5 w-3.5" />
          Logs
        </Link>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">Deployment History</h1>
            <StatusBadge label="Simulated" />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Paginated archive of all simulated deployments, risk scores, and stage logs.
          </p>
        </div>

        <Link to="/simulator" className="dg-btn-primary self-start">
          <Plus className="h-4 w-4" />
          New Simulated Deployment
        </Link>
      </div>

      {/* Filters */}
      <div className="dg-card grid grid-cols-1 gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
          <input
            type="text"
            placeholder="Search ID or version..."
            value={filters.search}
            onChange={(e) => setFilters((f) => ({ ...f, search: e.target.value, page: 1 }))}
            className="dg-input py-2 pl-10"
          />
        </div>

        <select
          value={filters.projectId}
          onChange={(e) => setFilters((f) => ({ ...f, projectId: e.target.value, page: 1 }))}
          className="dg-input py-2"
          aria-label="Filter by project"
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

        <select
          value={`${filters.sortBy}:${filters.sortOrder}`}
          onChange={(e) => {
            const [sortBy, sortOrder] = e.target.value.split(':');
            setFilters((f) => ({ ...f, sortBy, sortOrder, page: 1 }));
          }}
          className="dg-input py-2"
          aria-label="Sort deployments"
        >
          <option value="createdAt:desc">Newest First</option>
          <option value="createdAt:asc">Oldest First</option>
          <option value="riskScore:desc">Highest Risk First</option>
          <option value="riskScore:asc">Lowest Risk First</option>
        </select>
      </div>

      {loading ? (
        <LoadingState message="Loading deployment records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHistory} />
      ) : (
        <DataTable
          columns={columns}
          rows={deployments}
          pagination={meta}
          onPageChange={(nextPage) => setFilters((f) => ({ ...f, page: nextPage }))}
          emptyMessage="No deployments match your active filters."
        />
      )}
    </div>
  );
}
