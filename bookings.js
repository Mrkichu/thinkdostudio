const express = require('express');
const router = express.Router();
const Booking = require('../models/Booking');
const Setting = require('../models/Setting');
const { protect, admin } = require('../middleware/auth');
const Razorpay = require('razorpay');

// Time slots available for booking
const REGULAR_SLOTS = [
  'Morning (6:00 AM - 12:00 PM)',
  'Afternoon (12:00 PM - 5:00 PM)',
  'Evening/Golden Hour (5:00 PM - 9:00 PM)',
];

// Confirmed booking query — blocks after payment or pay-at-venue reservation
const confirmedQuery = {
  $or: [
    { status: 'approved' },
    { paymentMethod: 'venue', status: 'pending' },
  ],
};

// Helper: build date range filter for a given dateStr
const dateRangeFilter = (dateStr) => {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  return { $gte: d, $lt: new Date(d.getTime() + 86400000) };
};

// Helper: check if an ENTIRE date is blocked (admin-blocked or all slots taken)
const isDateBlocked = async (dateStr) => {
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 1) return false;

  const queryDate = new Date(dateStr);
  queryDate.setHours(0, 0, 0, 0);

  // 1. Admin-blocked dates
  const settings = await Setting.findOne({ key: 'global' });
  if (settings && settings.blockedDates) {
    const adminBlocked = settings.blockedDates.some((d) => {
      const dbDate = new Date(d);
      dbDate.setHours(0, 0, 0, 0);
      return dbDate.getTime() === queryDate.getTime();
    });
    if (adminBlocked) return true;
  }

  const dateFilter = dateRangeFilter(dateStr);

  // 2. Full Day Coverage booking blocks the entire date
  const fullDayBooked = await Booking.findOne({
    eventDate: dateFilter,
    eventTime: 'Full Day Coverage',
    ...confirmedQuery,
  });
  if (fullDayBooked) return true;

  // 3. Date is fully blocked only when ALL regular slots are taken
  const bookedSlots = await Booking.find({
    eventDate: dateFilter,
    eventTime: { $in: REGULAR_SLOTS },
    ...confirmedQuery,
  }).select('eventTime');

  const bookedSet = new Set(bookedSlots.map((b) => b.eventTime));
  return REGULAR_SLOTS.every((slot) => bookedSet.has(slot));
};

// Helper: check if a SPECIFIC date+time slot is already booked
const isSlotBlocked = async (dateStr, eventTime) => {
  const mongoose = require('mongoose');
  if (mongoose.connection.readyState !== 1) return false;

  const dateFilter = dateRangeFilter(dateStr);

  // Full Day Coverage requires ALL slots to be free
  if (eventTime === 'Full Day Coverage') {
    const anyBooked = await Booking.findOne({ eventDate: dateFilter, ...confirmedQuery });
    return !!anyBooked;
  }

  // Any other slot is blocked if Full Day Coverage is booked
  const fullDayBooked = await Booking.findOne({
    eventDate: dateFilter,
    eventTime: 'Full Day Coverage',
    ...confirmedQuery,
  });
  if (fullDayBooked) return true;

  // Check specific time slot
  const slotBooked = await Booking.findOne({
    eventDate: dateFilter,
    eventTime,
    ...confirmedQuery,
  });
  return !!slotBooked;
};

