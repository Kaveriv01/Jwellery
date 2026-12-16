const fs = require('fs');
const os = require('os');
const path = require('path');
const multer = require('multer');
const cloudinary = require('../config/cloudinary');
const { CloudinaryStorage } = require('multer-storage-cloudinary');

const getUploadsRoot = () =>
  process.env.VERCEL
    ? path.join(os.tmpdir(), 'jwellery-uploads')
    : path.join(__dirname, '..', 'uploads');

const hasCloudinaryConfig = () => {
  const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
  return Boolean(
    CLOUDINARY_CLOUD_NAME &&
      CLOUDINARY_API_KEY &&
      CLOUDINARY_API_SECRET &&
      !CLOUDINARY_CLOUD_NAME.startsWith('your_') &&
      !CLOUDINARY_API_KEY.startsWith('your_') &&
      !CLOUDINARY_API_SECRET.startsWith('your_')
  );
};

/**
 * Create a storage engine (Cloudinary when configured, otherwise local disk under /uploads).
 * @param {string} folder - Subfolder to store files in.
 * @param {string[]} formats - Allowed file formats.
 */
const createStorage = (folder, formats = ['jpg', 'jpeg', 'png', 'webp']) => {
  if (hasCloudinaryConfig()) {
    return new CloudinaryStorage({
      cloudinary,
      params: {
        folder: `jwellery/${folder}`,
        allowed_formats: formats,
        transformation: [
          { quality: 'auto:good' },
          { fetch_format: 'auto' },
        ],
      },
    });
  }

  const uploadDir = path.join(getUploadsRoot(), folder);

  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      try {
        fs.mkdirSync(uploadDir, { recursive: true });
        cb(null, uploadDir);
      } catch (err) {
        cb(err);
      }
    },
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname || '').toLowerCase() || '.jpg';
      const safeExt = ['.jpg', '.jpeg', '.png', '.webp'].includes(ext) ? ext : '.jpg';
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${safeExt}`);
    },
  });
};

/**
 * Normalize an uploaded multer file into { public_id, url } for both Cloudinary and local disk.
 */
exports.formatUploadedFile = (file, folder) => {
  if (!file) return null;
  if (file.path && /^https?:\/\//i.test(file.path)) {
    return {
      public_id: file.filename,
      url: file.path,
    };
  }
  return {
    public_id: `local:${folder}/${file.filename}`,
    url: `/uploads/${folder}/${file.filename}`,
  };
};

// ── File Filter ────────────────────────────────────────────────────────────────
const fileFilter = (req, file, cb) => {
  const allowedMimes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
  if (allowedMimes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Only JPEG, PNG, and WebP images are allowed.'), false);
  }
};

// ── Upload instances ───────────────────────────────────────────────────────────

/** Product image upload (max 6 images, each 5MB) */
exports.uploadProductImages = multer({
  storage: createStorage('products'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).array('images', 6);

/** Banner image upload (max 2: desktop + mobile) */
exports.uploadBannerImages = multer({
  storage: createStorage('banners'),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter,
}).fields([
  { name: 'image', maxCount: 1 },
  { name: 'mobileImage', maxCount: 1 },
]);

/** Avatar upload (single) */
exports.uploadAvatar = multer({
  storage: createStorage('avatars'),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter,
}).single('avatar');

/** Category image upload (single) */
exports.uploadCategoryImage = multer({
  storage: createStorage('categories'),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter,
}).single('image');

/** Review image upload (max 3) */
exports.uploadReviewImages = multer({
  storage: createStorage('reviews'),
  limits: { fileSize: 3 * 1024 * 1024 },
  fileFilter,
}).array('images', 3);

/**
 * Helper: Delete a Cloudinary asset or local upload by public_id
 */
exports.deleteCloudinaryImage = async (publicId) => {
  if (!publicId || publicId.startsWith('external_') || publicId.startsWith('sample_') || publicId.startsWith('diamond_')) {
    return;
  }
  if (publicId.startsWith('local:')) {
    const relPath = publicId.replace(/^local:/, '');
    const fullPath = path.join(getUploadsRoot(), relPath);
    try {
      if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
    } catch (error) {
      console.error(`Failed to delete local image ${fullPath}:`, error.message);
    }
    return;
  }
  if (!hasCloudinaryConfig()) return;
  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.error(`Failed to delete Cloudinary image ${publicId}:`, error.message);
  }
};
