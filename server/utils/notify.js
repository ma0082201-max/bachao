import Notification from '../models/Notification.js';

// Small helper used by controllers to drop a notification for a user.
// Failure to notify should never break the main action, so it's defensive.
export const notify = async (userId, message, type = 'info', link = '') => {
  if (!userId) return null;
  try {
    return await Notification.create({ user: userId, message, type, link });
  } catch (err) {
    console.error('notify() failed:', err.message);
    return null;
  }
};
