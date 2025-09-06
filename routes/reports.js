const express = require('express');
const router = express.Router();
const path = require('path');
const multer = require('multer');
const reportController = require('../controllers/reportController');
const authMiddleware = require('../middleware/authMiddleware');
const roleMiddleware = require('../middleware/roleMiddleware');

// Konfigurasi multer untuk upload gambar
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, path.join(__dirname, '..', 'uploads'));
  },
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname);
    const base = path.basename(file.originalname, ext).replace(/[^a-zA-Z0-9-_]/g, '');
    cb(null, `${Date.now()}-${base}${ext}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (req, file, cb) => {
    if (file.mimetype && file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are allowed'));
    }
  }
});

router.post('/', authMiddleware, upload.single('image'), reportController.createReport);
router.get('/', reportController.getAllReports);
router.get('/geojson', reportController.getGeoJSON);
router.get('/near', reportController.getReportsNear);
router.get('/bbox', reportController.getReportsBBox);
router.get('/:id', reportController.getReportById);
router.put('/:id', authMiddleware, upload.single('image'), reportController.updateReport);
router.delete('/:id', authMiddleware, roleMiddleware('admin'), reportController.deleteReport);

module.exports = router;