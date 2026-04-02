/**
 * Order Controller
 * Handles order placement, tracking, and management
 */

const Order = require('../models/Order');
const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// Coupon codes (in production, store these in DB)
const COUPONS = {
  'WELCOME50': { discount: 50, type: 'flat', minOrder: 200 },
  'FEAST20':   { discount: 20, type: 'percent', minOrder: 300, maxDiscount: 100 },
  'FREEDELIVERY': { discount: 0, type: 'delivery', minOrder: 150 },
};

// ===================== PLACE ORDER =====================
// POST /api/orders
const placeOrder = asyncHandler(async (req, res) => {
  const {
    restaurantId,
    items,         // [{ foodId, quantity }]
    deliveryAddress,
    paymentMethod = 'cod',
    couponCode,
    specialInstructions,
  } = req.body;

  if (!items || items.length === 0) {
    throw new AppError('Order must have at least one item', 400);
  }

  // Fetch restaurant
  const restaurant = await Restaurant.findById(restaurantId);
  if (!restaurant || !restaurant.isActive) {
    throw new AppError('Restaurant not found or unavailable', 404);
  }

  // Fetch all food items and calculate prices
  let subtotal = 0;
  const orderItems = [];

  for (const item of items) {
    const food = await FoodItem.findById(item.foodId);
    if (!food || !food.isAvailable) {
      throw new AppError(`${food?.name || 'Item'} is not available`, 400);
    }

    const price = food.discountedPrice || food.price;
    const totalPrice = price * item.quantity;
    subtotal += totalPrice;

    orderItems.push({
      food: food._id,
      name: food.name,
      image: food.image,
      price,
      quantity: item.quantity,
      totalPrice,
    });
  }

  // Check minimum order amount
  if (subtotal < restaurant.minOrderAmount) {
    throw new AppError(
      `Minimum order amount is ₹${restaurant.minOrderAmount}`,
      400
    );
  }

  // Calculate fees
  const deliveryFee = restaurant.deliveryFee;
  const tax = Math.round(subtotal * 0.05); // 5% GST

  // Apply coupon
  let discount = 0;
  let appliedCoupon = null;

  if (couponCode) {
    const coupon = COUPONS[couponCode.toUpperCase()];
    if (!coupon) {
      throw new AppError('Invalid coupon code', 400);
    }
    if (subtotal < coupon.minOrder) {
      throw new AppError(`Minimum order ₹${coupon.minOrder} required for this coupon`, 400);
    }

    if (coupon.type === 'flat') {
      discount = coupon.discount;
    } else if (coupon.type === 'percent') {
      discount = Math.min(
        Math.round(subtotal * coupon.discount / 100),
        coupon.maxDiscount || Infinity
      );
    } else if (coupon.type === 'delivery') {
      discount = deliveryFee; // Free delivery
    }

    appliedCoupon = couponCode.toUpperCase();
  }

  const total = subtotal + deliveryFee + tax - discount;

  // Create the order
  const order = await Order.create({
    user: req.user._id,
    restaurant: restaurantId,
    restaurantName: restaurant.name,
    items: orderItems,
    subtotal,
    deliveryFee,
    tax,
    discount,
    total,
    couponCode: appliedCoupon,
    deliveryAddress,
    paymentMethod,
    estimatedDelivery: new Date(Date.now() + restaurant.deliveryTime.max * 60 * 1000),
    statusHistory: [{
      status: 'placed',
      message: 'Order placed successfully! Restaurant will confirm shortly.',
    }],
    specialInstructions,
  });

  res.status(201).json({
    success: true,
    message: '🎉 Order placed successfully!',
    data: order,
  });
});

// ===================== GET USER ORDERS =====================
// GET /api/orders/my-orders
const getMyOrders = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10, status } = req.query;

  let filter = { user: req.user._id };
  if (status) filter.status = status;

  const skip = (Number(page) - 1) * Number(limit);

  const [orders, total] = await Promise.all([
    Order.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('restaurant', 'name image'),
    Order.countDocuments(filter),
  ]);

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    data: orders,
  });
});

// ===================== GET ORDER BY ID =====================
// GET /api/orders/:id
const getOrder = asyncHandler(async (req, res) => {
  const order = await Order.findById(req.params.id)
    .populate('restaurant', 'name image phone address')
    .populate('user', 'name email phone');

  if (!order) throw new AppError('Order not found', 404);

  // Only allow the user who placed it, or admin
  if (
    order.user._id.toString() !== req.user._id.toString() &&
    req.user.role !== 'admin'
  ) {
    throw new AppError('Not authorized to view this order', 403);
  }

  res.json({ success: true, data: order });
});

// ===================== UPDATE ORDER STATUS (Admin) =====================
// PUT /api/orders/:id/status
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { status, message } = req.body;

  const validStatuses = ['confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'];
  if (!validStatuses.includes(status)) {
    throw new AppError('Invalid order status', 400);
  }

  const order = await Order.findById(req.params.id);
  if (!order) throw new AppError('Order not found', 404);

  // Add to status history
  order.statusHistory.push({
    status,
    message: message || getDefaultStatusMessage(status),
    timestamp: new Date(),
  });

  order.status = status;

  // If delivered, mark payment as paid (for COD)
  if (status === 'delivered' && order.paymentMethod === 'cod') {
    order.paymentStatus = 'paid';
  }

  await order.save();

  res.json({
    success: true,
    message: `Order status updated to "${status}"`,
    data: order,
  });
});

// ===================== VALIDATE COUPON =====================
// POST /api/orders/validate-coupon
const validateCoupon = asyncHandler(async (req, res) => {
  const { code, subtotal } = req.body;

  const coupon = COUPONS[code?.toUpperCase()];

  if (!coupon) {
    return res.status(400).json({ success: false, message: 'Invalid coupon code' });
  }

  if (subtotal < coupon.minOrder) {
    return res.status(400).json({
      success: false,
      message: `Add ₹${coupon.minOrder - subtotal} more to use this coupon`,
    });
  }

  let discountAmount = 0;
  if (coupon.type === 'flat') discountAmount = coupon.discount;
  else if (coupon.type === 'percent') {
    discountAmount = Math.min(Math.round(subtotal * coupon.discount / 100), coupon.maxDiscount || Infinity);
  }

  res.json({
    success: true,
    message: '✅ Coupon applied!',
    discount: discountAmount,
    coupon,
  });
});

// Helper function
function getDefaultStatusMessage(status) {
  const messages = {
    confirmed: 'Restaurant has confirmed your order!',
    preparing: 'The kitchen is preparing your food 🍳',
    out_for_delivery: 'Your order is out for delivery! 🛵',
    delivered: 'Order delivered! Enjoy your meal 🎉',
    cancelled: 'Order has been cancelled',
  };
  return messages[status] || '';
}

module.exports = { placeOrder, getMyOrders, getOrder, updateOrderStatus, validateCoupon };