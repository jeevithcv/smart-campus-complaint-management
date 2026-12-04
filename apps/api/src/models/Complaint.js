import crypto from 'node:crypto';
import mongoose from 'mongoose';

export const COMPLAINT_CATEGORIES = [
  'Electrical Problems', 'Water Supply', 'Classroom Maintenance', 'Laboratory Equipment',
  'Internet and Wi-Fi', 'Hostel Problems', 'Library Issues', 'Sanitation and Cleanliness',
  'Transportation', 'Other Issues',
];
export const COMPLAINT_STATUSES = ['Submitted', 'Under Review', 'Assigned', 'In Progress', 'Resolved', 'Rejected'];
export const COMPLAINT_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

const complaintSchema = new mongoose.Schema({
  complaintId: { type: String, unique: true, index: true },
  title: { type: String, required: true, trim: true, minlength: 4, maxlength: 120 },
  description: { type: String, required: true, trim: true, minlength: 10, maxlength: 4000 },
  category: { type: String, required: true, trim: true, maxlength: 80 },
  priority: { type: String, required: true, enum: COMPLAINT_PRIORITIES, default: 'Medium' },
  location: { type: String, required: true, trim: true, maxlength: 160 },
  imageUrl: { type: String, default: '' },
  status: { type: String, enum: COMPLAINT_STATUSES, default: 'Submitted', index: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null, index: true },
  assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
  rejectionReason: { type: String, default: '', maxlength: 300 },
  resolvedAt: { type: Date, default: null },
  escalatedAt: { type: Date, default: null },
  feedback: { type: mongoose.Schema.Types.ObjectId, ref: 'Feedback', default: null },
}, { timestamps: true });

complaintSchema.pre('validate', function generateComplaintId() {
  if (!this.complaintId) {
    const year = new Date().getFullYear();
    this.complaintId = `SC-${year}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
  }
});

export const Complaint = mongoose.model('Complaint', complaintSchema);
