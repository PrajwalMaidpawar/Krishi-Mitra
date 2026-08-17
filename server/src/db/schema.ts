import { BookingStatus, UserRole } from '../config/constants';

export interface UserEntity {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  role: UserRole;
  status: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION';
  avatarUrl?: string;
  createdAt: string;
  updatedAt: string;
  lastLoginAt?: string;
}

export interface FarmerEntity {
  id: string;
  userId: string;
  address?: string;
  village?: string;
  district: string;
  state: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  landAcreage?: number;
  primaryCrop?: string;
  profileCompletion: number;
}

export interface OwnerEntity {
  id: string;
  userId: string;
  address?: string;
  village?: string;
  district: string;
  state: string;
  pincode?: string;
  latitude?: number;
  longitude?: number;
  fleetDescription?: string;
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  verificationDocuments?: string[];
  bankAccountNumber?: string;
  bankIfsc?: string;
  upiId?: string;
}

export interface MachineryEntity {
  id: string;
  ownerId: string;
  name: string;
  brand: string;
  model: string;
  categoryId: string;
  categoryName: string;
  description: string;
  year: number;
  horsepower: number;
  fuelType: 'DIESEL' | 'ELECTRIC' | 'PETROL' | 'MANUAL';
  condition: 'EXCELLENT' | 'GOOD' | 'FAIR';
  hourlyRate: number;
  dailyRate: number;
  weeklyRate: number;
  securityDeposit: number;
  driverAvailable: boolean;
  driverCostPerDay: number;
  deliveryAvailable: boolean;
  deliveryChargePerKm: number;
  location: string;
  district: string;
  state: string;
  pincode: string;
  latitude: number;
  longitude: number;
  status: 'AVAILABLE' | 'MAINTENANCE' | 'INACTIVE';
  verificationStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'SUSPENDED';
  rejectionReason?: string;
  averageRating: number;
  totalReviews: number;
  totalRentals: number;
  images: string[];
  specifications: Record<string, string>;
  createdAt: string;
  updatedAt: string;
}

export interface MachineryAvailabilityEntity {
  id: string;
  machineryId: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status: 'BLOCKED' | 'BOOKED' | 'MAINTENANCE';
  reason?: string;
  bookingId?: string;
  createdAt: string;
}

export interface MaintenanceEntity {
  id: string;
  machineryId: string;
  ownerId: string;
  startDate: string;
  endDate: string;
  description: string;
  cost?: number;
  serviceCenterName?: string;
  status: 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED';
  createdAt: string;
}

