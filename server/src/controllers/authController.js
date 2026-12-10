import jwt from 'jsonwebtoken';
import env from '../config/env.js';
import { User } from '../models/index.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

function signToken(user) {
  return jwt.sign(
    { id: user._id.toString(), role: user.role },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

export const register = asyncHandler(async (req, res) => {
  const { name, email, password, jobTitle } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new ApiError(409, 'An account with this email already exists.');
  }

  // Public registration always assigns Developer role to prevent privilege escalation.
  const user = await User.create({
    name,
    email,
    password,
    role: 'Developer',
    jobTitle: jobTitle || 'Software Developer',
  });

  const token = signToken(user);

  return sendSuccess(res, {
    statusCode: 201,
    message: 'Account created successfully.',
    data: { token, user },
  });
});

export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email }).select('+password');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  if (!user.isActive) {
    throw new ApiError(403, 'Your account has been deactivated. Contact an administrator.');
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, 'Invalid email or password.');
  }

  user.lastLoginAt = new Date();
  await user.save({ validateBeforeSave: false });

  const token = signToken(user);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Signed in successfully.',
    data: { token, user },
  });
});

export const logout = asyncHandler(async (_req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Logged out successfully.',
    data: null,
  });
});

export const getMe = asyncHandler(async (req, res) => {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'User profile retrieved.',
    data: { user: req.user },
  });
});

export const updateProfile = asyncHandler(async (req, res) => {
  const { name, jobTitle, preferences } = req.body;
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (name !== undefined) user.name = name;
  if (jobTitle !== undefined) user.jobTitle = jobTitle;
  if (preferences && typeof preferences === 'object') {
    if (preferences.notificationsEnabled !== undefined) {
      user.preferences.notificationsEnabled = preferences.notificationsEnabled;
    }
    if (preferences.riskThreshold !== undefined) {
      user.preferences.riskThreshold = preferences.riskThreshold;
    }
    if (preferences.compactView !== undefined) {
      user.preferences.compactView = preferences.compactView;
    }
  }

  await user.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Profile updated successfully.',
    data: { user },
  });
});

export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, 'Current password is incorrect.');
  }

  user.password = newPassword;
  await user.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Password updated successfully.',
    data: null,
  });
});

export const listUsers = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.role) {
    filter.role = req.query.role;
  }
  if (req.query.search) {
    const regex = new RegExp(req.query.search.trim(), 'i');
    filter.$or = [{ name: regex }, { email: regex }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Users retrieved successfully.',
    data: { users },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const updateUserByAdmin = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { role, isActive } = req.body;

  const targetUser = await User.findById(id);
  if (!targetUser) {
    throw new ApiError(404, 'User not found.');
  }

  if (targetUser._id.toString() === req.user._id.toString() && isActive === false) {
    throw new ApiError(400, 'Administrators cannot deactivate their own account.');
  }

  if (role && ['Admin', 'Developer'].includes(role)) {
    targetUser.role = role;
  }
  if (typeof isActive === 'boolean') {
    targetUser.isActive = isActive;
  }

  await targetUser.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'User updated successfully.',
    data: { user: targetUser },
  });
});
