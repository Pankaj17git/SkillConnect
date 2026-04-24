// backend/src/controllers/chatController.ts
import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Message } from '../models/Message.js';
import { Job } from '../models/Job.js';
import { User } from '../models/User.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

// Get all conversations for a user
export const getConversations = asyncHandler(async (req: Request, res: Response) => {
  try {
    const userId = req.user.userId;
    
    // Get all unique job conversations where user is either sender or receiver
    const conversations = await Message.aggregate([
      {
        $match: {
          $or: [
            { senderId: new mongoose.Types.ObjectId(userId) },
            { receiverId: new mongoose.Types.ObjectId(userId) }
          ]
        }
      },
      {
        $sort: { createdAt: -1 }
      },
      {
        $group: {
          _id: '$jobId',
          lastMessage: { $first: '$$ROOT' },
          unreadCount: {
            $sum: {
              $cond: [
                { 
                  $and: [
                    { $eq: ['$receiverId', new mongoose.Types.ObjectId(userId)] },
                    { $eq: ['$read', false] }
                  ]
                },
                1,
                0
              ]
            }
          }
        }
      },
      {
        $lookup: {
          from: 'jobs',
          localField: '_id',
          foreignField: '_id',
          as: 'job'
        }
      },
      {
        $unwind: '$job'
      },
      {
        $lookup: {
          from: 'users',
          let: { 
            senderId: '$lastMessage.senderId',
            receiverId: '$lastMessage.receiverId',
            userId: new mongoose.Types.ObjectId(userId)
          },
          pipeline: [
            {
              $match: {
                $expr: {
                  $ne: ['$_id', '$$userId']
                }
              }
            },
            {
              $match: {
                $expr: {
                  $or: [
                    { $eq: ['$_id', '$$senderId'] },
                    { $eq: ['$_id', '$$receiverId'] }
                  ]
                }
              }
            }
          ],
          as: 'otherUser'
        }
      },
      {
        $unwind: '$otherUser'
      },
      {
        $project: {
          jobId: '$_id',
          jobTitle: '$job.title',
          jobStatus: '$job.status',
          otherUser: {
            id: '$otherUser._id',
            name: '$otherUser.name',
            profileImage: '$otherUser.profileImage',
            role: '$otherUser.role'
          },
          lastMessage: {
            text: '$lastMessage.message',
            timestamp: '$lastMessage.createdAt',
            senderId: '$lastMessage.senderId'
          },
          unreadCount: 1,
          updatedAt: '$lastMessage.createdAt'
        }
      },
      {
        $sort: { updatedAt: -1 }
      }
    ]);
    
    res.json({
      success: true,
      conversations,
      count: conversations.length
    });
  } catch (error) {
    console.error('Error in getConversations:', error);
    throw new AppError('Failed to fetch conversations', 500);
  }
});

// Get messages for a specific job
export const getMessages = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const userId = req.user.userId;
    const { page = 1, limit = 50 } = req.query;
    
    // Verify user is part of this job
    const job = await Job.findById(jobId);
    if (!job) {
      throw new AppError('Job not found', 404);
    }
    
    const isParticipant = 
      job.customerId.toString() === userId ||
      job.workerId?.toString() === userId ||
      job.contractorId?.toString() === userId;
    
    if (!isParticipant && req.user.role !== 'admin') {
      throw new AppError('Not authorized to view these messages', 403);
    }
    
    // Get messages with pagination
    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    
    const messages = await Message.find({ jobId })
      .populate('senderId', 'name profileImage role')
      .populate('receiverId', 'name profileImage role')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit as string));
    
    const total = await Message.countDocuments({ jobId });
    
    // Mark messages as read
    await Message.updateMany(
      {
        jobId,
        receiverId: userId,
        read: false
      },
      {
        $set: { read: true }
      }
    );
    
    res.json({
      success: true,
      messages: messages.reverse(), // Return in chronological order
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error('Error in getMessages:', error);
    throw new AppError('Failed to fetch messages', 500);
  }
});

