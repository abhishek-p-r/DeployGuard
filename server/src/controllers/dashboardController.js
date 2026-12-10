import mongoose from 'mongoose';
import {
  Deployment,
  Project,
  RiskAssessment,
  Rollback,
} from '../models/index.js';
import { asyncHandler, sendSuccess } from '../utils/apiResponse.js';

async function getAccessibleProjectIds(user, specificProjectId) {
  const projectFilter =
    user.role === 'Admin'
      ? {}
      : { $or: [{ owner: user._id }, { sharedWith: user._id }] };

  if (specificProjectId && mongoose.Types.ObjectId.isValid(specificProjectId)) {
    projectFilter._id = new mongoose.Types.ObjectId(specificProjectId);
  }

  const projects = await Project.find(projectFilter).select('_id name environment status');
  return projects;
}

function buildDateMatch(startDate, endDate) {
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) {
    const start = new Date(startDate);
    if (!Number.isNaN(start.getTime())) {
      range.$gte = start;
    }
  }
  if (endDate) {
    const end = new Date(endDate);
    if (!Number.isNaN(end.getTime())) {
      end.setHours(23, 59, 59, 999);
      range.$lte = end;
    }
  }
  return Object.keys(range).length > 0 ? range : null;
}

function riskLevelToMatch(riskLevel) {
  switch (riskLevel) {
    case 'Low Risk':
      return { $gte: 0, $lte: 24 };
    case 'Moderate Risk':
      return { $gte: 25, $lte: 49 };
    case 'High Risk':
      return { $gte: 50, $lte: 74 };
    case 'Critical Risk':
      return { $gte: 75, $lte: 100 };
    default:
      return null;
  }
}

export const getDashboardStats = asyncHandler(async (req, res) => {
  const { startDate, endDate, projectId, status, riskLevel } = req.query;

  const allUserProjects = await getAccessibleProjectIds(req.user, null);
  const filteredProjects = projectId
    ? allUserProjects.filter((p) => p._id.toString() === projectId)
    : allUserProjects;

  const projectIds = filteredProjects.map((p) => p._id);
  const dateRange = buildDateMatch(startDate, endDate);

  const deploymentMatch = { project: { $in: projectIds } };
  if (dateRange) deploymentMatch.createdAt = dateRange;
  if (status) deploymentMatch.status = status;
  const scoreRange = riskLevelToMatch(riskLevel);
  if (scoreRange) deploymentMatch.riskScore = scoreRange;

  const riskMatch = { project: { $in: projectIds } };
  if (dateRange) riskMatch.createdAt = dateRange;
  if (riskLevel) riskMatch.category = riskLevel;

  const rollbackMatch = { project: { $in: projectIds } };
  if (dateRange) rollbackMatch.createdAt = dateRange;

  const [
    totalDeployments,
    successfulDeployments,
    failedDeployments,
    highRiskDeployments,
    rollbacksPerformed,
    statusBreakdown,
    activityOverTime,
    riskDistribution,
    projectStats,
  ] = await Promise.all([
    Deployment.countDocuments(deploymentMatch),
    Deployment.countDocuments({ ...deploymentMatch, status: 'Successful' }),
    Deployment.countDocuments({ ...deploymentMatch, status: 'Failed' }),
    Deployment.countDocuments({ ...deploymentMatch, riskScore: { $gte: 50 } }),
    Rollback.countDocuments(rollbackMatch),
    Deployment.aggregate([
      { $match: deploymentMatch },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Deployment.aggregate([
      { $match: deploymentMatch },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
          total: { $sum: 1 },
          successful: {
            $sum: { $cond: [{ $eq: ['$status', 'Successful'] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'Failed'] }, 1, 0] },
          },
        },
      },
      { $sort: { _id: 1 } },
      { $limit: 30 },
    ]),
    RiskAssessment.aggregate([
      { $match: riskMatch },
      { $group: { _id: '$category', count: { $sum: 1 } } },
    ]),
    Deployment.aggregate([
      { $match: deploymentMatch },
      {
        $group: {
          _id: '$project',
          total: { $sum: 1 },
          successful: {
            $sum: { $cond: [{ $eq: ['$status', 'Successful'] }, 1, 0] },
          },
          failed: {
            $sum: { $cond: [{ $eq: ['$status', 'Failed'] }, 1, 0] },
          },
        },
      },
      { $sort: { total: -1 } },
      { $limit: 8 },
    ]),
  ]);

  const projectNameMap = new Map(
    allUserProjects.map((p) => [p._id.toString(), p.name])
  );

  const formattedProjectStats = projectStats.map((item) => ({
    projectId: item._id,
    projectName: projectNameMap.get(item._id.toString()) || 'Unknown Project',
    total: item.total,
    successful: item.successful,
    failed: item.failed,
  }));

  const riskCategoryOrder = ['Low Risk', 'Moderate Risk', 'High Risk', 'Critical Risk'];
  const riskMap = new Map(riskDistribution.map((r) => [r._id, r.count]));
  const formattedRiskDistribution = riskCategoryOrder.map((category) => ({
    category,
    count: riskMap.get(category) || 0,
  }));

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard statistics retrieved.',
    data: {
      summary: {
        totalProjects: filteredProjects.length,
        totalDeployments,
        successfulDeployments,
        failedDeployments,
        highRiskDeployments,
        rollbacksPerformed,
      },
      charts: {
        successVsFailure: statusBreakdown.map((item) => ({
          status: item._id,
          count: item.count,
        })),
        activityOverTime: activityOverTime.map((item) => ({
          date: item._id,
          total: item.total,
          successful: item.successful,
          failed: item.failed,
        })),
        riskDistribution: formattedRiskDistribution,
        projectStats: formattedProjectStats,
      },
      filterOptions: {
        projects: allUserProjects.map((p) => ({ _id: p._id, name: p.name })),
      },
    },
  });
});

export const getDashboardActivity = asyncHandler(async (req, res) => {
  const { startDate, endDate, projectId, status, riskLevel } = req.query;

  const projects = await getAccessibleProjectIds(req.user, projectId);
  const projectIds = projects.map((p) => p._id);
  const dateRange = buildDateMatch(startDate, endDate);

  const deploymentFilter = { project: { $in: projectIds } };
  if (dateRange) deploymentFilter.createdAt = dateRange;
  if (status) deploymentFilter.status = status;
  const scoreRange = riskLevelToMatch(riskLevel);
  if (scoreRange) deploymentFilter.riskScore = scoreRange;

  const riskFilter = { project: { $in: projectIds } };
  if (dateRange) riskFilter.createdAt = dateRange;
  if (riskLevel) riskFilter.category = riskLevel;

  const rollbackFilter = { project: { $in: projectIds } };
  if (dateRange) rollbackFilter.createdAt = dateRange;

  const [latestDeployments, latestFailedDeployments, recentRiskAssessments, latestRollbacks] =
    await Promise.all([
      Deployment.find(deploymentFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('triggeredBy', 'name email'),
      Deployment.find({ ...deploymentFilter, status: 'Failed' })
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('triggeredBy', 'name email'),
      RiskAssessment.find(riskFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('assessedBy', 'name email'),
      Rollback.find(rollbackFilter)
        .sort({ createdAt: -1 })
        .limit(5)
        .populate('project', 'name')
        .populate('initiatedBy', 'name email'),
    ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Dashboard activity retrieved.',
    data: {
      latestDeployments,
      latestFailedDeployments,
      recentRiskAssessments,
      latestRollbacks,
    },
  });
});
