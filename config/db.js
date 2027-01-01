const mongoose = require('mongoose');

// Cache the connection promise so warm Vercel function instances
// don't open a new connection on every request.
let _connectionPromise = null;

async function connectDB() {
  // Already connected — reuse
  if (mongoose.connection.readyState === 1) return;

  // Connection in progress — wait for it
  if (_connectionPromise) return _connectionPromise;

  _connectionPromise = mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      socketTimeoutMS: 30000,
    })
    .then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}`);
    })
    .catch((err) => {
      _connectionPromise = null; // allow retry on next call
      throw err;
    });

  return _connectionPromise;
}

module.exports = connectDB;
