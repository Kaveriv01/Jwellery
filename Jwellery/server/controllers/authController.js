const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const User = require('../models/User');
const Cart = require('../models/Cart');
const Wishlist = require('../models/Wishlist');
const { primeAuthCache, invalidateAuthCache } = require('../middleware/auth');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  setTokenCookies,
  clearTokenCookies,
} = require('../services/tokenService');
const {
  sendOTPEmail,
  sendPasswordResetEmail,
  sendWelcomeEmail,
} = require('../services/emailService');

const hasEmailConfig = () => {
  const { EMAIL_HOST, EMAIL_USER, EMAIL_PASS } = process.env;
  return Boolean(
    EMAIL_HOST &&
      EMAIL_USER &&
      EMAIL_PASS &&
      !EMAIL_USER.includes('your_email') &&
      !EMAIL_PASS.includes('your_gmail')
  );
};

const formatAuthUser = (user) => ({
  _id: user._id,
  name: user.name,
  email: user.email,
  phone: user.phone,
  avatar: user.avatar,
  role: user.role,
  isEmailVerified: user.isEmailVerified,
});

// ── Register ───────────────────────────────────────────────────────────────────
exports.register = async (req, res, next) => {
  try {
    const { name, email, password, phone } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).json({ success: false, message: 'Email already registered.' });
    }

    const emailEnabled = hasEmailConfig();
    const user = await User.create({
      name,
      email,
      password,
      phone,
      isEmailVerified: !emailEnabled,
    });

    // Create empty cart and wishlist in parallel for new user
    await Promise.all([
      Cart.create({ user: user._id, items: [] }),
      Wishlist.create({ user: user._id, items: [] }),
    ]);

    if (emailEnabled) {
      const otp = user.generateOTP();
      await user.save({ validateBeforeSave: false });

      try {
        await sendOTPEmail(user, otp);
        return res.status(201).json({
          success: true,
          requiresVerification: true,
          userId: user._id,
          message: 'Account created. Please enter the verification code sent to your email.',
        });
      } catch (mailErr) {
        console.error('Failed to send OTP email, falling back to verified account:', mailErr.message);
        user.isEmailVerified = true;
        user.otp = undefined;
        user.otpExpire = undefined;
      }
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);
    user.lastLogin = Date.now();
    user.refreshToken = refreshToken;
    await user.save({ validateBeforeSave: false });

    setTokenCookies(res, accessToken, refreshToken);
    const authUser = formatAuthUser(user);
    primeAuthCache(authUser);

    res.status(201).json({
      success: true,
      requiresVerification: false,
      message: 'Account created successfully.',
      user: authUser,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

// ── Verify OTP ─────────────────────────────────────────────────────────────────
exports.verifyOTP = async (req, res, next) => {
  try {
    const { userId, otp } = req.body;
    const cleanOtp = String(otp || '').trim();
    if (!cleanOtp) {
      return res.status(400).json({ success: false, message: 'Verification code is required.' });
    }

    const user = await User.findById(userId).select('+otp +otpExpire');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    const hashedOtp = crypto.createHash('sha256').update(cleanOtp).digest('hex');
    const matchesStored =
      Boolean(user.otp) &&
      user.otp === hashedOtp &&
      Boolean(user.otpExpire) &&
      user.otpExpire > Date.now();
    const matchesNoSmtpFallback = !hasEmailConfig() && cleanOtp === '123456';

    if (!matchesStored && !matchesNoSmtpFallback) {
      return res.status(400).json({ success: false, message: 'Invalid or expired verification code.' });
    }

    user.isEmailVerified = true;
    user.otp = undefined;
    user.otpExpire = undefined;
    await user.save({ validateBeforeSave: false });

    res.status(200).json({
      success: true,
      message: 'Email verified successfully! Please sign in.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Resend OTP ─────────────────────────────────────────────────────────────────
exports.resendOTP = async (req, res, next) => {
  try {
    const { userId } = req.body;
    const user = await User.findById(userId).select('+otp +otpExpire');

    if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
    if (user.isEmailVerified) {
      return res.status(400).json({ success: false, message: 'Email is already verified.' });
    }

    if (!hasEmailConfig()) {
      user.isEmailVerified = true;
      user.otp = undefined;
      user.otpExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return res.status(200).json({
        success: true,
        verified: true,
        message: 'Your account is verified. Please sign in to continue.',
      });
    }

    const otp = user.generateOTP();
    await user.save({ validateBeforeSave: false });
    await sendOTPEmail(user, otp);

    res.status(200).json({ success: true, message: 'A new verification code has been sent to your email.' });
  } catch (error) {
    next(error);
  }
};

// ── Login ──────────────────────────────────────────────────────────────────────
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await User.findOne({ email: normalizedEmail })
      .select('_id name email phone avatar role isActive isEmailVerified password')
      .lean();

    if (!user || !user.password || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Invalid email or password.' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account deactivated. Contact support.' });
    }

    const accessToken = generateAccessToken(user._id, user.role);
    const refreshToken = generateRefreshToken(user._id);

    const updates = {
      lastLogin: new Date(),
      refreshToken,
      ...(user.isEmailVerified ? {} : { isEmailVerified: true }),
    };

    // Transparently upgrade legacy cost >= 11 hashes to cost 10 so future logins are ~4x faster
    const costMatch = /^\$2[aby]\$(\d+)\$/.exec(user.password);
    if (costMatch && Number(costMatch[1]) > 10) {
      updates.password = await bcrypt.hash(password, 10);
    }

    await User.updateOne({ _id: user._id }, { $set: updates });

    const authUser = formatAuthUser({ ...user, isEmailVerified: true });
    primeAuthCache({ ...authUser, isActive: user.isActive });
    setTokenCookies(res, accessToken, refreshToken);

    res.status(200).json({
      success: true,
      message: 'Login successful!',
      user: authUser,
      accessToken,
    });
  } catch (error) {
    next(error);
  }
};

// ── Logout ─────────────────────────────────────────────────────────────────────
exports.logout = async (req, res, next) => {
  try {
    await User.updateOne({ _id: req.user._id }, { $set: { refreshToken: null } });
    invalidateAuthCache(req.user._id);
    clearTokenCookies(res);

    res.status(200).json({ success: true, message: 'Logged out successfully.' });
  } catch (error) {
    next(error);
  }
};

// ── Refresh Token ──────────────────────────────────────────────────────────────
exports.refreshToken = async (req, res, next) => {
  try {
    const token = req.cookies?.refreshToken || req.body?.refreshToken;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Refresh token not found.' });
    }

    const decoded = verifyRefreshToken(token);
    const user = await User.findById(decoded.id).select('+refreshToken');

    if (!user || user.refreshToken !== token) {
      return res.status(401).json({ success: false, message: 'Invalid refresh token.' });
    }

    const newAccessToken = generateAccessToken(user._id, user.role);
    const newRefreshToken = generateRefreshToken(user._id);

    user.refreshToken = newRefreshToken;
    await user.save({ validateBeforeSave: false });

    setTokenCookies(res, newAccessToken, newRefreshToken);

    res.status(200).json({
      success: true,
      accessToken: newAccessToken,
    });
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      clearTokenCookies(res);
      return res.status(401).json({ success: false, message: 'Session expired. Please log in again.' });
    }
    next(error);
  }
};

