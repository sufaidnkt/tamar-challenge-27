const mongoose = require('mongoose');

let _connectionPromise = null;

async function connectDB() {
  // Already connected — reuse
  if (mongoose.connection.readyState === 1) return;

  // Connection in progress — wait for it
  if (_connectionPromise) return _connectionPromise;

  _connectionPromise = mongoose
    .connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      bufferCommands: false,   // don't buffer — fail fast if not connected
    })
    .then((conn) => {
      console.log(`MongoDB connected: ${conn.connection.host}`);
    })
    .catch((err) => {
      _connectionPromise = null;
      throw err;
    });

  return _connectionPromise;
}

module.exports = connectDB;
