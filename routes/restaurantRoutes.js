const express = require('express');
const router = express.Router();
const {
  getRestaurants, getRestaurant,
  createRestaurant, updateRestaurant, deleteRestaurant,
  getFeatured, searchSuggestions,
} = require('../controllers/restaurantController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

router.get('/', getRestaurants);
router.get('/featured', getFeatured);
router.get('/search', searchSuggestions);
router.get('/:id', getRestaurant);

// Admin only routes
router.post('/', protect, adminOnly, upload.single('image'), createRestaurant);
router.put('/:id', protect, adminOnly, upload.single('image'), updateRestaurant);
router.delete('/:id', protect, adminOnly, deleteRestaurant);

module.exports = router;