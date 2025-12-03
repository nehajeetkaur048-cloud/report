const Team = require('../models/Team');
const User = require('../models/User');
const Event = require('../models/Event');

// Create Team
exports.createTeam = async (req, res) => {
  try {
    const { name, projectName, description, studentIds, mentorId, eventId } = req.body;

    // Ensure students exist, are not already assigned
    const students = await User.find({ _id: { $in: studentIds }, role: 'student' });
    if (students.length !== studentIds.length) {
      return res.status(400).json({ success: false, message: "Some students not found or wrong role." });
    }
    // Prevent double-assign
    const alreadyAssigned = await User.find({ _id: { $in: studentIds }, teamId: { $ne: null } });
    if (alreadyAssigned.length)
      return res.status(400).json({ success: false, message: "Some students are already on another team." });

    const team = await Team.create({
      name,
      projectName,
      description,
      students: studentIds,
      mentor: mentorId,
      eventId
    });

    // Update users' teamId
    await User.updateMany({ _id: { $in: studentIds } }, { teamId: team._id });

    // For mentor
    if (mentorId) await User.findByIdAndUpdate(mentorId, { teamId: team._id });

    // Add team to event
    await Event.findByIdAndUpdate(eventId, { $push: { teams: team._id } });

    res.status(201).json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// All Teams
exports.getAllTeams = async (req, res) => {
  try {
    const teams = await Team.find()
      .populate('students', 'name email')
      .populate('mentor', 'name email')
      .populate('eventId', 'name')
      .populate('grades.judgeId', 'name');
    res.json({ success: true, data: teams });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Single Team
exports.getTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id)
      .populate('students', 'name email')
      .populate('mentor', 'name email')
      .populate('eventId', 'name')
      .populate('grades.judgeId', 'name');
    if (!team) {
      return res.status(404).json({ success: false, message: 'Team not found' });
    }
    res.json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Grade Team
exports.gradeTeam = async (req, res) => {
  try {
    const { teamId } = req.params;
    const { scores, comments } = req.body;
    const team = await Team.findById(teamId);
    if (!team) return res.status(404).json({ success: false, message: "Team not found" });

    const totalScore = Object.values(scores).reduce((sum, v) => sum + v, 0);

    // Update or add judge's grade
    const gradeIdx = team.grades.findIndex(g => g.judgeId && g.judgeId.toString() === req.user.id);
    if (gradeIdx !== -1) {
      team.grades[gradeIdx] = {
        judgeId: req.user.id,
        scores,
        totalScore,
        comments,
        gradedAt: Date.now()
      };
    } else {
      team.grades.push({ judgeId: req.user.id, scores, totalScore, comments });
    }

    team.averageScore = team.calculateAverageScore();
    await team.save();

    res.json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Update Team
exports.updateTeam = async (req, res) => {
  try {
    const team = await Team.findById(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });

    if (req.body.name) team.name = req.body.name;
    if (req.body.projectName) team.projectName = req.body.projectName;
    if (req.body.description) team.description = req.body.description;
    if (req.body.mentor) team.mentor = req.body.mentor;
    if (req.body.eventId) team.eventId = req.body.eventId;

    // Edit students safely
    if (Array.isArray(req.body.studentIds)) {
      // Unassign all students from this team
      await User.updateMany({ teamId: team._id }, { $unset: { teamId: "" } });
      // Assign new students to this team
      await User.updateMany({ _id: { $in: req.body.studentIds } }, { teamId: team._id });
      team.students = req.body.studentIds;
    }
    await team.save();
    res.json({ success: true, data: team });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// Delete Team
exports.deleteTeam = async (req, res) => {
  try {
    const team = await Team.findByIdAndDelete(req.params.id);
    if (!team) return res.status(404).json({ success: false, message: 'Team not found' });
    // Unassign all students
    await User.updateMany({ teamId: team._id }, { $unset: { teamId: "" } });
    res.json({ success: true, message: "Team deleted" });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};
