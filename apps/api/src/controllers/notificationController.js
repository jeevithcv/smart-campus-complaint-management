import { Notification } from '../models/Notification.js';
import { httpError } from '../middleware/errors.js';

export async function listNotifications(req, res, next) {
  try {
    const query = { recipient: req.user._id };
    if (req.query.unread === 'true') query.read = false;
    const notifications = await Notification.find(query).populate('complaint', '_id complaintId title').sort({ createdAt: -1 }).limit(100);
    res.json({ notifications });
  } catch (error) { next(error); }
}

export async function markNotificationRead(req, res, next) {
  try {
    const notification = await Notification.findOneAndUpdate({ _id: req.params.id, recipient: req.user._id }, { read: true }, { new: true });
    if (!notification) throw httpError(404, 'That notification could not be found.');
    res.json({ notification });
  } catch (error) { next(error); }
}

export async function markAllRead(req, res, next) {
  try {
    await Notification.updateMany({ recipient: req.user._id, read: false }, { read: true });
    res.json({ message: 'Notifications marked as read.' });
  } catch (error) { next(error); }
}
