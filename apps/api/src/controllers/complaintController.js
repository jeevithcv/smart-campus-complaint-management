import mongoose from 'mongoose';
import { Complaint, COMPLAINT_PRIORITIES, COMPLAINT_STATUSES } from '../models/Complaint.js';
import { ComplaintHistory } from '../models/ComplaintHistory.js';
import { Department } from '../models/Department.js';
import { Category } from '../models/Category.js';
import { Feedback } from '../models/Feedback.js';
import { User } from '../models/User.js';
import { httpError } from '../middleware/errors.js';
import { notifyUser } from '../services/notifications.js';
import { uploadEvidence } from '../services/uploads.js';

const activeStatuses = ['Submitted', 'Under Review', 'Assigned', 'In Progress'];
function scopeFor(user) {
  if (user.role === 'student') return { reporter: user._id };
  if (user.role === 'faculty') return { assignedTo: user._id };
  return {};
}

async function assertCanView(complaint, user) {
  if (!complaint) throw httpError(404, 'That complaint could not be found.');
  if (user.role === 'student' && !complaint.reporter.equals(user._id)) throw httpError(404, 'That complaint could not be found.');
  if (user.role === 'faculty' && !complaint.assignedTo?.equals(user._id)) throw httpError(404, 'That complaint could not be found.');
  return complaint;
}

async function addHistory(complaint, actor, note) {
  return ComplaintHistory.create({ complaint: complaint._id, actor: actor?._id || actor || null, status: complaint.status, note: note || '' });
}

function populateComplaint(query) {
  return query.populate('reporter', 'name email role')
    .populate('department', 'name code')
    .populate('assignedTo', 'name email role department')
    .populate({ path: 'assignedTo', populate: { path: 'department', select: 'name code' } })
    .populate({ path: 'feedback', select: 'rating comment createdAt' });
}

export async function listComplaints(req, res, next) {
  try {
    const query = { ...scopeFor(req.user) };
    if (req.query.status && COMPLAINT_STATUSES.includes(req.query.status)) query.status = req.query.status;
    if (typeof req.query.category === 'string' && req.query.category) query.category = req.query.category;
    if (req.query.search) {
      const escaped = req.query.search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').slice(0, 100);
      query.$or = [{ title: { $regex: escaped, $options: 'i' } }, { complaintId: { $regex: escaped, $options: 'i' } }];
    }
    const complaints = await populateComplaint(Complaint.find(query).sort({ updatedAt: -1 }).limit(100));
    res.json({ complaints });
  } catch (error) { next(error); }
}

export async function createComplaint(req, res, next) {
  try {
    const { title, description, category, priority = 'Medium', location } = req.body;
    if (!title?.trim() || title.trim().length < 4) throw httpError(400, 'Please enter a title with at least 4 characters.');
    if (!description?.trim() || description.trim().length < 10) throw httpError(400, 'Please describe the issue in at least 10 characters.');
    if (typeof category !== 'string' || !category.trim()) throw httpError(400, 'Choose a valid complaint category.');
    const categoryRecord = await Category.findOne({ name: category.trim(), active: true }).populate('department', 'name code active');
    if (!categoryRecord) throw httpError(400, 'Choose an active complaint category.');
    if (!COMPLAINT_PRIORITIES.includes(priority)) throw httpError(400, 'Choose a valid priority.');
    if (!location?.trim()) throw httpError(400, 'Please add a campus location.');
    if (req.file && !['image/jpeg', 'image/png', 'image/webp'].includes(req.file.mimetype)) throw httpError(400, 'Evidence must be a JPG, PNG, or WebP image.');

    const imageUrl = await uploadEvidence(req.file);
    const department = categoryRecord.department?.active ? categoryRecord.department : null;
    let assignedTo = null;
    if (department) {
      const staff = await User.find({ role: 'faculty', department: department._id, active: true }).select('_id');
      if (staff.length) {
        const loads = await Complaint.aggregate([
          { $match: { assignedTo: { $in: staff.map((person) => person._id) }, status: { $in: activeStatuses } } },
          { $group: { _id: '$assignedTo', count: { $sum: 1 } } },
        ]);
        const loadByStaff = new Map(loads.map((load) => [load._id.toString(), load.count]));
        assignedTo = staff.sort((a, b) => (loadByStaff.get(a._id.toString()) || 0) - (loadByStaff.get(b._id.toString()) || 0))[0]._id;
      }
    }
    const complaint = await Complaint.create({
      title: title.trim(), description: description.trim(), category: categoryRecord.name, priority, location: location.trim(),
      reporter: req.user._id, department: department?._id || null, assignedTo, imageUrl,
      status: assignedTo ? 'Assigned' : 'Submitted',
    });
    await addHistory(complaint, req.user, assignedTo ? `Request routed to ${department.name} and assigned to a team member.` : 'Request received by the campus team.');
    if (assignedTo) await notifyUser(assignedTo, complaint, 'A campus request was assigned to you', `${complaint.complaintId}: ${complaint.title}`);
    const fullComplaint = await populateComplaint(Complaint.findById(complaint._id));
    res.status(201).json({ complaint: fullComplaint });
  } catch (error) { next(error); }
}

