import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, UserRole, Notification } from '../types';
import { authApi, chatApi, favoritesApi, initDatabase, notificationApi, resetDatabaseToDefaults } from '../services/api';

interface AuthContextType {
  user: User | null;
  isLoading: boolean;
  role: UserRole | null;
  notifications: Notification[];
  unreadCount: number;
  unreadMessagesCount: number;
  favorites: string[];
  login: (emailOrPhone: string, password?: string) => Promise<User>;
  register: (params: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    state: string;
    district: string;
    village?: string;
    bio?: string;
  }) => Promise<User>;
  logout: () => void;
  switchUser: (userId: string) => Promise<void>;
  updateProfile: (updates: Partial<User>) => Promise<void>;
  toggleFavorite: (equipmentId: string) => void;
  refreshNotifications: () => Promise<void>;
  refreshUnreadMessagesCount: () => Promise<void>;
  markNotificationAsRead: (id: string) => Promise<void>;
  markAllNotificationsAsRead: () => Promise<void>;
  resetDemoData: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadMessagesCount, setUnreadMessagesCount] = useState<number>(0);
  const [favorites, setFavorites] = useState<string[]>([]);

  useEffect(() => {
    initDatabase();
    loadUser();
    setFavorites(favoritesApi.getFavorites());

    const handleChatUpdate = () => {
      if (user) {
        chatApi.getUnreadMessagesCount(user.id).then(count => setUnreadMessagesCount(count));
      }
    };

    window.addEventListener('km_chat_updated', handleChatUpdate);
    return () => window.removeEventListener('km_chat_updated', handleChatUpdate);
  }, [user?.id]);

  const loadUser = async () => {
    try {
      setIsLoading(true);
      const currentUser = await authApi.getCurrentUser();
      setUser(currentUser);
      if (currentUser) {
        const notifs = await notificationApi.getUserNotifications(currentUser.id);
        setNotifications(notifs);
        const unreadMsgs = await chatApi.getUnreadMessagesCount(currentUser.id);
        setUnreadMessagesCount(unreadMsgs);
      }
    } catch (err) {
      console.error('Failed to load current user:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const refreshNotifications = async () => {
    if (!user) return;
    const notifs = await notificationApi.getUserNotifications(user.id);
    setNotifications(notifs);
  };

  const refreshUnreadMessagesCount = async () => {
    if (!user) return;
    const count = await chatApi.getUnreadMessagesCount(user.id);
    setUnreadMessagesCount(count);
  };

  const login = async (emailOrPhone: string, password?: string): Promise<User> => {
    const loggedUser = await authApi.login(emailOrPhone, password);
    setUser(loggedUser);
    const notifs = await notificationApi.getUserNotifications(loggedUser.id);
    setNotifications(notifs);
    const unreadMsgs = await chatApi.getUnreadMessagesCount(loggedUser.id);
    setUnreadMessagesCount(unreadMsgs);
    return loggedUser;
  };

  const register = async (params: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    state: string;
    district: string;
    village?: string;
    bio?: string;
  }): Promise<User> => {
    const newUser = await authApi.register(params);
    setUser(newUser);
    const notifs = await notificationApi.getUserNotifications(newUser.id);
    setNotifications(notifs);
    setUnreadMessagesCount(0);
    return newUser;
  };

  const logout = async () => {
    await authApi.logout();
    setUser(null);
    setNotifications([]);
    setUnreadMessagesCount(0);
  };

  const switchUser = async (userId: string) => {
    setIsLoading(true);
    try {
      const switched = await authApi.switchUser(userId);
      setUser(switched);
      const notifs = await notificationApi.getUserNotifications(switched.id);
      setNotifications(notifs);
      const unreadMsgs = await chatApi.getUnreadMessagesCount(switched.id);
      setUnreadMessagesCount(unreadMsgs);
    } finally {
      setIsLoading(false);
    }
  };

  const updateProfile = async (updates: Partial<User>) => {
    if (!user) return;
    const updated = await authApi.updateProfile(user.id, updates);
    setUser(updated);
  };

  const toggleFavorite = (equipmentId: string) => {
    favoritesApi.toggleFavorite(equipmentId);
    setFavorites(favoritesApi.getFavorites());
  };

  const markNotificationAsRead = async (id: string) => {
    await notificationApi.markAsRead(id);
    await refreshNotifications();
  };

  const markAllNotificationsAsRead = async () => {
    if (!user) return;
    await notificationApi.markAllAsRead(user.id);
    await refreshNotifications();
  };

  const resetDemoData = () => {
    resetDatabaseToDefaults();
    loadUser();
    setFavorites(favoritesApi.getFavorites());
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        role: user ? user.role : null,
        notifications,
        unreadCount,
        unreadMessagesCount,
        favorites,
        login,
        register,
        logout,
        switchUser,
        updateProfile,
        toggleFavorite,
        refreshNotifications,
        refreshUnreadMessagesCount,
        markNotificationAsRead,
        markAllNotificationsAsRead,
        resetDemoData
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
