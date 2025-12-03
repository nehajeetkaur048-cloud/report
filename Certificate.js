const mongoose = require('mongoose');

const certificateSchema = new mongoose.Schema({
  studentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  teamId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Team',
    required: true
  },
  eventId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true
  },
  certificateNumber: {
    type: String,
    unique: true,
    required: true
  },
  issuedDate: {
    type: Date,
    default: Date.now
  },
  performanceScore: {
    type: Number,
    default: 0
  }
});

module.exports = mongoose.model('Certificate', certificateSchema);
