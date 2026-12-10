import { Deployment, Incident, Project } from '../models/index.js';
import { createNotification } from '../services/notificationService.js';
import { buildProjectScopeFilter, ensureProjectAccess } from '../utils/accessControl.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listIncidents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 10 });
  const accessibleProjects = await Project.find(buildProjectScopeFilter(req.user)).distinct('_id');

  const filter = { project: { $in: accessibleProjects } };
  if (req.query.projectId) {
    if (!accessibleProjects.some((id) => id.toString() === req.query.projectId)) {
      throw new ApiError(403, 'Access denied to this project.');
    }
    filter.project = req.query.projectId;
  }
  if (req.query.status) filter.status = req.query.status;
  if (req.query.severity) filter.severity = req.query.severity;

  const [incidents, total] = await Promise.all([
    Incident.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('project', 'name')
      .populate('deployment', 'deploymentCode version environment status')
      .populate('reportedBy', 'name email')
      .populate('resolvedBy', 'name email'),
    Incident.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incidents retrieved successfully.',
    data: { incidents },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const createIncident = asyncHandler(async (req, res) => {
  const { projectId, deploymentId, title, description, severity } = req.body;
  const project = await ensureProjectAccess(projectId, req.user);

  let deployment = null;
  if (deploymentId) {
    deployment = await Deployment.findOne({ _id: deploymentId, project: project._id });
    if (!deployment) {
      throw new ApiError(404, 'Linked deployment not found for this project.');
    }
  }

  const incident = await Incident.create({
    title,
    description,
    project: project._id,
    deployment: deployment?._id || null,
    severity: severity || 'Medium',
    status: 'Open',
    reportedBy: req.user._id,
  });

  await createNotification({
    recipientId: req.user._id,
    type: 'incident_created',
    title: `New Incident (${incident.severity}): ${incident.title}`,
    message: `Incident opened for project ${project.name}.`,
    relatedEntity: { kind: 'Incident', id: incident._id },
  });

  await incident.populate('project', 'name');
  await incident.populate('deployment', 'deploymentCode version environment');
  await incident.populate('reportedBy', 'name email');

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Incident created successfully.',
    data: { incident },
  });
});

export const updateIncident = asyncHandler(async (req, res) => {
  const incident = await Incident.findById(req.params.id);
  if (!incident) {
    throw new ApiError(404, 'Incident not found.');
  }

  await ensureProjectAccess(incident.project, req.user);

  const previousStatus = incident.status;
  const { status, severity, resolutionNotes } = req.body;

  if (severity) incident.severity = severity;
  if (resolutionNotes !== undefined) incident.resolutionNotes = resolutionNotes;
  if (status) {
    incident.status = status;
    if (['Resolved', 'Closed'].includes(status) && !incident.resolvedAt) {
      incident.resolvedBy = req.user._id;
      incident.resolvedAt = new Date();
    } else if (['Open', 'Investigating'].includes(status)) {
      incident.resolvedBy = null;
      incident.resolvedAt = null;
    }
  }

  await incident.save();

  if (
    status &&
    ['Resolved', 'Closed'].includes(status) &&
    !['Resolved', 'Closed'].includes(previousStatus)
  ) {
    await createNotification({
      recipientId: incident.reportedBy,
      type: 'incident_resolved',
      title: `Incident ${status}: ${incident.title}`,
      message: incident.resolutionNotes || `Incident marked as ${status}.`,
      relatedEntity: { kind: 'Incident', id: incident._id },
    });
  }

  await incident.populate('project', 'name');
  await incident.populate('deployment', 'deploymentCode version environment');
  await incident.populate('reportedBy', 'name email');
  await incident.populate('resolvedBy', 'name email');

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Incident updated successfully.',
    data: { incident },
  });
});
