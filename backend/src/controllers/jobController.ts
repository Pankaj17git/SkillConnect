// backend/src/controllers/jobController.ts
import { Request, Response } from 'express';
import { AuthRequest } from '../middleware/auth.js';
import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { WorkerProfile } from '../models/WorkerProfile.js';
import { Application } from '../models/Application.js';
import { Review } from '../models/Review.js';
import mongoose from 'mongoose';

export const createJob = async (req: AuthRequest, res: Response) => {
  try {
    const { title, description, location, skills, budget, duration, scheduledDate, workerId } = req.body;
    const job = new Job({
      customerId: req.user.userId,
      workerId: workerId || undefined,
      title,
      description,
      location: {
        coordinates: location.coordinates,
        address: location.address
      },
      skills,
      budget,
      duration,
      scheduledDate: new Date(scheduledDate),
      status: 'pending'
    });
    
    await job.save();

    
    // Populate customer details
    await job.populate('customerId', 'name phone rating');
    
    res.status(201).json({
      success: true,
      message: 'Job posted successfully',
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getJobs = async (req: AuthRequest, res: Response) => {
  try {
    const { page = 1, limit = 10, status, skill } = req.query;
    
    const query: any = {};
    if (status) query.status = status;
    if (skill) query.skills = { $in: [skill] };
    
    // Different queries based on user role
    if (req.user.role === 'customer') {
      query.customerId = req.user.userId;
    } else if (req.user.role === 'worker') {
      const rejectedJobIds = await Application.find({ 
        workerId: req.user.userId, 
        status: 'rejected' 
      }).distinct('jobId');

      query.$or = [
        { workerId: req.user.userId },
        { 
          _id: { $nin: rejectedJobIds },
          status: 'pending', 
          skills: { $in: await getWorkerSkills(req.user.userId) } 
        }
      ];
    }
 else if (req.user.role === 'contractor') {
      query.contractorId = req.user.userId;
    }
    
    const jobs = await Job.find(query)
      .populate('customerId', 'name phone rating profileImage')
      .populate('workerId', 'name phone rating profileImage')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));
    
    const total = await Job.countDocuments(query);
    
    res.json({
      success: true,
      jobs,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getMyJobs = async (req: AuthRequest, res: Response) => {
  try {
    let query = {};
    
    if (req.user.role === 'customer') {
      query = { customerId: req.user.userId };
    } else if (req.user.role === 'worker') {
      query = { workerId: req.user.userId };
    } else if (req.user.role === 'contractor') {
      query = { contractorId: req.user.userId };
    }
    
    const jobs = await Job.find(query)
      .populate('customerId', 'name phone rating profileImage')
      .populate('workerId', 'name phone rating profileImage')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      jobs
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getJobById = async (req: Request, res: Response) => {
  try {
    const job = await Job.findById(req.params.id)
      .populate('customerId', 'name phone rating profileImage location')
      .populate('workerId', 'name phone rating profileImage location skills')
      .populate('contractorId', 'name phone');
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    res.json({
      success: true,
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateJob = async (req: AuthRequest, res: Response) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check authorization
    if (job.customerId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Only allow updates if job is pending
    if (job.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot update job that is already accepted' });
    }
    
    const updatedJob = await Job.findByIdAndUpdate(
      req.params.id,
      { ...req.body },
      { new: true, runValidators: true }
    );
    
    res.json({
      success: true,
      message: 'Job updated successfully',
      job: updatedJob
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const deleteJob = async (req: AuthRequest, res: Response) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check authorization
    if (job.customerId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    await job.deleteOne();
    
    res.json({
      success: true,
      message: 'Job deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const acceptJob = async (req: AuthRequest, res: Response) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    if (job.status !== 'pending') {
      return res.status(400).json({ message: 'Job is no longer available' });
    }
    
    // Check if worker has required skills
    const workerProfile = await WorkerProfile.findOne({ userId: req.user.userId });
    const hasRequiredSkills = job.skills.every(skill => workerProfile?.skills.includes(skill));
    
    if (!hasRequiredSkills) {
      return res.status(400).json({ message: 'You do not have the required skills for this job' });
    }
    
    job.workerId = new mongoose.Types.ObjectId(req.user.userId);
    job.status = 'accepted';
    await job.save();
    
    // Create application record
    await Application.findOneAndUpdate(
      { jobId: job._id, workerId: req.user.userId },
      { status: 'accepted' },
      { upsert: true }
    );
    
    await job.populate('workerId', 'name phone rating');
    
    res.json({
      success: true,
      message: 'Job accepted successfully',
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const rejectJob = async (req: AuthRequest, res: Response) => {
  try {
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    if (job.status !== 'pending') {
      return res.status(400).json({ message: 'Cannot reject this job' });
    }
    
    await Application.findOneAndUpdate(
      { jobId: job._id, workerId: req.user.userId },
      { status: 'rejected' }
    );
    
    res.json({
      success: true,
      message: 'Job rejected'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const completeJob = async (req: AuthRequest, res: Response) => {
  try {
    const { rating, review } = req.body;
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check authorization (customer or worker can complete)
    const isAuthorized = job.customerId.toString() === req.user.userId || 
                        job.workerId?.toString() === req.user.userId;
    
    if (!isAuthorized && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    job.status = 'completed';
    job.completedAt = new Date();
    
    if (rating) {
      job.ratingGiven = rating;
      job.review = review;
    }
    
    await job.save();
    
    // Update worker stats if job is completed by customer
    if (req.user.userId === job.customerId.toString() && rating) {
      const worker = await User.findById(job.workerId);
      if (worker) {
        const newRating = (worker.rating * worker.totalReviews + rating) / (worker.totalReviews + 1);
        worker.rating = newRating;
        worker.totalReviews += 1;
        await worker.save();
      }
      
      // Update worker profile earnings
      await WorkerProfile.findOneAndUpdate(
        { userId: job.workerId },
        { 
          $inc: { 
            totalJobsCompleted: 1,
            earnings: job.budget 
          }
        }
      );

      // Create a Review record
      await Review.create({
        jobId: job._id,
        reviewerId: job.customerId,
        workerId: job.workerId,
        rating,
        comment: review || 'Great work!'
      });
    }
    
    res.json({
      success: true,
      message: 'Job marked as completed',
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getNearbyWorkers = async (req: Request, res: Response) => {
  try {
    const { latitude, longitude, radius = 10, skill, minRating = 0, maxPrice, availability } = req.query;
    
    if (!latitude || !longitude) {
      return res.status(400).json({ message: 'Location coordinates required' });
    }
    
    const matchStage: any = {
      role: 'worker',
      rating: { $gte: parseFloat(minRating as string) }
    };
    
    const lookupStage = {
      $lookup: {
        from: 'workerprofiles',
        localField: '_id',
        foreignField: 'userId',
        as: 'profile'
      }
    };
    
    const geoNearStage = {
      $geoNear: {
        near: {
          type: 'Point',
          coordinates: [parseFloat(longitude as string), parseFloat(latitude as string)]
        },
        distanceField: 'distance',
        maxDistance: parseFloat(radius as string) * 1000,
        spherical: true,
        query: matchStage
      }
    };
    
    const workers = await User.aggregate([
      geoNearStage,
      lookupStage,
      { $unwind: '$profile' },
      {
        $match: {
          ...(skill && { 'profile.skills': skill }),
          ...(maxPrice && { 'profile.pricePerDay': { $lte: parseFloat(maxPrice as string) } }),
          ...(availability === 'true' && { 'profile.availability': true })
        }
      },
      {
        $project: {
          name: 1,
          phone: 1,
          email: 1,
          rating: 1,
          totalReviews: 1,
          profileImage: 1,
          isVerified: 1,
          distance: 1,
          'profile.skills': 1,
          'profile.experience': 1,
          'profile.pricePerDay': 1,
          'profile.pricePerHour': 1,
          'profile.availability': 1,
          'profile.totalJobsCompleted': 1,
          'profile.bio': 1
        }
      }
    ]);
    
    res.json({
      success: true,
      count: workers.length,
      workers
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

export const getAvailableJobs = async (req: Request, res: Response) => {
  try {
    const { latitude, longitude, radius = 10, skills, minBudget, maxBudget } = req.query;
    
    const query: any = { 
      status: 'pending',
      scheduledDate: { $gte: new Date() }
    };
    
    if (skills) {
      query.skills = { $in: (skills as string).split(',') };
    }
    
    if (minBudget || maxBudget) {
      query.budget = {};
      if (minBudget) query.budget.$gte = parseFloat(minBudget as string);
      if (maxBudget) query.budget.$lte = parseFloat(maxBudget as string);
    }
    
    let jobs = await Job.find(query)
      .populate('customerId', 'name phone rating profileImage')
      .sort({ createdAt: -1 })
      .limit(50);
    
    // Filter by location if coordinates provided
    if (latitude && longitude) {
      jobs = jobs.filter(job => {
        const distance = calculateDistance(
          parseFloat(latitude as string),
          parseFloat(longitude as string),
          job.location.coordinates[1],
          job.location.coordinates[0]
        );
        return distance <= parseFloat(radius as string);
      });
    }
    
    res.json({
      success: true,
      count: jobs.length,
      jobs
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const submitApplication = async (req: AuthRequest, res: Response) => {
  try {
    const { jobId } = req.params;
    const { coverLetter, expectedPrice } = req.body;
    
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    if (job.status !== 'pending') {
      return res.status(400).json({ message: 'Job is no longer accepting applications' });
    }
    
    // Check if already applied
    const existingApplication = await Application.findOne({
      jobId,
      workerId: req.user.userId
    });
    
    if (existingApplication) {
      return res.status(400).json({ message: 'Already applied for this job' });
    }
    
    const application = new Application({
      jobId,
      workerId: req.user.userId,
      coverLetter,
      expectedPrice: expectedPrice || job.budget,
      status: 'pending'
    });
    
    await application.save();
    
    res.status(201).json({
      success: true,
      message: 'Application submitted successfully',
      application
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getJobApplications = async (req: AuthRequest, res: Response) => {
  try {
    const { jobId } = req.params;
    
    const job = await Job.findById(jobId);
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check authorization (only job poster can view applications)
    if (job.customerId.toString() !== req.user.userId && req.user.role !== 'admin') {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    const applications = await Application.find({ jobId })
      .populate('workerId', 'name phone rating profileImage')
      .sort({ createdAt: -1 });
    
    res.json({
      success: true,
      applications
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateJobStatus = async (req: Request, res: Response) => {
  try {
    const { status } = req.body;
    const job = await Job.findById(req.params.id);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    const validStatuses = ['pending', 'accepted', 'in-progress', 'completed', 'cancelled'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: 'Invalid status' });
    }
    
    job.status = status;
    await job.save();
    
    res.json({
      success: true,
      message: 'Job status updated',
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

// Helper function to calculate distance between two coordinates
function calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371; // Earth's radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

async function getWorkerSkills(userId: string): Promise<string[]> {
  const profile = await WorkerProfile.findOne({ userId });
  return profile?.skills || [];
}