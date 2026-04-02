/**
 * Auth Controller
 * Handles user signup, login, and token refresh
 */

const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// ===================== GENERATE JWT TOKEN =====================
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE || '30d',
  });
};

// ===================== SIGNUP =====================
// POST /api/auth/signup
const signup = asyncHandler(async (req, res) => {
  const { name, email, password, phone } = req.body;

  // Check if all required fields are provided
  if (!name || !email || !password) {
    throw new AppError('Name, email and password are required', 400);
  }

  // Check if user already exists
  const existingUser = await User.findOne({ email });
  if (existingUser) {
    throw new AppError('An account with this email already exists', 400);
  }

  // Create new user (password is hashed in the User model's pre-save hook)
  const user = await User.create({ name, email, password, phone });

  // Generate JWT token
  const token = generateToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully! 🎉',
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
    },
  });
});

// ===================== LOGIN =====================
// POST /api/auth/login
const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    throw new AppError('Email and password are required', 400);
  }

  // Find user (include password field which is hidden by default)
  const user = await User.findOne({ email }).select('+password');

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  // Check if password matches
  const isMatch = await user.matchPassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password', 401);
  }

  if (!user.isActive) {
    throw new AppError('Account deactivated. Contact support.', 403);
  }

  const token = generateToken(user._id);

  res.json({
    success: true,
    message: `Welcome back, ${user.name}! 👋`,
    token,
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
    },
  });
});

// ===================== GET CURRENT USER =====================
// GET /api/auth/me  (requires auth)
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('favorites', 'name image rating');

  res.json({
    success: true,
    user,
  });
});

// ===================== CHANGE PASSWORD =====================
// PUT /api/auth/change-password  (requires auth)
const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');

  const isMatch = await user.matchPassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password changed successfully',
  });
});

module.exports = { signup, login, getMe, changePassword };