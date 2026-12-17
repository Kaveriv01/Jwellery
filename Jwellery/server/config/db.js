const mongoose = require('mongoose');

let memoryServer = null;

/**
 * Connect to MongoDB Atlas (via MONGO_URI) or fall back to mongodb-memory-server in dev mode.
 * Caches active/in-flight connections across serverless invocations.
 */
const connectDB = async () => {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (global.__tariniMongoPromise) {
    return global.__tariniMongoPromise;
  }

  global.__tariniMongoPromise = (async () => {
    try {
      let mongoUri = (process.env.MONGO_URI || process.env.MONGODB_URI || '')
        .trim()
        .replace(/^["']+|["']+$/g, '')
        .trim();
      const isPlaceholder =
        !mongoUri ||
        mongoUri.includes('<username>') ||
        mongoUri.includes('<db_password>') ||
        mongoUri.includes('xxxxx');
      const isServerless = Boolean(process.env.VERCEL);
      const useMemory =
        !isServerless &&
        (process.env.USE_MEMORY_DB === 'true' ||
          (isPlaceholder && process.env.NODE_ENV !== 'production'));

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
      } else if (isPlaceholder) {
        throw new Error(
          'MONGO_URI environment variable is missing or uses a placeholder value.'
        );
      }

      const connectOptions = {
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
        socketTimeoutMS: 30000,
        maxPoolSize: 10,
        minPoolSize: 1,
        maxIdleTimeMS: 60000,
      };

      let conn;
      try {
        conn = await mongoose.connect(mongoUri, connectOptions);
      } catch (connectErr) {
        if (connectErr.message && connectErr.message.includes('querySrv')) {
          const dns = require('dns');
          dns.setServers(['8.8.8.8', '1.1.1.1']);
          conn = await mongoose.connect(mongoUri, connectOptions);
        } else {
          throw connectErr;
        }
      }
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);

      if (useMemory || process.env.AUTO_SEED === 'true') {
        const { populateSeedData } = require('../seeder');
        await populateSeedData({ resetExisting: false });
      }

      return conn.connection;
    } catch (error) {
      global.__tariniMongoPromise = null;
      console.error(`❌ MongoDB Connection Error: ${error.message}`);
      throw error;
    }
  })();

  return global.__tariniMongoPromise;
};

module.exports = connectDB;
