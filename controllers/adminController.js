/**
 * Admin Controller
 * Dashboard stats and user management
 */

const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const FoodItem = require('../models/FoodItem');
const { asyncHandler } = require('../middleware/errorMiddleware');

// GET /api/admin/dashboard
const getDashboard = asyncHandler(async (req, res) => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    totalUsers, totalRestaurants, totalOrders, totalFoods,
    todayOrders, pendingOrders, revenue,
    recentOrders
  ] = await Promise.all([
    User.countDocuments({ role: 'user' }),
    Restaurant.countDocuments({ isActive: true }),
    Order.countDocuments(),
    FoodItem.countDocuments({ isAvailable: true }),
    Order.countDocuments({ createdAt: { $gte: today } }),
    Order.countDocuments({ status: { $in: ['placed', 'confirmed', 'preparing', 'out_for_delivery'] } }),
    Order.aggregate([
      { $match: { status: 'delivered' } },
      { $group: { _id: null, total: { $sum: '$total' } } },
    ]),
    Order.find().sort({ createdAt: -1 }).limit(10)
      .populate('user', 'name email')
      .populate('restaurant', 'name'),
  ]);

  res.json({
    success: true,
    data: {
      stats: {
        totalUsers, totalRestaurants, totalOrders, totalFoods,
        todayOrders, pendingOrders,
        totalRevenue: revenue[0]?.total || 0,
      },
      recentOrders,
    },
  });
});

// GET /api/admin/users
const getAllUsers = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, search } = req.query;
  let filter = {};
  if (search) filter.$or = [
    { name: { $regex: search, $options: 'i' } },
    { email: { $regex: search, $options: 'i' } },
  ];

  const skip = (Number(page) - 1) * Number(limit);
  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit)),
    User.countDocuments(filter),
  ]);

  res.json({ success: true, total, data: users });
});

// PUT /api/admin/users/:id/toggle
const toggleUserStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  user.isActive = !user.isActive;
  await user.save();
  res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
});

// GET /api/admin/orders
const getAllOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 20, status } = req.query;
  let filter = {};
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);
  const [orders, total] = await Promise.all([
    Order.find(filter).sort({ createdAt: -1 }).skip(skip).limit(Number(limit))
      .populate('user', 'name email phone')
      .populate('restaurant', 'name'),
    Order.countDocuments(filter),
  ]);

  res.json({ success: true, total, data: orders });
});

module.exports = { getDashboard, getAllUsers, toggleUserStatus, getAllOrders };