const jwt = require('jsonwebtoken');
const User = require('../models/User');

// Short-lived in-memory user cache to avoid redundant Atlas round-trips across parallel API calls
const AUTH_CACHE_TTL_MS = 15 * 1000;
const authUserCache = new Map();

const getCachedUser = (userId) => {
  const entry = authUserCache.get(String(userId));
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    authUserCache.delete(String(userId));
    return null;
  }
  return entry.user;
};

exports.primeAuthCache = (user) => {
  if (!user?._id) return;
  if (authUserCache.size > 1000) {
    authUserCache.clear();
  }
  authUserCache.set(String(user._id), {
    user: {
      _id: user._id,
      name: user.name,
      email: user.email,
      phone: user.phone,
      avatar: user.avatar,
      role: user.role,
      isActive: user.isActive !== false,
      isEmailVerified: Boolean(user.isEmailVerified),
    },
    expiresAt: Date.now() + AUTH_CACHE_TTL_MS,
  });
};

exports.invalidateAuthCache = (userId) => {
  if (!userId) return;
  authUserCache.delete(String(userId));
};

/**
 * Protect routes — verifies the JWT access token from HTTP-only cookie or
 * Authorization header (Bearer token). Attaches the user to req.user.
 */
exports.protect = async (req, res, next) => {
  try {
    let token;

    // 1. Try to get token from HTTP-only cookie
    if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    }
    // 2. Fallback: Authorization header
    else if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Not authorized. Please log in.',
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    let user = getCachedUser(decoded.id);
    if (!user) {
      user = await User.findById(decoded.id)
        .select('_id name email phone avatar role isActive isEmailVerified')
        .lean();
      if (user) {
        exports.primeAuthCache(user);
      }
    }

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'User associated with this token no longer exists.',
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact support.',
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({ success: false, message: 'Invalid token.' });
    }
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Token expired. Please log in again.' });
    }
    next(error);
  }
};

/**
 * Optional auth — attaches user if token is present, but does NOT block the request.
 * Useful for routes like product detail where guest users should also have access.
 */
exports.optionalAuth = async (req, res, next) => {
  try {
    let token;
    if (req.cookies && req.cookies.accessToken) {
      token = req.cookies.accessToken;
    } else if (
      req.headers.authorization &&
      req.headers.authorization.startsWith('Bearer ')
    ) {
      token = req.headers.authorization.split(' ')[1];
    }

    if (token) {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = await User.findById(decoded.id).select('-password -refreshToken');
    }
    next();
  } catch {
    next(); // Silently continue even if token is invalid
  }
};
