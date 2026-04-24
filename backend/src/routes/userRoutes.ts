// backend/src/routes/userRoutes.ts
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import cloudinary from 'cloudinary';
import {
  getProfile,
  updateProfile,
  getWorkerProfile,
  updateWorkerProfile,
  getDashboardStats,
  uploadPortfolio,
  updateAvailability,
  getReviews,
  getAllWorkers,
  getContractorWorkers
} from '../controllers/userController.js';
import { upload } from '../middleware/upload.js';

const router = express.Router();

// Protected routes
router.use(authenticate);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);
router.post('/profile/image', upload.single('image'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }
    const result = await cloudinary.v2.uploader.upload(req.file.path, {
      folder: 'skillconnect/profiles'
    });
    res.json({
      success: true,
      url: result.secure_url
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Upload failed' });
  }
});
router.get('/dashboard-stats', getDashboardStats);
router.get('/reviews', getReviews);

// Worker specific routes
router.get('/workers', getAllWorkers);
router.get('/worker/:id', getWorkerProfile);
router.put('/worker/profile', updateWorkerProfile);
router.put('/worker/availability', updateAvailability);
router.post('/worker/portfolio', upload.array('images', 5), uploadPortfolio);

// Contractor specific routes
router.get('/contractor/workers', getContractorWorkers);

export default router;