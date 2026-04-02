const express = require('express');
const router = express.Router();
const { getDashboard, getAllUsers, toggleUserStatus, getAllOrders } = require('../controllers/adminController');
const { protect, adminOnly } = require('../middleware/authMiddleware');

router.use(protect, adminOnly);

router.get('/dashboard', getDashboard);
router.get('/users', getAllUsers);
router.put('/users/:id/toggle', toggleUserStatus);
router.get('/orders', getAllOrders);

module.exports = router;