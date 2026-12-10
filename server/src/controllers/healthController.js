import { HealthMetric, Project } from '../models/index.js';
import { generateSimulatedHealthSample } from '../services/healthSimulationService.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

export const getHealthMetrics = asyncHandler(async (req, res) => {
  const { projectId, environment = 'Production' } = req.query;
  const limit = Math.min(Math.max(1, parseInt(req.query.limit, 10) || 24), 100);

  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = {
    $or: [{ project: { $in: accessibleProjects } }, { project: null }],
  };
  if (projectId) {
    await ensureProjectAccess(projectId, req.user);
    filter.$or = [{ project: projectId }];
  }
  if (environment) {
    filter.environment = environment;
  }

  let metrics = await HealthMetric.find(filter)
    .sort({ recordedAt: -1 })
    .limit(limit)
    .populate('project', 'name');

  if (metrics.length === 0) {
    const sample = await generateSimulatedHealthSample({
      projectId: projectId || null,
      environment,
      mode: 'healthy',
    });
    metrics = [sample];
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Simulated health metrics retrieved.',
    data: {
      isSimulated: true,
      metrics: [...metrics].reverse(),
    },
  });
});

export const getHealthStatus = asyncHandler(async (req, res) => {
  const { projectId, environment = 'Production' } = req.query;
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = {
    $or: [{ project: { $in: accessibleProjects } }, { project: null }],
    environment,
  };
  if (projectId) {
    await ensureProjectAccess(projectId, req.user);
    filter.$or = [{ project: projectId }];
  }

  let latest = await HealthMetric.findOne(filter)
    .sort({ recordedAt: -1 })
    .populate('project', 'name');

  if (!latest) {
    latest = await generateSimulatedHealthSample({
      projectId: projectId || null,
      environment,
      mode: 'healthy',
    });
  }

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Simulated system health status retrieved.',
    data: {
      isSimulated: true,
      disclaimer: 'All health metrics and service statuses are simulated for demonstration.',
      latest,
    },
  });
});

export const triggerSimulatedHealthCheck = asyncHandler(async (req, res) => {
  const { projectId = null, environment = 'Production', mode = 'healthy' } = req.body || {};
  if (projectId) {
    await ensureProjectAccess(projectId, req.user);
  }

  const sample = await generateSimulatedHealthSample({
    projectId,
    environment,
    mode,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Simulated health telemetry sample recorded.',
    data: {
      isSimulated: true,
      metric: sample,
    },
  });
});
