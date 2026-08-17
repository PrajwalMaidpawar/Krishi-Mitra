type SocketEventCallback = (data: any) => void;

class WebSocketClient {
  private socket: WebSocket | null = null;
  private listeners: Map<string, Set<SocketEventCallback>> = new Map();
  private reconnectTimer: any = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private isExplicitlyClosed = false;
  private activeRoomId: string | null = null;
  private typingTimeout: any = null;
  public isConnected = false;

  constructor() {
    // Auto-listen to auth changes or window visibility
    if (typeof window !== 'undefined') {
      window.addEventListener('storage', (e) => {
        if (e.key === 'km_auth_token') {
          if (e.newValue) {
            this.connect();
          } else {
            this.disconnect();
          }
        }
      });
    }
  }

  public connect(tokenOverride?: string) {
    if (typeof window === 'undefined') return;

    const token = tokenOverride || localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
    if (!token) {
      return;
    }

    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.isExplicitlyClosed = false;

    try {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const host = window.location.host;
      const wsUrl = `${protocol}//${host}/ws/chat?token=${encodeURIComponent(token)}`;

      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        this.emitLocal('connection_change', { connected: true });

        // If previously inside a room, rejoin
        if (this.activeRoomId) {
          this.joinConversation(this.activeRoomId);
        }
      };

      this.socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          if (parsed.event) {
            this.emitLocal(parsed.event, parsed.data);
          }
        } catch (err) {
          console.error('[WebSocketClient] Error parsing message:', err);
        }
      };

      this.socket.onclose = () => {
        this.isConnected = false;
        this.emitLocal('connection_change', { connected: false });
        if (!this.isExplicitlyClosed) {
          this.scheduleReconnect();
        }
      };

      this.socket.onerror = () => {
        // Silently handle WS fallback when running in static client mode
      };
    } catch {
      this.scheduleReconnect();
    }
  }

  public disconnect() {
    this.isExplicitlyClosed = true;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
    this.isConnected = false;
    this.emitLocal('connection_change', { connected: false });
  }

  private scheduleReconnect() {
    if (this.isExplicitlyClosed || this.reconnectAttempts >= this.maxReconnectAttempts) return;
    if (this.reconnectTimer) return;

    this.reconnectAttempts++;
    const delay = Math.min(1000 * Math.pow(1.5, this.reconnectAttempts), 15000);

    this.reconnectTimer = setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, delay);
  }

  public joinConversation(conversationId: string) {
    this.activeRoomId = conversationId;
    this.send('join_conversation', { conversationId });
  }

  public leaveConversation(conversationId: string) {
    if (this.activeRoomId === conversationId) {
      this.activeRoomId = null;
    }
    this.send('leave_conversation', { conversationId });
  }

  public sendTyping(conversationId: string) {
    this.send('typing_start', { conversationId });
    if (this.typingTimeout) clearTimeout(this.typingTimeout);
    this.typingTimeout = setTimeout(() => {
      this.send('typing_stop', { conversationId });
    }, 2500);
  }

  public stopTyping(conversationId: string) {
    if (this.typingTimeout) {
      clearTimeout(this.typingTimeout);
      this.typingTimeout = null;
    }
    this.send('typing_stop', { conversationId });
  }

  private send(type: string, payload: any) {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify({ type, payload }));
    }
  }

  public on(event: string, callback: SocketEventCallback) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(callback);
    return () => this.off(event, callback);
  }

  public off(event: string, callback: SocketEventCallback) {
    if (this.listeners.has(event)) {
      this.listeners.get(event)!.delete(callback);
    }
  }

  private emitLocal(event: string, data: any) {
    const callbacks = this.listeners.get(event);
    if (callbacks) {
      callbacks.forEach((cb) => {
        try {
          cb(data);
        } catch (err) {
          console.error(`[WebSocketClient] Error executing callback for event ${event}:`, err);
        }
      });
    }

    // Also trigger custom window event for multi-component reactivity
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(`km_ws_${event}`, { detail: data }));
    }
  }
}

export const wsClient = new WebSocketClient();
