const Certificate = require('../models/Certificate');
const Team = require('../models/Team');

// Generate Certificate
exports.generateCertificate = async (req, res) => {
  try {
    const { studentId, teamId, eventId } = req.body;

    const existingCert = await Certificate.findOne({ studentId, teamId, eventId });
    if (existingCert) {
      return res.status(400).json({ 
        success: false, 
        message: 'Certificate already exists for this student in this team' 
      });
    }

    const team = await Team.findById(teamId);
    const performanceScore = team ? team.averageScore : 0;

    const certificateNumber = `CERT-${Date.now()}-${Math.random().toString(36).substr(2, 9).toUpperCase()}`;

    const certificate = await Certificate.create({
      studentId,
      teamId,
      eventId,
      certificateNumber,
      performanceScore
    });

    const populatedCert = await Certificate.findById(certificate._id)
      .populate('studentId', 'name email')
      .populate('teamId', 'name projectName')
      .populate('eventId', 'name');

    res.status(201).json({
      success: true,
      message: 'Certificate generated successfully',
      data: populatedCert
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get Student Certificates
exports.getStudentCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find({ studentId: req.user.id })
      .populate('teamId', 'name projectName')
      .populate('eventId', 'name')
      .sort('-issuedDate');

    res.json({
      success: true,
      count: certificates.length,
      data: certificates
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Get All Certificates
exports.getAllCertificates = async (req, res) => {
  try {
    const certificates = await Certificate.find()
      .populate('studentId', 'name email')
      .populate('teamId', 'name projectName')
      .populate('eventId', 'name')
      .sort('-issuedDate');

    res.json({
      success: true,
      count: certificates.length,
      data: certificates
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Certificate
exports.deleteCertificate = async (req, res) => {
  try {
    const certificate = await Certificate.findByIdAndDelete(req.params.id);
    if (!certificate) {
      return res.status(404).json({ success: false, message: 'Certificate not found' });
    }

    res.json({ success: true, message: 'Certificate deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
