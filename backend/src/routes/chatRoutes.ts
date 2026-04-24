// backend/src/routes/chatRoutes.ts
import express from 'express';
import { authenticate } from '../middleware/auth.js';
import {
  getConversations,
  markAsRead,
  markConversationAsRead,
  deleteMessage,
  getUnreadCount,
  sendAttachment,
  searchMessages,
  getChatParticipants,
  getMessages,
  sendMessage
} from '../controllers/chatController.js';
import { uploadMultiple } from '../middleware/upload.js';

const router = express.Router();

router.use(authenticate);

// List and analytics
router.get('/conversations', getConversations);
router.get('/unread-count', getUnreadCount);

// Job-specific chat
router.get('/job/:jobId', getMessages);
router.get('/job/:jobId/participants', getChatParticipants);
router.get('/job/:jobId/search', searchMessages);
router.put('/job/:jobId/read-all', markConversationAsRead);

// Message operations
router.post('/send', sendMessage);
router.post('/attachment', uploadMultiple('attachments', 5), sendAttachment);
router.put('/:messageId/read', markAsRead);
router.delete('/:messageId', deleteMessage);

export default router;