// backend/src/controllers/adminController.ts
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { User } from '../models/User.js';
import { WorkerProfile } from '../models/WorkerProfile.js';
import { ContractorProfile } from '../models/ContractorProfile.js';
import { Job } from '../models/Job.js';
import { Review } from '../models/Review.js';
import { Report } from '../models/Report.js';

// Get all users with filters
export const getAllUsers = async (req: Request, res: Response) => {
  try {
    const { 
      role, 
      isVerified, 
      search,
      page = 1, 
      limit = 20,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;
    
    const query: any = {};
    if (role) query.role = role;
    if (isVerified) query.isVerified = isVerified === 'true';
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } }
      ];
    }
    
    const sortOptions: any = {};
    sortOptions[sortBy as string] = sortOrder === 'desc' ? -1 : 1;
    
    const users = await User.find(query)
      .select('-password')
      .sort(sortOptions)
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));
    
    // Get additional stats for each user
    const usersWithStats = await Promise.all(
      users.map(async (user) => {
        let stats = {};
        
        if (user.role === 'worker') {
          const profile = await WorkerProfile.findOne({ userId: user._id });
          const jobs = await Job.find({ workerId: user._id });
          const completedJobs = jobs.filter(j => j.status === 'completed');
          
          stats = {
            totalJobs: jobs.length,
            completedJobs: completedJobs.length,
            totalEarnings: profile?.earnings || 0,
            hasProfile: !!profile
          };
        } else if (user.role === 'contractor') {
          const profile = await ContractorProfile.findOne({ userId: user._id });
          const jobs = await Job.find({ contractorId: user._id });
          
          stats = {
            totalProjects: jobs.length,
            totalSpent: profile?.totalSpent || 0,
            hasProfile: !!profile
          };
        } else if (user.role === 'customer') {
          const jobs = await Job.find({ customerId: user._id });
          
          stats = {
            totalJobs: jobs.length,
            totalSpent: jobs.reduce((sum, j) => sum + j.budget, 0)
          };
        }
        
        return {
          ...user.toObject(),
          stats
        };
      })
    );
    
    const total = await User.countDocuments(query);
    
    res.json({
      success: true,
      users: usersWithStats,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Update user status (verify/suspend/block)
export const updateUserStatus = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { action, reason } = req.body;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    let updateData: any = {};
    
    switch (action) {
      case 'verify':
        updateData.isVerified = true;
        break;
      case 'suspend':
        updateData.isSuspended = true;
        updateData.suspensionReason = reason;
        updateData.suspendedAt = new Date();
        break;
      case 'unsuspend':
        updateData.isSuspended = false;
        updateData.suspensionReason = null;
        updateData.suspendedAt = null;
        break;
      case 'block':
        updateData.isBlocked = true;
        updateData.blockedReason = reason;
        updateData.blockedAt = new Date();
        break;
      case 'unblock':
        updateData.isBlocked = false;
        updateData.blockedReason = null;
        updateData.blockedAt = null;
        break;
      default:
        return res.status(400).json({ message: 'Invalid action' });
    }
    
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      updateData,
      { new: true }
    ).select('-password');
    
    res.json({
      success: true,
      message: `User ${action}ed successfully`,
      user: updatedUser
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Delete user
export const deleteUser = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }
    
    // Delete associated data
    if (user.role === 'worker') {
      await WorkerProfile.findOneAndDelete({ userId });
    } else if (user.role === 'contractor') {
      await ContractorProfile.findOneAndDelete({ userId });
    }
    
    // Delete all jobs associated with user
    await Job.deleteMany({ 
      $or: [
        { customerId: userId },
        { workerId: userId },
        { contractorId: userId }
      ]
    });
    
    // Delete all reviews
    await Review.deleteMany({ 
      $or: [
        { reviewerId: userId },
        { workerId: userId }
      ]
    });
    
    await user.deleteOne();
    
    res.json({
      success: true,
      message: 'User and associated data deleted successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Verify worker
export const verifyWorker = async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { documents, notes } = req.body;
    
    const user = await User.findById(userId);
    if (!user || user.role !== 'worker') {
      return res.status(404).json({ message: 'Worker not found' });
    }
    
    // Update worker profile
    await WorkerProfile.findOneAndUpdate(
      { userId },
      { 
        isAadhaarVerified: true,
        verifiedAt: new Date(),
        verificationDocuments: documents,
        verificationNotes: notes
      }
    );
    
    // Update user verification status
    user.isVerified = true;
    await user.save();
    
    res.json({
      success: true,
      message: 'Worker verified successfully'
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get all jobs (admin view)
export const getAllJobs = async (req: Request, res: Response) => {
  try {
    const { 
      status, 
      minBudget, 
      maxBudget,
      startDate,
      endDate,
      page = 1, 
      limit = 20 
    } = req.query;
    
    const query: any = {};
    if (status) query.status = status;
    if (minBudget || maxBudget) {
      query.budget = {};
      if (minBudget) query.budget.$gte = parseFloat(minBudget as string);
      if (maxBudget) query.budget.$lte = parseFloat(maxBudget as string);
    }
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }
    
    const jobs = await Job.find(query)
      .populate('customerId', 'name email phone')
      .populate('workerId', 'name email phone')
      .populate('contractorId', 'name email')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));
    
    const total = await Job.countDocuments(query);
    
    // Calculate statistics
    const stats = await Job.aggregate([
      { $match: query },
      {
        $group: {
          _id: null,
          totalJobs: { $sum: 1 },
          totalBudget: { $sum: '$budget' },
          avgBudget: { $avg: '$budget' },
          completedJobs: {
            $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
          },
          cancelledJobs: {
            $sum: { $cond: [{ $eq: ['$status', 'cancelled'] }, 1, 0] }
          }
        }
      }
    ]);
    
    res.json({
      success: true,
      jobs,
      stats: stats[0] || {},
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get reports
export const getReports = async (req: Request, res: Response) => {
  try {
    const { 
      type, 
      status,
      startDate,
      endDate,
      page = 1, 
      limit = 20 
    } = req.query;
    
    const query: any = {};
    if (type) query.type = type;
    if (status) query.status = status;
    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate as string);
      if (endDate) query.createdAt.$lte = new Date(endDate as string);
    }
    
    const reports = await Report.find(query)
      .populate('reporterId', 'name email phone')
      .populate('reportedId', 'name email phone')
      .populate('jobId', 'title description')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));
    
    const total = await Report.countDocuments(query);
    
    res.json({
      success: true,
      reports,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Get platform analytics
export const getAnalytics = async (req: Request, res: Response) => {
  try {
    const { period = 'month' } = req.query;
    
    let dateFilter = {};
    const now = new Date();
    
    if (period === 'week') {
      const weekAgo = new Date(now.setDate(now.getDate() - 7));
      dateFilter = { createdAt: { $gte: weekAgo } };
    } else if (period === 'month') {
      const monthAgo = new Date(now.setMonth(now.getMonth() - 1));
      dateFilter = { createdAt: { $gte: monthAgo } };
    } else if (period === 'year') {
      const yearAgo = new Date(now.setFullYear(now.getFullYear() - 1));
      dateFilter = { createdAt: { $gte: yearAgo } };
    }
    
    // User statistics
    const userStats = await User.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Job statistics
    const jobStats = await Job.aggregate([
      { $match: dateFilter },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 },
          totalBudget: { $sum: '$budget' }
        }
      }
    ]);
    
    // Revenue statistics (assuming 10% commission)
    const completedJobs = await Job.find({ 
      status: 'completed',
      ...dateFilter
    });
    const totalRevenue = completedJobs.reduce((sum, job) => sum + (job.budget * 0.1), 0);
    
    // Monthly trends
    const monthlyTrends = await Job.aggregate([
      {
        $match: {
          createdAt: { $gte: new Date(new Date().setMonth(new Date().getMonth() - 6)) }
        }
      },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          count: { $sum: 1 },
          revenue: { $sum: { $multiply: ['$budget', 0.1] } }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);
    
    // Top categories (skills)
    const topSkills = await Job.aggregate([
      { $unwind: '$skills' },
      {
        $group: {
          _id: '$skills',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);
    
    res.json({
      success: true,
      analytics: {
        users: {
          total: await User.countDocuments(),
          byRole: userStats,
          verified: await User.countDocuments({ isVerified: true }),
          suspended: await User.countDocuments({ isSuspended: true })
        },
        jobs: {
          total: await Job.countDocuments(),
          completed: await Job.countDocuments({ status: 'completed' }),
          pending: await Job.countDocuments({ status: 'pending' }),
          averageBudget: await Job.aggregate([
            { $group: { _id: null, avg: { $avg: '$budget' } } }
          ]).then(res => res[0]?.avg || 0),
          byStatus: jobStats
        },
        revenue: {
          total: totalRevenue,
          projected: totalRevenue * 1.2, // 20% growth projection
          monthlyTrends
        },
        engagement: {
          totalReviews: await Review.countDocuments(),
          averageRating: await Review.aggregate([
            { $group: { _id: null, avg: { $avg: '$rating' } } }
          ]).then(res => res[0]?.avg || 0),
          jobCompletionRate: (await Job.countDocuments({ status: 'completed' }) / await Job.countDocuments()) * 100
        },
        topSkills
      }
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Manage categories
export const manageCategories = async (req: Request, res: Response) => {
  try {
    const { action, category, categoryId } = req.body;
    
    // This would typically interact with a Category model
    // For now, we'll use a simple in-memory store or Redis
    // In production, create a Category model
    
    res.json({
      success: true,
      message: `Category ${action}ed successfully`,
      categories: [] // Return updated categories
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};

// Resolve dispute
export const resolveDispute = async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const { resolution, action } = req.body;
    
    const report = await Report.findById(reportId);
    if (!report) {
      return res.status(404).json({ message: 'Report not found' });
    }
    
    report.status = 'resolved';
    report.resolution = resolution;
    report.resolvedAt = new Date();
    report.resolvedBy = new mongoose.Types.ObjectId(req.user.userId);
    await report.save();
    
    // Take action based on resolution
    if (action === 'warn') {
      await User.findByIdAndUpdate(report.reportedId, {
        $push: { warnings: { reason: resolution, date: new Date() } }
      });
    } else if (action === 'suspend') {
      await User.findByIdAndUpdate(report.reportedId, {
        isSuspended: true,
        suspensionReason: resolution,
        suspendedAt: new Date()
      });
    }
    
    res.json({
      success: true,
      message: 'Dispute resolved successfully',
      report
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error', error: error.message });
  }
};