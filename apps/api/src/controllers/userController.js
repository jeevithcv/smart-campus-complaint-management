import { User } from '../models/User.js';
import { Department } from '../models/Department.js';
import { httpError } from '../middleware/errors.js';

export async function createFaculty(req, res, next) {
  try {
    const { name, email, password, department: departmentId } = req.body;
    const cleanName = typeof name === 'string' ? name.trim() : '';
    const cleanEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (cleanName.length < 2 || cleanName.length > 80) throw httpError(400, 'Name must be between 2 and 80 characters.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw httpError(400, 'Enter a valid email address.');
    if (typeof password !== 'string' || password.length < 8) throw httpError(400, 'Password must be at least 8 characters.');
    const department = await Department.findOne({ _id: departmentId, active: true });
    if (!department) throw httpError(400, 'Choose an active department for this faculty member.');
    const user = await User.create({ name: cleanName, email: cleanEmail, password, role: 'faculty', department: department._id });
    res.status(201).json({ user: await user.populate('department', 'name code') });
  } catch (error) { next(error); }
}

export async function listUsers(req, res, next) {
  try {
    const query = {};
    if (req.query.role) {
      if (!['student', 'faculty', 'admin'].includes(req.query.role)) throw httpError(400, 'Choose a valid role filter.');
      query.role = req.query.role;
    }
    const users = await User.find(query).select('-password').populate('department', 'name code').sort({ createdAt: -1 }).limit(300);
    res.json({ users });
  } catch (error) { next(error); }
}

export async function updateUser(req, res, next) {
  try {
    if (typeof req.body.active !== 'boolean') throw httpError(400, 'Provide a valid account active state.');
    if (req.params.id === req.user._id.toString() && !req.body.active) throw httpError(400, 'You cannot disable your own account.');
    const user = await User.findByIdAndUpdate(req.params.id, { active: req.body.active }, { new: true, runValidators: true }).select('-password').populate('department', 'name code');
    if (!user) throw httpError(404, 'That user could not be found.');
    res.json({ user });
  } catch (error) { next(error); }
}
