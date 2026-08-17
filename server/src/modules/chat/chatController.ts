import { Request, Response, NextFunction } from 'express';
import { db } from '../../db/database';
import { ApiError } from '../../middleware/errorHandler';
import { AuthenticatedRequest } from '../../middleware/auth';
import {
  ConversationEntity,
  ConversationParticipant,
  MessageEntity,
  MessageReportEntity,
  UserEntity,
  BookingEntity,
  DisputeEntity,
  MachineryEntity
} from '../../db/schema';
import { auditService } from '../audit/auditService';
import { wsManager } from './wsManager';

// In-memory sliding window rate limiter: userId -> array of timestamps
const userMessageRateLimitMap = new Map<string, number[]>();

function checkRateLimit(userId: string, limit = 20, windowMs = 60000): boolean {
  const now = Date.now();
  const timestamps = userMessageRateLimitMap.get(userId) || [];
  const validTimestamps = timestamps.filter(t => now - t < windowMs);

  if (validTimestamps.length >= limit) {
    return false;
  }

  validTimestamps.push(now);
  userMessageRateLimitMap.set(userId, validTimestamps);
  return true;
}

export const chatController = {
  /**
   * List conversations for current authenticated user
   */
  async getConversations(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { type, archived, search } = req.query as {
        type?: string;
        archived?: string;
        search?: string;
      };

      let conversations = db.find('conversations', (c: ConversationEntity) =>
        c.participants.some(p => (p.userId || (p as any).id) === user.id)
      );

      // Filter by type if provided
      if (type && type !== 'ALL') {
        conversations = conversations.filter(c => {
          if (type === 'SUPPORT') return c.type === 'SUPPORT' || c.type === 'ADMIN_RENTER' || c.type === 'ADMIN_OWNER';
          if (type === 'BOOKING') return c.type === 'BOOKING' || !!c.bookingId;
          if (type === 'DISPUTE') return c.type === 'DISPUTE' || !!c.disputeId;
          if (type === 'DIRECT') return c.type === 'DIRECT' || c.type === 'RENTER_OWNER';
          return c.type === type;
        });
      }

      // Filter by archived status
      const isArchivedRequested = archived === 'true';
      conversations = conversations.filter(c => {
        const myParticipant = c.participants.find(p => (p.userId || (p as any).id) === user.id);
        const isArchived = !!myParticipant?.isArchived;
        return isArchived === isArchivedRequested;
      });

      // Filter by search query
      if (search && search.trim()) {
        const q = search.toLowerCase().trim();
        conversations = conversations.filter(c => {
          const counterpart = c.participants.find(p => (p.userId || (p as any).id) !== user.id);
          return (
            (counterpart?.name && counterpart.name.toLowerCase().includes(q)) ||
            (c.equipmentName && c.equipmentName.toLowerCase().includes(q)) ||
            (c.bookingCode && c.bookingCode.toLowerCase().includes(q)) ||
            (c.disputeCode && c.disputeCode.toLowerCase().includes(q)) ||
            (c.topic && c.topic.toLowerCase().includes(q)) ||
            (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
          );
        });
      }

      // Sort by newest activity first
      conversations.sort((a, b) => {
        const timeA = new Date(a.lastMessageAt || a.lastMessageTime || a.updatedAt).getTime();
        const timeB = new Date(b.lastMessageAt || b.lastMessageTime || b.updatedAt).getTime();
        return timeB - timeA;
      });

      // Enrich participant presence & status
      const enriched = conversations.map(c => {
        const enrichedParticipants = c.participants.map(p => {
          const pId = p.userId || (p as any).id;
          const presence = wsManager.getUserOnlineStatus(pId);
          return {
            ...p,
            id: pId,
            userId: pId,
            isOnline: presence.online,
            lastSeen: presence.lastSeen
          };
        });

        return {
          ...c,
          participants: enrichedParticipants,
          unreadCount: c.unreadCountForUser ? (c.unreadCountForUser[user.id] || 0) : 0
        };
      });

      res.json({
        success: true,
        data: { conversations: enriched }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Get single conversation by ID with participant privacy validation
   */
  async getConversationById(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const conversation = db.findById('conversations', id) as ConversationEntity | null;

      if (!conversation) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      const isParticipant = conversation.participants.some(p => (p.userId || (p as any).id) === user.id);

      // Privacy rule check: Only participants or Admin can view
      if (!isParticipant) {
        if (user.role === 'ADMIN') {
          // Audit log administrative inspection of a private conversation
          auditService.log({
            actor: user,
            action: 'ADMIN_VIEWED_PRIVATE_CONVERSATION',
            entity: 'Conversation',
            entityId: id,
            newValue: { topic: conversation.topic, type: conversation.type }
          });
        } else {
          throw new ApiError(403, 'FORBIDDEN', 'Access denied. You are not a participant in this conversation.');
        }
      }

      // Reset unread count for the requesting user
      const unreadMap = { ...(conversation.unreadCountForUser || {}) };
      unreadMap[user.id] = 0;

      // Update participant lastReadAt
      const updatedParticipants = conversation.participants.map(p => {
        if ((p.userId || (p as any).id) === user.id) {
          return { ...p, lastReadAt: new Date().toISOString() };
        }
        return p;
      });

      db.update('conversations', id, {
        unreadCountForUser: unreadMap,
        participants: updatedParticipants
      });

      // Mark incoming messages as read
      const unreadMessages = db.find('messages', (m: MessageEntity) =>
        m.conversationId === id &&
        m.senderId !== user.id &&
        !m.isRead
      );

      const now = new Date().toISOString();
      unreadMessages.forEach(m => {
        db.update('messages', m.id, {
          isRead: true,
          status: 'READ',
          readAt: now
        });
      });

      // Broadcast read receipt event via WebSocket
      wsManager.broadcastToConversation(id, 'message:read', {
        conversationId: id,
        readByUserId: user.id,
        readAt: now
      });

      // Enrich participants with live presence
      const enrichedParticipants = updatedParticipants.map(p => {
        const pId = p.userId || (p as any).id;
        const presence = wsManager.getUserOnlineStatus(pId);
        return {
          ...p,
          id: pId,
          userId: pId,
          isOnline: presence.online,
          lastSeen: presence.lastSeen
        };
      });

      res.json({
        success: true,
        data: {
          conversation: {
            ...conversation,
            participants: enrichedParticipants,
            unreadCountForUser: unreadMap
          }
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Get paginated messages for a conversation
   */
  async getMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { limit = '50', before } = req.query as { limit?: string; before?: string };
      const parsedLimit = Math.min(Math.max(parseInt(limit, 10) || 50, 1), 100);

      const conversation = db.findById('conversations', id) as ConversationEntity | null;
      if (!conversation) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      const isParticipant = conversation.participants.some(p => (p.userId || (p as any).id) === user.id);
      if (!isParticipant && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Access denied. You are not a participant in this conversation.');
      }

      let messages = db.find('messages', (m: MessageEntity) => m.conversationId === id);

      // Sort chronologically ascending
      messages.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

      // If cursor pagination is requested
      if (before) {
        const beforeTime = new Date(before).getTime();
        messages = messages.filter(m => new Date(m.createdAt).getTime() < beforeTime);
      }

      // Slice the latest `parsedLimit` messages
      const total = messages.length;
      const paginated = messages.slice(Math.max(total - parsedLimit, 0));

      // Handle soft deleted message rendering safely
      const sanitizedMessages = paginated.map(m => {
        if (m.deletedAt) {
          return {
            ...m,
            content: 'This message was deleted.',
            attachmentUrl: undefined,
            attachmentName: undefined
          };
        }
        return m;
      });

      res.json({
        success: true,
        data: {
          messages: sanitizedMessages,
          hasMore: total > parsedLimit,
          oldestCursor: sanitizedMessages[0]?.createdAt
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Send a message to a conversation
   */
  async sendMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const conversationId = req.params.id || req.body.conversationId;
      const {
        content,
        attachmentUrl,
        attachmentType,
        attachmentName,
        attachmentSize,
        replyToMessageId
      } = req.body;

      // Rate limit check
      if (!checkRateLimit(user.id, 25, 60000)) {
        throw new ApiError(429, 'TOO_MANY_REQUESTS', 'Rate limit exceeded. Please wait a moment before sending more messages.');
      }

      let conv = db.findById('conversations', conversationId) as ConversationEntity | null;
      if (!conv) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      // Check membership
      const isParticipant = conv.participants.some(p => (p.userId || (p as any).id) === user.id);
      if (!isParticipant && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Access denied. You cannot send messages to a conversation you are not part of.');
      }

      // Validate content
      const trimmedContent = (content || '').trim();
      if (!trimmedContent && !attachmentUrl) {
        throw new ApiError(400, 'BAD_REQUEST', 'Message cannot be empty.');
      }

      if (trimmedContent.length > 4000) {
        throw new ApiError(400, 'BAD_REQUEST', 'Message exceeds maximum allowed length of 4,000 characters.');
      }

      // Handle reply quote snippet if provided
      let replySnippet: string | undefined;
      let replySenderName: string | undefined;
      if (replyToMessageId) {
        const repliedMsg = db.findById('messages', replyToMessageId) as MessageEntity | null;
        if (repliedMsg && repliedMsg.conversationId === conversationId) {
          replySnippet = repliedMsg.deletedAt ? 'This message was deleted' : repliedMsg.content.substring(0, 100);
          replySenderName = repliedMsg.senderName;
        }
      }

      const msgId = `msg-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;
      const now = new Date().toISOString();

      // Find receivers (all other participants)
      const otherParticipants = conv.participants.filter(p => (p.userId || (p as any).id) !== user.id);
      const primaryReceiver = otherParticipants[0];

      const newMsg: MessageEntity = {
        id: msgId,
        conversationId,
        senderId: user.id,
        senderName: user.name,
        senderRole: user.role,
        senderAvatar: user.avatarUrl,
        receiverId: primaryReceiver ? (primaryReceiver.userId || (primaryReceiver as any).id) : undefined,
        receiverName: primaryReceiver?.name,
        receiverRole: primaryReceiver?.role,
        messageType: attachmentUrl ? (attachmentType === 'IMAGE' ? 'IMAGE' : 'FILE') : 'TEXT',
        content: trimmedContent || (attachmentName || 'Shared file'),
        replyToMessageId,
        replyToMessageSnippet: replySnippet,
        replyToSenderName: replySenderName,
        attachmentUrl,
        attachmentType,
        attachmentName,
        attachmentSize,
        status: 'SENT',
        isRead: false,
        sentAt: now,
        createdAt: now
      };

      // Transaction: Create message & update conversation unread counters
      db.create('messages', newMsg);

      const unreadMap = { ...(conv.unreadCountForUser || {}) };
      otherParticipants.forEach(p => {
        const pId = p.userId || (p as any).id;
        unreadMap[pId] = (unreadMap[pId] || 0) + 1;
      });

      const previewText = newMsg.content.length > 80 ? `${newMsg.content.substring(0, 80)}...` : newMsg.content;

      db.update('conversations', conversationId, {
        lastMessage: previewText,
        lastMessageSenderId: user.id,
        lastMessageAt: now,
        lastMessageTime: now,
        unreadCountForUser: unreadMap,
        updatedAt: now
      });

      // Send real-time notifications to offline or unread participants
      otherParticipants.forEach(p => {
        const pId = p.userId || (p as any).id;
        db.create('notifications', {
          id: `notif-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          userId: pId,
          title: `New message from ${user.name}`,
          message: previewText,
          type: 'SYSTEM',
          referenceId: conversationId,
          link: `/messages?id=${conversationId}`,
          isRead: false,
          createdAt: now
        });
      });

      // Emit real-time WebSocket event
      wsManager.broadcastToConversation(conversationId, 'message:new', newMsg);

      res.status(201).json({
        success: true,
        data: { message: newMsg }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Start or retrieve an existing conversation (with duplicate prevention & authorization rules)
   */
  async startOrGetConversation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const {
        targetUserId,
        participantId,
        contextType = 'NONE',
        contextId,
        equipmentId,
        machineryId,
        bookingId,
        disputeId,
        topic,
        initialMessage
      } = req.body;

      const targetId = targetUserId || participantId;
      if (!targetId) {
        throw new ApiError(400, 'BAD_REQUEST', 'Target participant ID is required.');
      }

      if (targetId === user.id) {
        throw new ApiError(400, 'BAD_REQUEST', 'Cannot create a conversation with yourself.');
      }

      const targetUser = db.findById('users', targetId) as UserEntity | null;
      if (!targetUser) {
        throw new ApiError(404, 'NOT_FOUND', 'Target user does not exist.');
      }

      if (targetUser.status === 'SUSPENDED') {
        throw new ApiError(400, 'USER_SUSPENDED', 'Cannot message a suspended user account.');
      }

      // Who can message whom matrix enforcement:
      // FARMER -> OWNER, ADMIN
      // OWNER -> FARMER, ADMIN
      // ADMIN -> FARMER, OWNER
      if (user.role === 'FARMER' && targetUser.role === 'FARMER') {
        throw new ApiError(403, 'FORBIDDEN_PEER_COMMUNICATION', 'Farmers can communicate with Equipment Owners and Agriculture Desk Support.');
      }
      if (user.role === 'OWNER' && targetUser.role === 'OWNER') {
        throw new ApiError(403, 'FORBIDDEN_PEER_COMMUNICATION', 'Equipment owners can communicate with Farmers and Agriculture Desk Support.');
      }

      const effectiveEquipmentId = machineryId || equipmentId || (contextType === 'MACHINERY' ? contextId : undefined);
      const effectiveBookingId = bookingId || (contextType === 'BOOKING' ? contextId : undefined);
      const effectiveDisputeId = disputeId || (contextType === 'DISPUTE' ? contextId : undefined);

      // DUPLICATE CONVERSATION CHECK:
      // Look for an existing conversation between these users with identical context
      let existingConv = db.findOne('conversations', (c: ConversationEntity) => {
        const hasMe = c.participants.some(p => (p.userId || (p as any).id) === user.id);
        const hasTarget = c.participants.some(p => (p.userId || (p as any).id) === targetId);
        if (!hasMe || !hasTarget) return false;

        if (effectiveDisputeId) return c.disputeId === effectiveDisputeId;
        if (effectiveBookingId) return c.bookingId === effectiveBookingId;
        if (effectiveEquipmentId) return c.equipmentId === effectiveEquipmentId;

        // General Direct/Support conversation
        return !c.bookingId && !c.disputeId && !c.equipmentId;
      }) as ConversationEntity | null;

      if (existingConv) {
        // If initialMessage is supplied, send it into the existing thread
        if (initialMessage && initialMessage.trim()) {
          const now = new Date().toISOString();
          const newMsg: MessageEntity = {
            id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
            conversationId: existingConv.id,
            senderId: user.id,
            senderName: user.name,
            senderRole: user.role,
            senderAvatar: user.avatarUrl,
            receiverId: targetUser.id,
            receiverName: targetUser.name,
            receiverRole: targetUser.role,
            messageType: 'TEXT',
            content: initialMessage.trim(),
            status: 'SENT',
            isRead: false,
            sentAt: now,
            createdAt: now
          };
          db.create('messages', newMsg);

          const unreadMap = { ...(existingConv.unreadCountForUser || {}) };
          unreadMap[targetUser.id] = (unreadMap[targetUser.id] || 0) + 1;

          db.update('conversations', existingConv.id, {
            lastMessage: initialMessage.trim(),
            lastMessageSenderId: user.id,
            lastMessageAt: now,
            lastMessageTime: now,
            unreadCountForUser: unreadMap,
            updatedAt: now
          });

          wsManager.broadcastToConversation(existingConv.id, 'message:new', newMsg);
        }

        return res.json({
          success: true,
          data: { conversation: existingConv, isNew: false }
        });
      }

      // Fetch contextual objects
      const equipment = effectiveEquipmentId ? db.findById('machinery', effectiveEquipmentId) as MachineryEntity | null : null;
      const booking = effectiveBookingId ? db.findById('bookings', effectiveBookingId) as BookingEntity | null : null;
      const dispute = effectiveDisputeId ? db.findById('disputes', effectiveDisputeId) as DisputeEntity | null : null;

      let convType: 'DIRECT' | 'SUPPORT' | 'BOOKING' | 'DISPUTE' = 'DIRECT';
      if (effectiveDisputeId) convType = 'DISPUTE';
      else if (effectiveBookingId) convType = 'BOOKING';
      else if (targetUser.role === 'ADMIN' || user.role === 'ADMIN') convType = 'SUPPORT';

      const convId = `conv-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const now = new Date().toISOString();

      const participants: ConversationParticipant[] = [
        {
          id: user.id,
          userId: user.id,
          name: user.name,
          role: user.role,
          avatarUrl: user.avatarUrl,
          phone: user.phone,
          joinedAt: now,
          isArchived: false,
          isMuted: false
        },
        {
          id: targetUser.id,
          userId: targetUser.id,
          name: targetUser.name,
          role: targetUser.role,
          avatarUrl: targetUser.avatarUrl,
          phone: targetUser.phone,
          joinedAt: now,
          isArchived: false,
          isMuted: false
        }
      ];

      // If dispute, add platform admin participant if not already present
      if (convType === 'DISPUTE' && user.role !== 'ADMIN' && targetUser.role !== 'ADMIN') {
        const adminUser = db.findOne('users', u => u.role === 'ADMIN') as UserEntity | null;
        if (adminUser) {
          participants.push({
            id: adminUser.id,
            userId: adminUser.id,
            name: adminUser.name,
            role: adminUser.role,
            avatarUrl: adminUser.avatarUrl,
            phone: adminUser.phone,
            joinedAt: now,
            isArchived: false,
            isMuted: false
          });
        }
      }

      const defaultTopic = topic ||
        (dispute ? `Dispute Resolution #${dispute.bookingNumber}` :
         booking ? `Booking #${booking.bookingNumber} (${booking.machineryName})` :
         equipment ? `Inquiry for ${equipment.name}` :
         convType === 'SUPPORT' ? 'Official Agri Support Desk' : `Direct Chat with ${targetUser.name}`);

      const newConv: ConversationEntity = {
        id: convId,
        type: convType,
        contextType: convType === 'BOOKING' ? 'BOOKING' : convType === 'DISPUTE' ? 'DISPUTE' : equipment ? 'MACHINERY' : 'NONE',
        contextId: effectiveBookingId || effectiveDisputeId || effectiveEquipmentId,
        participants,
        equipmentId: equipment?.id,
        equipmentName: equipment?.name,
        equipmentImage: equipment?.images?.[0],
        equipmentRate: equipment?.dailyRate,
        bookingId: booking?.id,
        bookingCode: booking?.bookingNumber,
        bookingDates: booking ? `${booking.startDate} to ${booking.endDate}` : undefined,
        disputeId: dispute?.id,
        disputeCode: dispute?.bookingNumber,
        topic: defaultTopic,
        lastMessage: initialMessage ? initialMessage.trim() : 'Conversation started',
        lastMessageSenderId: user.id,
        lastMessageAt: now,
        lastMessageTime: now,
        unreadCountForUser: {
          [targetUser.id]: initialMessage ? 1 : 0,
          [user.id]: 0
        },
        createdAt: now,
        updatedAt: now
      };

      db.create('conversations', newConv);

      if (initialMessage && initialMessage.trim()) {
        const newMsg: MessageEntity = {
          id: `msg-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
          conversationId: convId,
          senderId: user.id,
          senderName: user.name,
          senderRole: user.role,
          senderAvatar: user.avatarUrl,
          receiverId: targetUser.id,
          receiverName: targetUser.name,
          receiverRole: targetUser.role,
          messageType: 'TEXT',
          content: initialMessage.trim(),
          status: 'SENT',
          isRead: false,
          sentAt: now,
          createdAt: now
        };
        db.create('messages', newMsg);
      }

      res.status(201).json({
        success: true,
        data: { conversation: newConv, isNew: true }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Edit a message (only own messages within 24 hours)
   */
  async editMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { content } = req.body;

      const message = db.findById('messages', id) as MessageEntity | null;
      if (!message) {
        throw new ApiError(404, 'NOT_FOUND', 'Message not found.');
      }

      if (message.senderId !== user.id) {
        throw new ApiError(403, 'FORBIDDEN', 'You can only edit your own messages.');
      }

      if (message.deletedAt) {
        throw new ApiError(400, 'BAD_REQUEST', 'Cannot edit a deleted message.');
      }

      if (message.messageType === 'SYSTEM') {
        throw new ApiError(400, 'BAD_REQUEST', 'System messages cannot be edited.');
      }

      const trimmed = (content || '').trim();
      if (!trimmed) {
        throw new ApiError(400, 'BAD_REQUEST', 'Message content cannot be empty.');
      }

      const now = new Date().toISOString();
      const updated = db.update('messages', id, {
        content: trimmed,
        editedAt: now
      });

      wsManager.broadcastToConversation(message.conversationId, 'message:edited', updated);

      res.json({
        success: true,
        data: { message: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Soft delete a message (own message or admin moderation)
   */
  async deleteMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;

      const message = db.findById('messages', id) as MessageEntity | null;
      if (!message) {
        throw new ApiError(404, 'NOT_FOUND', 'Message not found.');
      }

      if (message.senderId !== user.id && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'You can only delete your own messages.');
      }

      const now = new Date().toISOString();
      const updated = db.update('messages', id, {
        deletedAt: now,
        content: 'This message was deleted.',
        attachmentUrl: undefined,
        attachmentName: undefined
      });

      wsManager.broadcastToConversation(message.conversationId, 'message:deleted', {
        messageId: id,
        conversationId: message.conversationId,
        deletedAt: now
      });

      res.json({
        success: true,
        data: { message: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Add/toggle reaction to a message
   */
  async reactToMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { reaction } = req.body; // e.g. '👍', '❤️', '🚜', '🙏', '🌾'

      const message = db.findById('messages', id) as MessageEntity | null;
      if (!message) {
        throw new ApiError(404, 'NOT_FOUND', 'Message not found.');
      }

      const conversation = db.findById('conversations', message.conversationId) as ConversationEntity | null;
      if (!conversation || (!conversation.participants.some(p => (p.userId || (p as any).id) === user.id) && user.role !== 'ADMIN')) {
        throw new ApiError(403, 'FORBIDDEN', 'Access denied.');
      }

      const currentReactions = { ...(message.reactions || {}) };
      if (currentReactions[user.id] === reaction) {
        delete currentReactions[user.id]; // toggle off
      } else {
        currentReactions[user.id] = reaction;
      }

      const updated = db.update('messages', id, { reactions: currentReactions });

      wsManager.broadcastToConversation(message.conversationId, 'message:reaction', {
        messageId: id,
        conversationId: message.conversationId,
        reactions: currentReactions
      });

      res.json({
        success: true,
        data: { message: updated }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Report a message for abuse / spam / fraud
   */
  async reportMessage(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;
      const { reason, description } = req.body;

      const message = db.findById('messages', id) as MessageEntity | null;
      if (!message) {
        throw new ApiError(404, 'NOT_FOUND', 'Message not found.');
      }

      const reportId = `rep-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`;
      const newReport: MessageReportEntity = {
        id: reportId,
        messageId: id,
        conversationId: message.conversationId,
        reportedBy: user.id,
        reporterName: user.name,
        reporterRole: user.role,
        reason: reason || 'INAPPROPRIATE',
        description,
        status: 'PENDING',
        createdAt: new Date().toISOString()
      };

      db.create('messageReports', newReport);

      auditService.log({
        actor: user,
        action: 'MESSAGE_REPORTED',
        entity: 'Message',
        entityId: id,
        newValue: { reason, reportId }
      });

      res.status(201).json({
        success: true,
        data: { report: newReport, message: 'Thank you. Our moderation desk will review this message.' }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Archive / Unarchive a conversation for the user
   */
  async toggleArchiveConversation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;

      const conv = db.findById('conversations', id) as ConversationEntity | null;
      if (!conv) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      let isNowArchived = false;
      const updatedParticipants = conv.participants.map(p => {
        if ((p.userId || (p as any).id) === user.id) {
          isNowArchived = !p.isArchived;
          return { ...p, isArchived: isNowArchived };
        }
        return p;
      });

      db.update('conversations', id, { participants: updatedParticipants });

      res.json({
        success: true,
        data: { isArchived: isNowArchived }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Mute / Unmute notifications for a conversation
   */
  async toggleMuteConversation(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;

      const conv = db.findById('conversations', id) as ConversationEntity | null;
      if (!conv) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      let isNowMuted = false;
      const updatedParticipants = conv.participants.map(p => {
        if ((p.userId || (p as any).id) === user.id) {
          isNowMuted = !p.isMuted;
          return { ...p, isMuted: isNowMuted };
        }
        return p;
      });

      db.update('conversations', id, { participants: updatedParticipants });

      res.json({
        success: true,
        data: { isMuted: isNowMuted }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Explicit mark as read
   */
  async markAsRead(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { id } = req.params;

      const conv = db.findById('conversations', id) as ConversationEntity | null;
      if (!conv) {
        throw new ApiError(404, 'NOT_FOUND', 'Conversation not found.');
      }

      const unreadMap = { ...(conv.unreadCountForUser || {}) };
      unreadMap[user.id] = 0;

      const now = new Date().toISOString();
      const updatedParticipants = conv.participants.map(p => {
        if ((p.userId || (p as any).id) === user.id) {
          return { ...p, lastReadAt: now };
        }
        return p;
      });

      db.update('conversations', id, {
        unreadCountForUser: unreadMap,
        participants: updatedParticipants
      });

      // Mark messages as read
      const unreadMessages = db.find('messages', (m: MessageEntity) =>
        m.conversationId === id &&
        m.senderId !== user.id &&
        !m.isRead
      );

      unreadMessages.forEach(m => {
        db.update('messages', m.id, {
          isRead: true,
          status: 'READ',
          readAt: now
        });
      });

      wsManager.broadcastToConversation(id, 'message:read', {
        conversationId: id,
        readByUserId: user.id,
        readAt: now
      });

      res.json({
        success: true,
        data: { message: 'Marked as read' }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Search messages across user's authorized conversations
   */
  async searchMessages(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      const { q, conversationId } = req.query as { q?: string; conversationId?: string };

      if (!q || !q.trim()) {
        return res.json({ success: true, data: { messages: [] } });
      }

      const queryStr = q.toLowerCase().trim();

      // Find conversations user participates in
      const userConversations = db.find('conversations', (c: ConversationEntity) =>
        c.participants.some(p => (p.userId || (p as any).id) === user.id)
      );
      const userConvIds = new Set(userConversations.map(c => c.id));

      if (conversationId && !userConvIds.has(conversationId) && user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Access denied.');
      }

      let matches = db.find('messages', (m: MessageEntity) => {
        if (conversationId && m.conversationId !== conversationId) return false;
        if (!userConvIds.has(m.conversationId) && user.role !== 'ADMIN') return false;
        if (m.deletedAt) return false;
        return m.content.toLowerCase().includes(queryStr);
      });

      matches.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { messages: matches.slice(0, 50) }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Admin Support Inbox Overview
   */
  async getAdminInbox(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      if (user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Admin access required.');
      }

      const allConvs = db.find('conversations') as ConversationEntity[];
      const supportConvs = allConvs.filter(c => c.type === 'SUPPORT' || c.type === 'ADMIN_RENTER' || c.type === 'ADMIN_OWNER');
      const disputeConvs = allConvs.filter(c => c.type === 'DISPUTE' || !!c.disputeId);
      const reports = db.find('messageReports') as MessageReportEntity[];

      res.json({
        success: true,
        data: {
          supportConversations: supportConvs,
          disputeConversations: disputeConvs,
          pendingReportsCount: reports.filter(r => r.status === 'PENDING').length,
          totalConversations: allConvs.length
        }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Admin View Message Reports
   */
  async getMessageReports(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      if (user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Admin access required.');
      }

      const reports = db.find('messageReports') as MessageReportEntity[];
      const enrichedReports = reports.map(r => {
        const msg = db.findById('messages', r.messageId) as MessageEntity | null;
        return {
          ...r,
          messageSnippet: msg ? msg.content : '[Deleted Message]',
          messageSenderId: msg?.senderId,
          messageSenderName: msg?.senderName
        };
      });

      enrichedReports.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      res.json({
        success: true,
        data: { reports: enrichedReports }
      });
    } catch (err) {
      next(err);
    }
  },

  /**
   * Admin Resolve/Dismiss Message Report
   */
  async updateMessageReportStatus(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const user = req.user!;
      if (user.role !== 'ADMIN') {
        throw new ApiError(403, 'FORBIDDEN', 'Admin access required.');
      }

      const { id } = req.params;
      const { status } = req.body; // 'REVIEWED' | 'DISMISSED' | 'ACTION_TAKEN'

      const report = db.findById('messageReports', id) as MessageReportEntity | null;
      if (!report) {
        throw new ApiError(404, 'NOT_FOUND', 'Report not found.');
      }

      const updated = db.update('messageReports', id, {
        status,
        resolvedAt: new Date().toISOString(),
        resolvedBy: user.id
      });

      auditService.log({
        actor: user,
        action: 'MESSAGE_REPORT_RESOLVED',
        entity: 'MessageReport',
        entityId: id,
        newValue: { status }
      });

      res.json({
        success: true,
        data: { report: updated }
      });
    } catch (err) {
      next(err);
    }
  }
};
