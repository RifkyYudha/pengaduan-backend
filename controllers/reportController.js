const Report = require('../models/Report');
const User = require('../models/User');

// Helper untuk parsing angka latitude/longitude yang mungkin menggunakan koma sebagai desimal
function parseCoordinate(value) {
  if (typeof value === 'number') return value;
  if (typeof value !== 'string') return NaN;
  const cleaned = value.trim().replace(',', '.');
  const num = parseFloat(cleaned);
  return Number.isFinite(num) ? num : NaN;
}

exports.createReport = async (req, res) => {
  try {
    // Debug: log headers, user, body, dan file upload
    console.log('CREATE_REPORT DEBUG:', {
      contentType: req.headers['content-type'],
      user: req.user,
      body: req.body,
      file: req.file
        ? {
            fieldname: req.file.fieldname,
            originalname: req.file.originalname,
            mimetype: req.file.mimetype,
            filename: req.file.filename,
            size: req.file.size,
          }
        : null,
    });

    const { title, description, latitude, longitude, image_url } = req.body;

    // Validasi eksplisit agar sesuai constraint DB
    if (!title || !title.trim()) {
      return res.status(400).json({ message: 'Title is required' });
    }
    if (!description || !description.trim()) {
      return res.status(400).json({ message: 'Description is required' });
    }

    // Pastikan koordinat valid number (menerima format dengan koma)
    const latNum = parseCoordinate(latitude);
    const lngNum = parseCoordinate(longitude);
    console.log('CREATE_REPORT COORDINATE PARSED:', {
      raw: { latitude, longitude },
      parsed: { latNum, lngNum },
      types: { lat: typeof latitude, lng: typeof longitude },
    });
    if (Number.isNaN(latNum) || Number.isNaN(lngNum)) {
      return res.status(400).json({ message: 'Latitude and longitude must be valid numbers' });
    }

    // Ambil path file jika ada upload
    let finalImageUrl = image_url && image_url.trim() !== '' ? image_url.trim() : null;
    if (req.file) {
      finalImageUrl = `/uploads/${req.file.filename}`;
    }

    // Tambahkan createdAt dan updatedAt secara manual
    const now = new Date();
    const report = await Report.create({
      title: title.trim(),
      description: description.trim(),
      latitude: latNum,
      longitude: lngNum,
      image_url: finalImageUrl,
      userId: req.user.id,
      createdAt: now,
      updatedAt: now
    });
    res.status(201).json(report);
  } catch (err) {
    console.error('CREATE_REPORT ERROR:', err);
    res.status(500).json({ message: 'Failed to create report', error: err.message });
  }
};

exports.getAllReports = async (req, res) => {
  try {
    const reports = await Report.findAll({ include: [{ model: User, attributes: ['id', 'name', 'email', 'role'] }] });
    
    // Pastikan setiap laporan memiliki createdAt dan updatedAt
    const reportsWithDates = reports.map(report => {
      const reportObj = report.toJSON();
      if (!reportObj.createdAt) {
        reportObj.createdAt = new Date().toISOString();
      }
      if (!reportObj.updatedAt) {
        reportObj.updatedAt = new Date().toISOString();
      }
      return reportObj;
    });
    
    res.json(reportsWithDates);
  } catch (err) {
    console.error('GET_ALL_REPORTS ERROR:', err);
    res.status(500).json({ message: 'Failed to fetch reports', error: err.message });
  }
};

exports.getReportById = async (req, res) => {
  try {
    const report = await Report.findByPk(req.params.id, { include: [{ model: User, attributes: ['id', 'name', 'email', 'role'] }] });
    if (!report) return res.status(404).json({ message: 'Report not found' });
    res.json(report);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch report', error: err.message });
  }
};

exports.updateReport = async (req, res) => {
  try {
    const report = await Report.findByPk(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    if (req.user.role === 'admin') {
      // Admin can update status
      report.status = req.body.status || report.status;
    }
    if (req.user.role === 'user' && report.userId === req.user.id) {
      // User can edit their own report
      report.title = req.body.title || report.title;
      report.description = req.body.description || report.description;
      // Pastikan angka saat update jika diberikan
      if (typeof req.body.latitude !== 'undefined') {
        const latNum = parseCoordinate(req.body.latitude);
        if (!Number.isNaN(latNum)) report.latitude = latNum;
      }
      if (typeof req.body.longitude !== 'undefined') {
        const lngNum = parseCoordinate(req.body.longitude);
        if (!Number.isNaN(lngNum)) report.longitude = lngNum;
      }
      // Jika ada file baru, gunakan file tsb; jika tidak, gunakan image_url dari body jika diberikan
      if (req.file) {
        report.image_url = `/uploads/${req.file.filename}`;
      } else if (typeof req.body.image_url !== 'undefined') {
        report.image_url = req.body.image_url && req.body.image_url.trim() !== '' ? req.body.image_url.trim() : report.image_url;
      }
    }
    await report.save();
    res.json(report);
  } catch (err) {
    res.status(500).json({ message: 'Failed to update report', error: err.message });
  }
};

exports.deleteReport = async (req, res) => {
  try {
    const report = await Report.findByPk(req.params.id);
    if (!report) return res.status(404).json({ message: 'Report not found' });
    await report.destroy();
    res.json({ message: 'Report deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete report', error: err.message });
  }
};

exports.getGeoJSON = async (req, res) => {
  try {
    const reports = await Report.findAll();
    const features = reports.map(r => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [r.longitude, r.latitude]
      },
      properties: {
        id: r.id,
        title: r.title,
        description: r.description,
        status: r.status
      }
    }));
    res.json({ type: 'FeatureCollection', features });
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch GeoJSON', error: err.message });
  }
};

exports.getReportsNear = async (req, res) => {
  try {
    const { lat, lng, radius } = req.query;
    if (!lat || !lng || !radius) return res.status(400).json({ message: 'lat, lng, and radius are required' });
    const kmRadius = parseFloat(radius);
    const reports = await Report.findAll();
    const filtered = reports.filter(r => {
      const dLat = (r.latitude - lat) * Math.PI / 180;
      const dLng = (r.longitude - lng) * Math.PI / 180;
      const a = Math.sin(dLat/2) * Math.sin(dLat/2) + Math.cos(lat * Math.PI / 180) * Math.cos(r.latitude * Math.PI / 180) * Math.sin(dLng/2) * Math.sin(dLng/2);
      const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
      const distance = 6371 * c;
      return distance <= kmRadius;
    });
    res.json(filtered);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch nearby reports', error: err.message });
  }
};

exports.getReportsBBox = async (req, res) => {
  try {
    const { minLat, minLng, maxLat, maxLng } = req.query;
    if (!minLat || !minLng || !maxLat || !maxLng) return res.status(400).json({ message: 'minLat, minLng, maxLat, maxLng are required' });
    const reports = await Report.findAll({
      where: {
        latitude: { $between: [parseFloat(minLat), parseFloat(maxLat)] },
        longitude: { $between: [parseFloat(minLng), parseFloat(maxLng)] }
      }
    });
    res.json(reports);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch bbox reports', error: err.message });
  }
};