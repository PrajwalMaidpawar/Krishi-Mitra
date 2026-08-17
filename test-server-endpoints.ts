/**
 * Direct API endpoint test script for Krishi Mitra Express Backend
 */
import { app } from './server/src/app';
import { db } from './server/src/db/database';
import http from 'http';

async function runApiTests() {
  console.log('🧪 Starting Krishi Mitra Backend Endpoints Test...');
  
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(3099, resolve));
  const baseUrl = 'http://127.0.0.1:3099';

  let testsPassed = 0;
  let testsFailed = 0;

  function check(name: string, condition: boolean, details?: string) {
    if (condition) {
      console.log(`✅ [PASS] ${name}`);
      testsPassed++;
    } else {
      console.error(`❌ [FAIL] ${name}: ${details || 'Assertion failed'}`);
      testsFailed++;
    }
  }

  try {
    // 1. Health Check
    const healthRes = await fetch(`${baseUrl}/api/health`);
    const healthData = await healthRes.json();
    check('Health Check Endpoint', healthRes.status === 200 && healthData.status === 'healthy');

    // 2. Auth - Login Farmer
    const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'amit.farmer@agri.com', password: 'password123' })
    });
    const loginData = await loginRes.json();
    check('Auth Login Farmer', loginRes.status === 200 && loginData.success && !!loginData.data.token);
    const farmerToken = loginData.data.token;

    // 3. Auth - Login Owner
    const ownerLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'rajesh.patil@agri.com', password: 'password123' })
    });
    const ownerLoginData = await ownerLoginRes.json();
    check('Auth Login Owner', ownerLoginRes.status === 200 && ownerLoginData.success && !!ownerLoginData.data.token);
    const ownerToken = ownerLoginData.data.token;

    // 4. Auth - Login Admin
    const adminLoginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@krishimitra.gov.in', password: 'password123' })
    });
    const adminLoginData = await adminLoginRes.json();
    check('Auth Login Admin', adminLoginRes.status === 200 && adminLoginData.success && !!adminLoginData.data.token);
    const adminToken = adminLoginData.data.token;

    // 5. Auth - Me Profile
    const meRes = await fetch(`${baseUrl}/api/v1/auth/me`, {
      headers: { Authorization: `Bearer ${farmerToken}` }
    });
    const meData = await meRes.json();
    check('Auth /me Profile', meRes.status === 200 && meData.data.user.email === 'amit.farmer@agri.com');

    // 6. Machinery - List
    const machListRes = await fetch(`${baseUrl}/api/v1/machinery`);
    const machListData = await machListRes.json();
    check('Machinery List', machListRes.status === 200 && Array.isArray(machListData.data.items) && machListData.data.items.length > 0);
    const testMachinery = machListData.data.items[0];

    // 7. Machinery - Availability
    const availRes = await fetch(`${baseUrl}/api/v1/machinery/${testMachinery.id}/availability?startDate=2026-11-01&endDate=2026-11-04`);
    const availData = await availRes.json();
    check('Machinery Availability Check', availRes.status === 200 && availData.data.isAvailable !== undefined);

    // 8. Bookings - Calculate Quote
    const quoteRes = await fetch(`${baseUrl}/api/v1/bookings/quote`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        machineryId: testMachinery.id,
        startDate: '2026-11-05',
        endDate: '2026-11-07',
        driverIncluded: true
      })
    });
    const quoteData = await quoteRes.json();
    check('Booking Quote Calculation', quoteRes.status === 200 && quoteData.data.totalAmount > 0 && quoteData.data.durationDays === 3);

    // 9. Bookings - Create Booking
    const createBookingRes = await fetch(`${baseUrl}/api/v1/bookings`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        machineryId: testMachinery.id,
        startDate: '2026-11-05',
        endDate: '2026-11-07',
        driverIncluded: true,
        pickupAddress: 'Village Katol, Farm Gate 4'
      })
    });
    const createBookingData = await createBookingRes.json();
    check('Create Booking as Farmer', createBookingRes.status === 201 && createBookingData.data.booking.status === 'PENDING');
    const newBooking = createBookingData.data.booking;

    // 10. Bookings - Accept Booking as Owner
    const acceptRes = await fetch(`${baseUrl}/api/v1/bookings/${newBooking.id}/accept`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      },
      body: JSON.stringify({ notes: 'Ready for delivery' })
    });
    const acceptData = await acceptRes.json();
    check('Accept Booking as Owner', acceptRes.status === 200 && acceptData.data.booking.status === 'PAYMENT_PENDING');

    // 11. Payments - Create Razorpay Order
    const orderRes = await fetch(`${baseUrl}/api/v1/payments/order`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({ bookingId: newBooking.id })
    });
    const orderData = await orderRes.json();
    check('Create Payment Order', orderRes.status === 200 && !!orderData.data.orderId);

    // 12. Payments - Verify Payment
    const verifyRes = await fetch(`${baseUrl}/api/v1/payments/verify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id,
        razorpayOrderId: orderData.data.orderId,
        razorpayPaymentId: 'pay_mock_' + Date.now(),
        razorpaySignature: 'sig_mock_verified',
        paymentMethod: 'UPI'
      })
    });
    const verifyData = await verifyRes.json();
    check('Verify Payment & Confirm Booking', verifyRes.status === 200 && verifyData.data.booking.status === 'CONFIRMED');

    // 13. Handover - Initiate Handover with OTP
    const handoverInitRes = await fetch(`${baseUrl}/api/v1/handover/initiate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id,
        fuelLevel: 90,
        meterReadingHours: 1250,
        conditionNotes: 'All controls and hydraulics tested OK at handover'
      })
    });
    const handoverInitData = await handoverInitRes.json();
    check('Initiate Handover & Generate OTP', handoverInitRes.status === 201 && !!handoverInitData.data.handover.otp);
    const otp = handoverInitData.data.handover.otp;

    // 14. Handover - Confirm OTP by Farmer
    const handoverConfirmRes = await fetch(`${baseUrl}/api/v1/handover/confirm`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id,
        otp
      })
    });
    const handoverConfirmData = await handoverConfirmRes.json();
    check('Confirm Handover OTP -> Rental ACTIVE', handoverConfirmRes.status === 200 && handoverConfirmData.data.booking.status === 'ACTIVE');

    // 15. Return - Request Return by Farmer
    const returnReqRes = await fetch(`${baseUrl}/api/v1/returns/request`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id
      })
    });
    const returnReqData = await returnReqRes.json();
    check('Request Return', returnReqRes.status === 200 && returnReqData.data.booking.status === 'RETURN_REQUESTED');

    // 16. Return - Inspect and Complete Rental by Owner
    const inspectRes = await fetch(`${baseUrl}/api/v1/returns/inspect`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${ownerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id,
        engineHours: 1262,
        fuelLevelPercentage: 88,
        condition: 'EXCELLENT',
        damageFound: false,
        damageNotes: 'Clean return, no damages observed.'
      })
    });
    const inspectData = await inspectRes.json();
    check('Complete Inspection -> Rental COMPLETED', inspectRes.status === 200 && inspectData.data.booking.status === 'COMPLETED');

    // 17. Reviews - Submit Review
    const reviewRes = await fetch(`${baseUrl}/api/v1/reviews`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({
        bookingId: newBooking.id,
        rating: 5,
        comment: 'Excellent tractor, very fuel efficient and smooth operation!'
      })
    });
    const reviewData = await reviewRes.json();
    check('Submit Review for Completed Booking', reviewRes.status === 201 && reviewData.data.review.rating === 5);

    // 18. Favorites - Toggle Favorite
    const favToggleRes = await fetch(`${baseUrl}/api/v1/favorites/toggle`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${farmerToken}`
      },
      body: JSON.stringify({ machineryId: testMachinery.id })
    });
    const favToggleData = await favToggleRes.json();
    check('Toggle Machinery Favorite', favToggleRes.status === 200 && favToggleData.data.isFavorite !== undefined);

    // 19. Demand - Regional Intelligence
    const demandRes = await fetch(`${baseUrl}/api/v1/demand/forecast?state=Maharashtra`);
    const demandData = await demandRes.json();
    check('Regional Demand Forecast', demandRes.status === 200 && !!demandData.data.insight.peakSeason);

    // 20. Admin - Stats
    const adminStatsRes = await fetch(`${baseUrl}/api/v1/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    const adminStatsData = await adminStatsRes.json();
    check('Admin Dashboard Statistics', adminStatsRes.status === 200 && adminStatsData.data.totalMachinery > 0);

  } catch (err: any) {
    console.error('💥 Test suite runtime error:', err);
    testsFailed++;
  } finally {
    server.close();
  }

  console.log('\n==================================================');
  console.log(`🏁 API TEST SUITE FINISHED`);
  console.log(`✅ Passed: ${testsPassed}`);
  console.log(`❌ Failed: ${testsFailed}`);
  console.log('==================================================\n');

  if (testsFailed > 0) {
    process.exit(1);
  }
}

runApiTests();
