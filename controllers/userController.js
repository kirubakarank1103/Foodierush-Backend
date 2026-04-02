/**
 * User Controller
 * Profile management, addresses, favorites
 */

const User = require('../models/User');
const Order = require('../models/Order');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// GET /api/users/profile
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('favorites', 'name image rating cuisines');
  res.json({ success: true, data: user });
});

// PUT /api/users/profile
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone } = req.body;
  const updateData = {};
  if (name) updateData.name = name;
  if (phone) updateData.phone = phone;
  if (req.file?.path) updateData.avatar = req.file.path;

  const user = await User.findByIdAndUpdate(req.user._id, updateData, { new: true, runValidators: true });
  res.json({ success: true, message: 'Profile updated!', data: user });
});

// ===================== ADDRESS MANAGEMENT =====================

// GET /api/users/addresses
const getAddresses = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).select('addresses');
  res.json({ success: true, data: user.addresses });
});

// POST /api/users/addresses
const addAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);

  // If this is the first address or marked as default, set it as default
  if (user.addresses.length === 0 || req.body.isDefault) {
    user.addresses.forEach(addr => addr.isDefault = false); // Unset existing defaults
  }

  user.addresses.push(req.body);
  await user.save();

  res.status(201).json({
    success: true,
    message: 'Address added!',
    data: user.addresses,
  });
});

// PUT /api/users/addresses/:addressId
const updateAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const address = user.addresses.id(req.params.addressId);

  if (!address) throw new AppError('Address not found', 404);

  // Update fields
  Object.assign(address, req.body);

  if (req.body.isDefault) {
    user.addresses.forEach(addr => {
      if (addr._id.toString() !== req.params.addressId) addr.isDefault = false;
    });
  }

  await user.save();
  res.json({ success: true, message: 'Address updated!', data: user.addresses });
});

// DELETE /api/users/addresses/:addressId
const deleteAddress = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  user.addresses = user.addresses.filter(
    addr => addr._id.toString() !== req.params.addressId
  );
  await user.save();
  res.json({ success: true, message: 'Address removed', data: user.addresses });
});

// ===================== FAVORITES =====================

// POST /api/users/favorites/:restaurantId (toggle)
const toggleFavorite = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const restId = req.params.restaurantId;

  const isFav = user.favorites.includes(restId);

  if (isFav) {
    user.favorites = user.favorites.filter(id => id.toString() !== restId);
  } else {
    user.favorites.push(restId);
  }

  await user.save();

  res.json({
    success: true,
    message: isFav ? 'Removed from favorites' : 'Added to favorites ❤️',
    isFavorite: !isFav,
  });
});

// GET /api/users/favorites
const getFavorites = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id).populate('favorites');
  res.json({ success: true, data: user.favorites });
});

// ===================== ORDER HISTORY =====================
// GET /api/users/order-history
const getOrderHistory = asyncHandler(async (req, res) => {
  const orders = await Order.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .populate('restaurant', 'name image')
    .limit(20);
  res.json({ success: true, data: orders });
});

module.exports = {
  getProfile, updateProfile,
  getAddresses, addAddress, updateAddress, deleteAddress,
  toggleFavorite, getFavorites,
  getOrderHistory,
};