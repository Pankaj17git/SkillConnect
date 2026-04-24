// backend/src/routes/jobRoutes.ts
import express from 'express';
import { authenticate, authorize } from '../middleware/auth.js';
import {
  createJob,
  getJobs,
  getJobById,
  updateJob,
  deleteJob,
  acceptJob,
  rejectJob,
  completeJob,
  getMyJobs,
  getNearbyWorkers,
  getAvailableJobs,
  getJobApplications,
  submitApplication,
  updateJobStatus
} from '../controllers/jobController.js';

const router = express.Router();

router.use(authenticate);

// Public routes
router.get('/available', getAvailableJobs);
router.get('/nearby-workers', getNearbyWorkers);

// Job management
router.post('/', createJob);
router.get('/', getJobs);
router.get('/my-jobs', getMyJobs);
router.get('/:id', getJobById);
router.put('/:id', updateJob);
router.delete('/:id', deleteJob);

// Job actions
router.post('/:id/accept', authorize('worker'), acceptJob);
router.post('/:id/reject', authorize('worker'), rejectJob);
router.post('/:id/complete', completeJob);
router.put('/:id/status', updateJobStatus);

// Applications
router.get('/:id/applications', getJobApplications);
router.post('/:id/apply', authorize('worker'), submitApplication);

export default router;