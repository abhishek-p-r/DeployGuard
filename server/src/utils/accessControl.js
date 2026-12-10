import { Project } from '../models/index.js';
import { ApiError } from './apiResponse.js';

export function buildProjectScopeFilter(user) {
  if (user.role === 'Admin') {
    return {};
  }
  return {
    $or: [{ owner: user._id }, { sharedWith: user._id }],
  };
}

export async function ensureProjectAccess(projectId, user, { requireOwner = false } = {}) {
  const project = await Project.findById(projectId);
  if (!project) {
    throw new ApiError(404, 'Project not found.');
  }

  if (user.role === 'Admin') {
    return project;
  }

  const userIdStr = user._id.toString();
  const isOwner = project.owner.toString() === userIdStr;
  const isShared = project.sharedWith.some((id) => id.toString() === userIdStr);

  if (requireOwner && !isOwner) {
    throw new ApiError(403, 'Only the project owner or an administrator can perform this action.');
  }

  if (!isOwner && !isShared) {
    throw new ApiError(403, 'You do not have access to this project.');
  }

  return project;
}
