// backend/src/index.ts
import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import mongoose from 'mongoose';
import { createServer } from 'http';
import { Server } from 'socket.io';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import authRoutes from './routes/authRoutes.js';
import userRoutes from './routes/userRoutes.js';
import jobRoutes from './routes/jobRoutes.js';
import chatRoutes from './routes/chatRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import contractorRoutes from './routes/contractorRoutes.js';
import { errorHandler, notFound, rateLimitError } from './middleware/errorHandler.js';
import { Message } from './models/Message.js';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Socket.io setup
const io = new Server(httpServer, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
    credentials: true
  }
});

app.set('io', io);

// Socket.io connection handling
io.on('connection', (socket) => {
  console.log('User connected:', socket.id);
  
  // Join user to their personal room
  socket.on('join-user', (userId: string) => {
    socket.join(userId);
    console.log(`User ${userId} joined their personal room`);
  });
  
  // Backward compatibility or alternative naming
  socket.on('join-room', (userId: string) => {
    socket.join(userId);
    console.log(`User ${userId} joined room`);
  });
  
  socket.on('join-job-room', (jobId: string) => {
    socket.join(`job_${jobId}`);
    console.log(`Socket ${socket.id} joined job room: ${jobId}`);
  });
  
  socket.on('send-message', async (data) => {
    try {
      const { jobId, senderId, receiverId, message, attachments } = data;
      
      // Store in database
      const newMessage = new Message({
        jobId,
        senderId,
        receiverId,
        message: message || '',
        attachments: attachments || [],
        read: false
      });
      
      await newMessage.save();
      await newMessage.populate('senderId', 'name profileImage role');
      
      // Emit to receiver's personal room
      io.to(receiverId).emit('receive-message', newMessage);
      
      // Also emit to job room for any other participants
      io.to(`job_${jobId}`).emit('job-message', newMessage);
      
      // Confirm to sender
      socket.emit('message-sent', { success: true, message: newMessage });
    } catch (error) {
      console.error('Socket send-message error:', error);
      socket.emit('message-error', { error: 'Failed to send message' });
    }
  });
  
  socket.on('typing', (data) => {
    socket.to(data.receiverId).emit('user-typing', {
      userId: data.userId,
      isTyping: data.isTyping
    });
  });
  
  socket.on('mark-read', async (data) => {
    try {
      const { messageIds } = data;
      await Message.updateMany(
        { _id: { $in: messageIds } },
        { read: true }
      );
    } catch (error) {
      console.error('Socket mark-read error:', error);
    }
  });
  
  socket.on('disconnect', () => {
    console.log('User disconnected:', socket.id);
  });
});

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  handler: rateLimitError,
  standardHeaders: true,
  legacyHeaders: false,
});

// Global Middleware
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Request logging middleware
app.use((req, res, next) => {
  if (req.path !== '/health') {
    console.log(`${req.method} ${req.path} - ${req.ip}`);
  }
  next();
});

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/contractor', contractorRoutes);

// Apply rate limiting to all API routes after they are defined (or before if you want it global)
// Usually better to apply to auth routes specifically if they are sensitive
app.use('/api/', limiter);

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'OK', 
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// 404 handler
app.use(notFound);

// Global error handler
app.use(errorHandler);

// Database connection
mongoose.connect(process.env.MONGODB_URI!)
  .then(() => {
    console.log('✅ MongoDB connected successfully');
  })
  .catch(err => {
    console.error('❌ MongoDB connection error:', err);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('Unhandled Rejection:', err);
  httpServer.close(() => process.exit(1));
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('Uncaught Exception:', err);
  process.exit(1);
});

const PORT = process.env.PORT || 5000;
httpServer.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});