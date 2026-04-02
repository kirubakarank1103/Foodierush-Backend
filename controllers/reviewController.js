/**
 * Review Controller
 * Add, get, and delete reviews for restaurants
 */

const Review = require('../models/Review');
const Order = require('../models/Order');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// GET /api/reviews/restaurant/:restaurantId
const getRestaurantReviews = asyncHandler(async (req, res) => {
  const { page = 1, limit = 10 } = req.query;
  const skip = (Number(page) - 1) * Number(limit);

  const [reviews, total] = await Promise.all([
    Review.find({ restaurant: req.params.restaurantId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .populate('user', 'name avatar'),
    Review.countDocuments({ restaurant: req.params.restaurantId }),
  ]);

  // Rating distribution (1★ to 5★ count)
  const distribution = await Review.aggregate([
    { $match: { restaurant: require('mongoose').Types.ObjectId(req.params.restaurantId) } },
    { $group: { _id: '$rating', count: { $sum: 1 } } },
    { $sort: { _id: -1 } },
  ]);

  res.json({
    success: true,
    total,
    data: reviews,
    distribution,
  });
});

// POST /api/reviews/restaurant/:restaurantId
const addReview = asyncHandler(async (req, res) => {
  const { rating, title, comment, orderId } = req.body;

  // Check if user already reviewed this restaurant
  const existing = await Review.findOne({
    user: req.user._id,
    restaurant: req.params.restaurantId,
  });

  if (existing) {
    throw new AppError('You have already reviewed this restaurant', 400);
  }

  // Check if this is a verified purchase
  let isVerified = false;
  if (orderId) {
    const order = await Order.findOne({
      _id: orderId,
      user: req.user._id,
      restaurant: req.params.restaurantId,
      status: 'delivered',
    });
    if (order) {
      isVerified = true;
      order.isReviewed = true;
      await order.save();
    }
  }

  const review = await Review.create({
    user: req.user._id,
    restaurant: req.params.restaurantId,
    order: orderId,
    rating,
    title,
    comment,
    isVerifiedPurchase: isVerified,
  });

  await review.populate('user', 'name avatar');

  res.status(201).json({
    success: true,
    message: 'Review submitted! Thank you 🙏',
    data: review,
  });
});

// DELETE /api/reviews/:id
const deleteReview = asyncHandler(async (req, res) => {
  const review = await Review.findById(req.params.id);

  if (!review) throw new AppError('Review not found', 404);

  // Allow only the author or admin
  if (review.user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
    throw new AppError('Not authorized', 403);
  }

  await review.remove();

  res.json({ success: true, message: 'Review deleted' });
});

module.exports = { getRestaurantReviews, addReview, deleteReview };