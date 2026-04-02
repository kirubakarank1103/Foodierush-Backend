const express = require('express');
const router = express.Router();
const {
  getProfile, updateProfile,
  getAddresses, addAddress, updateAddress, deleteAddress,
  toggleFavorite, getFavorites, getOrderHistory,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');

// All user routes require authentication
router.use(protect);

router.get('/profile', getProfile);
router.put('/profile', updateProfile);

router.get('/addresses', getAddresses);
router.post('/addresses', addAddress);
router.put('/addresses/:addressId', updateAddress);
router.delete('/addresses/:addressId', deleteAddress);

router.get('/favorites', getFavorites);
router.post('/favorites/:restaurantId', toggleFavorite);

router.get('/order-history', getOrderHistory);

module.exports = router;