export async function getComplaint(req, res, next) {
  try {
    const complaint = await populateComplaint(Complaint.findById(req.params.id));
    await assertCanView(complaint, req.user);
    const history = await ComplaintHistory.find({ complaint: complaint._id }).populate('actor', 'name role').sort({ createdAt: 1 });
    res.json({ complaint, history });
  } catch (error) { next(error); }
}

export async function assignComplaint(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw httpError(404, 'That complaint could not be found.');
    const id = req.body.assignedTo || null;
    const assignee = id ? await User.findOne({ _id: id, role: 'faculty', active: true }) : null;
    if (id && !assignee) throw httpError(400, 'Choose an active faculty member.');
    if (assignee && complaint.department && assignee.department && !assignee.department.equals(complaint.department)) {
      throw httpError(400, 'Choose a faculty member from the assigned department.');
    }
    complaint.assignedTo = assignee?._id || null;
    if (assignee && ['Submitted', 'Under Review'].includes(complaint.status)) complaint.status = 'Assigned';
    await complaint.save();
    const message = assignee ? `Assigned to ${assignee.name}.` : 'Faculty assignment was removed.';
    await addHistory(complaint, req.user, message);
    if (assignee) await notifyUser(assignee, complaint, 'A campus request was assigned to you', `${complaint.complaintId}: ${complaint.title}`);
    const fullComplaint = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ complaint: fullComplaint });
  } catch (error) { next(error); }
}

export async function updateComplaint(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw httpError(404, 'That complaint could not be found.');
    if (req.user.role === 'faculty' && !complaint.assignedTo?.equals(req.user._id)) throw httpError(404, 'That complaint could not be found.');
    const { status, note, rejectionReason, priority } = req.body;
    if (status && !COMPLAINT_STATUSES.includes(status)) throw httpError(400, 'Choose a valid complaint status.');
    if (priority && req.user.role !== 'admin') throw httpError(403, 'Only administrators can change priority.');
    if (priority && !COMPLAINT_PRIORITIES.includes(priority)) throw httpError(400, 'Choose a valid priority.');
    if (req.user.role === 'faculty' && status && !['In Progress', 'Resolved'].includes(status)) {
      throw httpError(403, 'Faculty can move an assigned request to In Progress or Resolved.');
    }
    if (req.user.role === 'faculty' && status === 'In Progress' && !['Submitted', 'Under Review', 'Assigned'].includes(complaint.status)) {
      throw httpError(400, 'Only requests awaiting work can be moved to In Progress.');
    }
    if (req.user.role === 'faculty' && status === 'Resolved' && complaint.status !== 'In Progress') {
      throw httpError(400, 'A request must be In Progress before it can be resolved.');
    }
    if (req.user.role === 'faculty' && complaint.status === 'Rejected') throw httpError(400, 'Rejected requests cannot be updated by faculty.');
    if (status === 'Rejected' && req.user.role !== 'admin') throw httpError(403, 'Only administrators can reject a request.');
    if (status === 'Rejected' && !(rejectionReason || note || '').trim()) throw httpError(400, 'A reason is required when rejecting a request.');
    const previousStatus = complaint.status;
    if (status) complaint.status = status;
    if (priority) complaint.priority = priority;
    if (status === 'Resolved') complaint.resolvedAt = new Date();
    if (status && status !== 'Resolved') complaint.resolvedAt = null;
    if (status === 'Rejected') complaint.rejectionReason = (rejectionReason || note).trim().slice(0, 300);
    await complaint.save();
    const historyNote = (note || (status && status !== previousStatus ? `Status updated to ${status}.` : priority ? `Priority changed to ${priority}.` : '')).trim();
    await addHistory(complaint, req.user, historyNote);
    if (status && status !== previousStatus) {
      const title = status === 'Resolved' ? 'Your request has been resolved' : status === 'Rejected' ? 'An update on your request' : 'Your request has a new update';
      const message = status === 'Rejected' ? `Reason: ${complaint.rejectionReason}` : `${complaint.complaintId}: ${complaint.title} is now ${status}.`;
      await notifyUser(complaint.reporter, complaint, title, message);
    }
    const fullComplaint = await populateComplaint(Complaint.findById(complaint._id));
    res.json({ complaint: fullComplaint });
  } catch (error) { next(error); }
}

