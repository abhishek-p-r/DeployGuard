import { HealthMetric } from '../models/index.js';

export async function generateSimulatedHealthSample({
  projectId = null,
  environment = 'Production',
  mode = 'healthy',
} = {}) {
  const isSpike = mode === 'spike' || mode === 'degraded';

  // Deterministic demonstration curves based on current minute bucket + mode
  const minuteSeed = new Date().getMinutes() % 10;
  const cpuUtilization = isSpike ? 76 + minuteSeed * 2 : 28 + minuteSeed * 2;
  const memoryUtilization = isSpike ? 79 + minuteSeed : 44 + minuteSeed * 1.5;
  const responseTimeMs = isSpike ? 420 + minuteSeed * 25 : 38 + minuteSeed * 3;
  const healthStatus = isSpike
    ? cpuUtilization >= 90
      ? 'Unhealthy'
      : 'Degraded'
    : 'Healthy';

  const services = [
    {
      name: 'API Gateway',
      status: isSpike && cpuUtilization >= 90 ? 'Degraded' : 'Operational',
      latencyMs: isSpike ? 140 : 18,
    },
    {
      name: 'Risk Scoring Engine',
      status: 'Operational',
      latencyMs: isSpike ? 95 : 14,
    },
    {
      name: 'Pipeline Simulator Worker',
      status: isSpike ? 'Degraded' : 'Operational',
      latencyMs: isSpike ? 390 : 35,
    },
    {
      name: 'MongoDB Storage Cluster',
      status: 'Operational',
      latencyMs: isSpike ? 65 : 11,
    },
  ];

  return HealthMetric.create({
    project: projectId || null,
    environment,
    cpuUtilization: Math.min(100, Math.round(cpuUtilization)),
    memoryUtilization: Math.min(100, Math.round(memoryUtilization)),
    uptimeSeconds: isSpike ? 3600 : 172800 + minuteSeed * 600,
    responseTimeMs,
    healthStatus,
    services,
    isSimulated: true,
    recordedAt: new Date(),
  });
}
