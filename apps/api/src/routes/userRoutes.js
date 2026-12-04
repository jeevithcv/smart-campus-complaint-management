import { Router } from 'express';
import { createFaculty, listUsers, updateUser } from '../controllers/userController.js';
import { authenticate, allowRoles } from '../middleware/auth.js';

const router = Router();
router.use(authenticate, allowRoles('admin'));
router.get('/', listUsers);
router.post('/faculty', createFaculty);
router.patch('/:id', updateUser);

export default router;
