import {
  Booking,
  Category,
  ChatConversation,
  ChatMessage,
  ChatParticipant,
  ConversationType,
  Dispute,
  Equipment,
  EquipmentFilterParams,
  MessageReport,
  Notification,
  PaymentTransaction,
  Review,
  User,
  UserRole
} from '../types';
import {
  INITIAL_BOOKINGS,
  INITIAL_CATEGORIES,
  INITIAL_CONVERSATIONS,
  INITIAL_EQUIPMENT,
  INITIAL_MESSAGES,
  INITIAL_NOTIFICATIONS,
  INITIAL_REVIEWS,
  INITIAL_TRANSACTIONS,
  INITIAL_USERS
} from './mockData';

const DEMO_DATA_VERSION = 'v2';

const STORAGE_KEYS = {
  USERS: 'km_users_v5',
  EQUIPMENT: 'km_equipment_v5',
  BOOKINGS: 'km_bookings_v5',
  CATEGORIES: 'km_categories_v5',
  PAYMENTS: 'km_payments_v5',
  REVIEWS: 'km_reviews_v5',
  NOTIFICATIONS: 'km_notifications_v5',
  DISPUTES: 'km_disputes_v5',
  FAVORITES: 'km_favorites_v5',
  CONVERSATIONS: 'km_conversations_v5',
  MESSAGES: 'km_messages_v5',
  MESSAGE_REPORTS: 'km_message_reports_v5',
  CURRENT_USER_ID: 'km_current_user_id_v5',
  DEMO_VERSION: 'km_demo_version_v1'
};

// Initialize or get stored state
function getStoredItem<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function setStoredItem<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to save to localStorage:', err);
  }
}

// Reset data helper
export function resetDatabaseToDefaults() {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(INITIAL_USERS));
  localStorage.setItem(STORAGE_KEYS.EQUIPMENT, JSON.stringify(INITIAL_EQUIPMENT));
  localStorage.setItem(STORAGE_KEYS.BOOKINGS, JSON.stringify(INITIAL_BOOKINGS));
  localStorage.setItem(STORAGE_KEYS.CATEGORIES, JSON.stringify(INITIAL_CATEGORIES));
  localStorage.setItem(STORAGE_KEYS.PAYMENTS, JSON.stringify(INITIAL_TRANSACTIONS));
  localStorage.setItem(STORAGE_KEYS.REVIEWS, JSON.stringify(INITIAL_REVIEWS));
  localStorage.setItem(STORAGE_KEYS.NOTIFICATIONS, JSON.stringify(INITIAL_NOTIFICATIONS));
  localStorage.setItem(STORAGE_KEYS.DISPUTES, JSON.stringify([]));
  localStorage.setItem(STORAGE_KEYS.FAVORITES, JSON.stringify(['eq-tractor-1', 'eq-harvester-1']));
  localStorage.setItem(STORAGE_KEYS.CONVERSATIONS, JSON.stringify(INITIAL_CONVERSATIONS));
  localStorage.setItem(STORAGE_KEYS.MESSAGES, JSON.stringify(INITIAL_MESSAGES));
  localStorage.setItem(STORAGE_KEYS.MESSAGE_REPORTS, JSON.stringify([]));
  localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
  // Persist demo-data version marker so future runs know defaults are up-to-date
  try {
    localStorage.setItem(STORAGE_KEYS.DEMO_VERSION, DEMO_DATA_VERSION);
  } catch (err) {
    // ignore
  }
}