// @desc    Check if a date is available
// @route   GET /api/bookings/check-availability
// @access  Public
router.get('/check-availability', async (req, res) => {
  const { date } = req.query;

  if (!date) {
    return res.status(400).json({ success: false, message: 'Please provide a date' });
  }

  try {
    const blocked = await isDateBlocked(date);
    res.json({
      success: true,
      available: !blocked,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get fully-blocked dates (all slots taken or admin-blocked)
// @route   GET /api/bookings/blocked-dates
// @access  Public
router.get('/blocked-dates', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, blockedDates: [] });
    }

    const settings = await Setting.findOne({ key: 'global' });
    const adminBlockedDates = (settings && settings.blockedDates) ? settings.blockedDates : [];

    // Get all confirmed bookings
    const confirmedBookings = await Booking.find(confirmedQuery).select('eventDate eventTime');

    // Group by date
    const byDate = {};
    confirmedBookings.forEach((b) => {
      const key = new Date(b.eventDate).toISOString().split('T')[0];
      if (!byDate[key]) byDate[key] = [];
      byDate[key].push(b.eventTime);
    });

    // A date is fully blocked if: Full Day Coverage is booked OR all 3 regular slots taken
    const fullyBookedDates = Object.entries(byDate)
      .filter(([, times]) => {
        if (times.includes('Full Day Coverage')) return true;
        return REGULAR_SLOTS.every((slot) => times.includes(slot));
      })
      .map(([dateStr]) => new Date(dateStr));

    res.json({
      success: true,
      blockedDates: [...adminBlockedDates, ...fullyBookedDates],
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get all blocked date+time slots (slot-level availability)
// @route   GET /api/bookings/blocked-slots
// @access  Public
router.get('/blocked-slots', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json({ success: true, blockedSlots: [] });
    }

    const confirmedBookings = await Booking.find(confirmedQuery).select('eventDate eventTime');

    const blockedSlots = confirmedBookings.map((b) => ({
      date: new Date(b.eventDate).toISOString().split('T')[0],
      time: b.eventTime,
    }));

    res.json({ success: true, blockedSlots });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Block a specific date
// @route   POST /api/bookings/block-date
// @access  Private/Admin
router.post('/block-date', protect, admin, async (req, res) => {
  const { date } = req.body;

  if (!date) {
    return res.status(400).json({ success: false, message: 'Date is required' });
  }

  try {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    let settings = await Setting.findOne({ key: 'global' });
    if (!settings) {
      settings = await Setting.create({ key: 'global', blockedDates: [targetDate] });
    } else {
      // Check if already in blockedDates
      const exists = settings.blockedDates.some(
        (d) => new Date(d).getTime() === targetDate.getTime()
      );
      if (!exists) {
        settings.blockedDates.push(targetDate);
        await settings.save();
      }
    }

    res.json({ success: true, message: 'Date blocked successfully', blockedDates: settings.blockedDates });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Unblock a specific date
// @route   POST /api/bookings/unblock-date
// @access  Private/Admin
router.post('/unblock-date', protect, admin, async (req, res) => {
  const { date } = req.body;

  if (!date) {
    return res.status(400).json({ success: false, message: 'Date is required' });
  }

  try {
    const targetDate = new Date(date);
    targetDate.setHours(0, 0, 0, 0);

    const settings = await Setting.findOne({ key: 'global' });
    if (settings) {
      settings.blockedDates = settings.blockedDates.filter(
        (d) => new Date(d).getTime() !== targetDate.getTime()
      );
      await settings.save();
    }

    res.json({ success: true, message: 'Date unblocked successfully', blockedDates: settings ? settings.blockedDates : [] });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Create a booking request
// @route   POST /api/bookings
// @access  Public
router.post('/', async (req, res) => {
  const {
    name,
    email,
    mobile,
    eventType,
    eventDate,
    eventTime,
    location,
    budget,
    requirements,
    userId,
    paymentMethod,
  } = req.body;

  try {
    const mongoose = require('mongoose');
    const totalAmount = parseFloat(budget) || 15000;
    const advanceAmount = Math.round(totalAmount * 0.1); // 10% advance
    const paymentAmount = paymentMethod === 'online' ? totalAmount : advanceAmount;

    if (mongoose.connection.readyState !== 1) {
      // MongoDB offline - create a mock booking record but still create a REAL Razorpay order
      const mockBookingId = `booking_mock_${Math.random().toString(36).substr(2, 9)}`;

      if (paymentMethod === 'venue') {
        // Pay at venue - no Razorpay needed
        const mockBooking = {
          _id: mockBookingId,
          user: userId || null,
          name, email, mobile, eventType,
          eventDate: new Date(eventDate),
          eventTime, location,
          budget: totalAmount,
          requirements,
          totalAmount, advanceAmount,
          paymentStatus: 'unpaid',
          status: 'pending',
          paymentMethod: 'venue',
          razorpayOrderId: null,
        };
        return res.status(201).json({
          success: true,
          booking: mockBooking,
          razorpayOrderId: null,
          keyId: null,
          advanceAmount,
          paymentAmount: 0,
        });
      }

      // Create a real Razorpay order even in mock/offline mode
      let razorpayOrderId = null;
      let keyId = process.env.RAZORPAY_KEY_ID;

      try {
        const razorpay = new Razorpay({
          key_id: process.env.RAZORPAY_KEY_ID,
          key_secret: process.env.RAZORPAY_KEY_SECRET,
        });
        const rzpOrder = await razorpay.orders.create({
          amount: paymentAmount * 100, // in paise
          currency: 'INR',
          receipt: `receipt_mock_${mockBookingId}`,
        });
        razorpayOrderId = rzpOrder.id;
      } catch (rzpErr) {
        console.warn('Razorpay order creation failed in mock mode:', rzpErr.message);
        // Last resort fallback - mock key signals frontend to skip real checkout
        razorpayOrderId = `order_mock_${Math.random().toString(36).substr(2, 9)}`;
        keyId = 'rzp_test_mockkeyid123';
      }

      const mockBooking = {
        _id: mockBookingId,
        user: userId || null,
        name, email, mobile, eventType,
        eventDate: new Date(eventDate),
        eventTime, location,
        budget: totalAmount,
        requirements,
        totalAmount, advanceAmount,
        paymentStatus: 'unpaid',
        status: 'pending',
        paymentMethod: paymentMethod || 'advance',
        razorpayOrderId,
      };

      return res.status(201).json({
        success: true,
        booking: mockBooking,
        razorpayOrderId,
        keyId,
        advanceAmount,
        paymentAmount,
      });
    }

    // Check if the entire date is admin-blocked
    const blocked = await isDateBlocked(eventDate);
    if (blocked) {
      return res.status(400).json({
        success: false,
        message: 'This date is fully booked. Please choose another date.',
      });
    }

    // Check if the specific time slot is already taken
    const slotTaken = await isSlotBlocked(eventDate, eventTime);
    if (slotTaken) {
      return res.status(400).json({
        success: false,
        message: `The ${eventTime} slot on this date is already reserved. Please choose a different time or date.`,
      });
    }

    const cleanUserId = (userId && mongoose.Types.ObjectId.isValid(userId)) ? userId : null;
    const booking = await Booking.create({
      user: cleanUserId,
      name,
      email,
      mobile,
      eventType,
      eventDate: new Date(eventDate),
      eventTime,
      location,
      budget: totalAmount,
      requirements,
      totalAmount,
      advanceAmount,
      paymentStatus: 'unpaid',
      status: 'pending',
      paymentMethod: paymentMethod || 'advance',
    });

    if (paymentMethod === 'venue') {
      return res.status(201).json({
        success: true,
        booking,
        razorpayOrderId: null,
        keyId: null,
        advanceAmount,
        paymentAmount: 0,
      });
    }

    // Generate Razorpay Order
    let razorpayOrder = null;
    try {
      const razorpay = new Razorpay({
        key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockkeyid123',
        key_secret: process.env.RAZORPAY_KEY_SECRET || 'mockkeysecret123',
      });

      const options = {
        amount: paymentAmount * 100, // amount in paise
        currency: 'INR',
        receipt: `receipt_booking_${booking._id}`,
      };

      razorpayOrder = await razorpay.orders.create(options);
      booking.razorpayOrderId = razorpayOrder.id;
      await booking.save();
    } catch (rzpError) {
      console.warn('Razorpay order creation failed, running in Mock Payment fallback:', rzpError.message);
      // Fallback for mock mode
      booking.razorpayOrderId = `order_mock_${Math.random().toString(36).substr(2, 9)}`;
      await booking.save();
    }

    res.status(201).json({
      success: true,
      booking,
      razorpayOrderId: booking.razorpayOrderId,
      keyId: process.env.RAZORPAY_KEY_ID || 'rzp_test_mockkeyid123',
      advanceAmount,
      paymentAmount,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get bookings for logged-in user
// @route   GET /api/bookings/my-bookings
// @access  Private
router.get('/my-bookings', protect, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1) {
      return res.json({
        success: true,
        bookings: [
          {
            _id: 'booking_mock_1',
            eventType: 'Wedding Photography',
            status: 'approved',
            paymentStatus: 'advance_paid',
            location: 'Grand Plaza Hall, Pondicherry',
            eventDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
            budget: 45000,
          },
          {
            _id: 'booking_mock_2',
            eventType: 'Candid Portrait Session',
            status: 'pending',
            paymentStatus: 'unpaid',
            location: 'White Town Streets, Pondicherry',
            eventDate: new Date(Date.now() + 25 * 24 * 60 * 60 * 1000),
            budget: 15000,
          }
        ]
      });
    }

    const query = { email: req.user.email };
    if (mongoose.Types.ObjectId.isValid(req.user._id)) {
      query.$or = [{ user: req.user._id }, { email: req.user.email }];
    }
    const bookings = await Booking.find(query).sort({ eventDate: 1 });

    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Get all bookings (Admin only)
// @route   GET /api/bookings
// @access  Private/Admin
router.get('/', protect, admin, async (req, res) => {
  try {
    const bookings = await Booking.find({}).sort({ eventDate: -1 });
    res.json({
      success: true,
      bookings,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Update booking status (Approve/Reject)
// @route   PUT /api/bookings/:id/status
// @access  Private/Admin
router.post('/:id/status', protect, admin, async (req, res) => {
  const { status } = req.body;

  if (!['approved', 'rejected', 'pending'].includes(status)) {
    return res.status(400).json({ success: false, message: 'Invalid status' });
  }

  try {
    const mongoose = require('mongoose');
    let booking;
    if (mongoose.connection.readyState !== 1 || !req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
      booking = {
        _id: req.params.id,
        status: 'pending',
        user: 'usr_mock_123',
        save: async () => {},
      };
    } else {
      booking = await Booking.findById(req.params.id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
    }

    booking.status = status;
    await booking.save();

    // Reward referral bonus points on booking approval
    if (status === 'approved' && booking.user && mongoose.connection.readyState === 1 && mongoose.Types.ObjectId.isValid(booking.user) && !booking.user.toString().startsWith('usr_mock')) {
      const client = await User.findById(booking.user);
      if (client) {
        // Gain 100 reward points for making a booking
        client.rewardPoints += 100;
        await client.save();
      }
    }

    res.json({
      success: true,
      message: `Booking status updated to ${status}`,
      booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Assign photographer to booking
// @route   PUT /api/bookings/:id/assign
// @access  Private/Admin
router.post('/:id/assign', protect, admin, async (req, res) => {
  const { photographer } = req.body;

  try {
    const mongoose = require('mongoose');
    let booking;
    if (mongoose.connection.readyState !== 1 || !req.params.id || !mongoose.Types.ObjectId.isValid(req.params.id)) {
      booking = {
        _id: req.params.id,
        assignedPhotographer: 'Not Assigned',
        save: async () => {},
      };
    } else {
      booking = await Booking.findById(req.params.id);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
    }

    booking.assignedPhotographer = photographer;
    await booking.save();

    res.json({
      success: true,
      message: `Photographer assigned: ${photographer}`,
      booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
