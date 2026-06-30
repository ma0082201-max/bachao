import Notification from '../models/Notification.js';
import { asyncHandler } from '../utils/asyncHandler.js';

// @route  GET /api/notifications  (protected)
// Feature 20: the notification feed for the logged-in user.
export const getMyNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50);
  const unread = await Notification.countDocuments({ user: req.user._id, isRead: false });
  res.json({ notifications, unread });
});

// @route  PUT /api/notifications/:id/read  (protected)
export const markRead = asyncHandler(async (req, res) => {
  const n = await Notification.findOneAndUpdate(
    { _id: req.params.id, user: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!n) {
    res.status(404);
    throw new Error('Notification not found');
  }
  res.json(n);
});

// @route  PUT /api/notifications/read-all  (protected)
export const markAllRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ user: req.user._id, isRead: false }, { isRead: true });
  res.json({ message: 'All notifications marked read' });
});
