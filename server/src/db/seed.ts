import bcrypt from 'bcryptjs';
import { DatabaseTables } from './database';
import {
  UserEntity,
  FarmerEntity,
  OwnerEntity,
  MachineryEntity,
  BookingEntity,
  PaymentEntity,
  ReviewEntity,
  ConversationEntity,
  MessageEntity,
  NotificationEntity,
  DemandDataEntity,
  SmartRecommendationEntity
} from './schema';

export function getSeedData(): DatabaseTables {
  const defaultPasswordHash = bcrypt.hashSync('password123', 8);

  const users: UserEntity[] = [
    {
      id: 'user-farmer-1',
      name: 'Amit Kumar',
      email: 'amit.farmer@agri.com',
      phone: '+91 98231 44556',
      passwordHash: defaultPasswordHash,
      role: 'FARMER',
      status: 'ACTIVE',
      avatarUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=256&q=80',
      createdAt: '2026-01-10T08:00:00.000Z',
      updatedAt: '2026-01-10T08:00:00.000Z',
      lastLoginAt: '2026-08-16T10:30:00.000Z'
    },
    {
      id: 'user-owner-1',
      name: 'Rajesh Patil',
      email: 'rajesh.patil@agri.com',
      phone: '+91 94228 11223',
      passwordHash: defaultPasswordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
      createdAt: '2026-01-05T09:00:00.000Z',
      updatedAt: '2026-01-05T09:00:00.000Z',
      lastLoginAt: '2026-08-16T11:45:00.000Z'
    },
    {
      id: 'user-owner-2',
      name: 'Suresh Deshmukh',
      email: 'suresh.deshmukh@agri.com',
      phone: '+91 98901 22334',
      passwordHash: defaultPasswordHash,
      role: 'OWNER',
      status: 'ACTIVE',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80',
      createdAt: '2026-01-12T10:00:00.000Z',
      updatedAt: '2026-01-12T10:00:00.000Z'
    },
    {
      id: 'user-admin-1',
      name: 'Pooja Kulkarni (Agri Officer)',
      email: 'admin@krishimitra.gov.in',
      phone: '+91 91580 99887',
      passwordHash: defaultPasswordHash,
      role: 'ADMIN',
      status: 'ACTIVE',
      avatarUrl: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80',
      createdAt: '2026-01-01T00:00:00.000Z',
      updatedAt: '2026-01-01T00:00:00.000Z'
    }
  ];

  const farmers: FarmerEntity[] = [
    {
      id: 'farmer-profile-1',
      userId: 'user-farmer-1',
      address: 'Plot 45, Near Gram Panchayat Office',
      village: 'Kalmeshwar',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441501',
      latitude: 21.2333,
      longitude: 78.9167,
      landAcreage: 12,
      primaryCrop: 'Cotton & Soybean',
      profileCompletion: 95
    }
  ];

  const owners: OwnerEntity[] = [
    {
      id: 'owner-profile-1',
      userId: 'user-owner-1',
      address: 'Patil Agro Fleet Yard, Katol Bypass Road',
      village: 'Katol',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441302',
      latitude: 21.2721,
      longitude: 78.5861,
      fleetDescription: 'Fleet of 8 John Deere & Mahindra tractors with commercial laser levelers and balers.',
      verificationStatus: 'APPROVED',
      verificationDocuments: ['https://krishimitra.gov.in/docs/patil_rc_combined.pdf'],
      bankAccountNumber: '349019283401',
      bankIfsc: 'SBIN0001234',
      upiId: 'rajeshpatil@okaxis'
    },
    {
      id: 'owner-profile-2',
      userId: 'user-owner-2',
      address: 'Deshmukh Farm Machinery Hub',
      village: 'Saoner',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441107',
      latitude: 21.3833,
      longitude: 78.9167,
      fleetDescription: 'Specialized paddy harvesters and high-power rotavators.',
      verificationStatus: 'APPROVED',
      verificationDocuments: ['https://krishimitra.gov.in/docs/deshmukh_rc.pdf'],
      bankAccountNumber: '982019284451',
      bankIfsc: 'HDFC0000452',
      upiId: 'sureshdeshmukh@okhdfc'
    }
  ];

  const machinery: MachineryEntity[] = [
    {
      id: 'eq-tractor-1',
      ownerId: 'user-owner-1',
      name: 'John Deere 5310 4WD Heavy Duty Tractor',
      brand: 'John Deere',
      model: '5310 4WD PowerTech',
      categoryId: 'cat-tractors',
      categoryName: 'Tractors',
      description: 'High-torque 55 HP tractor equipped with dual clutch, power steering, and heavy hydraulic lift (2000 kg). Ideal for heavy disc ploughing, subsoiling, and laser land leveling.',
      year: 2024,
      horsepower: 55,
      fuelType: 'DIESEL',
      condition: 'EXCELLENT',
      hourlyRate: 350,
      dailyRate: 2200,
      weeklyRate: 13500,
      securityDeposit: 2000,
      driverAvailable: true,
      driverCostPerDay: 450,
      deliveryAvailable: true,
      deliveryChargePerKm: 15,
      location: 'Katol, Nagpur',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441302',
      latitude: 21.2721,
      longitude: 78.5861,
      status: 'AVAILABLE',
      verificationStatus: 'APPROVED',
      averageRating: 4.9,
      totalReviews: 24,
      totalRentals: 38,
      images: [
        'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80',
        'https://images.unsplash.com/photo-1527842891421-42eec6e703ea?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        'Engine Power': '55 HP @ 2400 RPM',
        'Cylinders': '3 Cylinder Turbocharged',
        'Transmission': '9 Forward + 3 Reverse Synchromesh',
        'Lifting Capacity': '2000 kg'
      },
      createdAt: '2026-02-01T00:00:00.000Z',
      updatedAt: '2026-08-10T00:00:00.000Z'
    },
    {
      id: 'eq-harvester-1',
      ownerId: 'user-owner-1',
      name: 'Preet 987 Self-Propelled Multi-Crop Combine Harvester',
      brand: 'Preet',
      model: '987 Combine',
      categoryId: 'cat-harvesters',
      categoryName: 'Harvesters',
      description: 'Self-propelled combine harvester designed for grain harvesting (wheat, soybean, paddy, and gram) with minimal grain loss (<1%). Includes grain tank capacity of 2400 liters.',
      year: 2023,
      horsepower: 101,
      fuelType: 'DIESEL',
      condition: 'EXCELLENT',
      hourlyRate: 850,
      dailyRate: 5500,
      weeklyRate: 34000,
      securityDeposit: 5000,
      driverAvailable: true,
      driverCostPerDay: 800,
      deliveryAvailable: true,
      deliveryChargePerKm: 25,
      location: 'Katol Bypass, Nagpur',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441302',
      latitude: 21.275,
      longitude: 78.59,
      status: 'AVAILABLE',
      verificationStatus: 'APPROVED',
      averageRating: 4.8,
      totalReviews: 18,
      totalRentals: 22,
      images: [
        'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        'Engine Power': '101 HP Ashok Leyland Engine',
        'Cutter Bar Width': '14 Feet',
        'Cleaning Area': '2.44 sq. meters'
      },
      createdAt: '2026-02-15T00:00:00.000Z',
      updatedAt: '2026-08-10T00:00:00.000Z'
    },
    {
      id: 'eq-rotavator-1',
      ownerId: 'user-owner-2',
      name: 'Shaktiman Semi-Champion 6 Feet Multi-Speed Rotavator',
      brand: 'Shaktiman',
      model: 'Semi-Champion 48 Blades',
      categoryId: 'cat-rotavators',
      categoryName: 'Rotavators & Tillers',
      description: 'Heavy duty 48 L-type blade rotavator for fine seedbed preparation in single pass. Compatible with 45+ HP tractors.',
      year: 2024,
      horsepower: 50,
      fuelType: 'MANUAL',
      condition: 'EXCELLENT',
      hourlyRate: 150,
      dailyRate: 900,
      weeklyRate: 5400,
      securityDeposit: 1500,
      driverAvailable: false,
      driverCostPerDay: 0,
      deliveryAvailable: true,
      deliveryChargePerKm: 10,
      location: 'Saoner, Nagpur',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441107',
      latitude: 21.3833,
      longitude: 78.9167,
      status: 'AVAILABLE',
      verificationStatus: 'APPROVED',
      averageRating: 4.7,
      totalReviews: 12,
      totalRentals: 19,
      images: [
        'https://images.unsplash.com/photo-1589923188900-85dae523342b?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        'Working Width': '180 cm (6 Feet)',
        'Number of Blades': '48 L-Type Boron Steel',
        'Gearbox': 'Multi-Speed 4 Speed'
      },
      createdAt: '2026-03-01T00:00:00.000Z',
      updatedAt: '2026-08-10T00:00:00.000Z'
    },
    {
      id: 'eq-sprayer-1',
      ownerId: 'user-owner-2',
      name: 'Aspee High Pressure Boom Sprayer 500L Tractor Mounted',
      brand: 'Aspee',
      model: 'HTP-500 Tractor Boom',
      categoryId: 'cat-sprayers',
      categoryName: 'Sprayers',
      description: '500-liter chemical tank with 24-nozzle hydraulic foldable boom arms (10m coverage width). Essential for uniform pest control in cotton, soybean, and chili fields.',
      year: 2024,
      horsepower: 35,
      fuelType: 'MANUAL',
      condition: 'EXCELLENT',
      hourlyRate: 120,
      dailyRate: 750,
      weeklyRate: 4500,
      securityDeposit: 1000,
      driverAvailable: true,
      driverCostPerDay: 400,
      deliveryAvailable: true,
      deliveryChargePerKm: 10,
      location: 'Saoner Rural, Nagpur',
      district: 'Nagpur',
      state: 'Maharashtra',
      pincode: '441107',
      latitude: 21.39,
      longitude: 78.92,
      status: 'AVAILABLE',
      verificationStatus: 'APPROVED',
      averageRating: 4.9,
      totalReviews: 9,
      totalRentals: 15,
      images: [
        'https://images.unsplash.com/photo-1628352081506-83c43123ed6d?auto=format&fit=crop&w=1200&q=80'
      ],
      specifications: {
        'Tank Capacity': '500 Liters Polyethylene',
        'Boom Width': '10 Meters (32 Feet)',
        'Working Pressure': '10-40 Bar'
      },
      createdAt: '2026-03-10T00:00:00.000Z',
      updatedAt: '2026-08-10T00:00:00.000Z'
    }
  ];

  const bookings: BookingEntity[] = [
    {
      id: 'bk-101',
      bookingNumber: 'KM-2026-0801',
      farmerId: 'user-farmer-1',
      farmerName: 'Amit Kumar',
      farmerPhone: '+91 98231 44556',
      farmerEmail: 'amit.farmer@agri.com',
      farmerLocation: 'Kalmeshwar, Nagpur',
      ownerId: 'user-owner-1',
      ownerName: 'Rajesh Patil',
      ownerPhone: '+91 94228 11223',
      machineryId: 'eq-tractor-1',
      machineryName: 'John Deere 5310 4WD Heavy Duty Tractor',
      machineryImage: 'https://images.unsplash.com/photo-1592982537447-7440770cbfc9?auto=format&fit=crop&w=1200&q=80',
      categoryId: 'cat-tractors',
      categoryName: 'Tractors',
      startDate: '2026-08-10',
      endDate: '2026-08-12',
      durationDays: 3,
      pricePerDay: 2200,
      baseAmount: 6600,
      driverIncluded: true,
      driverAmount: 1350,
      deliveryIncluded: false,
      deliveryAmount: 0,
      platformFee: 330,
      securityDeposit: 2000,
      discount: 0,
      tax: 0,
      totalAmount: 8280,
      ownerPayout: 7620,
      status: 'COMPLETED',
      paymentStatus: 'SUCCESS',
      razorpayOrderId: 'order_KM88192837',
      razorpayPaymentId: 'pay_KM9918234719',
      paidAt: '2026-08-09T14:30:00.000Z',
      pickupAddress: 'Farm Gate, Kalmeshwar Road, Nagpur',
      farmerNotes: 'Need tractor early morning at 6:00 AM.',
      createdAt: '2026-08-09T10:00:00.000Z',
      updatedAt: '2026-08-13T18:00:00.000Z'
    },
    {
      id: 'bk-102',
      bookingNumber: 'KM-2026-0802',
      farmerId: 'user-farmer-1',
      farmerName: 'Amit Kumar',
      farmerPhone: '+91 98231 44556',
      farmerEmail: 'amit.farmer@agri.com',
      farmerLocation: 'Kalmeshwar, Nagpur',
      ownerId: 'user-owner-1',
      ownerName: 'Rajesh Patil',
      ownerPhone: '+91 94228 11223',
      machineryId: 'eq-harvester-1',
      machineryName: 'Preet 987 Self-Propelled Multi-Crop Combine Harvester',
      machineryImage: 'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?auto=format&fit=crop&w=1200&q=80',
      categoryId: 'cat-harvesters',
      categoryName: 'Harvesters',
      startDate: '2026-08-20',
      endDate: '2026-08-22',
      durationDays: 3,
      pricePerDay: 5500,
      baseAmount: 16500,
      driverIncluded: true,
      driverAmount: 2400,
      deliveryIncluded: true,
      deliveryAmount: 500,
      platformFee: 825,
      securityDeposit: 5000,
      discount: 0,
      tax: 0,
      totalAmount: 20225,
      ownerPayout: 18575,
      status: 'CONFIRMED',
      paymentStatus: 'SUCCESS',
      razorpayOrderId: 'order_KM88192888',
      razorpayPaymentId: 'pay_KM9918234888',
      paidAt: '2026-08-16T09:15:00.000Z',
      pickupAddress: 'Survey 22, Kalmeshwar Shivar, Nagpur',
      farmerNotes: 'Soybean ready for harvest, driver must be experienced with wet crop.',
      createdAt: '2026-08-16T08:00:00.000Z',
      updatedAt: '2026-08-16T09:15:00.000Z'
    }
  ];

  const payments: PaymentEntity[] = [
    {
      id: 'pay-txn-1',
      bookingId: 'bk-101',
      bookingNumber: 'KM-2026-0801',
      userId: 'user-farmer-1',
      userName: 'Amit Kumar',
      ownerId: 'user-owner-1',
      ownerName: 'Rajesh Patil',
      provider: 'RAZORPAY',
      providerOrderId: 'order_KM88192837',
      providerPaymentId: 'pay_KM9918234719',
      paymentMethod: 'RAZORPAY_UPI',
      amount: 8280,
      currency: 'INR',
      platformFee: 330,
      ownerPayout: 7620,
      securityDeposit: 2000,
      status: 'SUCCESS',
      paidAt: '2026-08-09T14:30:00.000Z',
      createdAt: '2026-08-09T14:30:00.000Z',
      updatedAt: '2026-08-09T14:30:00.000Z'
    },
    {
      id: 'pay-txn-2',
      bookingId: 'bk-102',
      bookingNumber: 'KM-2026-0802',
      userId: 'user-farmer-1',
      userName: 'Amit Kumar',
      ownerId: 'user-owner-1',
      ownerName: 'Rajesh Patil',
      provider: 'RAZORPAY',
      providerOrderId: 'order_KM88192888',
      providerPaymentId: 'pay_KM9918234888',
      paymentMethod: 'RAZORPAY_CARD',
      amount: 20225,
      currency: 'INR',
      platformFee: 825,
      ownerPayout: 18575,
      securityDeposit: 5000,
      status: 'SUCCESS',
      paidAt: '2026-08-16T09:15:00.000Z',
      createdAt: '2026-08-16T09:15:00.000Z',
      updatedAt: '2026-08-16T09:15:00.000Z'
    }
  ];

  const reviews: ReviewEntity[] = [
    {
      id: 'rev-1',
      bookingId: 'bk-101',
      bookingNumber: 'KM-2026-0801',
      reviewerId: 'user-farmer-1',
      reviewerName: 'Amit Kumar',
      reviewerRole: 'FARMER',
      reviewedUserId: 'user-owner-1',
      reviewedUserName: 'Rajesh Patil',
      machineryId: 'eq-tractor-1',
      machineryName: 'John Deere 5310 4WD Heavy Duty Tractor',
      rating: 5,
      communicationRating: 5,
      reliabilityRating: 5,
      conditionRating: 5,
      comment: 'Tractor was in pristine condition, fully fueled, and the driver Rajesh Patil sent was extremely skilled on difficult soil.',
      createdAt: '2026-08-13T19:00:00.000Z'
    }
  ];

  const conversations: ConversationEntity[] = [
    {
      id: 'conv-101',
      type: 'RENTER_OWNER',
      participants: [
        {
          id: 'user-farmer-1',
          userId: 'user-farmer-1',
          name: 'Amit Kumar',
          role: 'FARMER',
          avatarUrl: 'https://images.unsplash.com/photo-1544717305-2782549b5136?auto=format&fit=crop&w=256&q=80',
          phone: '+91 98231 44556',
          location: 'Kalmeshwar, Nagpur',
          joinedAt: '2026-08-16T08:30:00.000Z'
        },
        {
          id: 'user-owner-1',
          userId: 'user-owner-1',
          name: 'Rajesh Patil',
          role: 'OWNER',
          avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=256&q=80',
          phone: '+91 94228 11223',
          location: 'Katol, Nagpur',
          joinedAt: '2026-08-16T08:30:00.000Z'
        }
      ],
      equipmentId: 'eq-harvester-1',
      equipmentName: 'Preet 987 Self-Propelled Multi-Crop Combine Harvester',
      equipmentImage: 'https://images.unsplash.com/photo-1530267981375-f0de937f5f13?auto=format&fit=crop&w=1200&q=80',
      equipmentRate: 5500,
      bookingId: 'bk-102',
      bookingCode: 'KM-2026-0802',
      topic: 'Harvester pickup details for soybean fields',
      lastMessage: 'Harvester has completed full maintenance and is ready for dispatch on August 20th.',
      lastMessageSenderId: 'user-owner-1',
      lastMessageTime: '2026-08-16T11:45:00.000Z',
      unreadCountForUser: {
        'user-farmer-1': 1,
        'user-owner-1': 0
      },
      createdAt: '2026-08-16T08:30:00.000Z',
      updatedAt: '2026-08-16T11:45:00.000Z'
    }
  ];

  const messages: MessageEntity[] = [
    {
      id: 'msg-1',
      conversationId: 'conv-101',
      senderId: 'user-farmer-1',
      senderName: 'Amit Kumar',
      senderRole: 'FARMER',
      receiverId: 'user-owner-1',
      receiverName: 'Rajesh Patil',
      receiverRole: 'OWNER',
      content: 'Namaskar Rajesh ji, will the harvester be able to navigate narrow field bunds in Kalmeshwar?',
      isRead: true,
      status: 'READ',
      messageType: 'TEXT',
      sentAt: '2026-08-16T08:30:00.000Z',
      createdAt: '2026-08-16T08:30:00.000Z'
    },
    {
      id: 'msg-2',
      conversationId: 'conv-101',
      senderId: 'user-owner-1',
      senderName: 'Rajesh Patil',
      senderRole: 'OWNER',
      receiverId: 'user-farmer-1',
      receiverName: 'Amit Kumar',
      receiverRole: 'FARMER',
      content: 'Harvester has completed full maintenance and is ready for dispatch on August 20th.',
      isRead: false,
      status: 'DELIVERED',
      messageType: 'TEXT',
      sentAt: '2026-08-16T11:45:00.000Z',
      createdAt: '2026-08-16T11:45:00.000Z'
    }
  ];

  const notifications: NotificationEntity[] = [
    {
      id: 'notif-1',
      userId: 'user-farmer-1',
      title: 'Booking Confirmed!',
      message: 'Your booking for Preet 987 Harvester (#KM-2026-0802) is verified and confirmed.',
      type: 'BOOKING',
      referenceId: 'bk-102',
      link: '/farmer/bookings',
      isRead: false,
      createdAt: '2026-08-16T09:15:00.000Z'
    },
    {
      id: 'notif-2',
      userId: 'user-owner-1',
      title: 'New Paid Booking (#KM-2026-0802)',
      message: 'Farmer Amit Kumar completed payment of Rs. 20,225 into Krishi Mitra Escrow.',
      type: 'PAYMENT',
      referenceId: 'bk-102',
      link: '/owner/bookings',
      isRead: true,
      createdAt: '2026-08-16T09:15:00.000Z'
    }
  ];

  const demandData: DemandDataEntity[] = [
    {
      id: 'dem-1',
      machineryCategory: 'cat-harvesters',
      district: 'Nagpur',
      state: 'Maharashtra',
      month: 'August 2026',
      bookingCount: 42,
      searchCount: 310,
      averageDailyRate: 5400,
      utilizationRate: 88.5
    },
    {
      id: 'dem-2',
      machineryCategory: 'cat-tractors',
      district: 'Nagpur',
      state: 'Maharashtra',
      month: 'August 2026',
      bookingCount: 95,
      searchCount: 680,
      averageDailyRate: 2150,
      utilizationRate: 74.2
    },
    {
      id: 'dem-3',
      machineryCategory: 'cat-rotavators',
      district: 'Nagpur',
      state: 'Maharashtra',
      month: 'August 2026',
      bookingCount: 38,
      searchCount: 220,
      averageDailyRate: 900,
      utilizationRate: 62.0
    }
  ];

  const recommendations: SmartRecommendationEntity[] = [
    {
      id: 'rec-1',
      farmerId: 'user-farmer-1',
      machineryId: 'eq-rotavator-1',
      score: 94,
      reason: 'Recommended for post-harvest soil conditioning based on your Kalmeshwar acreage.',
      createdAt: '2026-08-16T00:00:00.000Z'
    }
  ];

  return {
    users,
    farmers,
    owners,
    machinery,
    availability: [],
    maintenance: [],
    bookings,
    payments,
    refunds: [],
    payouts: [],
    handovers: [],
    returns: [],
    disputes: [],
    reviews,
    conversations,
    messages,
    messageReports: [],
    notifications,
    favorites: [],
    auditLogs: [],
    demandData,
    recommendations
  };
}
