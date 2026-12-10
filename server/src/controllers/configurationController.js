import { DeploymentConfiguration, Project } from '../models/index.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listConfigurations = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 12 });
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = { project: { $in: accessibleProjects } };
  if (req.query.projectId) {
    const hasAccess = accessibleProjects.some((id) => id.toString() === req.query.projectId);
    if (!hasAccess) {
      throw new ApiError(403, 'You do not have access to configurations for this project.');
    }
    filter.project = req.query.projectId;
  }
  if (req.query.environment) {
    filter.environment = req.query.environment;
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { version: regex }];
  }

  const [configurations, total] = await Promise.all([
    DeploymentConfiguration.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('project', 'name technology')
      .populate('createdBy', 'name email'),
    DeploymentConfiguration.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment configurations retrieved.',
    data: { configurations },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const createConfiguration = asyncHandler(async (req, res) => {
  const {
    name,
    project: projectId,
    version,
    environment,
    buildCommand,
    testCommand,
    requiredEnvVars,
    healthCheckEndpoint,
    notes,
    isVerified,
  } = req.body;

  await ensureProjectAccess(projectId, req.user);

  const cleanedVars = Array.isArray(requiredEnvVars)
    ? [...new Set(requiredEnvVars.map((v) => String(v).trim()).filter(Boolean))]
    : [];

  const configuration = await DeploymentConfiguration.create({
    name,
    project: projectId,
    version,
    environment,
    buildCommand: buildCommand || '',
    testCommand: testCommand || '',
    requiredEnvVars: cleanedVars,
    healthCheckEndpoint: healthCheckEndpoint || '',
    notes: notes || '',
    isVerified: Boolean(isVerified),
    createdBy: req.user._id,
  });

  await configuration.populate('project', 'name technology');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Deployment configuration created.',
    data: { configuration },
  });
});

export const updateConfiguration = asyncHandler(async (req, res) => {
  const configuration = await DeploymentConfiguration.findById(req.params.id);
  if (!configuration) {
    throw new ApiError(404, 'Deployment configuration not found.');
  }

  await ensureProjectAccess(configuration.project, req.user);

  const fields = [
    'name',
    'version',
    'environment',
    'buildCommand',
    'testCommand',
    'healthCheckEndpoint',
    'notes',
    'isVerified',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      configuration[field] = req.body[field];
    }
  }

  if (req.body.requiredEnvVars !== undefined) {
    configuration.requiredEnvVars = [
      ...new Set(req.body.requiredEnvVars.map((v) => String(v).trim()).filter(Boolean)),
    ];
  }

  await configuration.save();
  await configuration.populate('project', 'name technology');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment configuration updated.',
    data: { configuration },
  });
});

export const deleteConfiguration = asyncHandler(async (req, res) => {
  const configuration = await DeploymentConfiguration.findById(req.params.id);
  if (!configuration) {
    throw new ApiError(404, 'Deployment configuration not found.');
  }

  await ensureProjectAccess(configuration.project, req.user);
  await DeploymentConfiguration.deleteOne({ _id: configuration._id });

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Deployment configuration deleted.',
    data: null,
  });
});