// Send a new message
export const sendMessage = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId, receiverId, message, attachments } = req.body;
    const senderId = req.user.userId;
    
    if (!message && (!attachments || attachments.length === 0)) {
      throw new AppError('Message or attachments required', 400);
    }
    
    // Verify job exists and user is participant
    const job = await Job.findById(jobId);
    if (!job) {
      throw new AppError('Job not found', 404);
    }
    
    const isParticipant = 
      job.customerId.toString() === senderId ||
      job.workerId?.toString() === senderId ||
      job.contractorId?.toString() === senderId;
    
    if (!isParticipant && req.user.role !== 'admin') {
      throw new AppError('Not authorized to send messages for this job', 403);
    }
    
    // Verify receiver is also a participant
    const isReceiverParticipant = 
      job.customerId.toString() === receiverId ||
      job.workerId?.toString() === receiverId ||
      job.contractorId?.toString() === receiverId;
    
    if (!isReceiverParticipant && req.user.role !== 'admin') {
      throw new AppError('Receiver is not a participant in this job', 400);
    }
    
    // Create message
    const newMessage = new Message({
      jobId,
      senderId,
      receiverId,
      message: message || '',
      attachments: attachments || [],
      read: false
    });
    
    await newMessage.save();
    
    // Populate sender info
    await newMessage.populate('senderId', 'name profileImage role');
    await newMessage.populate('receiverId', 'name profileImage role');
    
    // Emit socket event for real-time delivery
    const io = req.app.get('io');
    if (io) {
      const messageObj = {
        ...newMessage.toObject(),
        timestamp: new Date()
      };

      // Emit to receiver's personal room
      io.to(receiverId).emit('receive-message', messageObj);
      
      // Also emit to job room for any other participants
      io.to(`job_${jobId}`).emit('job-message', messageObj);
      
      // Also emit to sender for confirmation
      io.to(senderId).emit('message-sent', {
        success: true,
        message: newMessage
      });
    }
    
    res.status(201).json({
      success: true,
      message: 'Message sent successfully',
      data: newMessage
    });
  } catch (error) {
    console.error('Error in sendMessage:', error);
    throw new AppError('Failed to send message', 500);
  }
});

// Mark message as read
export const markAsRead = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.userId;
    
    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found', 404);
    }
    
    // Only receiver can mark as read
    if (message.receiverId.toString() !== userId && req.user.role !== 'admin') {
      throw new AppError('Not authorized to mark this message as read', 403);
    }
    
    message.read = true;
    await message.save();
    
    res.json({
      success: true,
      message: 'Message marked as read'
    });
  } catch (error) {
    console.error('Error in markAsRead:', error);
    throw new AppError('Failed to mark message as read', 500);
  }
});

// Mark all messages in a conversation as read
export const markConversationAsRead = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const userId = req.user.userId;
    
    const result = await Message.updateMany(
      {
        jobId,
        receiverId: userId,
        read: false
      },
      {
        $set: { read: true }
      }
    );
    
    res.json({
      success: true,
      message: `${result.modifiedCount} messages marked as read`,
      count: result.modifiedCount
    });
  } catch (error) {
    console.error('Error in markConversationAsRead:', error);
    throw new AppError('Failed to mark messages as read', 500);
  }
});

// Delete a message (soft delete or hard delete based on role)
export const deleteMessage = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { messageId } = req.params;
    const userId = req.user.userId;
    const userRole = req.user.role;
    
    const message = await Message.findById(messageId);
    if (!message) {
      throw new AppError('Message not found', 404);
    }
    
    // Allow deletion by sender or admin
    const isAuthorized = 
      message.senderId.toString() === userId ||
      userRole === 'admin';
    
    if (!isAuthorized) {
      throw new AppError('Not authorized to delete this message', 403);
    }
    
    if (userRole === 'admin') {
      // Hard delete for admins
      await message.deleteOne();
      res.json({
        success: true,
        message: 'Message permanently deleted'
      });
    } else {
      // Soft delete for users (just mark as deleted for them)
      message.deletedFor = message.deletedFor || [];
      message.deletedFor.push(new mongoose.Types.ObjectId(userId));
      await message.save();
      
      res.json({
        success: true,
        message: 'Message deleted successfully'
      });
    }
  } catch (error) {
    console.error('Error in deleteMessage:', error);
    throw new AppError('Failed to delete message', 500);
  }
});

