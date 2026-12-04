import { Complaint } from '../models/Complaint.js';
import { ComplaintHistory } from '../models/ComplaintHistory.js';
import { User } from '../models/User.js';
import { notifyUser } from './notifications.js';

const configuredHours = Number(process.env.ESCALATION_AFTER_HOURS || 72);
const overdueAfterHours = Number.isFinite(configuredHours) && configuredHours > 0 ? configuredHours : 72;

export async function escalateOverdueComplaints() {
  const cutoff = new Date(Date.now() - overdueAfterHours * 60 * 60 * 1000);
  const overdue = await Complaint.find({
    status: { $in: ['Submitted', 'Under Review', 'Assigned', 'In Progress'] },
    updatedAt: { $lte: cutoff },
    escalatedAt: null,
  }).populate('reporter', 'name').populate('assignedTo', 'name');
  if (!overdue.length) return 0;
  const admins = await User.find({ role: 'admin', active: true }).select('_id email');
  for (const complaint of overdue) {
    complaint.escalatedAt = new Date();
    await complaint.save();
    await ComplaintHistory.create({
      complaint: complaint._id,
      status: complaint.status,
      note: `Automatically escalated after ${overdueAfterHours} hours without an update.`,
    });
    await Promise.all(admins.map((admin) => notifyUser(
      admin,
      complaint,
      'A campus request needs attention',
      `${complaint.complaintId} has had no update for at least ${overdueAfterHours} hours.`,
    )));
  }
  return overdue.length;
}
