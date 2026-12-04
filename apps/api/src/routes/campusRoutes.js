import { Router } from 'express';
import {
  createCategory, createDepartment, listCategories, listDepartments,
  updateCategory, updateDepartment,
} from '../controllers/campusController.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/categories', listCategories);
router.post('/categories', allowRoles('admin'), createCategory);
router.patch('/categories/:id', allowRoles('admin'), updateCategory);
router.get('/departments', allowRoles('admin'), listDepartments);
router.post('/departments', allowRoles('admin'), createDepartment);
router.patch('/departments/:id', allowRoles('admin'), updateDepartment);

export default router;