// Ensure initial database seeds exist
export function initDatabase() {
  try {
    const storedVersion = localStorage.getItem(STORAGE_KEYS.DEMO_VERSION);
    if (storedVersion !== DEMO_DATA_VERSION) {
      // Version mismatch (or first run) — reset to defaults so initial data reflects current source code
      resetDatabaseToDefaults();
      return;
    }
  } catch (err) {
    // In case localStorage access fails, fall back to seeding individual items if missing
  }

  getStoredItem(STORAGE_KEYS.USERS, INITIAL_USERS);
  getStoredItem(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
  getStoredItem(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
  getStoredItem(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
  getStoredItem(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);
  getStoredItem(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
  getStoredItem(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
  getStoredItem(STORAGE_KEYS.DISPUTES, []);
  getStoredItem(STORAGE_KEYS.FAVORITES, ['eq-tractor-1']);
  getStoredItem(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
  getStoredItem(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
  getStoredItem(STORAGE_KEYS.MESSAGE_REPORTS, []);
}

// Utility delay for realistic UX feedback
const delay = (ms = 120) => new Promise(resolve => setTimeout(resolve, ms));

/* =========================================================================
   AUTH SERVICE
   ========================================================================= */

export const authApi = {
  async getCurrentUser(): Promise<User | null> {
    await delay(50);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const currentId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID);
    if (!currentId) return null;
    const user = users.find(u => u.id === currentId);
    return user || null;
  },

  async logout(): Promise<void> {
    localStorage.removeItem(STORAGE_KEYS.CURRENT_USER_ID);
  },

  async switchUser(userId: string): Promise<User> {
    await delay(80);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const target = users.find(u => u.id === userId);
    if (!target) throw new Error('User not found');
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, target.id);
    return target;
  },

  async login(emailOrPhone: string, _password?: string): Promise<User> {
    await delay(200);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const found = users.find(
      u =>
        u.email.toLowerCase() === emailOrPhone.toLowerCase() ||
        u.phone.replace(/\s+/g, '') === emailOrPhone.replace(/\s+/g, '')
    );
    if (!found) {
      throw new Error('Invalid email/phone or password. Please try again.');
    }
    if (!found.isActive) {
      throw new Error('Your account has been suspended. Please contact Krishi Mitra support.');
    }
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, found.id);
    return found;
  },

  async register(params: {
    name: string;
    email: string;
    phone: string;
    role: UserRole;
    state: string;
    district: string;
    village?: string;
    bio?: string;
  }): Promise<User> {
    await delay(300);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    
    // Check duplicates
    if (users.some(u => u.email.toLowerCase() === params.email.toLowerCase())) {
      throw new Error('An account with this email already exists.');
    }

    const newUser: User = {
      id: `user-${Date.now()}`,
      name: params.name.trim(),
      email: params.email.trim().toLowerCase(),
      phone: params.phone.trim(),
      role: params.role,
      avatarUrl: `https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&w=200&q=80`,
      state: params.state,
      district: params.district,
      village: params.village || '',
      bio: params.bio || '',
      isVerified: true,
      isActive: true,
      createdAt: new Date().toISOString()
    };

    users.push(newUser);
    setStoredItem(STORAGE_KEYS.USERS, users);
    localStorage.setItem(STORAGE_KEYS.CURRENT_USER_ID, newUser.id);
    return newUser;
  },

  async updateProfile(userId: string, updates: Partial<User>): Promise<User> {
    await delay(150);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) throw new Error('User not found');
    users[idx] = { ...users[idx], ...updates };
    setStoredItem(STORAGE_KEYS.USERS, users);
    return users[idx];
  },

  async getAllUsers(): Promise<User[]> {
    await delay(100);
    return getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
  }
};

/* =========================================================================
   EQUIPMENT SERVICE
   ========================================================================= */

export const equipmentApi = {
  async getCategories(): Promise<Category[]> {
    await delay(50);
    return getStoredItem<Category[]>(STORAGE_KEYS.CATEGORIES, INITIAL_CATEGORIES);
  },

  async getEquipmentList(params: EquipmentFilterParams = {}): Promise<{
    items: Equipment[];
    total: number;
  }> {
    await delay(150);
    let items = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);

    // Only APPROVED equipment should appear publicly
    items = items.filter(eq => eq.approvalStatus === 'APPROVED');

    // Search query
    if (params.search) {
      const q = params.search.toLowerCase().trim();
      items = items.filter(
        eq =>
          eq.name.toLowerCase().includes(q) ||
          eq.brand.toLowerCase().includes(q) ||
          eq.model.toLowerCase().includes(q) ||
          eq.categoryName.toLowerCase().includes(q) ||
          eq.location.toLowerCase().includes(q) ||
          eq.district.toLowerCase().includes(q) ||
          eq.state.toLowerCase().includes(q)
      );
    }

    // Category filter
    if (params.category && params.category !== 'all') {
      items = items.filter(eq => eq.categoryId === params.category || eq.categoryName.toLowerCase() === params.category?.toLowerCase());
    }

    // Location / District filter
    if (params.location && params.location !== 'all') {
      const loc = params.location.toLowerCase();
      items = items.filter(
        eq =>
          eq.district.toLowerCase().includes(loc) ||
          eq.state.toLowerCase().includes(loc) ||
          eq.location.toLowerCase().includes(loc)
      );
    }

    // Price range filter
    if (params.minPrice !== undefined) {
      items = items.filter(eq => eq.pricePerDay >= (params.minPrice || 0));
    }
    if (params.maxPrice !== undefined) {
      items = items.filter(eq => eq.pricePerDay <= (params.maxPrice || 999999));
    }

    // Condition filter
    if (params.condition && params.condition !== 'ALL') {
      items = items.filter(eq => eq.condition === params.condition);
    }

    // Operator requirement
    if (params.operatorRequired) {
      items = items.filter(eq => eq.operatorAvailable === true);
    }

    // Date availability filter if start/end dates specified
    if (params.startDate && params.endDate) {
      const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
      const busyEquipmentIds = new Set(
        bookings
          .filter(
            b =>
              ['CONFIRMED', 'ACTIVE', 'ACCEPTED', 'PAYMENT_PENDING'].includes(b.status) &&
              !(params.endDate! < b.startDate || params.startDate! > b.endDate)
          )
          .map(b => b.equipmentId)
      );
      items = items.filter(eq => !busyEquipmentIds.has(eq.id) && eq.status === 'AVAILABLE');
    }

    // Sorting
    if (params.sortBy === 'price_low') {
      items.sort((a, b) => a.pricePerDay - b.pricePerDay);
    } else if (params.sortBy === 'price_high') {
      items.sort((a, b) => b.pricePerDay - a.pricePerDay);
    } else if (params.sortBy === 'rating') {
      items.sort((a, b) => b.rating - a.rating);
    } else if (params.sortBy === 'newest') {
      items.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else {
      // Default: featured first then highest rated
      items.sort((a, b) => (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0) || b.rating - a.rating);
    }

    return {
      items,
      total: items.length
    };
  },

  async getEquipmentById(id: string): Promise<Equipment | null> {
    await delay(100);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    return list.find(eq => eq.id === id) || null;
  },

  async getOwnerEquipment(ownerId: string): Promise<Equipment[]> {
    await delay(100);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    return list.filter(eq => eq.ownerId === ownerId);
  },

  async getAllEquipmentForAdmin(): Promise<Equipment[]> {
    await delay(100);
    return getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
  },

  async createEquipment(
    owner: User,
    data: Omit<Equipment, 'id' | 'ownerId' | 'ownerName' | 'ownerPhone' | 'ownerRating' | 'ownerVerified' | 'approvalStatus' | 'rating' | 'reviewCount' | 'totalRentals' | 'createdAt'>
  ): Promise<Equipment> {
    await delay(250);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);

    const newEquipment: Equipment = {
      ...data,
      id: `eq-${Date.now()}`,
      ownerId: owner.id,
      ownerName: owner.name,
      ownerPhone: owner.phone,
      ownerRating: 5.0,
      ownerVerified: owner.isVerified,
      approvalStatus: 'PENDING', // All new submissions require admin approval
      status: 'AVAILABLE',
      rating: 5.0,
      reviewCount: 0,
      totalRentals: 0,
      createdAt: new Date().toISOString()
    };

    list.unshift(newEquipment);
    setStoredItem(STORAGE_KEYS.EQUIPMENT, list);

    // Add admin notification
    notificationApi.createNotification({
      userId: 'user-admin-1',
      title: 'New Equipment Submitted for Moderation',
      message: `${owner.name} submitted "${newEquipment.name}" (${newEquipment.categoryName}) for approval.`,
      type: 'EQUIPMENT',
      referenceId: newEquipment.id,
      link: '/admin/equipment/pending'
    });

    return newEquipment;
  },

  async updateEquipment(id: string, ownerId: string, updates: Partial<Equipment>): Promise<Equipment> {
    await delay(150);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const idx = list.findIndex(eq => eq.id === id);
    if (idx === -1) throw new Error('Equipment not found');
    if (list[idx].ownerId !== ownerId) throw new Error('Unauthorized. You can only edit your own equipment.');

    list[idx] = { ...list[idx], ...updates };
    setStoredItem(STORAGE_KEYS.EQUIPMENT, list);
    return list[idx];
  },

  async deleteEquipment(id: string, ownerId: string): Promise<void> {
    await delay(150);
    let list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const target = list.find(eq => eq.id === id);
    if (!target) throw new Error('Equipment not found');
    if (target.ownerId !== ownerId) throw new Error('Unauthorized to delete this equipment.');

    list = list.filter(eq => eq.id !== id);
    setStoredItem(STORAGE_KEYS.EQUIPMENT, list);
  },

  async checkAvailability(
    equipmentId: string,
    startDate: string,
    endDate: string
  ): Promise<{
    isAvailable: boolean;
    conflictingBooking?: Booking;
    reason?: string;
  }> {
    await delay(100);
    const eq = await equipmentApi.getEquipmentById(equipmentId);
    if (!eq) return { isAvailable: false, reason: 'Equipment not found' };
    if (eq.status === 'MAINTENANCE') {
      return { isAvailable: false, reason: 'Equipment is currently undergoing scheduled maintenance.' };
    }
    if (eq.status === 'INACTIVE') {
      return { isAvailable: false, reason: 'Equipment is temporarily inactive.' };
    }

    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const conflict = bookings.find(
      b =>
        b.equipmentId === equipmentId &&
        ['CONFIRMED', 'ACTIVE', 'ACCEPTED', 'PAYMENT_PENDING'].includes(b.status) &&
        !(endDate < b.startDate || startDate > b.endDate)
    );

    if (conflict) {
      return {
        isAvailable: false,
        conflictingBooking: conflict,
        reason: `Already booked from ${conflict.startDate} to ${conflict.endDate}.`
      };
    }

    return { isAvailable: true };
  }
};

/* =========================================================================
   BOOKINGS SERVICE
   ========================================================================= */

export const bookingApi = {
  // Authoritative server-side price calculation
  calculatePrice(
    equipment: Equipment,
    startDate: string,
    endDate: string,
    operatorIncluded = false
  ): {
    durationDays: number;
    baseAmount: number;
    platformFee: number;
    operatorAmount: number;
    securityDeposit: number;
    totalAmount: number;
  } {
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
    const durationDays = Math.max(1, diffDays);

    const baseAmount = durationDays * equipment.pricePerDay;
    const platformFee = Math.round(baseAmount * 0.05); // 5% platform fee
    const operatorAmount = operatorIncluded && equipment.operatorAvailable
      ? durationDays * equipment.operatorCostPerDay
      : 0;
    const securityDeposit = equipment.securityDeposit || 0;
    const totalAmount = baseAmount + platformFee + operatorAmount;

    return {
      durationDays,
      baseAmount,
      platformFee,
      operatorAmount,
      securityDeposit,
      totalAmount
    };
  },

  async createBooking(params: {
    equipmentId: string;
    farmer: User;
    startDate: string;
    endDate: string;
    operatorIncluded: boolean;
    pickupAddress?: string;
    notes?: string;
  }): Promise<Booking> {
    await delay(250);
    const eq = await equipmentApi.getEquipmentById(params.equipmentId);
    if (!eq) throw new Error('Equipment not found');

    // 1. Authoritative availability validation
    const avail = await equipmentApi.checkAvailability(params.equipmentId, params.startDate, params.endDate);
    if (!avail.isAvailable) {
      throw new Error(avail.reason || 'Equipment is not available for the selected dates.');
    }

    // 2. Authoritative price calculation
    const calc = bookingApi.calculatePrice(eq, params.startDate, params.endDate, params.operatorIncluded);

    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const bookingCode = `KM-${new Date().getFullYear()}-${1000 + bookings.length + 1}`;

    const newBooking: Booking = {
      id: `bk-${Date.now()}`,
      bookingCode,
      equipmentId: eq.id,
      equipmentName: eq.name,
      equipmentImage: eq.images[0] || 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=600&q=80',
      equipmentLocation: eq.location,
      categoryId: eq.categoryId,
      categoryName: eq.categoryName,
      farmerId: params.farmer.id,
      farmerName: params.farmer.name,
      farmerPhone: params.farmer.phone,
      farmerEmail: params.farmer.email,
      farmerLocation: `${params.farmer.village ? params.farmer.village + ', ' : ''}${params.farmer.district}, ${params.farmer.state}`,
      ownerId: eq.ownerId,
      ownerName: eq.ownerName,
      ownerPhone: eq.ownerPhone,
      startDate: params.startDate,
      endDate: params.endDate,
      durationDays: calc.durationDays,
      pricePerDay: eq.pricePerDay,
      baseAmount: calc.baseAmount,
      platformFee: calc.platformFee,
      operatorIncluded: params.operatorIncluded,
      operatorAmount: calc.operatorAmount,
      securityDeposit: calc.securityDeposit,
      totalAmount: calc.totalAmount,
      status: 'PENDING',
      paymentStatus: 'CREATED',
      pickupAddress: params.pickupAddress || eq.location,
      notes: params.notes || '',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    bookings.unshift(newBooking);
    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    // Notify owner of incoming request
    notificationApi.createNotification({
      userId: eq.ownerId,
      title: 'New Rental Request Received',
      message: `${params.farmer.name} requested to rent "${eq.name}" from ${params.startDate} to ${params.endDate} (₹${calc.totalAmount.toLocaleString('en-IN')}).`,
      type: 'BOOKING',
      referenceId: newBooking.id,
      link: '/owner/bookings'
    });

    return newBooking;
  },

  async getFarmerBookings(farmerId: string): Promise<Booking[]> {
    await delay(100);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    return bookings.filter(b => b.farmerId === farmerId);
  },

  async getOwnerBookings(ownerId: string): Promise<Booking[]> {
    await delay(100);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    return bookings.filter(b => b.ownerId === ownerId);
  },

  async getAllBookings(): Promise<Booking[]> {
    await delay(100);
    return getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
  },

  async getBookingById(id: string): Promise<Booking | null> {
    await delay(80);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    return bookings.find(b => b.id === id) || null;
  },

  async acceptBooking(bookingId: string, ownerId: string, ownerNotes?: string): Promise<Booking> {
    await delay(200);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const idx = bookings.findIndex(b => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');
    if (bookings[idx].ownerId !== ownerId) throw new Error('Unauthorized action.');

    bookings[idx].status = 'PAYMENT_PENDING';
    bookings[idx].paymentStatus = 'PENDING';
    bookings[idx].ownerNotes = ownerNotes || 'Booking accepted by owner. Please proceed with payment.';
    bookings[idx].updatedAt = new Date().toISOString();

    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    // Notify farmer to pay
    notificationApi.createNotification({
      userId: bookings[idx].farmerId,
      title: 'Booking Accepted! Complete Payment',
      message: `${bookings[idx].ownerName} accepted your rental for ${bookings[idx].equipmentName}. Complete payment to confirm your booking.`,
      type: 'PAYMENT',
      referenceId: bookings[idx].id,
      link: '/farmer/bookings'
    });

    return bookings[idx];
  },

  async rejectBooking(bookingId: string, ownerId: string, reason: string): Promise<Booking> {
    await delay(200);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const idx = bookings.findIndex(b => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');
    if (bookings[idx].ownerId !== ownerId) throw new Error('Unauthorized action.');

    bookings[idx].status = 'REJECTED';
    bookings[idx].rejectionReason = reason;
    bookings[idx].updatedAt = new Date().toISOString();

    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    // Notify farmer of rejection
    notificationApi.createNotification({
      userId: bookings[idx].farmerId,
      title: 'Booking Request Declined',
      message: `Your booking for ${bookings[idx].equipmentName} was declined: ${reason}`,
      type: 'BOOKING',
      referenceId: bookings[idx].id,
      link: '/farmer/bookings'
    });

    return bookings[idx];
  },

  async cancelBooking(bookingId: string, userId: string, reason: string): Promise<Booking> {
    await delay(200);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const idx = bookings.findIndex(b => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');

    const b = bookings[idx];
    if (b.farmerId !== userId && b.ownerId !== userId) throw new Error('Unauthorized action.');
    if (['ACTIVE', 'COMPLETED', 'RETURNED'].includes(b.status)) {
      throw new Error('Cannot cancel an active or completed rental.');
    }

    b.status = 'CANCELLED';
    b.cancellationReason = reason;
    b.updatedAt = new Date().toISOString();

    if (b.paymentStatus === 'SUCCESS') {
      b.paymentStatus = 'REFUNDED';
    }

    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    const recipientId = userId === b.farmerId ? b.ownerId : b.farmerId;
    notificationApi.createNotification({
      userId: recipientId,
      title: 'Booking Cancelled',
      message: `Booking ${b.bookingCode} for ${b.equipmentName} has been cancelled: ${reason}`,
      type: 'BOOKING',
      referenceId: b.id,
      link: '/farmer/bookings'
    });

    return b;
  },

  async startRental(bookingId: string, ownerId: string): Promise<Booking> {
    await delay(200);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const idx = bookings.findIndex(b => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');
    if (bookings[idx].ownerId !== ownerId) throw new Error('Unauthorized.');

    bookings[idx].status = 'ACTIVE';
    bookings[idx].updatedAt = new Date().toISOString();

    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    notificationApi.createNotification({
      userId: bookings[idx].farmerId,
      title: 'Rental Started — Machinery Handed Over',
      message: `${bookings[idx].equipmentName} has been handed over. Happy farming!`,
      type: 'BOOKING',
      referenceId: bookings[idx].id,
      link: '/farmer/active-rentals'
    });

    return bookings[idx];
  },

  async completeRental(bookingId: string, ownerId: string): Promise<Booking> {
    await delay(200);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const idx = bookings.findIndex(b => b.id === bookingId);
    if (idx === -1) throw new Error('Booking not found');
    if (bookings[idx].ownerId !== ownerId) throw new Error('Unauthorized.');

    bookings[idx].status = 'COMPLETED';
    bookings[idx].updatedAt = new Date().toISOString();

    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    // Update equipment total rentals count
    const equipmentList = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const eqIdx = equipmentList.findIndex(e => e.id === bookings[idx].equipmentId);
    if (eqIdx !== -1) {
      equipmentList[eqIdx].totalRentals = (equipmentList[eqIdx].totalRentals || 0) + 1;
      setStoredItem(STORAGE_KEYS.EQUIPMENT, equipmentList);
    }

    notificationApi.createNotification({
      userId: bookings[idx].farmerId,
      title: 'Rental Completed! Leave a Review',
      message: `Your rental for ${bookings[idx].equipmentName} is marked complete. Please share your experience and rate the equipment.`,
      type: 'BOOKING',
      referenceId: bookings[idx].id,
      link: '/farmer/reviews'
    });

    return bookings[idx];
  }
};

/* =========================================================================
   PAYMENT SERVICE (RAZORPAY INTEGRATION)
   ========================================================================= */

export const paymentApi = {
  async createRazorpayOrder(bookingId: string): Promise<{
    orderId: string;
    amount: number;
    currency: string;
    booking: Booking;
  }> {
    await delay(200);
    const booking = await bookingApi.getBookingById(bookingId);
    if (!booking) throw new Error('Booking not found');

    const orderId = `order_KM${Date.now().toString().slice(-8)}`;
    return {
      orderId,
      amount: booking.totalAmount,
      currency: 'INR',
      booking
    };
  },

  async verifyAndConfirmPayment(params: {
    bookingId: string;
    razorpayOrderId: string;
    razorpayPaymentId: string;
    razorpaySignature: string;
    paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING';
  }): Promise<{ success: boolean; transaction: PaymentTransaction; booking: Booking }> {
    await delay(300);

    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const bIdx = bookings.findIndex(b => b.id === params.bookingId);
    if (bIdx === -1) throw new Error('Booking not found');

    const targetBooking = bookings[bIdx];

    // Server-side calculation of ledger breakdown
    const platformFee = targetBooking.platformFee;
    const ownerNetEarnings = targetBooking.totalAmount - platformFee;

    const transaction: PaymentTransaction = {
      id: `pay-txn-${Date.now()}`,
      bookingId: targetBooking.id,
      bookingCode: targetBooking.bookingCode,
      userId: targetBooking.farmerId,
      userName: targetBooking.farmerName,
      userRole: 'FARMER',
      ownerId: targetBooking.ownerId,
      ownerName: targetBooking.ownerName,
      amount: targetBooking.totalAmount,
      platformFee,
      ownerNetEarnings,
      currency: 'INR',
      status: 'SUCCESS',
      paymentMethod: params.paymentMethod,
      razorpayOrderId: params.razorpayOrderId,
      razorpayPaymentId: params.razorpayPaymentId,
      razorpaySignature: params.razorpaySignature,
      createdAt: new Date().toISOString()
    };

    // Update booking state
    targetBooking.status = 'CONFIRMED';
    targetBooking.paymentStatus = 'SUCCESS';
    targetBooking.paymentId = transaction.id;
    targetBooking.razorpayOrderId = params.razorpayOrderId;
    targetBooking.razorpayPaymentId = params.razorpayPaymentId;
    targetBooking.paidAt = new Date().toISOString();
    targetBooking.updatedAt = new Date().toISOString();

    bookings[bIdx] = targetBooking;
    setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);

    // Save transaction
    const transactions = getStoredItem<PaymentTransaction[]>(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);
    transactions.unshift(transaction);
    setStoredItem(STORAGE_KEYS.PAYMENTS, transactions);

    // Notify both parties
    notificationApi.createNotification({
      userId: targetBooking.farmerId,
      title: 'Payment Successful — Booking Confirmed!',
      message: `Payment of ₹${targetBooking.totalAmount.toLocaleString('en-IN')} verified. Booking ${targetBooking.bookingCode} is now CONFIRMED.`,
      type: 'PAYMENT',
      referenceId: targetBooking.id,
      link: '/farmer/bookings'
    });

    notificationApi.createNotification({
      userId: targetBooking.ownerId,
      title: `Payment Received: ₹${ownerNetEarnings.toLocaleString('en-IN')}`,
      message: `${targetBooking.farmerName} paid for booking ${targetBooking.bookingCode}. Equipment is scheduled for ${targetBooking.startDate}.`,
      type: 'PAYMENT',
      referenceId: targetBooking.id,
      link: '/owner/bookings'
    });

    return {
      success: true,
      transaction,
      booking: targetBooking
    };
  },

  async getFarmerTransactions(farmerId: string): Promise<PaymentTransaction[]> {
    await delay(100);
    const txns = getStoredItem<PaymentTransaction[]>(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);
    return txns.filter(t => t.userId === farmerId);
  },

  async getOwnerTransactions(ownerId: string): Promise<PaymentTransaction[]> {
    await delay(100);
    const txns = getStoredItem<PaymentTransaction[]>(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);
    return txns.filter(t => t.ownerId === ownerId);
  },

  async getAllTransactions(): Promise<PaymentTransaction[]> {
    await delay(100);
    return getStoredItem<PaymentTransaction[]>(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);
  }
};

/* =========================================================================
   REVIEWS SERVICE
   ========================================================================= */

export const reviewApi = {
  async getEquipmentReviews(equipmentId: string): Promise<Review[]> {
    await delay(80);
    const reviews = getStoredItem<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
    return reviews.filter(r => r.equipmentId === equipmentId);
  },

  async getUserReviews(userId: string): Promise<Review[]> {
    await delay(80);
    const reviews = getStoredItem<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);
    return reviews.filter(r => r.revieweeId === userId || r.reviewerId === userId);
  },

  async createReview(params: {
    bookingId: string;
    reviewer: User;
    rating: number;
    comment: string;
  }): Promise<Review> {
    await delay(200);
    const booking = await bookingApi.getBookingById(params.bookingId);
    if (!booking) throw new Error('Booking not found');
    if (booking.status !== 'COMPLETED') {
      throw new Error('You can only review equipment after the rental booking is completed.');
    }

    const reviews = getStoredItem<Review[]>(STORAGE_KEYS.REVIEWS, INITIAL_REVIEWS);

    // Prevent duplicate review for the same booking
    const alreadyReviewed = reviews.some(r => r.bookingId === params.bookingId && r.reviewerId === params.reviewer.id);
    if (alreadyReviewed) {
      throw new Error('You have already submitted a review for this booking.');
    }

    const newReview: Review = {
      id: `rev-${Date.now()}`,
      bookingId: booking.id,
      bookingCode: booking.bookingCode,
      equipmentId: booking.equipmentId,
      equipmentName: booking.equipmentName,
      reviewerId: params.reviewer.id,
      reviewerName: params.reviewer.name,
      reviewerRole: params.reviewer.role,
      revieweeId: booking.ownerId,
      revieweeName: booking.ownerName,
      rating: params.rating,
      comment: params.comment.trim(),
      createdAt: new Date().toISOString()
    };

    reviews.unshift(newReview);
    setStoredItem(STORAGE_KEYS.REVIEWS, reviews);

    // Update equipment average rating
    const equipmentList = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const eqIdx = equipmentList.findIndex(e => e.id === booking.equipmentId);
    if (eqIdx !== -1) {
      const eqReviews = reviews.filter(r => r.equipmentId === booking.equipmentId);
      const avg = eqReviews.reduce((sum, r) => sum + r.rating, 0) / eqReviews.length;
      equipmentList[eqIdx].rating = Number(avg.toFixed(1));
      equipmentList[eqIdx].reviewCount = eqReviews.length;
      setStoredItem(STORAGE_KEYS.EQUIPMENT, equipmentList);
    }

    return newReview;
  }
};

/* =========================================================================
   NOTIFICATIONS SERVICE
   ========================================================================= */

export const notificationApi = {
  createNotification(data: Omit<Notification, 'id' | 'isRead' | 'createdAt'>): Notification {
    const list = getStoredItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    const newNotif: Notification = {
      ...data,
      id: `notif-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      isRead: false,
      createdAt: new Date().toISOString()
    };
    list.unshift(newNotif);
    setStoredItem(STORAGE_KEYS.NOTIFICATIONS, list);
    return newNotif;
  },

  async getUserNotifications(userId: string): Promise<Notification[]> {
    await delay(60);
    const list = getStoredItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    return list.filter(n => n.userId === userId);
  },

  async markAsRead(id: string): Promise<void> {
    const list = getStoredItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    const target = list.find(n => n.id === id);
    if (target) {
      target.isRead = true;
      setStoredItem(STORAGE_KEYS.NOTIFICATIONS, list);
    }
  },

  async markAllAsRead(userId: string): Promise<void> {
    const list = getStoredItem<Notification[]>(STORAGE_KEYS.NOTIFICATIONS, INITIAL_NOTIFICATIONS);
    list.forEach(n => {
      if (n.userId === userId) n.isRead = true;
    });
    setStoredItem(STORAGE_KEYS.NOTIFICATIONS, list);
  }
};

/* =========================================================================
   FAVORITES / WISHLIST
   ========================================================================= */

export const favoritesApi = {
  getFavorites(): string[] {
    return getStoredItem<string[]>(STORAGE_KEYS.FAVORITES, []);
  },

  toggleFavorite(equipmentId: string): boolean {
    const favs = getStoredItem<string[]>(STORAGE_KEYS.FAVORITES, []);
    const idx = favs.indexOf(equipmentId);
    let isFav = false;
    if (idx >= 0) {
      favs.splice(idx, 1);
      isFav = false;
    } else {
      favs.push(equipmentId);
      isFav = true;
    }
    setStoredItem(STORAGE_KEYS.FAVORITES, favs);
    return isFav;
  }
};

/* =========================================================================
   ADMIN SERVICE
   ========================================================================= */

export const adminApi = {
  async approveEquipment(id: string): Promise<Equipment> {
    await delay(200);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const idx = list.findIndex(e => e.id === id);
    if (idx === -1) throw new Error('Equipment not found');

    list[idx].approvalStatus = 'APPROVED';
    list[idx].rejectionReason = undefined;
    setStoredItem(STORAGE_KEYS.EQUIPMENT, list);

    notificationApi.createNotification({
      userId: list[idx].ownerId,
      title: 'Equipment Listing Approved!',
      message: `Your listing for "${list[idx].name}" has been approved and is now live on the public marketplace.`,
      type: 'EQUIPMENT',
      referenceId: list[idx].id,
      link: `/equipment/${list[idx].id}`
    });

    return list[idx];
  },

  async rejectEquipment(id: string, reason: string): Promise<Equipment> {
    await delay(200);
    const list = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const idx = list.findIndex(e => e.id === id);
    if (idx === -1) throw new Error('Equipment not found');

    list[idx].approvalStatus = 'REJECTED';
    list[idx].rejectionReason = reason;
    setStoredItem(STORAGE_KEYS.EQUIPMENT, list);

    notificationApi.createNotification({
      userId: list[idx].ownerId,
      title: 'Equipment Listing Rejected',
      message: `Your listing for "${list[idx].name}" was rejected by moderation: ${reason}`,
      type: 'EQUIPMENT',
      referenceId: list[idx].id,
      link: '/owner/equipment'
    });

    return list[idx];
  },

  async setUserStatus(userId: string, isActive: boolean): Promise<User> {
    await delay(200);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) throw new Error('User not found');

    users[idx].isActive = isActive;
    setStoredItem(STORAGE_KEYS.USERS, users);
    return users[idx];
  },

  async getPlatformStats(): Promise<{
    totalGMV: number;
    platformRevenue: number;
    totalUsers: number;
    farmersCount: number;
    ownersCount: number;
    totalEquipment: number;
    pendingEquipment: number;
    totalBookings: number;
    activeRentals: number;
    completedRentals: number;
  }> {
    await delay(150);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const equipment = getStoredItem<Equipment[]>(STORAGE_KEYS.EQUIPMENT, INITIAL_EQUIPMENT);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const payments = getStoredItem<PaymentTransaction[]>(STORAGE_KEYS.PAYMENTS, INITIAL_TRANSACTIONS);

    const successfulPayments = payments.filter(p => p.status === 'SUCCESS');
    const totalGMV = successfulPayments.reduce((sum, p) => sum + p.amount, 0);
    const platformRevenue = successfulPayments.reduce((sum, p) => sum + p.platformFee, 0);

    return {
      totalGMV,
      platformRevenue,
      totalUsers: users.length,
      farmersCount: users.filter(u => u.role === 'FARMER').length,
      ownersCount: users.filter(u => u.role === 'OWNER').length,
      totalEquipment: equipment.length,
      pendingEquipment: equipment.filter(e => e.approvalStatus === 'PENDING').length,
      totalBookings: bookings.length,
      activeRentals: bookings.filter(b => b.status === 'ACTIVE').length,
      completedRentals: bookings.filter(b => b.status === 'COMPLETED').length
    };
  },

  async getDisputes(): Promise<Dispute[]> {
    await delay(100);
    return getStoredItem<Dispute[]>(STORAGE_KEYS.DISPUTES, []);
  },

  async resolveDispute(disputeId: string, resolutionNotes: string): Promise<Dispute> {
    await delay(200);
    const list = getStoredItem<Dispute[]>(STORAGE_KEYS.DISPUTES, []);
    const idx = list.findIndex(d => d.id === disputeId);
    if (idx === -1) throw new Error('Dispute not found');

    list[idx].status = 'RESOLVED';
    list[idx].adminResponse = resolutionNotes;
    list[idx].resolvedAt = new Date().toISOString();
    setStoredItem(STORAGE_KEYS.DISPUTES, list);
    return list[idx];
  }
};

/* =========================================================================
   DISPUTES SERVICE
   ========================================================================= */

export const disputeApi = {
  async getDisputes(): Promise<Dispute[]> {
    await delay(100);
    return getStoredItem<Dispute[]>(STORAGE_KEYS.DISPUTES, []);
  },

  async createDispute(params: {
    bookingId: string;
    bookingCode: string;
    raisedByUserId: string;
    raisedByRole: UserRole;
    reason: string;
    description: string;
  }): Promise<Dispute> {
    await delay(250);
    const disputes = getStoredItem<Dispute[]>(STORAGE_KEYS.DISPUTES, []);
    const bookings = getStoredItem<Booking[]>(STORAGE_KEYS.BOOKINGS, INITIAL_BOOKINGS);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const targetBooking = bookings.find(b => b.id === params.bookingId);

    const sender = users.find(u => u.id === params.raisedByUserId);
    const raisedByName = sender?.name || (params.raisedByRole === 'FARMER' ? targetBooking?.farmerName : targetBooking?.ownerName) || 'User';
    const againstId = params.raisedByRole === 'FARMER' ? (targetBooking?.ownerId || 'user-owner-1') : (targetBooking?.farmerId || 'user-farmer-1');
    const againstName = params.raisedByRole === 'FARMER' ? (targetBooking?.ownerName || 'Equipment Owner') : (targetBooking?.farmerName || 'Farmer Renter');

    const newDispute: Dispute = {
      id: `disp-${Date.now()}`,
      bookingId: params.bookingId,
      bookingCode: params.bookingCode,
      raisedById: params.raisedByUserId,
      raisedByName,
      raisedByRole: params.raisedByRole,
      againstId,
      againstName,
      reason: params.reason,
      description: params.description,
      status: 'OPEN',
      createdAt: new Date().toISOString()
    };

    disputes.unshift(newDispute);
    setStoredItem(STORAGE_KEYS.DISPUTES, disputes);

    if (targetBooking) {
      targetBooking.notes = `[DISPUTE RAISED: ${params.reason}] ${targetBooking.notes || ''}`;
      setStoredItem(STORAGE_KEYS.BOOKINGS, bookings);
    }

    // Notify administrator
    notificationApi.createNotification({
      userId: 'user-admin-1',
      title: 'New Rental Dispute Filed',
      message: `Dispute filed on booking #${params.bookingCode} for reason: ${params.reason}. Immediate mediation required.`,
      type: 'SYSTEM',
      referenceId: newDispute.id,
      link: '/admin/disputes'
    });

    return newDispute;
  }
};

/* =========================================================================
   CHAT SERVICE (Full User-to-User & Admin-User Real Messaging)
   ========================================================= */

export const chatApi = {
  async getConversations(userId?: string, options?: { type?: string; archived?: boolean; search?: string }): Promise<ChatConversation[]> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const params = new URLSearchParams();
      if (options?.type) params.set('type', options.type);
      if (options?.archived !== undefined) params.set('archived', String(options.archived));
      if (options?.search) params.set('search', options.search);

      const res = await fetch(`/api/v1/chat/conversations?${params.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.conversations) {
          return json.data.conversations;
        }
      }
    } catch {
      // Fallback
    }

    await delay(50);
    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    return convs
      .filter(c => !userId || c.participants.some(p => p.id === userId || (p as any).userId === userId))
      .sort((a, b) => new Date(b.updatedAt || b.lastMessageTime).getTime() - new Date(a.updatedAt || a.lastMessageTime).getTime());
  },

  async getConversationById(conversationId: string): Promise<ChatConversation | null> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/conversations/${conversationId}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.conversation) {
          return json.data.conversation;
        }
      }
    } catch {
      // Fallback
    }

    await delay(40);
    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    return convs.find(c => c.id === conversationId) || null;
  },

  async getMessages(conversationId: string, limit = 50, before?: string): Promise<ChatMessage[]> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const params = new URLSearchParams({ limit: String(limit) });
      if (before) params.set('before', before);

      const res = await fetch(`/api/v1/chat/conversations/${conversationId}/messages?${params.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.messages) {
          return json.data.messages;
        }
      }
    } catch {
      // Fallback
    }

    await delay(50);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    return msgs
      .filter(m => m.conversationId === conversationId)
      .sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  },

  async sendMessage(params: {
    conversationId: string;
    senderId?: string;
    content: string;
    attachmentUrl?: string;
    attachmentType?: 'IMAGE' | 'DOCUMENT' | 'AUDIO';
    attachmentName?: string;
    attachmentSize?: number;
    replyToMessageId?: string;
  }): Promise<ChatMessage> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/conversations/${params.conversationId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(params)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.message) {
          window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: params.conversationId, messageId: json.data.message.id } }));
          return json.data.message;
        }
      }
    } catch {
      // Fallback
    }

    await delay(100);
    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);

    const convIndex = convs.findIndex(c => c.id === params.conversationId);
    if (convIndex === -1) throw new Error('Conversation not found');

    const conv = convs[convIndex];
    const sender = users.find(u => u.id === params.senderId) || conv.participants.find(p => p.id === params.senderId);
    const receiverParticipant = conv.participants.find(p => p.id !== params.senderId);

    const receiver = receiverParticipant ? (users.find(u => u.id === receiverParticipant.id) || receiverParticipant) : null;

    const newMsg: ChatMessage = {
      id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      conversationId: params.conversationId,
      senderId: sender ? sender.id : (params.senderId || 'current-user'),
      senderName: sender ? sender.name : 'User',
      senderRole: sender ? sender.role : 'FARMER',
      senderAvatar: sender?.avatarUrl,
      receiverId: receiver ? receiver.id : undefined,
      receiverName: receiver ? receiver.name : undefined,
      receiverRole: receiver ? receiver.role : undefined,
      content: params.content,
      replyToMessageId: params.replyToMessageId,
      attachmentUrl: params.attachmentUrl,
      attachmentType: params.attachmentType,
      attachmentName: params.attachmentName,
      status: 'SENT',
      createdAt: new Date().toISOString(),
      isRead: false
    };

    msgs.push(newMsg);
    setStoredItem(STORAGE_KEYS.MESSAGES, msgs);

    if (receiver) {
      const currentUnread = conv.unreadCountForUser[receiver.id] || 0;
      conv.unreadCountForUser = {
        ...conv.unreadCountForUser,
        [receiver.id]: currentUnread + 1,
        [newMsg.senderId]: 0
      };
    }
    conv.lastMessage = params.content || (params.attachmentType === 'IMAGE' ? 'Sent an image attachment' : 'Sent a document');
    conv.lastMessageSenderId = newMsg.senderId;
    conv.lastMessageTime = newMsg.createdAt;
    conv.updatedAt = newMsg.createdAt;

    convs[convIndex] = conv;
    setStoredItem(STORAGE_KEYS.CONVERSATIONS, convs);

    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: conv.id, messageId: newMsg.id } }));
    return newMsg;
  },

  async getOrCreateConversation(params: {
    currentUserId?: string;
    targetUserId?: string;
    participantId?: string;
    type?: ConversationType;
    contextType?: 'NONE' | 'MACHINERY' | 'BOOKING' | 'DISPUTE' | 'SUPPORT';
    contextId?: string;
    machineryId?: string;
    equipmentId?: string;
    equipmentName?: string;
    equipmentImage?: string;
    equipmentRate?: number;
    bookingId?: string;
    bookingCode?: string;
    disputeId?: string;
    topic?: string;
    initialMessage?: string;
  }): Promise<ChatConversation> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch('/api/v1/chat/conversations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(params)
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.data?.conversation) {
          window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: json.data.conversation.id } }));
          return json.data.conversation;
        }
      }
    } catch {
      // Fallback
    }

    await delay(100);
    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);

    const targetId = params.targetUserId || params.participantId;
    const currentUser = users.find(u => u.id === params.currentUserId) || users[0];
    const targetUser = users.find(u => u.id === targetId) || users[1];

    // Look for existing conversation with matching participants
    let existing = convs.find(c => {
      const hasBothUsers = c.participants.some(p => p.id === currentUser.id) &&
                            c.participants.some(p => p.id === targetUser.id);
      if (!hasBothUsers) return false;

      if (params.equipmentId || params.machineryId) {
        return c.equipmentId === (params.equipmentId || params.machineryId);
      }
      if (params.bookingId) return c.bookingId === params.bookingId;
      if (params.disputeId) return c.disputeId === params.disputeId;
      return true;
    });

    if (existing) {
      if (params.initialMessage) {
        await this.sendMessage({
          conversationId: existing.id,
          senderId: currentUser.id,
          content: params.initialMessage
        });
      }
      return existing;
    }

    const participants: ChatParticipant[] = [
      {
        id: currentUser.id,
        name: currentUser.name,
        role: currentUser.role,
        avatarUrl: currentUser.avatarUrl,
        phone: currentUser.phone,
        location: `${currentUser.village ? currentUser.village + ', ' : ''}${currentUser.district}`,
        isOnline: true
      },
      {
        id: targetUser.id,
        name: targetUser.name,
        role: targetUser.role,
        avatarUrl: targetUser.avatarUrl,
        phone: targetUser.phone,
        location: `${targetUser.village ? targetUser.village + ', ' : ''}${targetUser.district}`,
        isOnline: true
      }
    ];

    const newConv: ChatConversation = {
      id: `conv-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      type: params.type || (params.bookingId ? 'BOOKING' : params.disputeId ? 'DISPUTE' : targetUser.role === 'ADMIN' ? 'SUPPORT' : 'DIRECT'),
      contextType: params.contextType || (params.bookingId ? 'BOOKING' : params.disputeId ? 'DISPUTE' : params.equipmentId ? 'MACHINERY' : 'NONE'),
      contextId: params.bookingId || params.disputeId || params.equipmentId || params.machineryId,
      participants,
      equipmentId: params.equipmentId || params.machineryId,
      equipmentName: params.equipmentName,
      equipmentImage: params.equipmentImage,
      equipmentRate: params.equipmentRate,
      bookingId: params.bookingId,
      bookingCode: params.bookingCode,
      disputeId: params.disputeId,
      topic: params.topic || (params.equipmentName ? `Inquiry for ${params.equipmentName}` : `Direct Inquiry with ${targetUser.name}`),
      lastMessage: params.initialMessage || 'Started conversation',
      lastMessageSenderId: currentUser.id,
      lastMessageTime: new Date().toISOString(),
      unreadCountForUser: {
        [currentUser.id]: 0,
        [targetUser.id]: params.initialMessage ? 1 : 0
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    convs.unshift(newConv);
    setStoredItem(STORAGE_KEYS.CONVERSATIONS, convs);

    if (params.initialMessage) {
      const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
        conversationId: newConv.id,
        senderId: currentUser.id,
        senderName: currentUser.name,
        senderRole: currentUser.role,
        senderAvatar: currentUser.avatarUrl,
        receiverId: targetUser.id,
        receiverName: targetUser.name,
        receiverRole: targetUser.role,
        content: params.initialMessage,
        createdAt: new Date().toISOString(),
        isRead: false
      };
      msgs.push(newMsg);
      setStoredItem(STORAGE_KEYS.MESSAGES, msgs);

      window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: newConv.id, messageId: newMsg.id } }));
    }

    return newConv;
  },

  async markConversationAsRead(conversationId: string, userId?: string): Promise<void> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      await fetch(`/api/v1/chat/conversations/${conversationId}/read`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
    } catch {
      // Fallback
    }

    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);

    const convIndex = convs.findIndex(c => c.id === conversationId);
    if (convIndex !== -1 && userId) {
      convs[convIndex].unreadCountForUser = {
        ...convs[convIndex].unreadCountForUser,
        [userId]: 0
      };
      setStoredItem(STORAGE_KEYS.CONVERSATIONS, convs);
    }

    let modified = false;
    msgs.forEach(m => {
      if (m.conversationId === conversationId && (!userId || m.receiverId === userId) && !m.isRead) {
        m.isRead = true;
        modified = true;
      }
    });

    if (modified) {
      setStoredItem(STORAGE_KEYS.MESSAGES, msgs);
    }
  },

  async editMessage(messageId: string, content: string): Promise<ChatMessage> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/messages/${messageId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ content })
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        if (json.success && json.data?.message) {
          window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { messageId } }));
          return json.data.message;
        }
      }
    } catch {
      // Fallback
    }

    await delay(50);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const idx = msgs.findIndex(m => m.id === messageId);
    if (idx === -1) throw new Error('Message not found');

    const updated: ChatMessage = {
      ...msgs[idx],
      content: content.trim(),
      editedAt: new Date().toISOString()
    };
    msgs[idx] = updated;
    setStoredItem(STORAGE_KEYS.MESSAGES, msgs);

    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: updated.conversationId, messageId: updated.id } }));
    return updated;
  },

  async deleteMessage(messageId: string): Promise<ChatMessage> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/messages/${messageId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        if (json.success && json.data?.message) {
          window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { messageId } }));
          return json.data.message;
        }
      }
    } catch {
      // Fallback
    }

    await delay(50);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const idx = msgs.findIndex(m => m.id === messageId);
    if (idx === -1) throw new Error('Message not found');

    const updated: ChatMessage = {
      ...msgs[idx],
      deletedAt: new Date().toISOString(),
      content: 'This message was deleted.',
      attachmentUrl: undefined,
      attachmentName: undefined
    };
    msgs[idx] = updated;
    setStoredItem(STORAGE_KEYS.MESSAGES, msgs);

    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: updated.conversationId, messageId: updated.id } }));
    return updated;
  },

  async reactToMessage(messageId: string, reaction: string): Promise<ChatMessage> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/messages/${messageId}/reaction`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reaction })
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        if (json.success && json.data?.message) {
          window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { messageId } }));
          return json.data.message;
        }
      }
    } catch {
      // Fallback
    }

    await delay(40);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const currentUserId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'current-user';
    const idx = msgs.findIndex(m => m.id === messageId);
    if (idx === -1) throw new Error('Message not found');

    const currentReactions = { ...(msgs[idx].reactions || {}) };
    if (currentReactions[currentUserId] === reaction) {
      delete currentReactions[currentUserId];
    } else {
      currentReactions[currentUserId] = reaction;
    }

    const updated: ChatMessage = {
      ...msgs[idx],
      reactions: currentReactions
    };
    msgs[idx] = updated;
    setStoredItem(STORAGE_KEYS.MESSAGES, msgs);

    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId: updated.conversationId, messageId: updated.id } }));
    return updated;
  },

  async reportMessage(messageId: string, reason: string, description?: string): Promise<{ success: boolean; message: string }> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/messages/${messageId}/report`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ reason, description })
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        if (json.success) {
          return { success: true, message: json.data?.message || 'Report submitted' };
        }
      }
    } catch {
      // Fallback
    }

    await delay(60);
    const reports = getStoredItem<MessageReport[]>(STORAGE_KEYS.MESSAGE_REPORTS, []);
    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const users = getStoredItem<User[]>(STORAGE_KEYS.USERS, INITIAL_USERS);
    const currentUserId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'current-user';
    const currentUser = users.find(u => u.id === currentUserId);
    const targetMsg = msgs.find(m => m.id === messageId);

    const newReport: MessageReport = {
      id: `rep-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      messageId,
      conversationId: targetMsg?.conversationId || '',
      reportedBy: currentUserId,
      reporterName: currentUser?.name || 'User',
      reporterRole: currentUser?.role || 'FARMER',
      reason: (reason as any) || 'INAPPROPRIATE',
      description,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      messageSnippet: targetMsg ? targetMsg.content : undefined,
      messageSenderId: targetMsg?.senderId,
      messageSenderName: targetMsg?.senderName
    };

    reports.push(newReport);
    setStoredItem(STORAGE_KEYS.MESSAGE_REPORTS, reports);
    return { success: true, message: 'Report submitted to moderation desk.' };
  },

  async toggleArchive(conversationId: string): Promise<boolean> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/conversations/${conversationId}/archive`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data?.isArchived || false;
      }
    } catch {
      // Fallback
    }

    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const currentUserId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'current-user';
    const idx = convs.findIndex(c => c.id === conversationId);
    if (idx === -1) return false;

    let isArchived = false;
    convs[idx].participants = convs[idx].participants.map(p => {
      if ((p.userId || p.id) === currentUserId) {
        isArchived = !p.isArchived;
        return { ...p, isArchived };
      }
      return p;
    });

    setStoredItem(STORAGE_KEYS.CONVERSATIONS, convs);
    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId } }));
    return isArchived;
  },

  async toggleMute(conversationId: string): Promise<boolean> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/conversations/${conversationId}/mute`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data?.isMuted || false;
      }
    } catch {
      // Fallback
    }

    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const currentUserId = localStorage.getItem(STORAGE_KEYS.CURRENT_USER_ID) || 'current-user';
    const idx = convs.findIndex(c => c.id === conversationId);
    if (idx === -1) return false;

    let isMuted = false;
    convs[idx].participants = convs[idx].participants.map(p => {
      if ((p.userId || p.id) === currentUserId) {
        isMuted = !p.isMuted;
        return { ...p, isMuted };
      }
      return p;
    });

    setStoredItem(STORAGE_KEYS.CONVERSATIONS, convs);
    window.dispatchEvent(new CustomEvent('km_chat_updated', { detail: { conversationId } }));
    return isMuted;
  },

  async searchMessages(q: string, conversationId?: string): Promise<ChatMessage[]> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const params = new URLSearchParams({ q });
      if (conversationId) params.set('conversationId', conversationId);
      const res = await fetch(`/api/v1/chat/search?${params.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data?.messages || [];
      }
    } catch {
      // Fallback
    }

    const msgs = getStoredItem<ChatMessage[]>(STORAGE_KEYS.MESSAGES, INITIAL_MESSAGES);
    const query = q.toLowerCase().trim();
    return msgs.filter(m => {
      if (conversationId && m.conversationId !== conversationId) return false;
      if (m.deletedAt) return false;
      return m.content.toLowerCase().includes(query);
    });
  },

  async getAdminInbox(): Promise<any> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch('/api/v1/chat/admin/inbox', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data;
      }
    } catch {
      // Fallback
    }

    const convs = getStoredItem<ChatConversation[]>(STORAGE_KEYS.CONVERSATIONS, INITIAL_CONVERSATIONS);
    const reports = getStoredItem<MessageReport[]>(STORAGE_KEYS.MESSAGE_REPORTS, []);
    return {
      supportConversations: convs.filter(c => c.type === 'SUPPORT' || c.type === 'ADMIN_RENTER' || c.type === 'ADMIN_OWNER'),
      disputeConversations: convs.filter(c => c.type === 'DISPUTE' || !!c.disputeId),
      pendingReportsCount: reports.filter(r => r.status === 'PENDING').length,
      totalConversations: convs.length
    };
  },

  async getMessageReports(): Promise<MessageReport[]> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch('/api/v1/chat/admin/reports', {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data?.reports || [];
      }
    } catch {
      // Fallback
    }

    return getStoredItem<MessageReport[]>(STORAGE_KEYS.MESSAGE_REPORTS, []);
  },

  async updateMessageReport(id: string, status: string): Promise<any> {
    try {
      const token = localStorage.getItem('km_auth_token') || sessionStorage.getItem('km_auth_token');
      const res = await fetch(`/api/v1/chat/admin/reports/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ status })
      });
      if (res.ok && res.headers.get('content-type')?.includes('application/json')) {
        const json = await res.json();
        return json.data?.report;
      }
    } catch {
      // Fallback
    }

    const reports = getStoredItem<MessageReport[]>(STORAGE_KEYS.MESSAGE_REPORTS, []);
    const idx = reports.findIndex(r => r.id === id);
    if (idx !== -1) {
      reports[idx] = {
        ...reports[idx],
        status: status as any
      };
      setStoredItem(STORAGE_KEYS.MESSAGE_REPORTS, reports);
      return reports[idx];
    }
    return null;
  },

  async getUnreadMessagesCount(userId: string): Promise<number> {
    const convs = await this.getConversations(userId);
    return convs.reduce((sum, c) => sum + (c.unreadCountForUser?.[userId] || 0), 0);
  },

  async deleteConversation(conversationId: string): Promise<void> {
    await this.toggleArchive(conversationId);
  }
};
