/**
 * Restaurant Controller
 * CRUD operations for restaurants
 */

const Restaurant = require('../models/Restaurant');
const FoodItem = require('../models/FoodItem');
const { asyncHandler, AppError } = require('../middleware/errorMiddleware');

// ===================== GET ALL RESTAURANTS =====================
// GET /api/restaurants
// Supports filters: ?cuisine=&rating=&veg=&fast=&sort=&page=&limit=
const getRestaurants = asyncHandler(async (req, res) => {
  const {
    cuisine,
    minRating,
    maxCost,
    isVeg,
    fastDelivery,
    search,
    sort = 'rating',
    page = 1,
    limit = 12,
  } = req.query;

  // Build filter object
  let filter = { isActive: true };

  if (cuisine) filter.cuisines = { $in: [cuisine] };
  if (minRating) filter['rating.average'] = { $gte: Number(minRating) };
  if (isVeg === 'true') filter.isVeg = true;
  if (fastDelivery === 'true') filter['deliveryTime.max'] = { $lte: 30 };
  if (maxCost) filter.priceRange = { $lte: Number(maxCost) };

  // Text search
  if (search) {
    filter.$or = [
      { name: { $regex: search, $options: 'i' } },
      { cuisines: { $regex: search, $options: 'i' } },
    ];
  }

  // Sort options
  let sortOption = {};
  if (sort === 'rating') sortOption = { 'rating.average': -1 };
  else if (sort === 'deliveryTime') sortOption = { 'deliveryTime.max': 1 };
  else if (sort === 'cost') sortOption = { priceRange: 1 };
  else if (sort === 'newest') sortOption = { createdAt: -1 };

  const skip = (Number(page) - 1) * Number(limit);

  const [restaurants, total] = await Promise.all([
    Restaurant.find(filter).sort(sortOption).skip(skip).limit(Number(limit)),
    Restaurant.countDocuments(filter),
  ]);

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    data: restaurants,
  });
});

// ===================== GET SINGLE RESTAURANT =====================
// GET /api/restaurants/:id
const getRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) {
    throw new AppError('Restaurant not found', 404);
  }

  // Get the menu items grouped by category
  const menuItems = await FoodItem.find({
    restaurant: req.params.id,
    isAvailable: true,
  }).sort({ category: 1, isBestseller: -1 });

  // Group items by category
  const menuByCategory = menuItems.reduce((acc, item) => {
    if (!acc[item.category]) acc[item.category] = [];
    acc[item.category].push(item);
    return acc;
  }, {});

  res.json({
    success: true,
    data: { restaurant, menu: menuByCategory },
  });
});

// ===================== CREATE RESTAURANT (Admin) =====================
// POST /api/restaurants
const createRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.create({
    ...req.body,
    owner: req.user._id,
    image: req.file?.path || req.body.image,
  });

  res.status(201).json({
    success: true,
    message: 'Restaurant created successfully',
    data: restaurant,
  });
});

// ===================== UPDATE RESTAURANT (Admin) =====================
// PUT /api/restaurants/:id
const updateRestaurant = asyncHandler(async (req, res) => {
  let restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) throw new AppError('Restaurant not found', 404);

  const updateData = { ...req.body };
  if (req.file?.path) updateData.image = req.file.path;

  restaurant = await Restaurant.findByIdAndUpdate(req.params.id, updateData, {
    new: true,        // Return updated document
    runValidators: true,
  });

  res.json({
    success: true,
    message: 'Restaurant updated successfully',
    data: restaurant,
  });
});

// ===================== DELETE RESTAURANT (Admin) =====================
// DELETE /api/restaurants/:id
const deleteRestaurant = asyncHandler(async (req, res) => {
  const restaurant = await Restaurant.findById(req.params.id);

  if (!restaurant) throw new AppError('Restaurant not found', 404);

  // Soft delete instead of permanent deletion
  await Restaurant.findByIdAndUpdate(req.params.id, { isActive: false });

  res.json({
    success: true,
    message: 'Restaurant deleted successfully',
  });
});

// ===================== FEATURED RESTAURANTS =====================
// GET /api/restaurants/featured
const getFeatured = asyncHandler(async (req, res) => {
  const restaurants = await Restaurant.find({ isFeatured: true, isActive: true }).limit(6);

  res.json({ success: true, data: restaurants });
});

// ===================== SEARCH SUGGESTIONS =====================
// GET /api/restaurants/search?q=
const searchSuggestions = asyncHandler(async (req, res) => {
  const { q } = req.query;

  if (!q || q.length < 2) {
    return res.json({ success: true, restaurants: [], foods: [] });
  }

  const [restaurants, foods] = await Promise.all([
    Restaurant.find({
      $or: [
        { name: { $regex: q, $options: 'i' } },
        { cuisines: { $regex: q, $options: 'i' } },
      ],
      isActive: true,
    }).select('name cuisines image rating').limit(5),

    FoodItem.find({
      name: { $regex: q, $options: 'i' },
      isAvailable: true,
    }).select('name price image restaurant').populate('restaurant', 'name').limit(5),
  ]);

  res.json({ success: true, restaurants, foods });
});

module.exports = {
  getRestaurants,
  getRestaurant,
  createRestaurant,
  updateRestaurant,
  deleteRestaurant,
  getFeatured,
  searchSuggestions,
};