/**
 * FoodItem Controller
 * CRUD for menu items
 */

const FoodItem = require('../models/FoodItem');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// GET /api/foods?restaurant=&category=&isVeg=
const getFoods = asyncHandler(async (req, res) => {
  const { restaurant, category, isVeg, search } = req.query;
  let filter = { isAvailable: true };

  if (restaurant) filter.restaurant = restaurant;
  if (category) filter.category = category;
  if (isVeg === 'true') filter.isVeg = true;
  if (search) filter.name = { $regex: search, $options: 'i' };

  const foods = await FoodItem.find(filter)
    .populate('restaurant', 'name')
    .sort({ isBestseller: -1, name: 1 });

  res.json({ success: true, data: foods });
});

// GET /api/foods/:id
const getFood = asyncHandler(async (req, res) => {
  const food = await FoodItem.findById(req.params.id).populate('restaurant', 'name image');
  if (!food) throw new AppError('Food item not found', 404);
  res.json({ success: true, data: food });
});

// POST /api/foods (Admin)
const createFood = asyncHandler(async (req, res) => {
  const food = await FoodItem.create({
    ...req.body,
    image: req.file?.path || req.body.image,
  });
  res.status(201).json({ success: true, message: 'Food item created!', data: food });
});

// PUT /api/foods/:id (Admin)
const updateFood = asyncHandler(async (req, res) => {
  const updateData = { ...req.body };
  if (req.file?.path) updateData.image = req.file.path;

  const food = await FoodItem.findByIdAndUpdate(req.params.id, updateData, {
    new: true, runValidators: true,
  });

  if (!food) throw new AppError('Food item not found', 404);
  res.json({ success: true, message: 'Food item updated!', data: food });
});

// DELETE /api/foods/:id (Admin)
const deleteFood = asyncHandler(async (req, res) => {
  const food = await FoodItem.findById(req.params.id);
  if (!food) throw new AppError('Food item not found', 404);
  await FoodItem.findByIdAndUpdate(req.params.id, { isAvailable: false });
  res.json({ success: true, message: 'Food item removed' });
});

module.exports = { getFoods, getFood, createFood, updateFood, deleteFood };