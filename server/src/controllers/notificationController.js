import { Notification } from '../models/index.js';
import { ApiError, asyncHandler, sendSuccess } from '../utils/apiResponse.js';
import { buildPaginationMeta, parsePagination } from '../utils/pagination.js';

export const listNotifications = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query, { defaultLimit: 15 });

  const filter = { recipient: req.user._id };
  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notifications retrieved.',
    data: { notifications, unreadCount },
    meta: buildPaginationMeta({ total, page, limit }),
  });
});

export const markNotificationAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOne({
    _id: req.params.id,
    recipient: req.user._id,
  });

  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  notification.isRead = true;
  notification.readAt = new Date();
  await notification.save();

  return sendSuccess(res, {
    statusCode: 200,
    message: 'Notification marked as read.',
    data: { notification },
  });
});

export const markAllNotificationsAsRead = asyncHandler(async (req, res) => {
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true, readAt: new Date() } }
  );

  return sendSuccess(res, {
    statusCode: 200,
    message: 'All notifications marked as read.',
    data: { updatedCount: result.modifiedCount },
  });
});
