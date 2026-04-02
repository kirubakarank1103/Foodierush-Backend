/**
 * FoodieRush Backend Server
 * Entry point for the Node.js + Express API
 */

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const morgan = require('morgan');
const dotenv = require('dotenv');
const path = require('path');

// Load environment variables from .env file
dotenv.config();

// Import all route files
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const restaurantRoutes = require('./routes/restaurantRoutes');
const foodRoutes = require('./routes/foodRoutes');
const orderRoutes = require('./routes/orderRoutes');
const reviewRoutes = require('./routes/reviewRoutes');
const adminRoutes = require('./routes/adminRoutes');
const uploadRoutes = require('./routes/uploadRoutes');

// Initialize express app
const app = express();

// ===================== MIDDLEWARE =====================

// Enable CORS so frontend can communicate with backend
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:3000',
  credentials: true,  // Allow cookies / auth headers
}));

// Parse incoming JSON requests
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// HTTP request logger (only in development)
if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// ===================== API ROUTES =====================
// Each route file handles a specific feature area

app.use('/api/auth', authRoutes);           // Signup, Login, Logout
app.use('/api/users', userRoutes);          // User profile, addresses, favorites
app.use('/api/restaurants', restaurantRoutes); // Restaurant CRUD
app.use('/api/foods', foodRoutes);          // Food item CRUD
app.use('/api/orders', orderRoutes);        // Order placement & tracking
app.use('/api/reviews', reviewRoutes);      // Reviews & ratings
app.use('/api/admin', adminRoutes);         // Admin panel operations
app.use('/api/upload', uploadRoutes);       // Cloudinary image uploads

// ===================== HEALTH CHECK =====================
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: '🍕 FoodieRush API is running!',
    environment: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// ===================== ERROR HANDLER =====================
// Global error handling middleware — catches all unhandled errors
app.use((err, req, res, next) => {
  console.error('❌ Error:', err.stack);

  const statusCode = err.statusCode || 500;
  res.status(statusCode).json({
    success: false,
    message: err.message || 'Internal Server Error',
    // Only show stack trace in development
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
  });
});

// 404 handler for undefined routes
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route ${req.originalUrl} not found`,
  });
});

// ===================== DATABASE CONNECTION =====================
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('❌ MongoDB connection failed:', error.message);
    process.exit(1); // Stop server if DB fails
  }
};

// ===================== START SERVER =====================
const PORT = process.env.PORT || 5000;

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`\n🚀 FoodieRush Server running on port ${PORT}`);
    console.log(`📍 Environment: ${process.env.NODE_ENV}`);
    console.log(`🌐 API URL: http://localhost:${PORT}/api\n`);
  });
});