import mongoose from 'mongoose';

const complaintHistorySchema = new mongoose.Schema({
  complaint: { type: mongoose.Schema.Types.ObjectId, ref: 'Complaint', required: true, index: true },
  actor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, required: true },
  note: { type: String, default: '', maxlength: 1000 },
}, { timestamps: true });

export const ComplaintHistory = mongoose.model('ComplaintHistory', complaintHistorySchema);
