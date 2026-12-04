import { Router } from 'express';
import multer from 'multer';
import {
  addComplaintComment, addFeedback, assignComplaint, createComplaint, getComplaint, listComplaints,
  reopenComplaint, updateComplaint,
} from '../controllers/complaintController.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });
router.use(authenticate);
router.get('/', listComplaints);
router.post('/', allowRoles('student'), upload.single('image'), createComplaint);
router.get('/:id', getComplaint);
router.post('/:id/assign', allowRoles('admin'), assignComplaint);
router.post('/:id/update', allowRoles('admin', 'faculty'), updateComplaint);
router.post('/:id/reopen', allowRoles('student'), reopenComplaint);
router.post('/:id/feedback', allowRoles('student'), addFeedback);
router.post('/:id/comments', allowRoles('student', 'faculty', 'admin'), addComplaintComment);

export default router;