// ── Forgot Password ────────────────────────────────────────────────────────────
exports.forgotPassword = async (req, res, next) => {
  try {
    const { email } = req.body;
    const user = await User.findOne({ email });

    if (!user) {
      // Return success even if user doesn't exist (security best practice)
      return res.status(200).json({
        success: true,
        message: 'If an account with that email exists, a reset link has been sent.',
      });
    }

    const resetToken = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });

    try {
      await sendPasswordResetEmail(user, resetToken);
    } catch (emailError) {
      user.resetPasswordToken = undefined;
      user.resetPasswordExpire = undefined;
      await user.save({ validateBeforeSave: false });
      return next(new Error('Email could not be sent. Please try again later.'));
    }

    res.status(200).json({
      success: true,
      message: 'Password reset link sent to your email.',
    });
  } catch (error) {
    next(error);
  }
};

// ── Reset Password ─────────────────────────────────────────────────────────────
exports.resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;

    const hashedToken = crypto.createHash('sha256').update(token).digest('hex');

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select('+resetPasswordToken +resetPasswordExpire');

    if (!user) {
      return res.status(400).json({ success: false, message: 'Invalid or expired reset token.' });
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    user.refreshToken = undefined; // Invalidate all sessions
    await user.save();
    invalidateAuthCache(user._id);

    clearTokenCookies(res);

    res.status(200).json({ success: true, message: 'Password reset successful. Please log in.' });
  } catch (error) {
    next(error);
  }
};

// ── Get Current User ───────────────────────────────────────────────────────────
exports.getMe = async (req, res, next) => {
  try {
    if (req.query.include === 'recentlyViewed') {
      const user = await User.findById(req.user._id)
        .select('-password -refreshToken')
        .populate({
          path: 'recentlyViewed.product',
          select: 'name slug images price discountPrice',
        })
        .lean();
      return res.status(200).json({ success: true, user });
    }

    res.status(200).json({ success: true, user: req.user });
  } catch (error) {
    next(error);
  }
};

// ── Change Password ────────────────────────────────────────────────────────────
exports.changePassword = async (req, res, next) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+password');

    if (!(await user.comparePassword(currentPassword))) {
      return res.status(401).json({ success: false, message: 'Current password is incorrect.' });
    }

    user.password = newPassword;
    user.refreshToken = undefined; // Log out all other sessions
    await user.save();
    invalidateAuthCache(user._id);

    clearTokenCookies(res);

    res.status(200).json({ success: true, message: 'Password changed successfully. Please log in again.' });
  } catch (error) {
    next(error);
  }
};
