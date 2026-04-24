// backend/src/controllers/userController.ts
import { Request, Response } from 'express';
import { User } from '../models/User.js';
import { WorkerProfile } from '../models/WorkerProfile.js';
import { ContractorProfile } from '../models/ContractorProfile.js';
import { Job } from '../models/Job.js';
import { Review } from '../models/Review.js';
import cloudinary from 'cloudinary';

export const getProfile = async (req: Request, res: Response) => {
  try {
    const user = await User.findById(req.user.userId).select('-password');
    
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    let profile = null;
    if (user.role === 'worker') {
      profile = await WorkerProfile.findOne({ userId: user._id });
    } else if (user.role === 'contractor') {
      profile = await ContractorProfile.findOne({ userId: user._id });
    }
    
    res.json({
      success: true,
      user,
      profile
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const { name, phone, location, profileImage } = req.body;
    
    const updates: any = {};
    if (name) updates.name = name;
    if (phone) updates.phone = phone;
    if (location) updates.location = location;
    if (profileImage) updates.profileImage = profileImage;
    
    const user = await User.findByIdAndUpdate(
      req.user.userId,
      updates,
      { new: true, runValidators: true }
    ).select('-password');
    
    res.json({
      success: true,
      message: 'Profile updated successfully',
      user
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getWorkerProfile = async (req: Request, res: Response) => {
  try {
    console.log(req.params.id);
    const worker = await User.findById(req.params.id)
      .select('name phone rating totalReviews profileImage location isVerified role');
    console.log(worker);
    if (!worker || worker.role !== 'worker') {
      return res.status(404).json({ message: 'Worker not found' });
    }
    
    const profile = await WorkerProfile.findOne({ userId: worker._id });
    const reviews = await Review.find({ workerId: worker._id })
      .populate('reviewerId', 'name')
      .sort({ createdAt: -1 })
      .limit(10);
    
    const stats = {
      totalJobs: profile?.totalJobsCompleted || 0,
      earnings: profile?.earnings || 0,
      rating: worker.rating,
      totalReviews: worker.totalReviews
    };
    
    res.json({
      success: true,
      worker,
      profile,
      reviews,
      stats
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateWorkerProfile = async (req: Request, res: Response) => {
  try {
    const { skills, experience, pricePerDay, pricePerHour, bio, languages } = req.body;
    
    const profile = await WorkerProfile.findOneAndUpdate(
      { userId: req.user.userId },
      {
        skills,
        experience,
        pricePerDay,
        pricePerHour,
        bio,
        languages
      },
      { new: true, upsert: true }
    );
    
    res.json({
      success: true,
      message: 'Worker profile updated',
      profile
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const uploadPortfolio = async (req: Request, res: Response) => {
  try {
    const files = req.files as Express.Multer.File[];
    const portfolioImages = [];
    
    for (const file of files) {
      const result = await cloudinary.v2.uploader.upload(file.path, {
        folder: 'skillconnect/portfolio'
      });
      
      portfolioImages.push({
        url: result.secure_url,
        publicId: result.public_id,
        title: req.body.title || 'Portfolio Image',
        description: req.body.description || ''
      });
    }
    
    await WorkerProfile.findOneAndUpdate(
      { userId: req.user.userId },
      { $push: { portfolio: { $each: portfolioImages } } }
    );
    
    res.json({
      success: true,
      message: 'Portfolio images uploaded',
      images: portfolioImages
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Upload failed' });
  }
};

export const updateAvailability = async (req: Request, res: Response) => {
  try {
    const { availability } = req.body;
    
    await WorkerProfile.findOneAndUpdate(
      { userId: req.user.userId },
      { availability }
    );
    
    res.json({
      success: true,
      message: `Availability updated to ${availability}`
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getDashboardStats = async (req: Request, res: Response) => {
  try {
    let stats = {};
    
    if (req.user.role === 'worker') {
      const profile = await WorkerProfile.findOne({ userId: req.user.userId });
      const jobs = await Job.find({ workerId: req.user.userId });
      
      const completedJobs = jobs.filter(j => j.status === 'completed');
      const pendingJobs = jobs.filter(j => j.status === 'pending');
      const inProgressJobs = jobs.filter(j => j.status === 'accepted');
      
      stats = {
        totalJobs: jobs.length,
        completedJobs: completedJobs.length,
        pendingJobs: pendingJobs.length,
        inProgressJobs: inProgressJobs.length,
        totalEarnings: profile?.earnings || 0,
        rating: await getAverageRating(req.user.userId),
        totalReviews: await Review.countDocuments({ workerId: req.user.userId })
      };
    } else if (req.user.role === 'customer') {
      const jobs = await Job.find({ customerId: req.user.userId });
      
      stats = {
        totalJobs: jobs.length,
        activeJobs: jobs.filter(j => ['pending', 'accepted'].includes(j.status)).length,
        completedJobs: jobs.filter(j => j.status === 'completed').length,
        totalSpent: jobs.reduce((sum, job) => sum + job.budget, 0)
      };
    } else if (req.user.role === 'contractor') {
      const jobs = await Job.find({ contractorId: req.user.userId });
      const workers = await User.find({ role: 'worker', 'contractorId': req.user.userId });
      
      stats = {
        totalProjects: jobs.length,
        activeWorkers: workers.length,
        totalSpent: jobs.reduce((sum, job) => sum + job.budget, 0)
      };
    }
    
    res.json({
      success: true,
      stats
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getReviews = async (req: Request, res: Response) => {
  try {
    const { workerId } = req.query;
    const targetId = workerId || req.user.userId;
    
    const reviews = await Review.find({ workerId: targetId })
      .populate('reviewerId', 'name profileImage')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      reviews
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getAllWorkers = async (req: Request, res: Response) => {
  try {
    const { skill, minRating, maxPrice, availability, page = 1, limit = 20 } = req.query;
    
    const query: any = { role: 'worker' };
    if (minRating) query.rating = { $gte: parseFloat(minRating as string) };
    
    const workers = await User.find(query)
      .select('name phone rating totalReviews profileImage isVerified location')
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));
    
    // Get profiles separately
    const workersWithProfiles = await Promise.all(
      workers.map(async (worker) => {
        const profile = await WorkerProfile.findOne({ userId: worker._id });
        return {
          ...worker.toObject(),
          profile
        };
      })
    );
    
    // Apply additional filters
    let filtered = workersWithProfiles;
    if (skill) {
      filtered = filtered.filter(w => w.profile?.skills.includes(skill as string));
    }
    if (maxPrice) {
      filtered = filtered.filter(w => w.profile?.pricePerDay <= parseFloat(maxPrice as string));
    }
    if (availability === 'true') {
      filtered = filtered.filter(w => w.profile?.availability === true);
    }
    
    res.json({
      success: true,
      count: filtered.length,
      workers: filtered
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getContractorWorkers = async (req: Request, res: Response) => {
  try {
    const workers = await User.find({ 
      role: 'worker',
      contractorId: req.user.userId 
    }).select('name phone rating profileImage');
    
    res.json({
      success: true,
      workers
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

async function getAverageRating(userId: string): Promise<number> {
  const result = await Review.aggregate([
    { $match: { workerId: new mongoose.Types.ObjectId(userId) } },
    { $group: { _id: null, avgRating: { $avg: '$rating' } } }
  ]);
  return result[0]?.avgRating || 0;
}