export async function reopenComplaint(req, res, next) {
  try {
    const complaint = await Complaint.findOne({ _id: req.params.id, reporter: req.user._id });
    if (!complaint) throw httpError(404, 'That complaint could not be found.');
    if (complaint.status !== 'Resolved') throw httpError(400, 'Only resolved requests can be reopened.');
    complaint.status = 'In Progress';
    complaint.resolvedAt = null;
    await complaint.save();
    await addHistory(complaint, req.user, 'The student reopened this request because the issue is not fully resolved.');
    if (complaint.assignedTo) {
      await notifyUser(complaint.assignedTo, complaint, 'A campus request was reopened', `${complaint.complaintId}: the student needs more help.`);
    }
    res.json({ complaint: await populateComplaint(Complaint.findById(complaint._id)) });
  } catch (error) { next(error); }
}

export async function addFeedback(req, res, next) {
  try {
    const complaint = await Complaint.findOne({ _id: req.params.id, reporter: req.user._id });
    if (!complaint) throw httpError(404, 'That complaint could not be found.');
    if (complaint.status !== 'Resolved') throw httpError(400, 'Feedback is available after a request is resolved.');
    if (complaint.feedback) throw httpError(409, 'Feedback has already been submitted for this request.');
    const rating = Number(req.body.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw httpError(400, 'Choose a rating from 1 to 5.');
    const feedback = await Feedback.create({ complaint: complaint._id, student: req.user._id, rating, comment: (req.body.comment || '').trim() });
    complaint.feedback = feedback._id;
    await complaint.save();
    res.status(201).json({ complaint: await populateComplaint(Complaint.findById(complaint._id)) });
  } catch (error) {
    if (error instanceof mongoose.Error) return next(error);
    next(error);
  }
}

export async function addComplaintComment(req, res, next) {
  try {
    const complaint = await Complaint.findById(req.params.id);
    if (!complaint) throw httpError(404, 'That complaint could not be found.');
    if (req.user.role === 'student' && !complaint.reporter.equals(req.user._id)) throw httpError(404, 'That complaint could not be found.');
    if (req.user.role === 'faculty' && !complaint.assignedTo?.equals(req.user._id)) throw httpError(404, 'That complaint could not be found.');
    const comment = typeof req.body.comment === 'string' ? req.body.comment.trim() : '';
    if (!comment || comment.length > 1000) throw httpError(400, 'Comment must be between 1 and 1000 characters.');
    await addHistory(complaint, req.user, comment);

    if (req.user.role === 'student') {
      if (complaint.assignedTo) {
        await notifyUser(complaint.assignedTo, complaint, 'A student added a request update', `${complaint.complaintId}: ${comment}`);
      } else {
        const admins = await User.find({ role: 'admin', active: true }).select('_id');
        await Promise.all(admins.map((admin) => notifyUser(admin, complaint, 'A student added a request update', `${complaint.complaintId}: ${comment}`)));
      }
    } else {
      await notifyUser(complaint.reporter, complaint, 'A campus team member added an update', `${complaint.complaintId}: ${comment}`);
    }

    res.status(201).json({ complaint: await populateComplaint(Complaint.findById(complaint._id)) });
  } catch (error) { next(error); }
}
