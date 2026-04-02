/**
 * Review Model
 * User reviews and ratings for restaurants
 */

const mongoose = require('mongoose');

const reviewSchema = new mongoose.Schema({
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  },
  order: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Order',
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: 1,
    max: 5,
  },
  title: {
    type: String,
    maxlength: 100,
  },
  comment: {
    type: String,
    maxlength: 500,
  },
  images: [String],   // Optional photos with review

  // Helpful votes from other users
  helpful: {
    type: Number,
    default: 0,
  },

  isVerifiedPurchase: {
    type: Boolean,
    default: false,  // True if user actually ordered from this restaurant
  },
}, {
  timestamps: true,
});

// One review per user per restaurant
reviewSchema.index({ user: 1, restaurant: 1 }, { unique: true });

// After saving/deleting a review, update the restaurant's average rating
reviewSchema.statics.updateRestaurantRating = async function (restaurantId) {
  const stats = await this.aggregate([
    { $match: { restaurant: restaurantId } },
    {
      $group: {
        _id: '$restaurant',
        avgRating: { $avg: '$rating' },
        count: { $sum: 1 },
      },
    },
  ]);

  const Restaurant = require('./Restaurant');
  if (stats.length > 0) {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      'rating.average': Math.round(stats[0].avgRating * 10) / 10,
      'rating.count': stats[0].count,
    });
  } else {
    await Restaurant.findByIdAndUpdate(restaurantId, {
      'rating.average': 0,
      'rating.count': 0,
    });
  }
};

// Trigger rating update after saving
reviewSchema.post('save', function () {
  this.constructor.updateRestaurantRating(this.restaurant);
});

// Trigger rating update after deleting
reviewSchema.post('remove', function () {
  this.constructor.updateRestaurantRating(this.restaurant);
});

const Review = mongoose.model('Review', reviewSchema);
module.exports = Review;