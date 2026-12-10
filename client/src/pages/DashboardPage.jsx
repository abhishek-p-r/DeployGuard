import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  CheckCircle2,
  Filter,
  FolderGit2,
  RefreshCw,
  Rocket,
  RotateCcw,
  ShieldAlert,
  XCircle,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from '../components/ui/EmptyState';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import SummaryCard from '../components/ui/SummaryCard';
import { extractErrorMessage } from '../services/api';
import { dashboardService } from '../services/dashboardService';
import { formatDateTime } from '../utils/formatters';

const STATUS_COLORS = {
  Successful: '#10b981',
  Failed: '#ef4444',
  Running: '#3b82f6',
  Pending: '#64748b',
  Cancelled: '#f59e0b',
};

const RISK_COLORS = {
  'Low Risk': '#10b981',
  'Moderate Risk': '#f59e0b',
  'High Risk': '#f97316',
  'Critical Risk': '#ef4444',
};

const INITIAL_FILTERS = {
  startDate: '',
  endDate: '',
  projectId: '',
  status: '',
  riskLevel: '',
};

export default function DashboardPage() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [stats, setStats] = useState(null);
  const [activity, setActivity] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDashboard = useCallback(async (activeFilters) => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, activityRes] = await Promise.all([
        dashboardService.getStats(activeFilters),
        dashboardService.getActivity(activeFilters),
      ]);
      setStats(statsRes);
      setActivity(activityRes);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard(filters);
  }, [filters, loadDashboard]);

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  };

  const resetFilters = () => {
    setFilters(INITIAL_FILTERS);
  };

  const summary = stats?.summary || {
    totalProjects: 0,
    totalDeployments: 0,
    successfulDeployments: 0,
    failedDeployments: 0,
    highRiskDeployments: 0,
    rollbacksPerformed: 0,
  };

  const charts = stats?.charts || {
    successVsFailure: [],
    activityOverTime: [],
    riskDistribution: [],
    projectStats: [],
  };

  const hasAnyData =
    summary.totalProjects > 0 ||
    summary.totalDeployments > 0 ||
    charts.riskDistribution.some((item) => item.count > 0);

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">Operations Dashboard</h1>
            <StatusBadge label="Simulated" />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Live MongoDB metrics across projects, risk assessments, simulated pipelines, and rollbacks.
          </p>
        </div>

        <button
          type="button"
          onClick={() => loadDashboard(filters)}
          disabled={loading}
          className="dg-btn-secondary self-start sm:self-auto"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {/* Filters bar */}
      <div className="dg-card p-4">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
            <Filter className="h-3.5 w-3.5 text-blue-400" />
            Dashboard Filters
          </div>
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-medium text-blue-400 hover:text-blue-300"
          >
            Reset filters
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <label htmlFor="filter-startDate" className="dg-label">
              Start Date
            </label>
            <input
              id="filter-startDate"
              name="startDate"
              type="date"
              value={filters.startDate}
              onChange={handleFilterChange}
              className="dg-input py-2"
            />
          </div>

          <div>
            <label htmlFor="filter-endDate" className="dg-label">
              End Date
            </label>
            <input
              id="filter-endDate"
              name="endDate"
              type="date"
              value={filters.endDate}
              onChange={handleFilterChange}
              className="dg-input py-2"
            />
          </div>

          <div>
            <label htmlFor="filter-projectId" className="dg-label">
              Project
            </label>
            <select
              id="filter-projectId"
              name="projectId"
              value={filters.projectId}
              onChange={handleFilterChange}
              className="dg-input py-2"
            >
              <option value="">All Projects</option>
              {(stats?.filterOptions?.projects || []).map((project) => (
                <option key={project._id} value={project._id}>
                  {project.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-status" className="dg-label">
              Deployment Status
            </label>
            <select
              id="filter-status"
              name="status"
              value={filters.status}
              onChange={handleFilterChange}
              className="dg-input py-2"
            >
              <option value="">All Statuses</option>
              <option value="Successful">Successful</option>
              <option value="Failed">Failed</option>
              <option value="Running">Running</option>
              <option value="Pending">Pending</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-riskLevel" className="dg-label">
              Risk Level
            </label>
            <select
              id="filter-riskLevel"
              name="riskLevel"
              value={filters.riskLevel}
              onChange={handleFilterChange}
              className="dg-input py-2"
            >
              <option value="">All Risk Levels</option>
              <option value="Low Risk">Low Risk (0–24)</option>
              <option value="Moderate Risk">Moderate Risk (25–49)</option>
              <option value="High Risk">High Risk (50–74)</option>
              <option value="Critical Risk">Critical Risk (75–100)</option>
            </select>
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingState variant="cards" />
      ) : error ? (
        <ErrorState message={error} onRetry={() => loadDashboard(filters)} />
      ) : !hasAnyData ? (
        <EmptyState
          icon={Rocket}
          title="No deployment activity recorded yet"
          description="Create your first project, define a deployment configuration, or run a simulated pipeline to populate live analytics."
          action={
            <Link to="/projects" className="dg-btn-primary">
              <FolderGit2 className="h-4 w-4" />
              Go to Projects
            </Link>
          }
        />
      ) : (
        <>
          {/* Summary cards */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <SummaryCard
              title="Total Projects"
              value={summary.totalProjects}
              subtitle="Accessible repositories & services"
              icon={FolderGit2}
              accent="blue"
            />
            <SummaryCard
              title="Total Deployments"
              value={summary.totalDeployments}
              subtitle="Simulated release executions"
              icon={Rocket}
              accent="violet"
            />
            <SummaryCard
              title="Successful Deployments"
              value={summary.successfulDeployments}
              subtitle="Passed all 6 pipeline stages"
              icon={CheckCircle2}
              accent="emerald"
            />
            <SummaryCard
              title="Failed Deployments"
              value={summary.failedDeployments}
              subtitle="Triggered automated failure records"
              icon={XCircle}
              accent="red"
            />
            <SummaryCard
              title="High-Risk Deployments"
              value={summary.highRiskDeployments}
              subtitle="Risk score >= 50"
              icon={AlertTriangle}
              accent="amber"
            />
            <SummaryCard
              title="Rollbacks Performed"
              value={summary.rollbacksPerformed}
              subtitle="Simulated version reversions"
              icon={RotateCcw}
              accent="cyan"
            />
          </div>

          {/* Charts grid */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* 1. Deployment success vs failure */}
            <div className="dg-card p-5">
              <h2 className="text-base font-semibold text-slate-100">
                Deployment Success vs. Failure
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Breakdown by simulated execution outcome
              </p>
              <div className="mt-4 h-64">
                {charts.successVsFailure.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No deployment outcomes match the current filters.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={charts.successVsFailure}
                        dataKey="count"
                        nameKey="status"
                        innerRadius={55}
                        outerRadius={88}
                        paddingAngle={3}
                      >
                        {charts.successVsFailure.map((entry) => (
                          <Cell
                            key={entry.status}
                            fill={STATUS_COLORS[entry.status] || '#64748b'}
                          />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          color: '#f1f5f9',
                        }}
                      />
                      <Legend />
                    </PieChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* 2. Deployment activity over time */}
            <div className="dg-card p-5">
              <h2 className="text-base font-semibold text-slate-100">
                Deployment Activity Over Time
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Daily successful vs. failed simulated releases
              </p>
              <div className="mt-4 h-64">
                {charts.activityOverTime.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No timeline data available for the selected range.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={charts.activityOverTime}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="date" stroke="#94a3b8" fontSize={12} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          color: '#f1f5f9',
                        }}
                      />
                      <Legend />
                      <Area
                        type="monotone"
                        dataKey="successful"
                        name="Successful"
                        stroke="#10b981"
                        fill="#10b981"
                        fillOpacity={0.2}
                      />
                      <Area
                        type="monotone"
                        dataKey="failed"
                        name="Failed"
                        stroke="#ef4444"
                        fill="#ef4444"
                        fillOpacity={0.2}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* 3. Risk distribution */}
            <div className="dg-card p-5">
              <h2 className="text-base font-semibold text-slate-100">Risk Distribution</h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Assessments categorized by deterministic risk tier
              </p>
              <div className="mt-4 h-64">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={charts.riskDistribution}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="category" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f1f5f9',
                      }}
                    />
                    <Bar dataKey="count" name="Assessments" radius={[6, 6, 0, 0]}>
                      {charts.riskDistribution.map((entry) => (
                        <Cell
                          key={entry.category}
                          fill={RISK_COLORS[entry.category] || '#3b82f6'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* 4. Project-wise deployment statistics */}
            <div className="dg-card p-5">
              <h2 className="text-base font-semibold text-slate-100">
                Project-Wise Deployment Statistics
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                Simulated deployment counts grouped by project
              </p>
              <div className="mt-4 h-64">
                {charts.projectStats.length === 0 ? (
                  <div className="flex h-full items-center justify-center text-sm text-slate-500">
                    No project deployment data matches the current filters.
                  </div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={charts.projectStats}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                      <XAxis dataKey="projectName" stroke="#94a3b8" fontSize={11} />
                      <YAxis stroke="#94a3b8" fontSize={12} allowDecimals={false} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#0f172a',
                          borderColor: '#334155',
                          borderRadius: '0.5rem',
                          color: '#f1f5f9',
                        }}
                      />
                      <Legend />
                      <Bar
                        dataKey="successful"
                        name="Successful"
                        fill="#3b82f6"
                        radius={[4, 4, 0, 0]}
                      />
                      <Bar
                        dataKey="failed"
                        name="Failed"
                        fill="#ef4444"
                        radius={[4, 4, 0, 0]}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>
          </div>

          {/* Recent activity panels */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <ActivityPanel
              title="Latest Deployments"
              emptyText="No recent deployments."
              items={activity?.latestDeployments || []}
              renderItem={(dep) => (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {dep.project?.name || 'Project'} ·{' '}
                      <span className="font-mono text-blue-300">v{dep.version}</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {dep.deploymentCode} · {dep.environment} · {formatDateTime(dep.createdAt)}
                    </p>
                  </div>
                  <StatusBadge label={dep.status} />
                </div>
              )}
            />

            <ActivityPanel
              title="Latest Failed Deployments"
              emptyText="No failed deployments recorded."
              items={activity?.latestFailedDeployments || []}
              renderItem={(dep) => (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {dep.project?.name || 'Project'} ·{' '}
                      <span className="font-mono text-red-300">v{dep.version}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {dep.failureReason || 'Stage execution failure'} ·{' '}
                      {formatDateTime(dep.createdAt)}
                    </p>
                  </div>
                  <StatusBadge label="Failed" />
                </div>
              )}
            />

            <ActivityPanel
              title="Recent Risk Assessments"
              emptyText="No risk assessments run yet."
              items={activity?.recentRiskAssessments || []}
              renderItem={(risk) => (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {risk.project?.name || 'Project'} · Score:{' '}
                      <span className="font-mono font-semibold text-white">{risk.score}/100</span>
                    </p>
                    <p className="mt-0.5 text-xs text-slate-400">
                      {risk.configurationSnapshot?.environment} ·{' '}
                      {risk.issues?.length || 0} issue(s) · {formatDateTime(risk.createdAt)}
                    </p>
                  </div>
                  <StatusBadge label={risk.category} />
                </div>
              )}
            />

            <ActivityPanel
              title="Latest Rollback Activities"
              emptyText="No simulated rollbacks performed."
              items={activity?.latestRollbacks || []}
              renderItem={(rb) => (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-100">
                      {rb.project?.name || 'Project'} · {rb.fromVersion} →{' '}
                      <span className="font-mono text-cyan-300">{rb.toVersion}</span>
                    </p>
                    <p className="mt-0.5 truncate text-xs text-slate-400">
                      {rb.environment} · {rb.reason}
                    </p>
                  </div>
                  <StatusBadge label={rb.status} />
                </div>
              )}
            />
          </div>
        </>
      )}
    </div>
  );
}

function ActivityPanel({ title, items, emptyText, renderItem }) {
  return (
    <div className="dg-card p-5">
      <div className="flex items-center justify-between border-b border-slate-800/80 pb-3">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <ShieldAlert className="h-4 w-4 text-blue-400" />
          {title}
        </h3>
        <span className="text-xs text-slate-500">{items.length} recent</span>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ul className="divide-y divide-slate-800/60">
          {items.map((item) => (
            <li key={item._id} className="py-3">
              {renderItem(item)}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
