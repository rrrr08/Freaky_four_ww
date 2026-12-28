const express = require('express');
const bcrypt = require('bcryptjs');
const rateLimit = require('express-rate-limit');
const User = require('../models/User');
const PredictionUser = require('../models/prediction_user');
const { authenticateToken } = require('../middlewares/adminMiddleware');

const router = express.Router();
const passwordLimiter = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Please try again in 15 minutes.' } });
const text = (value) => (typeof value === 'string' ? value.trim() : '');

router.put('/profile', authenticateToken, async (req, res) => {
  const [name, mobile, year, department] = ['name', 'mobile', 'year', 'department'].map((key) => text(req.body?.[key]));
  if (name.length < 2 || name.length > 100) return res.status(400).json({ message: 'Please enter your name' });
  if (mobile && !/^\+?[\d\s-]{7,16}$/.test(mobile)) return res.status(400).json({ message: 'Please enter a valid mobile number' });
  if (year.length > 40 || department.length > 100) return res.status(400).json({ message: 'That is too long' });
  if (mobile && await User.exists({ mobile, _id: { $ne: req.user._id } })) return res.status(409).json({ message: 'That mobile number is already in use' });
  await User.updateOne({ _id: req.user._id }, { name, mobile, year, department });
  await PredictionUser.updateOne({ email: req.user.email }, { name });
  res.json({ name, mobile, year, department });
});

router.post('/password', authenticateToken, passwordLimiter, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 72) {
    return res.status(400).json({ message: 'Your new password needs at least 8 characters' });
  }
  const { password } = await User.findById(req.user._id).select('+password');
  if (!password || !await bcrypt.compare(currentPassword, password)) return res.status(400).json({ message: 'Your current password is not right' });
  await User.updateOne({ _id: req.user._id }, { password: await bcrypt.hash(newPassword, 10) });
  res.json({ message: 'Password changed' });
});

module.exports = router;
