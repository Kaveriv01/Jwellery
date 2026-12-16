const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connect to MongoDB Atlas (via MONGO_URI) or fall back to mongodb-memory-server in dev mode.
 * Exits the process if connection fails.
 */
const connectDB = async () => {
  try {
    let mongoUri = (process.env.MONGO_URI || '').trim();
    const isPlaceholder = !mongoUri || mongoUri.includes('<username>') || mongoUri.includes('xxxxx');
    const useMemory = process.env.USE_MEMORY_DB === 'true' || (isPlaceholder && process.env.NODE_ENV !== 'production');

    if (useMemory) {
      const { MongoMemoryServer } = require('mongodb-memory-server');
      memoryServer = await MongoMemoryServer.create({
        binary: {
          version: process.env.MONGOMS_VERSION || '6.0.14',
        },
        instance: {
          launchTimeout: 60000,
        },
      });
      mongoUri = memoryServer.getUri('jwellery');
      console.log(`🧪 Started temporary local MongoDB (mongodb-memory-server): ${mongoUri}`);
    }

    const conn = await mongoose.connect(mongoUri);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

    if (useMemory) {
      const { populateSeedData } = require('../seeder');
      await populateSeedData({ resetExisting: false });
    }
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    process.exit(1);
  }
};

module.exports = connectDB;
