// backend/src/routes/contractorRoutes.ts
import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  getContractorProfile,
  updateContractorProfile,
  postBulkJob,
  getContractorWorkers,
  assignWorkerToJob,
  getContractorAnalytics
} from '../controllers/contractorController.js';

const router = express.Router();

// All contractor routes require authentication and contractor role
router.use(authenticate);
router.use(authorize('contractor'));

// Profile management
router.get('/profile', getContractorProfile);
router.get('/profile/:id', getContractorProfile);
router.put('/profile', updateContractorProfile);

// Job management
router.post('/bulk-jobs', postBulkJob);

// Worker management
router.get('/workers', getContractorWorkers);
router.post('/assign-worker', assignWorkerToJob);

// Analytics
router.get('/analytics', getContractorAnalytics);

export default router;