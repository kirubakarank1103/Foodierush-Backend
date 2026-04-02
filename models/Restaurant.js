/**
 * Restaurant Model
 * Defines the structure of restaurant data in MongoDB
 */

const mongoose = require('mongoose');

const restaurantSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Restaurant name is required'],
    trim: true,
  },
  description: {
    type: String,
    default: '',
  },
  image: {
    type: String,
    default: '',  // Cloudinary image URL
  },
  cuisines: [{
    type: String,   // e.g. ['Indian', 'Chinese', 'Biryani']
  }],
  address: {
    street: { type: String, required: true },
    city: { type: String, required: true },
    state: { type: String, required: true },
    pincode: { type: String, required: true },
    location: {
      // GeoJSON point for location-based queries
      type: { type: String, default: 'Point' },
      coordinates: { type: [Number], default: [0, 0] }, // [longitude, latitude]
    },
  },
  phone: String,
  email: String,

  // Rating info
  rating: {
    average: { type: Number, default: 0, min: 0, max: 5 },
    count: { type: Number, default: 0 },
  },

  // Delivery details
  deliveryTime: {
    min: { type: Number, default: 20 },  // minutes
    max: { type: Number, default: 40 },
  },
  deliveryFee: { type: Number, default: 30 },
  minOrderAmount: { type: Number, default: 100 },

  // Price range: 1=budget, 2=moderate, 3=expensive, 4=luxury
  priceRange: { type: Number, default: 2, min: 1, max: 4 },

  isVeg: { type: Boolean, default: false },   // Pure veg restaurant?
  isOpen: { type: Boolean, default: true },
  isFeatured: { type: Boolean, default: false },

  // Owner reference
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },

  tags: [String],   // e.g. ['trending', 'new', 'top rated']
  offer: String,    // e.g. '50% off up to ₹100'
  isActive: { type: Boolean, default: true },
}, {
  timestamps: true,
});

// Index for location-based queries (find restaurants near user)
restaurantSchema.index({ 'address.location': '2dsphere' });
restaurantSchema.index({ name: 'text', cuisines: 'text' }); // Text search

const Restaurant = mongoose.model('Restaurant', restaurantSchema);
module.exports = Restaurant;