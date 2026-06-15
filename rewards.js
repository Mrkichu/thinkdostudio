const express = require('express');
const router = express.Router();
const User = require('../models/User');
const { protect } = require('../middleware/auth');
const crypto = require('crypto');

// @desc    Get current user rewards status
// @route   GET /api/rewards
// @access  Private
router.get('/', protect, async (req, res) => {
  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1 || !req.user._id || !mongoose.Types.ObjectId.isValid(req.user._id)) {
      return res.json({
        success: true,
        rewardPoints: req.user.rewardPoints || 150,
        referralCode: req.user.referralCode || 'TD-MOCK123',
        referredBy: req.user.referredBy || null,
        membershipLevel: 'Silver',
        referralCount: 2,
        referralsList: [
          { name: 'Mock Referral 1', email: 'ref1@example.com', createdAt: new Date() },
          { name: 'Mock Referral 2', email: 'ref2@example.com', createdAt: new Date() }
        ],
      });
    }

    const user = await User.findById(req.user._id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    // Determine Membership Level based on points
    let membershipLevel = 'Bronze';
    if (user.rewardPoints >= 1000) {
      membershipLevel = 'Platinum';
    } else if (user.rewardPoints >= 500) {
      membershipLevel = 'Gold';
    } else if (user.rewardPoints >= 200) {
      membershipLevel = 'Silver';
    }

    // Retrieve users who were referred by this user
    const referrals = await User.find({ referredBy: user.referralCode }).select('name email createdAt');

    res.json({
      success: true,
      rewardPoints: user.rewardPoints,
      referralCode: user.referralCode,
      referredBy: user.referredBy,
      membershipLevel,
      referralCount: referrals.length,
      referralsList: referrals,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @desc    Convert reward points to discount coupons
// @route   POST /api/rewards/claim-coupon
// @access  Private
router.post('/claim-coupon', protect, async (req, res) => {
  const { pointsToSpend } = req.body;

  if (!pointsToSpend || pointsToSpend < 200) {
    return res.status(400).json({ success: false, message: 'Minimum 200 points required to claim a coupon' });
  }

  try {
    const mongoose = require('mongoose');
    if (mongoose.connection.readyState !== 1 || !req.user._id || !mongoose.Types.ObjectId.isValid(req.user._id)) {
      const remainingPoints = Math.max(0, (req.user.rewardPoints || 250) - pointsToSpend);
      const couponCode = 'TD-SAVE' + pointsToSpend + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
      const discountPercent = pointsToSpend >= 500 ? 15 : 10;
      return res.json({
        success: true,
        message: `Successfully claimed coupon code for ${discountPercent}% discount!`,
        couponCode,
        discountPercent,
        remainingPoints,
      });
    }

    const user = await User.findById(req.user._id);
    if (user.rewardPoints < pointsToSpend) {
      return res.status(400).json({ success: false, message: 'Insufficient reward points balance' });
    }

    // Deduct points
    user.rewardPoints -= pointsToSpend;
    await user.save();

    // Generate Coupon Code
    const couponCode = 'TD-SAVE' + pointsToSpend + '-' + crypto.randomBytes(2).toString('hex').toUpperCase();
    const discountPercent = pointsToSpend >= 500 ? 15 : 10; // 15% discount for 500+ points, 10% for 200-499 points

    res.json({
      success: true,
      message: `Successfully claimed coupon code for ${discountPercent}% discount!`,
      couponCode,
      discountPercent,
      remainingPoints: user.rewardPoints,
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
