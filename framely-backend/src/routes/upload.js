const express  = require('express');
const multer   = require('multer');
const cloudinary = require('cloudinary').v2;
const db       = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// ─── Cloudinary config ────────────────────────────
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key:    process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// ─── Multer (store in memory, then push to Cloudinary) ─
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 20 * 1024 * 1024 }, // 20 MB
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      return cb(new Error('Only image files are allowed'));
    }
    cb(null, true);
  },
});

// ─── POST /api/upload/image ───────────────────────
// Upload a custom photo — returns Cloudinary URL
router.post('/image', authenticate, upload.single('image'), async (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'No image provided' });

  try {
    // Upload to Cloudinary
    const result = await new Promise((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(
        { folder: 'framely/custom-orders', resource_type: 'image' },
        (error, result) => (error ? reject(error) : resolve(result))
      );
      stream.end(req.file.buffer);
    });

    // Save reference in DB
    await db.query(
      'INSERT INTO uploaded_images (user_id, cloudinary_id, url) VALUES ($1,$2,$3)',
      [req.user.id, result.public_id, result.secure_url]
    );

    res.json({
      url:          result.secure_url,
      cloudinary_id: result.public_id,
      width:        result.width,
      height:       result.height,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/upload/my-images ────────────────────
router.get('/my-images', authenticate, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM uploaded_images WHERE user_id=$1 ORDER BY created_at DESC',
      [req.user.id]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
