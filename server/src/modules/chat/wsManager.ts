import { Server as HttpServer } from 'http';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import { ENV } from '../../config/env';
import { db } from '../../db/database';
import { ConversationEntity, UserEntity } from '../../db/schema';

interface AuthenticatedSocket extends WebSocket {
  userId?: string;
  userRole?: string;
  userName?: string;
  isAlive?: boolean;
}

class WebSocketManager {
  private wss: WebSocketServer | null = null;
  // Map of userId -> Set of active WebSockets (to support multi-tab/devices)
  private userSockets: Map<string, Set<AuthenticatedSocket>> = new Map();
  // Map of conversationId -> Set of active WebSockets in that room
  private conversationRooms: Map<string, Set<AuthenticatedSocket>> = new Map();

  public init(server: HttpServer) {
    this.wss = new WebSocketServer({ server, path: '/ws/chat' });

    this.wss.on('connection', (ws: AuthenticatedSocket, req) => {
      ws.isAlive = true;

      // Handle ping/pong heartbeats
      ws.on('pong', () => {
        ws.isAlive = true;
      });

      // Parse token from query string (e.g. /ws/chat?token=...)
      let token: string | null = null;
      try {
        const url = new URL(req.url || '', `http://${req.headers.host || 'localhost'}`);
        token = url.searchParams.get('token');
      } catch {
        token = null;
      }

      if (token) {
        this.authenticateSocket(ws, token);
      }

      ws.on('message', (rawData) => {
        try {
          const messageStr = rawData.toString();
          const parsed = JSON.parse(messageStr);
          this.handleSocketMessage(ws, parsed);
        } catch (err) {
          console.error('[WebSocket] Error parsing incoming message:', err);
        }
      });

      ws.on('close', () => {
        this.handleSocketClose(ws);
      });

      ws.on('error', (err) => {
        console.error('[WebSocket] Socket error:', err);
        this.handleSocketClose(ws);
      });
    });

    // Setup periodic ping to detect dead connections
    const interval = setInterval(() => {
      if (!this.wss) return;
      this.wss.clients.forEach((wsClient) => {
        const client = wsClient as AuthenticatedSocket;
        if (client.isAlive === false) {
          client.terminate();
          return;
        }
        client.isAlive = false;
        client.ping();
      });
    }, 30000);

    this.wss.on('close', () => {
      clearInterval(interval);
    });

    console.log('⚡ Real-time WebSocket Messaging Engine initialized on /ws/chat');
  }

  private authenticateSocket(ws: AuthenticatedSocket, token: string) {
    try {
      const decoded = jwt.verify(token, ENV.JWT_SECRET) as any;
      ws.userId = decoded.userId || decoded.id;
      ws.userRole = decoded.role;
      ws.userName = decoded.name;

      if (ws.userId) {
        if (!this.userSockets.has(ws.userId)) {
          this.userSockets.set(ws.userId, new Set());
        }
        this.userSockets.get(ws.userId)!.add(ws);

        // Update user lastSeen and active presence
        const user = db.findById('users', ws.userId);
        if (user) {
          db.update('users', ws.userId, { lastLoginAt: new Date().toISOString() });
        }

        this.send(ws, 'auth_success', {
          userId: ws.userId,
          name: ws.userName,
          role: ws.userRole
        });

        // Broadcast presence
        this.broadcastGlobal('presence:update', {
          userId: ws.userId,
          online: true,
          lastSeen: new Date().toISOString()
        });
      }
    } catch (err) {
      this.send(ws, 'auth_error', { message: 'Invalid authentication token' });
      ws.close(4001, 'Authentication failed');
    }
  }

