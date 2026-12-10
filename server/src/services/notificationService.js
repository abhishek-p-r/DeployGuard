import { Notification, User } from '../models/index.js';

export async function createNotification({
  recipientId,
  type,
  title,
  message,
  relatedEntity = null,
}) {
  if (!recipientId) return null;

  try {
    const recipient = await User.findById(recipientId).select('preferences');
    if (recipient?.preferences?.notificationsEnabled === false && type !== 'critical_risk') {
      return null;
    }

    return await Notification.create({
      recipient: recipientId,
      type,
      title,
      message,
      relatedEntity: relatedEntity || { kind: null, id: null },
    });
  } catch (err) {
    // Notifications should never crash primary business workflows
    console.error('Failed to create notification:', err.message);
    return null;
  }
}
