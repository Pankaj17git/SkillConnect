// backend/src/routes/adminRoutes.ts
import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  getAllUsers,
  updateUserStatus,
  deleteUser,
  getAllJobs,
  getReports,
  verifyWorker,
  getAnalytics,
  manageCategories,
  resolveDispute
} from '../controllers/adminController.js';

const router = express.Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(authorize('admin'));

// User management
router.get('/users', getAllUsers);
router.put('/users/:id/status', updateUserStatus);
router.delete('/users/:id', deleteUser);
router.post('/users/:id/verify', verifyWorker);

// Job management
router.get('/jobs', getAllJobs);

// Reports and analytics
router.get('/reports', getReports);
router.put('/reports/:reportId/resolve', resolveDispute);
router.get('/analytics', getAnalytics);

// Categories
router.get('/categories', manageCategories);
router.post('/categories', manageCategories);
router.delete('/categories/:id', manageCategories);

export default router;