export interface BookingEntity {
  id: string;
  bookingNumber: string; // KM-YYYY-XXXX
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  farmerEmail: string;
  farmerLocation: string;
  ownerId: string;
  ownerName: string;
  ownerPhone: string;
  machineryId: string;
  machineryName: string;
  machineryImage: string;
  categoryId: string;
  categoryName: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  durationDays: number;
  pricePerDay: number;
  baseAmount: number;
  driverIncluded: boolean;
  driverAmount: number;
  deliveryIncluded: boolean;
  deliveryAmount: number;
  platformFee: number;
  securityDeposit: number;
  discount: number;
  tax: number;
  totalAmount: number;
  ownerPayout: number;
  status: BookingStatus;
  paymentStatus: 'CREATED' | 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  paidAt?: string;
  ownerNotes?: string;
  rejectionReason?: string;
  cancellationReason?: string;
  pickupAddress: string;
  farmerNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentEntity {
  id: string;
  bookingId: string;
  bookingNumber: string;
  userId: string;
  userName: string;
  ownerId: string;
  ownerName: string;
  provider: 'RAZORPAY' | 'MANUAL';
  providerOrderId: string;
  providerPaymentId?: string;
  providerSignature?: string;
  paymentMethod: 'RAZORPAY_UPI' | 'RAZORPAY_CARD' | 'RAZORPAY_NETBANKING' | 'CASH_ON_DELIVERY';
  amount: number;
  currency: string;
  platformFee: number;
  ownerPayout: number;
  securityDeposit: number;
  status: 'SUCCESS' | 'FAILED' | 'PENDING' | 'REFUNDED';
  paidAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RefundEntity {
  id: string;
  bookingId: string;
  paymentId: string;
  amount: number;
  reason: string;
  status: 'PENDING' | 'PROCESSED' | 'FAILED';
  providerRefundId?: string;
  processedAt?: string;
  createdAt: string;
}

export interface PayoutEntity {
  id: string;
  bookingId: string;
  ownerId: string;
  amount: number;
  status: 'SCHEDULED' | 'PAID' | 'ON_HOLD';
  providerReference?: string;
  paidAt?: string;
  createdAt: string;
}

export interface HandoverEntity {
  id: string;
  bookingId: string;
  initiatedBy: string;
  verificationCode: string;
  startTime: string;
  startCondition: 'EXCELLENT' | 'GOOD' | 'FAIR';
  fuelLevelPercentage: number;
  engineHours: number;
  notes?: string;
  images: string[];
  farmerConfirmed: boolean;
  ownerConfirmed: boolean;
  confirmedAt?: string;
  createdAt: string;
}

export interface ReturnEntity {
  id: string;
  bookingId: string;
  returnTime: string;
  fuelLevelPercentage: number;
  engineHours: number;
  condition: 'EXCELLENT' | 'GOOD' | 'DAMAGED' | 'FAIR';
  damageFound: boolean;
  damageNotes?: string;
  images: string[];
  depositDeductionAmount: number;
  farmerConfirmed: boolean;
  ownerConfirmed: boolean;
  confirmedAt?: string;
  createdAt: string;
}

export interface DisputeEntity {
  id: string;
  bookingId: string;
  bookingNumber: string;
  raisedById: string;
  raisedByName: string;
  raisedByRole: UserRole;
  againstId: string;
  againstName: string;
  reason: string;
  description: string;
  evidenceImages?: string[];
  status: 'OPEN' | 'UNDER_REVIEW' | 'RESOLVED' | 'DISMISSED';
  resolution?: string;
  adminNotes?: string;
  refundAmount?: number;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
}

export interface ReviewEntity {
  id: string;
  bookingId: string;
  bookingNumber: string;
  reviewerId: string;
  reviewerName: string;
  reviewerRole: UserRole;
  reviewedUserId: string;
  reviewedUserName: string;
  machineryId: string;
  machineryName: string;
  rating: number; // 1-5
  communicationRating?: number;
  reliabilityRating?: number;
  conditionRating?: number;
  comment: string;
  createdAt: string;
}

export interface MessageReportEntity {
  id: string;
  messageId: string;
  conversationId: string;
  reportedBy: string;
  reporterName: string;
  reporterRole: UserRole;
  reason: 'SPAM' | 'HARASSMENT' | 'FRAUD' | 'ABUSE' | 'INAPPROPRIATE' | 'SUSPICIOUS_PAYMENT' | 'OTHER';
  description?: string;
  status: 'PENDING' | 'REVIEWED' | 'DISMISSED' | 'ACTION_TAKEN';
  createdAt: string;
  resolvedAt?: string;
  resolvedBy?: string;
}

export interface ConversationParticipant {
  id: string;
  userId: string;
  name: string;
  role: UserRole;
  avatarUrl?: string;
  phone?: string;
  location?: string;
  joinedAt: string;
  lastReadAt?: string;
  isArchived?: boolean;
  isMuted?: boolean;
}

export interface ConversationEntity {
  id: string;
  type: 'DIRECT' | 'SUPPORT' | 'BOOKING' | 'DISPUTE' | 'RENTER_OWNER' | 'ADMIN_RENTER' | 'ADMIN_OWNER';
  contextType?: 'NONE' | 'MACHINERY' | 'BOOKING' | 'DISPUTE' | 'SUPPORT';
  contextId?: string;
  participants: ConversationParticipant[];
  equipmentId?: string;
  equipmentName?: string;
  equipmentImage?: string;
  equipmentRate?: number;
  bookingId?: string;
  bookingCode?: string;
  bookingDates?: string;
  disputeId?: string;
  disputeCode?: string;
  topic?: string;
  lastMessage?: string;
  lastMessageSenderId?: string;
  lastMessageAt?: string;
  lastMessageTime?: string;
  unreadCountForUser: Record<string, number>;
  createdAt: string;
  updatedAt: string;
}

export interface MessageEntity {
  id: string;
  conversationId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  senderAvatar?: string;
  receiverId?: string;
  receiverName?: string;
  receiverRole?: UserRole;
  messageType: 'TEXT' | 'IMAGE' | 'FILE' | 'SYSTEM';
  content: string;
  replyToMessageId?: string;
  replyToMessageSnippet?: string;
  replyToSenderName?: string;
  attachmentUrl?: string;
  attachmentType?: 'IMAGE' | 'DOCUMENT' | 'AUDIO';
  attachmentName?: string;
  attachmentSize?: number;
  status: 'SENT' | 'DELIVERED' | 'READ';
  isRead: boolean;
  sentAt: string;
  deliveredAt?: string;
  readAt?: string;
  editedAt?: string;
  deletedAt?: string;
  reactions?: Record<string, string>; // userId -> emoji string
  createdAt: string;
}

export interface NotificationEntity {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: 'BOOKING' | 'PAYMENT' | 'EQUIPMENT' | 'SYSTEM' | 'DISPUTE';
  referenceId?: string;
  link?: string;
  isRead: boolean;
  createdAt: string;
}

export interface FavoriteEntity {
  id: string;
  farmerId: string;
  machineryId: string;
  createdAt: string;
}

export interface AuditLogEntity {
  id: string;
  actorId: string;
  actorName: string;
  actorRole: UserRole;
  action: string;
  entity: string;
  entityId: string;
  previousValue?: any;
  newValue?: any;
  ipAddress?: string;
  userAgent?: string;
  createdAt: string;
}

export interface DemandDataEntity {
  id: string;
  machineryCategory: string;
  district: string;
  state: string;
  month: string;
  bookingCount: number;
  searchCount: number;
  averageDailyRate: number;
  utilizationRate: number; // 0 to 100 percentage
}

export interface SmartRecommendationEntity {
  id: string;
  farmerId: string;
  machineryId: string;
  score: number; // 0 to 100
  reason: string;
  createdAt: string;
}
