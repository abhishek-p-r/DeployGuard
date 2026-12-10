import {
  Deployment,
  DeploymentStageLog,
  Incident,
  Project,
} from '../models/index.js';
import {
  cancelSimulatedDeployment,
  createSimulatedDeployment,
  runDeploymentSimulation,
} from '../services/deploymentSimulatorService.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listDeployments = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = { project: { $in: accessibleProjects } };
  if (req.query.projectId) {
    if (!accessibleProjects.some((id) => id.toString() === req.query.projectId)) {
      throw new ApiError(403, 'Access denied to this project.');
    }
    filter.project = req.query.projectId;
  }
  if (req.query.environment) filter.environment = req.query.environment;
  if (req.query.status) filter.status = req.query.status;
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ deploymentCode: regex }, { version: regex }];
  }

  const allowedSortFields = {
    createdAt: 'createdAt',
    riskScore: 'riskScore',
    version: 'version',
    status: 'status',
  };
  const sortField = allowedSortFields[req.query.sortBy] || 'createdAt';
  const sortOrder = req.query.sortOrder === 'asc' ? 1 : -1;

  const [deployments, total] = await Promise.all([
    Deployment.find(filter)
      .sort({ [sortField]: sortOrder })
      .skip(skip)
      .limit(limit)
      .populate('project', 'name technology')
      .populate('configuration', 'name')
      .populate('triggeredBy', 'name email'),
    Deployment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment history retrieved.',
    data: { deployments },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const createDeployment = asyncHandler(async (req, res) => {
  const { projectId, configurationId, version, environment, scenario } = req.body;
  const project = await ensureProjectAccess(projectId, req.user);

  const deployment = await createSimulatedDeployment({
    project,
    configurationId,
    version,
    environment,
    scenario,
    user: req.user,
  });

  await deployment.populate('project', 'name technology');
  await deployment.populate('triggeredBy', 'name email');
  const stageLogs = await DeploymentStageLog.find({ deployment: deployment._id }).sort({
    stageOrder: 1,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Simulated deployment created and queued.',
    data: { deployment, stageLogs },
  });
});

export const getDeploymentById = asyncHandler(async (req, res) => {
  const deployment = await Deployment.findById(req.params.id)
    .populate('project', 'name technology environment')
    .populate('configuration', 'name version environment healthCheckEndpoint')
    .populate('riskAssessment')
    .populate('triggeredBy', 'name email');

  if (!deployment) {
    throw new ApiError(404, 'Deployment not found.');
  }

  await ensureProjectAccess(deployment.project._id, req.user);

  const [stageLogs, incidents] = await Promise.all([
    DeploymentStageLog.find({ deployment: deployment._id }).sort({ stageOrder: 1 }),
    Incident.find({ deployment: deployment._id }).sort({ createdAt: -1 }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment details retrieved.',
    data: { deployment, stageLogs, incidents },
  });
});

export const simulateDeployment = asyncHandler(async (req, res) => {
  const existing = await Deployment.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Deployment not found.');
  }
  await ensureProjectAccess(existing.project, req.user);

  const result = await runDeploymentSimulation(
    existing._id,
    req.user,
    req.body?.scenario || null
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: `Simulated deployment finished with status: ${result.deployment.status}.`,
    data: result,
  });
});

export const cancelDeployment = asyncHandler(async (req, res) => {
  const existing = await Deployment.findById(req.params.id);
  if (!existing) {
    throw new ApiError(404, 'Deployment not found.');
  }
  await ensureProjectAccess(existing.project, req.user);

  const result = await cancelSimulatedDeployment(existing._id);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Simulated deployment cancelled.',
    data: result,
  });
});
