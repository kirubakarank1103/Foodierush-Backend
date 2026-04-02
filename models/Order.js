/**
 * Order Model
 * Tracks every food order placed by a user
 */

const mongoose = require('mongoose');

// Individual item in the order
const orderItemSchema = new mongoose.Schema({
  food: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'FoodItem',
    required: true,
  },
  name: String,     // Snapshot of food name at time of order
  image: String,    // Snapshot of image
  price: Number,    // Price at time of order (prices can change later)
  quantity: {
    type: Number,
    required: true,
    min: 1,
  },
  totalPrice: Number,  // price * quantity
});

// Status history entry
const statusHistorySchema = new mongoose.Schema({
  status: String,
  message: String,
  timestamp: { type: Date, default: Date.now },
});

const orderSchema = new mongoose.Schema({
  // Order belongs to a user
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  // Order is from a restaurant
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  },
  restaurantName: String,  // Snapshot

  items: [orderItemSchema],

  // Pricing breakdown
  subtotal: { type: Number, required: true },
  deliveryFee: { type: Number, default: 30 },
  tax: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  total: { type: Number, required: true },

  // Applied coupon
  couponCode: { type: String, default: null },

  // Delivery address (snapshot at time of order)
  deliveryAddress: {
    label: String,
    street: String,
    city: String,
    state: String,
    pincode: String,
    landmark: String,
  },

  // Payment details
  paymentMethod: {
    type: String,
    enum: ['cod', 'online', 'wallet'],
    default: 'cod',
  },
  paymentStatus: {
    type: String,
    enum: ['pending', 'paid', 'failed', 'refunded'],
    default: 'pending',
  },
  paymentId: String,   // From payment gateway

  // Order status flow:
  // placed → confirmed → preparing → out_for_delivery → delivered
  // cancelled
  status: {
    type: String,
    enum: ['placed', 'confirmed', 'preparing', 'out_for_delivery', 'delivered', 'cancelled'],
    default: 'placed',
  },

  // Full history of status changes with timestamps
  statusHistory: [statusHistorySchema],

  // Estimated delivery time
  estimatedDelivery: Date,

  // Delivery person info (assigned by admin)
  deliveryPerson: {
    name: String,
    phone: String,
  },

  // Customer notes
  specialInstructions: String,

  // Review submitted?
  isReviewed: { type: Boolean, default: false },
}, {
  timestamps: true,
});

// Unique order number for display
orderSchema.virtual('orderNumber').get(function () {
  return `FR${this._id.toString().slice(-8).toUpperCase()}`;
});

orderSchema.set('toJSON', { virtuals: true });

const Order = mongoose.model('Order', orderSchema);
module.exports = Order;