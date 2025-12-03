const express = require('express');
const router = express.Router();
const {
  generateCertificate,
  getStudentCertificates,
  getAllCertificates,
  deleteCertificate
} = require('../controllers/certificateController');
const { protect, authorize } = require('../middleware/auth');

// Generate certificate for student
router.post('/generate', protect, authorize('coordinator'), generateCertificate);

// Get my certificates (student)
router.get('/my-certificates', protect, authorize('student'), getStudentCertificates);

// Get all certificates (coordinator)
router.get('/', protect, authorize('coordinator'), getAllCertificates);

// Delete certificate
router.delete('/:id', protect, authorize('coordinator'), deleteCertificate);

module.exports = router;
