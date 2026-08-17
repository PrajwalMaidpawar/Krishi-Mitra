import { Router } from 'express';
import { chatController } from './chatController';
import { authenticateToken, requireRole } from '../../middleware/auth';

const router = Router();

// Conversation management
router.get('/conversations', authenticateToken, chatController.getConversations);
router.post('/conversations', authenticateToken, chatController.startOrGetConversation);
router.post('/start', authenticateToken, chatController.startOrGetConversation);
router.get('/conversations/:id', authenticateToken, chatController.getConversationById);
router.patch('/conversations/:id/read', authenticateToken, chatController.markAsRead);
router.post('/conversations/:id/archive', authenticateToken, chatController.toggleArchiveConversation);
router.patch('/conversations/:id/mute', authenticateToken, chatController.toggleMuteConversation);

// Message management
router.get('/conversations/:id/messages', authenticateToken, chatController.getMessages);
router.post('/conversations/:id/messages', authenticateToken, chatController.sendMessage);
router.post('/messages', authenticateToken, chatController.sendMessage);
router.patch('/messages/:id', authenticateToken, chatController.editMessage);
router.delete('/messages/:id', authenticateToken, chatController.deleteMessage);
router.post('/messages/:id/reaction', authenticateToken, chatController.reactToMessage);
router.post('/messages/:id/report', authenticateToken, chatController.reportMessage);

// Search
router.get('/search', authenticateToken, chatController.searchMessages);

// Admin Support Desk & Moderation
router.get('/admin/inbox', authenticateToken, requireRole('ADMIN'), chatController.getAdminInbox);
router.get('/admin/reports', authenticateToken, requireRole('ADMIN'), chatController.getMessageReports);
router.patch('/admin/reports/:id', authenticateToken, requireRole('ADMIN'), chatController.updateMessageReportStatus);

export default router;
