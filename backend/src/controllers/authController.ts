// backend/src/controllers/authController.ts
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import { User } from '../models/User.js';
import { WorkerProfile } from '../models/WorkerProfile.js';
import { ContractorProfile } from '../models/ContractorProfile.js';
import twilio from 'twilio';

let twilioClient: any;
const getTwilioClient = () => {
  if (!twilioClient && process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
    if (process.env.TWILIO_ACCOUNT_SID.startsWith('your_')) return null;
    try {
      twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
    } catch (err) {
      console.error('Failed to initialize Twilio:', err);
      return null;
    }
  }
  return twilioClient;
};

export const register = async (req: Request, res: Response) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({ errors: errors.array() });
    }

    const { 
      name, email, phone, password, role, 
      location, skills, experience, pricePerDay, 
      pricePerHour, companyName, gstNumber 
    } = req.body;
    
    // Check if user exists
    const existingUser = await User.findOne({ $or: [{ email }, { phone }] });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email or phone' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const user = new User({
      name,
      email,
      phone,
      password: hashedPassword,
      role,
      location: {
        type: 'Point',
        coordinates: location.coordinates,
        address: location.address
      },
      rating: 0,
      totalReviews: 0,
      isVerified: false
    });
    
    await user.save();
    
    // Create role-specific profile
    if (role === 'worker') {
      const workerProfile = new WorkerProfile({
        userId: user._id,
        skills,
        experience,
        pricePerDay,
        pricePerHour,
        availability: true,
        isAadhaarVerified: false,
        totalJobsCompleted: 0,
        earnings: 0
      });
      await workerProfile.save();
    } else if (role === 'contractor') {
      const contractorProfile = new ContractorProfile({
        userId: user._id,
        companyName,
        gstNumber,
        verified: false,
        totalProjects: 0
      });
      await contractorProfile.save();
    }
    
    // Generate token
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRE }
    );
    
    res.status(201).json({
      success: true,
      message: 'User created successfully',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        role: user.role,
        isVerified: user.isVerified
      }
    });
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const login = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const isValidPassword = await bcrypt.compare(password, user.password);
    if (!isValidPassword) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }
    
    const token = jwt.sign(
      { userId: user._id, role: user.role },
      process.env.JWT_SECRET!,
      { expiresIn: process.env.JWT_EXPIRE }
    );
    
    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        isVerified: user.isVerified,
        rating: user.rating
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const sendOTP = async (req: Request, res: Response) => {
  try {
    const { phone } = req.body;
    
    // Generate random OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store OTP in database or cache (simplified - use Redis in production)
    // await OTPService.store(phone, otp);
    
    // Send OTP via Twilio
    const client = getTwilioClient();
    if (client) {
      await client.messages.create({
        body: `Your SkillConnect verification code is: ${otp}`,
        to: `+91${phone}`,
        from: process.env.TWILIO_PHONE_NUMBER
      });
    } else {
      console.log(`[MOCK OTP] Phone: ${phone}, OTP: ${otp}`);
    }
    
    res.json({ success: true, message: 'OTP sent successfully' });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Failed to send OTP' });
  }
};

export const verifyPhone = async (req: Request, res: Response) => {
  try {
    const { phone, otp } = req.body;
    
    // Verify OTP (simplified - check from database in production)
    // const isValid = await OTPService.verify(phone, otp);
    
    // For demo, accept any 6-digit OTP
    if (otp.length === 6) {
      await User.findOneAndUpdate({ phone }, { isPhoneVerified: true });
      res.json({ success: true, message: 'Phone verified successfully' });
    } else {
      res.status(400).json({ message: 'Invalid OTP' });
    }
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Verification failed' });
  }
};