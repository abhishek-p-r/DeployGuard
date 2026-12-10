import {
  Deployment,
  DeploymentConfiguration,
  DeploymentStageLog,
  HealthMetric,
  Incident,
  Project,
  RiskAssessment,
  Rollback,
} from '../models/index.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listProjects = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12 });
  const scopeFilter = buildProjectScopeFilter(req.user);

  const conditions = [scopeFilter];
  if (req.query.environment) {
    conditions.push({ environment: req.query.environment });
  }
  if (req.query.status) {
    conditions.push({ status: req.query.status });
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    conditions.push({ $or: [{ name: regex }, { technology: regex }, { description: regex }] });
  }

  const filter = conditions.length > 1 ? { $and: conditions } : scopeFilter;

  const [projects, total] = await Promise.all([
    Project.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('owner', 'name email role'),
    Project.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Projects retrieved successfully.',
    data: { projects },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, description, repositoryUrl, technology, environment, status } = req.body;

  const project = await Project.create({
    name,
    description,
    repositoryUrl: repositoryUrl || '',
    technology,
    environment: environment || 'Development',
    status: status || 'Active',
    owner: req.user._id,
  });

  await project.populate('owner', 'name email role');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Project created successfully.',
    data: { project },
  });
});

export const getProjectById = asyncHandler(async (req, res) => {
  const project = await ensureProjectAccess(req.params.id, req.user);
  await project.populate('owner', 'name email role');
  await project.populate('sharedWith', 'name email');

  const [configurations, recentDeployments, recentAssessments] = await Promise.all([
    DeploymentConfiguration.find({ project: project._id }).sort({ createdAt: -1 }).limit(10),
    Deployment.find({ project: project._id })
      .sort({ createdAt: -1 })
      .limit(10)
      .populate('triggeredBy', 'name email'),
    RiskAssessment.find({ project: project._id }).sort({ createdAt: -1 }).limit(5),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Project details retrieved.',
    data: {
      project,
      configurations,
      recentDeployments,
      recentAssessments,
    },
  });
});

export const updateProject = asyncHandler(async (req, res) => {
  const project = await ensureProjectAccess(req.params.id, req.user, { requireOwner: true });

  const {
    name,
    description,
    repositoryUrl,
    technology,
    environment,
    status,
    configuredEnvironments,
  } = req.body;

  if (name !== undefined) project.name = name;
  if (description !== undefined) project.description = description;
  if (repositoryUrl !== undefined) project.repositoryUrl = repositoryUrl;
  if (technology !== undefined) project.technology = technology;
  if (environment !== undefined) project.environment = environment;
  if (status !== undefined) project.status = status;

  if (Array.isArray(configuredEnvironments)) {
    const validEnvs = ['Development', 'Testing', 'Staging', 'Production'];
    for (const item of configuredEnvironments) {
      if (!validEnvs.includes(item.environment)) {
        throw new ApiError(400, `Invalid environment name: ${item.environment}`);
      }
    }
    project.configuredEnvironments = configuredEnvironments.map((item) => {
      const existing = project.configuredEnvironments.find(
        (e) => e.environment === item.environment
      );
      return {
        environment: item.environment,
        enabled: item.enabled !== undefined ? Boolean(item.enabled) : existing?.enabled ?? true,
        currentVersion: existing?.currentVersion || null,
        lastDeployedAt: existing?.lastDeployedAt || null,
        autoRollbackEnabled:
          item.autoRollbackEnabled !== undefined
            ? Boolean(item.autoRollbackEnabled)
            : existing?.autoRollbackEnabled ?? false,
      };
    });
  }

  await project.save();
  await project.populate('owner', 'name email role');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Project updated successfully.',
    data: { project },
  });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const project = await ensureProjectAccess(req.params.id, req.user, { requireOwner: true });

  const deploymentIds = await Deployment.find({ project: project._id }).distinct('_id');

  await Promise.all([
    DeploymentStageLog.deleteMany({ deployment: { $in: deploymentIds } }),
    Deployment.deleteMany({ project: project._id }),
    DeploymentConfiguration.deleteMany({ project: project._id }),
    RiskAssessment.deleteMany({ project: project._id }),
    Rollback.deleteMany({ project: project._id }),
    Incident.deleteMany({ project: project._id }),
    HealthMetric.deleteMany({ project: project._id }),
    Project.deleteOne({ _id: project._id }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Project and its associated simulation records deleted.',
    data: null,
  });
});
