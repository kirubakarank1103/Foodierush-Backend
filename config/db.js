/**
 * Database Configuration
 * MongoDB connection setup using Mongoose
 */

const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    // Connect to MongoDB with options to avoid deprecation warnings
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    // Log when DB connection is lost
    mongoose.connection.on('disconnected', () => {
      console.log('⚠️  MongoDB Disconnected');
    });

    // Reconnect on error
    mongoose.connection.on('error', (err) => {
      console.error('❌ MongoDB Error:', err);
    });

  } catch (error) {
    console.error('❌ MongoDB Connection Error:', error.message);
    process.exit(1);
  }
};

module.exports = connectDB;