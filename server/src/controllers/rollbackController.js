import { Deployment, Project, Rollback } from '../models/index.js';
import { executeSimulatedRollback } from '../services/rollbackService.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listRollbacks = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = { project: { $in: accessibleProjects } };
  if (req.query.projectId) {
    if (!accessibleProjects.some((id) => id.toString() === req.query.projectId)) {
      throw new ApiError(403, 'Access denied to this project.');
    }
    filter.project = req.query.projectId;
  }
  if (req.query.environment) {
    filter.environment = req.query.environment;
  }

  const [rollbacks, total] = await Promise.all([
    Rollback.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('project', 'name')
      .populate('targetDeployment', 'deploymentCode version environment status')
      .populate('fromDeployment', 'deploymentCode version status')
      .populate('initiatedBy', 'name email'),
    Rollback.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Simulated rollback history retrieved.',
    data: { rollbacks },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const getRollbackCandidates = asyncHandler(async (req, res) => {
  const { projectId, environment } = req.query;
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = {
    project: { $in: accessibleProjects },
    status: 'Successful',
  };

  if (projectId) {
    await ensureProjectAccess(projectId, req.user);
    filter.project = projectId;
  }
  if (environment) {
    filter.environment = environment;
  }

  const candidates = await Deployment.find(filter)
    .sort({ completedAt: -1, createdAt: -1 })
    .limit(20)
    .populate('project', 'name configuredEnvironments')
    .populate('triggeredBy', 'name email');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Eligible rollback versions retrieved.',
    data: { candidates },
  });
});

export const createRollback = asyncHandler(async (req, res) => {
  const { projectId, environment, targetDeploymentId, reason } = req.body;
  const project = await ensureProjectAccess(projectId, req.user);

  const rollback = await executeSimulatedRollback({
    project,
    environment,
    targetDeploymentId,
    reason,
    user: req.user,
  });

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Simulated rollback executed successfully.',
    data: { rollback },
  });
});
