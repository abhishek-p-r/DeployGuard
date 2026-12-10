import { DeploymentConfiguration, Project, RiskAssessment } from '../models/index.js';
import { createNotification } from '../services/notificationService.js';
import { evaluateDeploymentRisk } from '../services/riskScoringService.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const analyzeRisk = asyncHandler(async (req, res) => {
  const { projectId, configurationId, ...inlineFields } = req.body;
  const project = await ensureProjectAccess(projectId, req.user);

  let configDoc = null;
  let inputToEvaluate;

  if (configurationId) {
    configDoc = await DeploymentConfiguration.findOne({
      _id: configurationId,
      project: project._id,
    });
    if (!configDoc) {
      throw new ApiError(404, 'Configuration not found for the selected project.');
    }
    inputToEvaluate = {
      name: inlineFields.name ?? configDoc.name,
      version: inlineFields.version ?? configDoc.version,
      environment: inlineFields.environment ?? configDoc.environment,
      buildCommand: inlineFields.buildCommand ?? configDoc.buildCommand,
      testCommand: inlineFields.testCommand ?? configDoc.testCommand,
      requiredEnvVars: inlineFields.requiredEnvVars ?? configDoc.requiredEnvVars,
      healthCheckEndpoint: inlineFields.healthCheckEndpoint ?? configDoc.healthCheckEndpoint,
      notes: inlineFields.notes ?? configDoc.notes,
      isVerified: inlineFields.isVerified ?? configDoc.isVerified,
    };
  } else {
    inputToEvaluate = {
      name: inlineFields.name || `${project.name} Manual Assessment`,
      version: inlineFields.version || '',
      environment: inlineFields.environment || project.environment || 'Development',
      buildCommand: inlineFields.buildCommand || '',
      testCommand: inlineFields.testCommand || '',
      requiredEnvVars: Array.isArray(inlineFields.requiredEnvVars)
        ? inlineFields.requiredEnvVars
        : [],
      healthCheckEndpoint: inlineFields.healthCheckEndpoint || '',
      notes: inlineFields.notes || '',
      isVerified: Boolean(inlineFields.isVerified),
    };
  }

  const threshold = req.user?.preferences?.riskThreshold ?? 74;
  const result = evaluateDeploymentRisk(inputToEvaluate, threshold);

  const assessment = await RiskAssessment.create({
    project: project._id,
    configuration: configDoc?._id || null,
    configurationSnapshot: result.configurationSnapshot,
    score: result.score,
    category: result.category,
    policyAllowed: result.policyAllowed,
    policyReason: result.policyReason,
    issues: result.issues,
    passedChecks: result.passedChecks,
    assessedBy: req.user._id,
  });

  if (result.category === 'Critical Risk' || result.score >= 75) {
    await createNotification({
      recipientId: req.user._id,
      type: 'critical_risk',
      title: `Critical Deployment Risk Detected (${result.score}/100)`,
      message: `${project.name} (${result.configurationSnapshot.environment}) scored ${result.score}/100 with ${result.issues.length} issue(s).`,
      relatedEntity: { kind: 'RiskAssessment', id: assessment._id },
    });
  }

  await assessment.populate('project', 'name technology');
  await assessment.populate('assessedBy', 'name email');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Risk analysis completed and persisted.',
    data: { assessment },
  });
});

export const getRiskHistory = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = { project: { $in: accessibleProjects } };
  if (req.query.projectId) {
    if (!accessibleProjects.some((id) => id.toString() === req.query.projectId)) {
      throw new ApiError(403, 'Access denied to the requested project assessments.');
    }
    filter.project = req.query.projectId;
  }
  if (req.query.category) {
    filter.category = req.query.category;
  }

  const [assessments, total] = await Promise.all([
    RiskAssessment.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('project', 'name')
      .populate('configuration', 'name version')
      .populate('assessedBy', 'name email'),
    RiskAssessment.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Risk assessment history retrieved.',
    data: { assessments },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const getRiskAssessmentById = asyncHandler(async (req, res) => {
  const assessment = await RiskAssessment.findById(req.params.id)
    .populate('project', 'name technology environment')
    .populate('configuration', 'name version environment')
    .populate('assessedBy', 'name email');

  if (!assessment) {
    throw new ApiError(404, 'Risk assessment not found.');
  }

  await ensureProjectAccess(assessment.project._id, req.user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Risk assessment retrieved.',
    data: { assessment },
  });
});
