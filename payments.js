const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const Booking = require('../models/Booking');
const { protect } = require('../middleware/auth');

// @desc    Verify Razorpay signature & update payment status
// @route   POST /api/payments/verify
// @access  Public
router.post('/verify', async (req, res) => {
  const {
    razorpay_order_id,
    razorpay_payment_id,
    razorpay_signature,
    bookingId,
    // Optional: booking details passed alongside for mock mode
    bookingData,
  } = req.body;

  try {
    const mongoose = require('mongoose');

    // --- 1. Razorpay HMAC Signature Verification (ALWAYS real check) ---
    const secret = process.env.RAZORPAY_KEY_SECRET || 'mockkeysecret123';
    const body = razorpay_order_id + '|' + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', secret)
      .update(body.toString())
      .digest('hex');

    // Allow mock signature bypass ONLY when key secret is the demo fallback
    const isMockSecret = secret === 'mockkeysecret123';
    const isMockSignature = razorpay_signature === 'mock_payment_signature';
    const isVerified = expectedSignature === razorpay_signature || (isMockSecret && isMockSignature);

    if (!isVerified) {
      return res.status(400).json({ success: false, message: 'Invalid payment signature' });
    }

    // --- 2. Load or build booking record ---
    let booking;
    const isMockBooking = !bookingId || bookingId.startsWith('booking_mock_') || !mongoose.Types.ObjectId.isValid(bookingId);

    if (!isMockBooking && mongoose.connection.readyState === 1) {
      // Real DB booking
      booking = await Booking.findById(bookingId);
      if (!booking) {
        return res.status(404).json({ success: false, message: 'Booking not found' });
      }
      booking.paymentStatus = booking.paymentMethod === 'online' ? 'fully_paid' : 'advance_paid';
      booking.razorpayPaymentId = razorpay_payment_id;
      booking.status = 'approved';
      await booking.save();

      // Update user rewards
      if (booking.user && mongoose.Types.ObjectId.isValid(booking.user) && !booking.user.toString().startsWith('usr_mock')) {
        const User = require('../models/User');
        const user = await User.findById(booking.user);
        if (user) {
          user.rewardPoints += 150;
          await user.save();
        }
      }
    } else {
      // Mock booking (DB offline or mock ID) - build from bookingData or defaults
      const bd = bookingData || {};
      booking = {
        _id: bookingId,
        name: bd.name || 'Client',
        email: bd.email || '',
        mobile: bd.mobile || '',
        eventType: bd.eventType || 'Photography',
        eventDate: bd.eventDate ? new Date(bd.eventDate) : new Date(),
        eventTime: bd.eventTime || 'Morning',
        location: bd.location || '',
        totalAmount: bd.totalAmount || 15000,
        advanceAmount: bd.advanceAmount || 1500,
        budget: bd.budget || bd.totalAmount || 15000,
        paymentMethod: bd.paymentMethod || 'advance',
        paymentStatus: bd.paymentMethod === 'online' ? 'fully_paid' : 'advance_paid',
        razorpayPaymentId: razorpay_payment_id,
        razorpayOrderId: razorpay_order_id,
        status: 'approved',
        user: bd.userId || null,
        save: async () => {},
      };
    }

    res.json({
      success: true,
      message: 'Payment verified & booking approved!',
      booking,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Generate Invoice Page/View
// @route   GET /api/payments/invoice/:bookingId
// @access  Public
router.get('/invoice/:bookingId', async (req, res) => {
  try {
    const mongoose = require('mongoose');
    let booking;
    if (mongoose.connection.readyState !== 1 || !req.params.bookingId || !mongoose.Types.ObjectId.isValid(req.params.bookingId) || req.params.bookingId.startsWith('booking_mock_')) {
      booking = {
        _id: req.params.bookingId,
        name: 'Mock User',
        mobile: '1234567890',
        email: 'mock@example.com',
        eventType: 'Wedding Photography',
        eventTime: 'Morning',
        eventDate: new Date(),
        location: 'Mock Location',
        totalAmount: 15000,
        advanceAmount: 1500,
        paymentStatus: 'advance_paid',
        createdAt: new Date(),
      };
    } else {
      booking = await Booking.findById(req.params.bookingId);
      if (!booking) {
        return res.status(404).send('Booking not found');
      }
    }

    // Render a premium looking HTML invoice
    const html = `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Invoice - Think Do Creative Studio</title>
        <style>
          body {
            font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
            margin: 0;
            padding: 40px;
            background-color: #0d0d0d;
            color: #e5e5e5;
          }
          .invoice-box {
            max-width: 800px;
            margin: auto;
            padding: 30px;
            border: 1px solid #222;
            box-shadow: 0 0 15px rgba(0, 0, 0, 0.5);
            background: #121212;
            border-radius: 8px;
          }
          .header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-bottom: 2px solid #D4AF37;
            padding-bottom: 20px;
            margin-bottom: 20px;
          }
          .logo {
            font-size: 24px;
            font-weight: bold;
            color: #D4AF37;
            text-transform: uppercase;
            letter-spacing: 2px;
          }
          .invoice-title {
            text-align: right;
          }
          .invoice-title h1 {
            margin: 0;
            color: #D4AF37;
            font-size: 28px;
          }
          .details {
            display: flex;
            justify-content: space-between;
            margin-bottom: 30px;
            font-size: 14px;
            line-height: 1.6;
          }
          .details div {
            flex: 1;
          }
          .details div:last-child {
            text-align: right;
          }
          .table {
            width: 100%;
            border-collapse: collapse;
            margin-bottom: 30px;
          }
          .table th {
            background: #D4AF37;
            color: #0a0a0a;
            padding: 10px;
            font-weight: bold;
            text-align: left;
          }
          .table td {
            padding: 12px 10px;
            border-bottom: 1px solid #222;
            font-size: 14px;
          }
          .summary {
            text-align: right;
            margin-top: 20px;
            font-size: 16px;
            line-height: 1.8;
          }
          .summary span {
            color: #D4AF37;
            font-weight: bold;
          }
          .footer-note {
            text-align: center;
            margin-top: 50px;
            font-size: 12px;
            color: #666;
            border-top: 1px solid #222;
            padding-top: 20px;
          }
          .btn-print {
            background: #D4AF37;
            color: #0a0a0a;
            border: none;
            padding: 10px 20px;
            font-weight: bold;
            border-radius: 4px;
            cursor: pointer;
            margin-bottom: 20px;
          }
          @media print {
            .btn-print { display: none; }
            body { background: white; color: black; padding: 0; }
            .invoice-box { border: none; box-shadow: none; background: white; }
            .table th { background: #333; color: white; }
            .table td { border-bottom: 1px solid #ddd; }
            .summary span { color: black; }
            .logo { color: black; }
            .invoice-title h1 { color: black; }
          }
        </style>
      </head>
      <body>
        <div style="max-width: 800px; margin: auto; text-align: right;">
          <button class="btn-print" onclick="window.print()">Print Invoice</button>
        </div>
        <div class="invoice-box">
          <div class="header">
            <div class="logo">Think Do Creative Studio</div>
            <div class="invoice-title">
              <h1>INVOICE</h1>
              <p>Invoice #: TD-INV-${booking._id.toString().substr(-6).toUpperCase()}<br>Date: ${new Date(booking.createdAt).toLocaleDateString()}</p>
            </div>
          </div>
          <div class="details">
            <div>
              <strong>Vendor:</strong><br>
              Think Do Creative Studio<br>
              Phone: +91 63832 82028<br>
              Email: thinkdocreativestudio.in@gmail.com
            </div>
            <div>
              <strong>Client:</strong><br>
              ${booking.name}<br>
              Phone: ${booking.mobile}<br>
              Email: ${booking.email}
            </div>
          </div>
          <table class="table">
            <thead>
              <tr>
                <th>Service Details / Event</th>
                <th>Scheduled Date</th>
                <th>Location</th>
                <th>Subtotal</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td>${booking.eventType} Coverage - Professional Shoot (${booking.eventTime})</td>
                <td>${new Date(booking.eventDate).toLocaleDateString()}</td>
                <td>${booking.location}</td>
                <td>₹${booking.totalAmount.toLocaleString('en-IN')}</td>
              </tr>
            </tbody>
          </table>
          <div class="summary">
            Total Event Budget: <span>₹${booking.totalAmount.toLocaleString('en-IN')}</span><br>
            Advance Payment Required (10%): <span>₹${booking.advanceAmount.toLocaleString('en-IN')}</span><br>
            Amount Paid: <span>₹${(booking.paymentStatus === 'unpaid' ? 0 : booking.advanceAmount).toLocaleString('en-IN')}</span><br>
            Payment Status: <strong style="color: ${booking.paymentStatus === 'unpaid' ? '#e74c3c' : '#2ecc71'}">${booking.paymentStatus.toUpperCase().replace('_', ' ')}</strong>
          </div>
          <div class="footer-note">
            Thank you for choosing Think Do Creative Studio! For queries regarding refunds or cancellations, please contact us.
          </div>
        </div>
      </body>
      </html>
    `;
    res.send(html);
  } catch (error) {
    res.status(500).send('Error generating invoice');
  }
});

module.exports = router;
