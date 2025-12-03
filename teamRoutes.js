const express = require('express');
const router = express.Router();
const {
  createTeam, getAllTeams, getTeam, gradeTeam, updateTeam, deleteTeam
} = require('../controllers/teamController');
const { protect, authorize } = require('../middleware/auth');

// Create team
router.post('/', protect, authorize('coordinator'), createTeam);

// List all teams
router.get('/', protect, getAllTeams);

// Get single team
router.get('/:id', protect, getTeam);

// Grade team
router.post('/:teamId/grade', protect, authorize('judge'), gradeTeam);

// Update (edit) team details
router.patch('/:id', protect, authorize('coordinator'), updateTeam);

// Remove (delete) a team
router.delete('/:id', protect, authorize('coordinator'), deleteTeam);

module.exports = router;
