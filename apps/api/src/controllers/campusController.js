import { Category } from '../models/Category.js';
import { Department } from '../models/Department.js';
import { httpError } from '../middleware/errors.js';

function validName(value, label) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (name.length < 2 || name.length > 80) throw httpError(400, `${label} must be between 2 and 80 characters.`);
  return name;
}

async function validateDepartment(id, includeInactive = false) {
  if (!id) return null;
  const query = { _id: id };
  if (!includeInactive) query.active = true;
  const department = await Department.findOne(query);
  if (!department) throw httpError(400, includeInactive ? 'Choose an existing department.' : 'Choose an active department.');
  return department;
}

export async function listCategories(req, res, next) {
  try {
    const query = req.user.role === 'admin' && req.query.includeInactive === 'true' ? {} : { active: true };
    const categories = await Category.find(query).populate('department', 'name code').sort({ name: 1 });
    res.json({ categories });
  } catch (error) { next(error); }
}

export async function createCategory(req, res, next) {
  try {
    const name = validName(req.body.name, 'Category name');
    const department = await validateDepartment(req.body.department);
    const category = await Category.create({ name, department: department?._id || null });
    res.status(201).json({ category: await category.populate('department', 'name code') });
  } catch (error) { next(error); }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) throw httpError(404, 'That category could not be found.');
    if (req.body.name !== undefined) category.name = validName(req.body.name, 'Category name');
    if (req.body.department !== undefined) {
      const department = await validateDepartment(req.body.department, true);
      category.department = department?._id || null;
    }
    if (req.body.active !== undefined) {
      if (typeof req.body.active !== 'boolean') throw httpError(400, 'Provide a valid category active state.');
      category.active = req.body.active;
    }
    await category.save();
    res.json({ category: await category.populate('department', 'name code') });
  } catch (error) { next(error); }
}

export async function listDepartments(_req, res, next) {
  try {
    const departments = await Department.find().sort({ name: 1 });
    res.json({ departments });
  } catch (error) { next(error); }
}

export async function createDepartment(req, res, next) {
  try {
    const name = validName(req.body.name, 'Department name');
    const code = typeof req.body.code === 'string' ? req.body.code.trim().toUpperCase() : '';
    if (!/^[A-Z0-9-]{2,12}$/.test(code)) throw httpError(400, 'Department code must be 2–12 letters, numbers, or hyphens.');
    const department = await Department.create({ name, code });
    res.status(201).json({ department });
  } catch (error) { next(error); }
}

export async function updateDepartment(req, res, next) {
  try {
    const department = await Department.findById(req.params.id);
    if (!department) throw httpError(404, 'That department could not be found.');
    if (req.body.name !== undefined) department.name = validName(req.body.name, 'Department name');
    if (req.body.code !== undefined) {
      const code = typeof req.body.code === 'string' ? req.body.code.trim().toUpperCase() : '';
      if (!/^[A-Z0-9-]{2,12}$/.test(code)) throw httpError(400, 'Department code must be 2–12 letters, numbers, or hyphens.');
      department.code = code;
    }
    if (req.body.active !== undefined) {
      if (typeof req.body.active !== 'boolean') throw httpError(400, 'Provide a valid department active state.');
      department.active = req.body.active;
    }
    await department.save();
    res.json({ department });
  } catch (error) { next(error); }
}
