// backend/src/routes/authRoutes.ts
import express from 'express';
import { body } from 'express-validator';
import { register, login, verifyPhone, sendOTP } from '../controllers/authController.js';

const router = express.Router();

// Validation rules
const registerValidation = [
  body('name').notEmpty().withMessage('Name is required'),
  body('email').isEmail().withMessage('Valid email is required'),
  body('phone').isLength({ min: 10, max: 10 }).withMessage('Valid phone number required'),
  body('password').isLength({ min: 6 }).withMessage('Password must be at least 6 characters'),
  body('role').isIn(['worker', 'customer', 'contractor']).withMessage('Invalid role')
];

router.post('/register', registerValidation, register);
router.post('/login', login);
router.post('/send-otp', sendOTP);
router.post('/verify-phone', verifyPhone);

export default router;