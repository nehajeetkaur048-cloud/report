require('dotenv').config();
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/database');

// Import routes
const authRoutes = require('./routes/authRoutes');
const teamRoutes = require('./routes/teamRoutes');
const eventRoutes = require('./routes/eventRoutes');
const certificateRoutes = require('./routes/certificateRoutes');

// Initialize app
const app = express();

// Connect to database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

// Main feature routes
app.use('/api/auth', authRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/certificates', certificateRoutes);

// User endpoints (for management and dropdowns)
app.get('/api/users', async (req, res) => {
  try {
    const User = require('./models/User');
    const users = await User.find().select('_id name email role teamId');
    const students = users.filter(u => u.role === 'student');
    const mentors = users.filter(u => u.role === 'mentor');
    res.json({ 
      success: true, 
      data: {
        students, mentors, all: users
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
app.delete('/api/users/:id', async (req, res) => {
  try {
    const User = require('./models/User');
    await User.findByIdAndDelete(req.params.id);
    res.json({ success: true, message: "User deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
app.patch('/api/users/:id', async (req, res) => {
  try {
    const User = require('./models/User');
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    if (req.body.role) user.role = req.body.role;
    if (req.body.teamId) user.teamId = req.body.teamId;
    await user.save();
    res.json({ success: true, data: user });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// ===== FEEDBACK FEATURE =====
const Feedback = require('./models/Feedback');
const { protect, authorize } = require('./middleware/auth');

app.post('/api/feedback', protect, authorize('student'), async (req, res) => {
  try {
    const feedback = await Feedback.create({ userId: req.user.id, message: req.body.message });
    res.json({ success: true, data: feedback });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});
app.get('/api/feedback', protect, authorize('student'), async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ userId: req.user.id }).sort('-date');
    res.json({ success: true, data: feedbacks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// Home route
app.get('/', (req, res) => {
  res.sendFile(__dirname + '/public/index.html');
});

// Error handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ success: false, message: 'Server Error' });
});

// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