  private handleSocketMessage(ws: AuthenticatedSocket, data: any) {
    const { type, payload } = data;

    // If client sends auth token explicitly
    if (type === 'auth' && payload?.token) {
      this.authenticateSocket(ws, payload.token);
      return;
    }

    if (!ws.userId) {
      this.send(ws, 'error', { message: 'Unauthorized. Please authenticate first.' });
      return;
    }

    switch (type) {
      case 'join_conversation': {
        const { conversationId } = payload || {};
        if (!conversationId) return;

        const conv = db.findById('conversations', conversationId) as ConversationEntity | null;
        if (!conv) {
          this.send(ws, 'error', { message: 'Conversation not found.' });
          return;
        }

        // Authorization check: participant or admin
        const isParticipant = conv.participants.some(p => (p.userId || (p as any).id) === ws.userId);
        if (!isParticipant && ws.userRole !== 'ADMIN') {
          this.send(ws, 'error', { message: 'Forbidden. You are not a participant in this conversation.' });
          return;
        }

        if (!this.conversationRooms.has(conversationId)) {
          this.conversationRooms.set(conversationId, new Set());
        }
        this.conversationRooms.get(conversationId)!.add(ws);
        this.send(ws, 'joined_conversation', { conversationId });
        break;
      }

      case 'leave_conversation': {
        const { conversationId } = payload || {};
        if (conversationId && this.conversationRooms.has(conversationId)) {
          this.conversationRooms.get(conversationId)!.delete(ws);
          this.send(ws, 'left_conversation', { conversationId });
        }
        break;
      }

      case 'typing_start': {
        const { conversationId } = payload || {};
        if (conversationId && this.conversationRooms.has(conversationId)) {
          this.broadcastToRoom(conversationId, 'typing:start', {
            conversationId,
            userId: ws.userId,
            userName: ws.userName
          }, ws); // Don't echo to sender
        }
        break;
      }

      case 'typing_stop': {
        const { conversationId } = payload || {};
        if (conversationId && this.conversationRooms.has(conversationId)) {
          this.broadcastToRoom(conversationId, 'typing:stop', {
            conversationId,
            userId: ws.userId
          }, ws);
        }
        break;
      }

      case 'presence_ping': {
        this.send(ws, 'presence_pong', {
          userId: ws.userId,
          timestamp: new Date().toISOString()
        });
        break;
      }

      default:
        break;
    }
  }

  private handleSocketClose(ws: AuthenticatedSocket) {
    if (ws.userId && this.userSockets.has(ws.userId)) {
      const userSet = this.userSockets.get(ws.userId)!;
      userSet.delete(ws);
      if (userSet.size === 0) {
        this.userSockets.delete(ws.userId);
        // User is completely offline across all tabs
        const lastSeen = new Date().toISOString();
        db.update('users', ws.userId, { lastLoginAt: lastSeen });
        this.broadcastGlobal('presence:update', {
          userId: ws.userId,
          online: false,
          lastSeen
        });
      }
    }

    // Clean up room subscriptions
    this.conversationRooms.forEach((roomSet) => {
      roomSet.delete(ws);
    });
  }

  public broadcastToConversation(conversationId: string, event: string, data: any) {
    // 1. Send to sockets currently inside the conversation room
    this.broadcastToRoom(conversationId, event, data);

    // 2. Also notify all participants (even if not inside this specific room, e.g. on sidebar or dashboard)
    const conv = db.findById('conversations', conversationId) as ConversationEntity | null;
    if (conv && conv.participants) {
      conv.participants.forEach((p) => {
        const participantId = p.userId || (p as any).id;
        this.sendToUser(participantId, 'conversation:updated', {
          conversationId,
          event,
          data
        });
      });
    }
  }

  public broadcastToRoom(conversationId: string, event: string, data: any, excludeSocket?: AuthenticatedSocket) {
    const room = this.conversationRooms.get(conversationId);
    if (!room) return;

    const payloadStr = JSON.stringify({ event, data });
    room.forEach((client) => {
      if (client !== excludeSocket && client.readyState === WebSocket.OPEN) {
        client.send(payloadStr);
      }
    });
  }

  public sendToUser(userId: string, event: string, data: any) {
    const sockets = this.userSockets.get(userId);
    if (!sockets) return;

    const payloadStr = JSON.stringify({ event, data });
    sockets.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payloadStr);
      }
    });
  }

  public broadcastGlobal(event: string, data: any) {
    if (!this.wss) return;
    const payloadStr = JSON.stringify({ event, data });
    this.wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payloadStr);
      }
    });
  }

  public isUserOnline(userId: string): boolean {
    const sockets = this.userSockets.get(userId);
    return !!sockets && sockets.size > 0;
  }

  public getUserOnlineStatus(userId: string): { online: boolean; lastSeen?: string } {
    const online = this.isUserOnline(userId);
    const user = db.findById('users', userId);
    return {
      online,
      lastSeen: user?.lastLoginAt || (user as any)?.updatedAt
    };
  }

  private send(ws: WebSocket, event: string, data: any) {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify({ event, data }));
    }
  }
}

export const wsManager = new WebSocketManager();
