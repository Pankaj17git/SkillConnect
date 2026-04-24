// backend/src/controllers/contractorController.ts
import { Request, Response } from 'express';
import { ContractorProfile } from '../models/ContractorProfile.js';
import { User } from '../models/User.js';
import { Job } from '../models/Job.js';
import mongoose from 'mongoose';

export const getContractorProfile = async (req: Request, res: Response) => {
  try {
    const contractorId = req.params.id || req.user.userId;
    
    const contractor = await User.findById(contractorId)
      .select('-password');
    
    if (!contractor || contractor.role !== 'contractor') {
      return res.status(404).json({ message: 'Contractor not found' });
    }
    
    const profile = await ContractorProfile.findOne({ userId: contractorId });
    
    // Get contractor's jobs and stats
    const jobs = await Job.find({ contractorId });
    const completedJobs = jobs.filter(j => j.status === 'completed');
    const activeJobs = jobs.filter(j => ['pending', 'accepted', 'in-progress'].includes(j.status));
    
    // Get workers working for this contractor
    const workers = await User.aggregate([
      {
        $match: {
          role: 'worker',
          contractorId: new mongoose.Types.ObjectId(contractorId)
        }
      },
      {
        $lookup: {
          from: 'workerprofiles',
          localField: '_id',
          foreignField: 'userId',
          as: 'profile'
        }
      },
      {
        $unwind: '$profile'
      }
    ]);
    
    res.json({
      success: true,
      contractor,
      profile,
      stats: {
        totalJobs: jobs.length,
        completedJobs: completedJobs.length,
        activeJobs: activeJobs.length,
        totalSpent: profile?.totalSpent || 0,
        activeWorkers: workers.length
      },
      recentJobs: jobs.slice(0, 5),
      workers: workers.slice(0, 10)
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const updateContractorProfile = async (req: Request, res: Response) => {
  try {
    const {
      companyName,
      companyLogo,
      gstNumber,
      panNumber,
      description,
      website,
      employees,
      yearsInBusiness
    } = req.body;
    
    const profile = await ContractorProfile.findOneAndUpdate(
      { userId: req.user.userId },
      {
        companyName,
        companyLogo,
        gstNumber,
        panNumber,
        description,
        website,
        employees,
        yearsInBusiness
      },
      { new: true, upsert: true }
    );
    
    res.json({
      success: true,
      message: 'Contractor profile updated successfully',
      profile
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const postBulkJob = async (req: Request, res: Response) => {
  try {
    const { jobs } = req.body;
    
    if (!Array.isArray(jobs) || jobs.length === 0) {
      return res.status(400).json({ message: 'Please provide at least one job' });
    }
    
    const createdJobs = [];
    
    for (const jobData of jobs) {
      const job = new Job({
        ...jobData,
        contractorId: req.user.userId,
        status: 'pending'
      });
      await job.save();
      createdJobs.push(job);
    }
    
    res.status(201).json({
      success: true,
      message: `${createdJobs.length} jobs posted successfully`,
      jobs: createdJobs
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getContractorWorkers = async (req: Request, res: Response) => {
  try {
    const workers = await User.aggregate([
      {
        $match: {
          role: 'worker',
          contractorId: new mongoose.Types.ObjectId(req.user.userId)
        }
      },
      {
        $lookup: {
          from: 'workerprofiles',
          localField: '_id',
          foreignField: 'userId',
          as: 'profile'
        }
      },
      {
        $unwind: '$profile'
      },
      {
        $lookup: {
          from: 'jobs',
          let: { workerId: '$_id' },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ['$workerId', '$$workerId'] },
                    { $eq: ['$contractorId', new mongoose.Types.ObjectId(req.user.userId)] }
                  ]
                }
              }
            }
          ],
          as: 'jobs'
        }
      },
      {
        $addFields: {
          totalJobs: { $size: '$jobs' },
          totalEarnings: { $sum: '$jobs.budget' }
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
    res.status(500).json({ message: 'Server error' });
  }
};

export const assignWorkerToJob = async (req: Request, res: Response) => {
  try {
    const { jobId, workerId } = req.body;
    
    const job = await Job.findById(jobId);
    
    if (!job) {
      return res.status(404).json({ message: 'Job not found' });
    }
    
    // Check if contractor owns this job
    if (job.contractorId?.toString() !== req.user.userId) {
      return res.status(403).json({ message: 'Not authorized' });
    }
    
    // Update worker's contractor association
    await User.findByIdAndUpdate(workerId, { contractorId: req.user.userId });
    
    // Assign worker to job
    job.workerId = workerId;
    job.status = 'accepted';
    await job.save();
    
    res.json({
      success: true,
      message: 'Worker assigned successfully',
      job
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};

export const getContractorAnalytics = async (req: Request, res: Response) => {
  try {
    const contractorId = req.user.userId;
    
    // Get all jobs by this contractor
    const jobs = await Job.find({ contractorId });
    
    const totalJobs = jobs.length;
    const completedJobs = jobs.filter(j => j.status === 'completed').length;
    const inProgressJobs = jobs.filter(j => j.status === 'accepted').length;
    const totalSpent = jobs.reduce((sum, job) => sum + job.budget, 0);
    
    // Monthly spending trend
    const monthlySpending = jobs.reduce((acc: any, job) => {
      const month = job.createdAt.toISOString().slice(0, 7);
      acc[month] = (acc[month] || 0) + job.budget;
      return acc;
    }, {});
    
    // Top skills hired
    const skillCount: any = {};
    jobs.forEach(job => {
      job.skills.forEach(skill => {
        skillCount[skill] = (skillCount[skill] || 0) + 1;
      });
    });
    
    const topSkills = Object.entries(skillCount)
      .map(([skill, count]) => ({ skill, count }))
      .sort((a: any, b: any) => b.count - a.count)
      .slice(0, 5);
    
    // Worker performance
    const workerStats = await Job.aggregate([
      {
        $match: {
          contractorId: new mongoose.Types.ObjectId(contractorId),
          workerId: { $exists: true }
        }
      },
      {
        $group: {
          _id: '$workerId',
          totalJobs: { $sum: 1 },
          totalEarnings: { $sum: '$budget' },
          avgRating: { $avg: '$ratingGiven' }
        }
      },
      {
        $lookup: {
          from: 'users',
          localField: '_id',
          foreignField: '_id',
          as: 'worker'
        }
      },
      {
        $unwind: '$worker'
      },
      {
        $project: {
          workerName: '$worker.name',
          totalJobs: 1,
          totalEarnings: 1,
          avgRating: 1
        }
      }
    ]);
    
    res.json({
      success: true,
      analytics: {
        totalJobs,
        completedJobs,
        inProgressJobs,
        totalSpent,
        monthlySpending,
        topSkills,
        topWorkers: workerStats.slice(0, 5)
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
};