import 'dotenv/config';
import mongoose from 'mongoose';
import { connectDatabase } from './config/database.js';
import { Department } from './models/Department.js';
import { Category } from './models/Category.js';
import { User } from './models/User.js';
import { COMPLAINT_CATEGORIES } from './models/Complaint.js';

if (process.env.NODE_ENV === 'production') {
  throw new Error('The demo seed script is disabled in production.');
}

const departments = [
  { name: 'Facilities & Maintenance', code: 'FAC' },
  { name: 'Academic & Laboratory Support', code: 'LAB' },
  { name: 'IT Services', code: 'ITS' },
  { name: 'Residential Services', code: 'RES' },
  { name: 'Library Services', code: 'LIB' },
  { name: 'Transportation Services', code: 'TRN' },
  { name: 'Campus Services', code: 'CAM' },
];
const categoryDepartments = {
  'Electrical Problems': 'Facilities & Maintenance',
  'Water Supply': 'Facilities & Maintenance',
  'Classroom Maintenance': 'Facilities & Maintenance',
  'Laboratory Equipment': 'Academic & Laboratory Support',
  'Internet and Wi-Fi': 'IT Services',
  'Hostel Problems': 'Residential Services',
  'Library Issues': 'Library Services',
  'Sanitation and Cleanliness': 'Facilities & Maintenance',
  'Transportation': 'Transportation Services',
  'Other Issues': 'Campus Services',
};

try {
  await connectDatabase(process.env.MONGODB_URI);
  const departmentByName = new Map();
  for (const data of departments) {
    let department = await Department.findOne({ $or: [{ code: data.code }, { name: data.name }] });
    if (!department) department = await Department.create(data);
    departmentByName.set(data.name, department);
  }
  for (const name of COMPLAINT_CATEGORIES) {
    await Category.findOneAndUpdate(
      { name },
      { $setOnInsert: { name, department: departmentByName.get(categoryDepartments[name])?._id || null, active: true } },
      { upsert: true, new: true, setDefaultsOnInsert: true },
    );
  }
  const accounts = [
    { name: 'Campus Administrator', email: 'admin@smartcampus.local', password: 'Admin@123', role: 'admin' },
    { name: 'Alex Morgan', email: 'faculty@smartcampus.local', password: 'Faculty@123', role: 'faculty', department: departmentByName.get('Facilities & Maintenance')._id },
    { name: 'Casey Taylor', email: 'faculty2@smartcampus.local', password: 'Faculty2@123', role: 'faculty', department: departmentByName.get('Facilities & Maintenance')._id },
    { name: 'Jordan Lee', email: 'student@smartcampus.local', password: 'Student@123', role: 'student', studentId: 'DEMO-2026' },
  ];
  for (const account of accounts) {
    const existing = await User.findOne({ email: account.email }).select('+password');
    if (existing) {
      existing.name = account.name;
      existing.role = account.role;
      existing.department = account.department || null;
      existing.studentId = account.studentId;
      existing.active = true;
      if (!(await existing.verifyPassword(account.password))) existing.password = account.password;
      await existing.save();
    } else {
      await User.create(account);
    }
  }
  console.log('Demo departments, categories, and accounts are ready.');
} catch (error) {
  console.error(`Demo data setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
