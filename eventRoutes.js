const express = require('express');
const router = express.Router();
const {
  createEvent,
  getAllEvents,
  getEvent,
  updateEvent,
  deleteEvent
} = require('../controllers/eventController');
const { protect, authorize } = require('../middleware/auth');

// Create event
router.post('/', protect, authorize('coordinator'), createEvent);

// Get all events
router.get('/', protect, getAllEvents);

// Get single event
router.get('/:id', protect, getEvent);

// Update event
router.patch('/:id', protect, authorize('coordinator'), updateEvent);

// Delete event
router.delete('/:id', protect, authorize('coordinator'), deleteEvent);

module.exports = router;