// Get unread message count
export const getUnreadCount = asyncHandler(async (req: Request, res: Response) => {
  try {
    const userId = req.user.userId;
    
    const count = await Message.countDocuments({
      receiverId: userId,
      read: false
    });
    
    // Get count by conversation
    const byConversation = await Message.aggregate([
      {
        $match: {
          receiverId: new mongoose.Types.ObjectId(userId),
          read: false
        }
      },
      {
        $group: {
          _id: '$jobId',
          count: { $sum: 1 }
        }
      },
      {
        $lookup: {
          from: 'jobs',
          localField: '_id',
          foreignField: '_id',
          as: 'job'
        }
      },
      {
        $unwind: '$job'
      },
      {
        $project: {
          jobId: '$_id',
          jobTitle: '$job.title',
          unreadCount: '$count'
        }
      }
    ]);
    
    res.json({
      success: true,
      totalUnread: count,
      byConversation
    });
  } catch (error) {
    console.error('Error in getUnreadCount:', error);
    throw new AppError('Failed to get unread count', 500);
  }
});

// Send file attachment
export const sendAttachment = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId, receiverId } = req.body;
    const senderId = req.user.userId;
    const files = req.files as Express.Multer.File[];
    
    if (!files || files.length === 0) {
      throw new AppError('No files uploaded', 400);
    }
    
    // Verify job exists and user is participant
    const job = await Job.findById(jobId);
    if (!job) {
      throw new AppError('Job not found', 404);
    }
    
    const isParticipant = 
      job.customerId.toString() === senderId ||
      job.workerId?.toString() === senderId ||
      job.contractorId?.toString() === senderId;
    
    if (!isParticipant) {
      throw new AppError('Not authorized to send files for this job', 403);
    }
    
    // Process attachments (files should already be uploaded by multer)
    const attachments = files.map(file => ({
      url: (file as any).path || (file as any).secure_url,
      filename: file.originalname,
      mimeType: file.mimetype,
      size: file.size
    }));
    
    // Create message with attachments
    const newMessage = new Message({
      jobId,
      senderId,
      receiverId,
      message: req.body.message || '',
      attachments,
      read: false
    });
    
    await newMessage.save();
    
    await newMessage.populate('senderId', 'name profileImage role');
    await newMessage.populate('receiverId', 'name profileImage role');
    
    // Emit socket event
    const io = req.app.get('io');
    if (io) {
      io.to(receiverId).emit('receive-message', newMessage);
    }
    
    res.status(201).json({
      success: true,
      message: 'Attachment sent successfully',
      data: newMessage
    });
  } catch (error) {
    console.error('Error in sendAttachment:', error);
    throw new AppError('Failed to send attachment', 500);
  }
});

// Search messages in conversation
export const searchMessages = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const { query } = req.query;
    const userId = req.user.userId;
    
    if (!query) {
      throw new AppError('Search query required', 400);
    }
    
    // Verify user is participant
    const job = await Job.findById(jobId);
    if (!job) {
      throw new AppError('Job not found', 404);
    }
    
    const isParticipant = 
      job.customerId.toString() === userId ||
      job.workerId?.toString() === userId ||
      job.contractorId?.toString() === userId;
    
    if (!isParticipant && req.user.role !== 'admin') {
      throw new AppError('Not authorized', 403);
    }
    
    const messages = await Message.find({
      jobId,
      message: { $regex: query, $options: 'i' }
    })
    .populate('senderId', 'name profileImage')
    .sort({ createdAt: -1 })
    .limit(50);
    
    res.json({
      success: true,
      count: messages.length,
      messages
    });
  } catch (error) {
    console.error('Error in searchMessages:', error);
    throw new AppError('Failed to search messages', 500);
  }
});

// Get chat participants for a job
export const getChatParticipants = asyncHandler(async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    
    const job = await Job.findById(jobId)
      .populate('customerId', 'name email phone profileImage role')
      .populate('workerId', 'name email phone profileImage role')
      .populate('contractorId', 'name email phone profileImage role');
    
    if (!job) {
      throw new AppError('Job not found', 404);
    }
    
    const participants = [];
    
    if (job.customerId) {
      participants.push(job.customerId);
    }
    if (job.workerId) {
      participants.push(job.workerId);
    }
    if (job.contractorId) {
      participants.push(job.contractorId);
    }
    
    res.json({
      success: true,
      participants,
      job: {
        id: job._id,
        title: job.title,
        status: job.status
      }
    });
  } catch (error) {
    console.error('Error in getChatParticipants:', error);
    throw new AppError('Failed to fetch participants', 500);
  }
});