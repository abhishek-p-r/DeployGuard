import { useCallback, useEffect, useState } from 'react';
import { Activity, Cpu, HardDrive, HeartPulse, Server, Timer } from 'lucide-react';
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import ErrorState from '../components/ui/ErrorState';
import LoadingState from '../components/ui/LoadingState';
import StatusBadge from '../components/ui/StatusBadge';
import SummaryCard from '../components/ui/SummaryCard';
import { useToast } from '../context/ToastContext';
import { extractErrorMessage } from '../services/api';
import { healthService } from '../services/healthService';
import { projectService } from '../services/projectService';
import { formatDateTime, formatShortDate, formatUptime } from '../utils/formatters';

const ENVIRONMENTS = ['Development', 'Testing', 'Staging', 'Production'];

export default function HealthMonitoringPage() {
  const { toast } = useToast();
  const [projects, setProjects] = useState([]);
  const [projectId, setProjectId] = useState('');
  const [environment, setEnvironment] = useState('Production');

  const [latest, setLatest] = useState(null);
  const [metrics, setMetrics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [simulating, setSimulating] = useState(false);
  const [error, setError] = useState('');

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [projRes, statusRes, metricsRes] = await Promise.all([
        projectService.list({ limit: 50 }),
        healthService.getStatus({ projectId, environment }),
        healthService.getMetrics({ projectId, environment, limit: 20 }),
      ]);
      setProjects(projRes.data.projects);
      setLatest(statusRes.latest);
      setMetrics(
        (metricsRes.metrics || []).map((m) => ({
          ...m,
          timeLabel: `${formatShortDate(m.recordedAt)} ${new Date(m.recordedAt).toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
          })}`,
        }))
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load simulated health telemetry.'));
    } finally {
      setLoading(false);
    }
  }, [projectId, environment]);

  useEffect(() => {
    loadHealth();
  }, [loadHealth]);

  const handleSimulateSample = async (mode) => {
    setSimulating(true);
    try {
      await healthService.simulate({
        projectId: projectId || null,
        environment,
        mode,
      });
      toast.info(
        mode === 'spike'
          ? 'Recorded simulated load spike health telemetry.'
          : 'Recorded healthy simulated telemetry sample.'
      );
      loadHealth();
    } catch (err) {
      toast.error(extractErrorMessage(err));
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold tracking-tight text-white">
              System Health Monitoring
            </h1>
            <StatusBadge label="Simulated" />
          </div>
          <p className="mt-1 text-sm text-slate-400">
            Simulated CPU, memory, uptime, and service telemetry persisted in MongoDB (educational
            simulation — does not monitor physical servers).
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulateSample('healthy')}
            className="dg-btn-primary text-xs"
          >
            <Activity className="h-3.5 w-3.5" />
            Simulate Normal Check
          </button>
          <button
            type="button"
            disabled={simulating}
            onClick={() => handleSimulateSample('spike')}
            className="dg-btn-danger text-xs"
          >
            Simulate Load Spike
          </button>
        </div>
      </div>

      <div className="dg-card grid grid-cols-1 gap-4 p-4 sm:grid-cols-2">
        <select
          value={projectId}
          onChange={(e) => setProjectId(e.target.value)}
          className="dg-input py-2"
          aria-label="Filter health metrics by project"
        >
          <option value="">Platform-Wide / All Projects</option>
          {projects.map((p) => (
            <option key={p._id} value={p._id}>
              {p.name}
            </option>
          ))}
        </select>

        <select
          value={environment}
          onChange={(e) => setEnvironment(e.target.value)}
          className="dg-input py-2"
          aria-label="Filter health metrics by environment"
        >
          {ENVIRONMENTS.map((env) => (
            <option key={env} value={env}>
              {env}
            </option>
          ))}
        </select>
      </div>

      {loading ? (
        <LoadingState variant="cards" />
      ) : error ? (
        <ErrorState message={error} onRetry={loadHealth} />
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <SummaryCard
              title="Simulated Health"
              value={latest?.healthStatus || 'Healthy'}
              subtitle={`Updated ${formatDateTime(latest?.recordedAt)}`}
              icon={HeartPulse}
              accent={
                latest?.healthStatus === 'Healthy'
                  ? 'emerald'
                  : latest?.healthStatus === 'Degraded'
                    ? 'amber'
                    : 'red'
              }
            />
            <SummaryCard
              title="Simulated CPU"
              value={`${latest?.cpuUtilization ?? 0}%`}
              subtitle="Normalized simulated load"
              icon={Cpu}
              accent="blue"
            />
            <SummaryCard
              title="Simulated Memory"
              value={`${latest?.memoryUtilization ?? 0}%`}
              subtitle="Container heap usage (simulated)"
              icon={HardDrive}
              accent="violet"
            />
            <SummaryCard
              title="Simulated Uptime"
              value={formatUptime(latest?.uptimeSeconds)}
              subtitle={`Avg latency: ${latest?.responseTimeMs ?? 0}ms`}
              icon={Timer}
              accent="cyan"
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="dg-card p-5 lg:col-span-8">
              <h2 className="text-base font-semibold text-white">
                Historical Simulated Resource Utilization
              </h2>
              <p className="mt-0.5 text-xs text-slate-400">
                CPU % and Memory % over recent simulated checks
              </p>
              <div className="mt-4 h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={metrics}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
                    <XAxis dataKey="timeLabel" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={12} domain={[0, 100]} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0f172a',
                        borderColor: '#334155',
                        borderRadius: '0.5rem',
                        color: '#f1f5f9',
                      }}
                    />
                    <Legend />
                    <Line
                      type="monotone"
                      dataKey="cpuUtilization"
                      name="CPU % (Simulated)"
                      stroke="#3b82f6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                    <Line
                      type="monotone"
                      dataKey="memoryUtilization"
                      name="Memory % (Simulated)"
                      stroke="#8b5cf6"
                      strokeWidth={2}
                      dot={{ r: 3 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="dg-card p-5 lg:col-span-4">
              <h2 className="flex items-center gap-2 text-base font-semibold text-white">
                <Server className="h-4 w-4 text-blue-400" />
                Simulated Service Status
              </h2>
              <div className="mt-4 space-y-3">
                {(latest?.services || []).map((svc) => (
                  <div
                    key={svc.name}
                    className="flex items-center justify-between rounded-xl border border-slate-800 bg-navy-900/70 p-3.5"
                  >
                    <div>
                      <p className="text-sm font-medium text-slate-100">{svc.name}</p>
                      <p className="font-mono text-xs text-slate-400">
                        Simulated latency: {svc.latencyMs}ms
                      </p>
                    </div>
                    <StatusBadge label={svc.status} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
