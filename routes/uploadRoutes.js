const express = require('express');
const router = express.Router();
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../config/cloudinary');

// POST /api/upload/image
router.post('/image', protect, upload.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ success: false, message: 'No image uploaded' });
  }
  res.json({
    success: true,
    message: 'Image uploaded successfully',
    url: req.file.path,
    public_id: req.file.filename,
  });
});

module.exports = router;