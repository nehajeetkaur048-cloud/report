const mongoose = require('mongoose');

const teamSchema = new mongoose.Schema({
  name: { type: String, required: [true, 'Team name is required'], unique: true, trim: true },
  projectName: { type: String, required: [true, 'Project name is required'] },
  description: { type: String, required: true },
  students: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  mentor: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  eventId: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true },
  grades: [{
    judgeId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    scores: {
      functionality: { type: Number, default: 0, min: 0, max: 10 },
      performance: { type: Number, default: 0, min: 0, max: 10 },
      backend: { type: Number, default: 0, min: 0, max: 10 },
      security: { type: Number, default: 0, min: 0, max: 10 },
      documentation: { type: Number, default: 0, min: 0, max: 10 },
      deployment: { type: Number, default: 0, min: 0, max: 10 },
      feedback: { type: Number, default: 0, min: 0, max: 10 },
      presentation: { type: Number, default: 0, min: 0, max: 10 },
      demo: { type: Number, default: 0, min: 0, max: 10 },
      citations: { type: Number, default: 0, min: 0, max: 10 }
    },
    totalScore: { type: Number, default: 0 },
    comments: String,
    gradedAt: { type: Date, default: Date.now }
  }],
  averageScore: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

// Calculate average score
teamSchema.methods.calculateAverageScore = function() {
  if (this.grades.length === 0) return 0;
  const sum = this.grades.reduce((acc, grade) => acc + (grade.totalScore || 0), 0);
  return Math.round(sum / this.grades.length);
};

module.exports = mongoose.model('Team', teamSchema);
