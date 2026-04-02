// ============================================================
// routes/foodRoutes.js
// ============================================================
const express = require('express');
const foodRouter = express.Router();
const { getFoods, getFood, createFood, updateFood, deleteFood } = require('../controllers/foodController');
const { protect, adminOnly } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

foodRouter.get('/', getFoods);
foodRouter.get('/:id', getFood);
foodRouter.post('/', protect, adminOnly, upload.single('image'), createFood);
foodRouter.put('/:id', protect, adminOnly, upload.single('image'), updateFood);
foodRouter.delete('/:id', protect, adminOnly, deleteFood);

module.exports = foodRouter;