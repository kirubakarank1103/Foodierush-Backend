/**
 * FoodItem Model
 * Represents individual food items on a restaurant's menu
 */

const mongoose = require('mongoose');

const foodItemSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Food item name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    default: '',  // Cloudinary URL
  },
  price: {
    type: Number,
    required: [true, 'Price is required'],
    min: [0, 'Price cannot be negative'],
  },
  discountedPrice: {
    type: Number,
    default: null,  // If set, this is the actual price (show original as crossed)
  },

  // Which restaurant this item belongs to
  restaurant: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Restaurant',
    required: true,
  },

  // Menu category (for grouping on restaurant page)
  category: {
    type: String,
    required: [true, 'Category is required'],
    // e.g. 'Starters', 'Main Course', 'Desserts', 'Beverages'
  },

  isVeg: {
    type: Boolean,
    default: true,  // true = veg (green), false = non-veg (red)
  },

  // Spice level: 1=mild, 2=medium, 3=hot, 4=extra hot
  spiceLevel: {
    type: Number,
    default: 1,
    min: 1,
    max: 4,
  },

  // Nutritional info (optional)
  calories: Number,
  servingSize: String,    // e.g. '250g', '1 piece'

  rating: {
    average: { type: Number, default: 0 },
    count: { type: Number, default: 0 },
  },

  isAvailable: { type: Boolean, default: true },
  isBestseller: { type: Boolean, default: false },
  isNew: { type: Boolean, default: false },
  tags: [String],   // e.g. ['chef special', 'must try']
}, {
  timestamps: true,
});

// Text search index
foodItemSchema.index({ name: 'text', description: 'text', category: 'text' });

const FoodItem = mongoose.model('FoodItem', foodItemSchema);
module.exports = FoodItem;