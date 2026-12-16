const app = require('../server/app');
const connectDB = require('../server/config/db');

/**
 * Vercel Serverless adapter wrapping the Express app and cached MongoDB connection.
 */
module.exports = async (req, res) => {
  try {
    if (req.url && !req.url.startsWith('/api') && !req.url.startsWith('/uploads')) {
      req.url = `/api${req.url.startsWith('/') ? '' : '/'}${req.url}`;
    }

    if (req.method === 'OPTIONS') {
      return app(req, res);
    }

    const isHealthCheck = req.url && req.url.split('?')[0] === '/api/health';
    if (isHealthCheck) {
      let dbConnected = false;
      let dbError = null;
      try {
        const conn = await connectDB();
        dbConnected = Boolean(conn && conn.readyState === 1);
      } catch (err) {
        dbError = err.message;
      }
      return res.status(200).json({
        success: true,
        message: 'Tarini API is running',
        dbConnected,
        ...(dbError ? { dbError } : {}),
        environment: process.env.NODE_ENV || 'production',
        timestamp: new Date().toISOString(),
      });
    }

    await connectDB();
    return app(req, res);
  } catch (error) {
    return res.status(503).json({
      success: false,
      message: `API database unavailable: ${error.message}`,
    });
  }
};
