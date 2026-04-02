// routes/reviewRoutes.js
const express = require('express');
const reviewRouter = express.Router();
const { getRestaurantReviews, addReview, deleteReview } = require('../controllers/reviewController');
const { protect } = require('../middleware/authMiddleware');

reviewRouter.get('/restaurant/:restaurantId', getRestaurantReviews);
reviewRouter.post('/restaurant/:restaurantId', protect, addReview);
reviewRouter.delete('/:id', protect, deleteReview);

module.exports = reviewRouter;