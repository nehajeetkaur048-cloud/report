const API_URL = '/api';
let token = localStorage.getItem('token');
let currentUser = JSON.parse(localStorage.getItem('user') || '{}');
let allUsers = [];
let allEvents = [];
let allTeams = [];
let editingEventId = null;
let editingTeamId = null;

// Initialize
document.addEventListener('DOMContentLoaded', () => {
  if (!token || !currentUser.id) {
    window.location.href = '/';
    return;
  }
  
  document.getElementById('userName').textContent = currentUser.name || '';
  document.getElementById('userRole').textContent = (currentUser.role || '').toUpperCase();
  
  loadDashboard();
  setupGradingSliders();
});

// Load Dashboard Based on Role
async function loadDashboard() {
  hideAllDashboards();
  
  const role = currentUser.role;
  
  if (role === 'coordinator') {
    document.getElementById('coordinatorDashboard').classList.remove('hidden');
    await loadCoordinatorDashboard();
  } else if (role === 'student') {
    document.getElementById('studentDashboard').classList.remove('hidden');
    await loadStudentDashboard();
  } else if (role === 'mentor') {
    document.getElementById('mentorDashboard').classList.remove('hidden');
    await loadMentorDashboard();
  } else if (role === 'judge') {
    document.getElementById('judgeDashboard').classList.remove('hidden');
    await loadJudgeDashboard();
  }
}

function hideAllDashboards() {
  document.getElementById('coordinatorDashboard').classList.add('hidden');
  document.getElementById('studentDashboard').classList.add('hidden');
  document.getElementById('mentorDashboard').classList.add('hidden');
  document.getElementById('judgeDashboard').classList.add('hidden');
}

// ==================== COORDINATOR DASHBOARD ====================
async function loadCoordinatorDashboard() {
  try {
    const [eventsRes, teamsRes, usersRes, certsRes] = await Promise.all([
      fetchAPI('/events'),
      fetchAPI('/teams'),
      fetchAPI('/users'),
      fetchAPI('/certificates')
    ]);

    allEvents = eventsRes.data || [];
    allTeams = teamsRes.data || [];
    allUsers = usersRes.data || {};
    const certificates = certsRes.data || [];
    
    let studentCount = 0;
    allTeams.forEach(team => {
      studentCount += team.students ? team.students.length : 0;
    });

    displayStats(allEvents.length, allTeams.length, studentCount, certificates.length);
    displayEventsTable(allEvents);
    displayTeamsTable(allTeams);
    displayUsersTable(allUsers.all || []);
    displayCertificatesTable(certificates);
    displayPerformanceChart(allTeams);
  } catch (error) {
    showAlert('Error loading dashboard: ' + error.message, 'error');
  }
}

function displayStats(eventCount, teamCount, studentCount, certCount) {
  const statsGrid = document.getElementById('statsGrid');
  statsGrid.innerHTML = `
    <div class="stat-card">
      <h3>${eventCount}</h3>
      <p>Total Events</p>
    </div>
    <div class="stat-card">
      <h3>${teamCount}</h3>
      <p>Total Teams</p>
    </div>
    <div class="stat-card">
      <h3>${studentCount}</h3>
      <p>Total Students</p>
    </div>
    <div class="stat-card">
      <h3>${certCount}</h3>
      <p>Certificates Issued</p>
    </div>
  `;
}

function displayEventsTable(events) {
  const container = document.getElementById('eventsTable');
  
  if (events.length === 0) {
    container.innerHTML = '<p>No events yet. Create your first event!</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Event Name</th>
          <th>Start Date</th>
          <th>End Date</th>
          <th>Status</th>
          <th>Teams</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
  `;

  events.forEach(event => {
    const startDate = new Date(event.startDate).toLocaleDateString();
    const endDate = new Date(event.endDate).toLocaleDateString();
    const teamCount = event.teams ? event.teams.length : 0;
    
    html += `
      <tr>
        <td><strong>${event.name}</strong></td>
        <td>${startDate}</td>
        <td>${endDate}</td>
        <td><span class="badge badge-info">${event.status}</span></td>
        <td>${teamCount} teams</td>
        <td>
          <button class="btn btn-small btn-primary" onclick="editEvent('${event._id}')">Edit</button>
          <button class="btn btn-small btn-secondary" onclick="deleteEvent('${event._id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function displayTeamsTable(teams) {
  const container = document.getElementById('teamsTable');
  
  if (teams.length === 0) {
    container.innerHTML = '<p>No teams yet. Create your first team!</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Team Name</th>
          <th>Project</th>
          <th>Students</th>
          <th>Mentor</th>
          <th>Avg Score</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
  `;

  teams.forEach(team => {
    const studentCount = team.students ? team.students.length : 0;
    const mentorName = team.mentor ? team.mentor.name : 'Not assigned';
    const avgScore = team.averageScore || 0;
    const scoreClass = avgScore >= 80 ? 'success' : avgScore >= 60 ? 'warning' : 'info';
    
    html += `
      <tr>
        <td><strong>${team.name}</strong></td>
        <td>${team.projectName}</td>
        <td>${studentCount} students</td>
        <td>${mentorName}</td>
        <td><span class="badge badge-${scoreClass}">${avgScore}/100</span></td>
        <td>
          <button class="btn btn-small btn-primary" onclick="editTeam('${team._id}')">Edit</button>
          <button class="btn btn-small btn-secondary" onclick="deleteTeam('${team._id}')">Delete</button>
          <button class="btn btn-small btn-success" onclick="generateTeamCertificates('${team._id}')">Cert</button>
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function displayUsersTable(users) {
  const container = document.getElementById('usersTable');
  
  if (users.length === 0) {
    container.innerHTML = '<p>No users registered yet.</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Role</th>
          <th>Team Assigned</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
  `;

  users.forEach(user => {
    const teamAssigned = user.teamId ? 'Yes' : 'No';
    
    html += `
      <tr>
        <td>${user.name}</td>
        <td>${user.email}</td>
        <td><span class="badge badge-info">${user.role}</span></td>
        <td>${teamAssigned}</td>
        <td>
          <button class="btn btn-small btn-secondary" onclick="deleteUser('${user._id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function displayCertificatesTable(certificates) {
  const container = document.getElementById('certificatesTable');
  
  if (certificates.length === 0) {
    container.innerHTML = '<p>No certificates issued yet.</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Certificate #</th>
          <th>Student</th>
          <th>Team</th>
          <th>Event</th>
          <th>Score</th>
          <th>Issued</th>
          <th>Actions</th>
        </tr>
      </thead>
      <tbody>
  `;

  certificates.forEach(cert => {
    const studentName = cert.studentId ? cert.studentId.name : 'Unknown';
    const teamName = cert.teamId ? cert.teamId.name : 'Unknown';
    const eventName = cert.eventId ? cert.eventId.name : 'Unknown';
    const issueDate = new Date(cert.issuedDate).toLocaleDateString();
    
    html += `
      <tr>
        <td>${cert.certificateNumber}</td>
        <td>${studentName}</td>
        <td>${teamName}</td>
        <td>${eventName}</td>
        <td>${cert.performanceScore}/100</td>
        <td>${issueDate}</td>
        <td>
          <button class="btn btn-small btn-primary" onclick="downloadCertificate('${cert._id}', '${studentName}', '${teamName}', '${eventName}', ${cert.performanceScore})">Download</button>
          <button class="btn btn-small btn-secondary" onclick="deleteCertificate('${cert._id}')">Delete</button>
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

function displayPerformanceChart(teams) {
  const canvas = document.getElementById('performanceChart');
  
  if (teams.length === 0) {
    canvas.parentElement.innerHTML = '<p style="text-align: center; padding: 40px; color: #6b7280;">No team data available yet</p>';
    return;
  }

  const labels = teams.map(team => team.name);
  const scores = teams.map(team => team.averageScore || 0);

  new Chart(canvas, {
    type: 'bar',
    data: {
      labels: labels,
      datasets: [{
        label: 'Average Score (%)',
        data: scores,
        backgroundColor: 'rgba(37, 99, 235, 0.7)',
        borderColor: 'rgba(37, 99, 235, 1)',
        borderWidth: 2
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: true,
      scales: {
        y: {
          beginAtZero: true,
          max: 100,
          ticks: { callback: function(value) { return value + '%'; } }
        }
      },
      plugins: { legend: { display: false } }
    }
  });
}

// ==================== STUDENT DASHBOARD ====================
async function loadStudentDashboard() {
  try {
    const teamsRes = await fetchAPI('/teams');
    const teams = teamsRes.data || [];
    
    const myTeam = teams.find(team => 
      team.students && team.students.some(student => student._id === currentUser.id)
    );

    displayStudentTeam(myTeam);
    
    const certsRes = await fetchAPI('/certificates/my-certificates');
    const certificates = certsRes.data || [];
    displayStudentCertificates(certificates);
    
  } catch (error) {
    showAlert('Error loading student dashboard: ' + error.message, 'error');
  }
}

function displayStudentTeam(team) {
  const container = document.getElementById('studentTeam');
  
  if (!team) {
    container.innerHTML = '<p style="color: #6b7280;">You are not assigned to any team yet.</p>';
    return;
  }

  const mentorName = team.mentor ? team.mentor.name : 'Not assigned';
  const avgScore = team.averageScore || 'Not graded yet';
  const gradeCount = team.grades ? team.grades.length : 0;

  let html = `
    <div style="background: #f9fafb; padding: 20px; border-radius: 8px; margin-bottom: 20px;">
      <h4 style="color: #2563eb; margin-bottom: 12px;">${team.name}</h4>
      <p><strong>Project:</strong> ${team.projectName}</p>
      <p><strong>Description:</strong> ${team.description}</p>
      <p><strong>Mentor:</strong> ${mentorName}</p>
      <p><strong>Team Members:</strong> ${team.students.length}</p>
      <p><strong>Grades Received:</strong> ${gradeCount}</p>
      <p><strong>Average Score:</strong> <span class="badge badge-info">${avgScore}/100</span></p>
    </div>
  `;

  if (team.grades && team.grades.length > 0) {
    html += '<h4 style="margin-top: 24px; margin-bottom: 12px;">Feedback from Judges</h4>';
    team.grades.forEach(grade => {
      const judgeName = grade.judgeId ? grade.judgeId.name : 'Anonymous';
      html += `
        <div style="background: white; padding: 16px; border-left: 4px solid #2563eb; margin: 12px 0; border-radius: 4px;">
          <p><strong>${judgeName}</strong> - Score: ${grade.totalScore}/100</p>
          <p style="margin-top: 8px; color: #6b7280;">${grade.comments || 'No comments provided'}</p>
          <small style="color: #9ca3af;">Graded on ${new Date(grade.gradedAt).toLocaleDateString()}</small>
        </div>
      `;
    });
  }

  container.innerHTML = html;
}

function displayStudentCertificates(certificates) {
  const container = document.getElementById('studentCertificates');
  
  if (certificates.length === 0) {
    container.innerHTML = '<p style="color: #6b7280;">No certificates issued yet.</p>';
    return;
  }

  let html = '';
  certificates.forEach(cert => {
    const teamName = cert.teamId ? cert.teamId.name : 'Unknown';
    const eventName = cert.eventId ? cert.eventId.name : 'Unknown';
    const issueDate = new Date(cert.issuedDate).toLocaleDateString();
    
    html += `
      <div class="certificate-card">
        <h3>🏆 Certificate of Participation</h3>
        <p><strong>Certificate #:</strong> ${cert.certificateNumber}</p>
        <p><strong>Event:</strong> ${eventName}</p>
        <p><strong>Team:</strong> ${teamName}</p>
        <p><strong>Performance Score:</strong> ${cert.performanceScore}/100</p>
        <p><strong>Issued:</strong> ${issueDate}</p>
        <button class="btn btn-success" style="width: 100%; margin-top: 12px;" onclick="downloadCertificate('${cert._id}', '${currentUser.name}', '${teamName}', '${eventName}', ${cert.performanceScore})">📥 Download Certificate</button>
      </div>
    `;
  });

  container.innerHTML = html;
}

// ==================== MENTOR DASHBOARD ====================
async function loadMentorDashboard() {
  try {
    const teamsRes = await fetchAPI('/teams');
    const teams = teamsRes.data || [];
    displayMentorTeams(teams);
  } catch (error) {
    showAlert('Error loading mentor dashboard: ' + error.message, 'error');
  }
}

function displayMentorTeams(teams) {
  const container = document.getElementById('mentorTeams');
  
  if (teams.length === 0) {
    container.innerHTML = '<p style="color: #6b7280;">No teams available yet.</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Team Name</th>
          <th>Project</th>
          <th>Students</th>
          <th>Mentor</th>
          <th>Average Score</th>
          <th>Grades</th>
        </tr>
      </thead>
      <tbody>
  `;

  teams.forEach(team => {
    const studentCount = team.students ? team.students.length : 0;
    const mentorName = team.mentor ? team.mentor.name : 'Not assigned';
    const avgScore = team.averageScore || 0;
    const gradeCount = team.grades ? team.grades.length : 0;
    const scoreClass = avgScore >= 80 ? 'success' : avgScore >= 60 ? 'warning' : 'info';
    
    html += `
      <tr>
        <td><strong>${team.name}</strong></td>
        <td>${team.projectName}</td>
        <td>${studentCount} students</td>
        <td>${mentorName}</td>
        <td><span class="badge badge-${scoreClass}">${avgScore}/100</span></td>
        <td>${gradeCount} grades</td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

// ==================== JUDGE DASHBOARD ====================
async function loadJudgeDashboard() {
  try {
    const teamsRes = await fetchAPI('/teams');
    const teams = teamsRes.data || [];
    displayJudgeTeams(teams);
  } catch (error) {
    showAlert('Error loading judge dashboard: ' + error.message, 'error');
  }
}

function displayJudgeTeams(teams) {
  const container = document.getElementById('judgeTeams');
  
  if (teams.length === 0) {
    container.innerHTML = '<p style="color: #6b7280;">No teams available to grade yet.</p>';
    return;
  }

  let html = `
    <table class="table">
      <thead>
        <tr>
          <th>Team Name</th>
          <th>Project</th>
          <th>Students</th>
          <th>Your Grade</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
  `;

  teams.forEach(team => {
    const studentCount = team.students ? team.students.length : 0;
    const myGrade = team.grades ? team.grades.find(g => g.judgeId && g.judgeId._id === currentUser.id) : null;
    
    html += `
      <tr>
        <td><strong>${team.name}</strong></td>
        <td>${team.projectName}</td>
        <td>${studentCount} students</td>
        <td>${myGrade ? `<span class="badge badge-success">Graded: ${myGrade.totalScore}/100</span>` : '<span class="badge badge-warning">Not graded</span>'}</td>
        <td>
          <button class="btn btn-small ${myGrade ? 'btn-secondary' : 'btn-primary'}" 
                  onclick="openGradeModal('${team._id}', '${team.name}')">
            ${myGrade ? 'Update Grade' : 'Grade Team'}
          </button>
        </td>
      </tr>
    `;
  });

  html += '</tbody></table>';
  container.innerHTML = html;
}

// ==================== EVENT OPERATIONS ====================
function openEventModal() {
  editingEventId = null;
  document.getElementById('eventModalTitle').textContent = 'Create New Event';
  document.getElementById('eventSubmitBtn').textContent = 'Create Event';
  document.getElementById('eventForm').reset();
  document.getElementById('eventStatus').value = 'upcoming';
  document.getElementById('eventModal').classList.add('active');
}

function closeEventModal() {
  document.getElementById('eventModal').classList.remove('active');
  document.getElementById('eventForm').reset();
  editingEventId = null;
}

function editEvent(eventId) {
  const event = allEvents.find(e => e._id === eventId);
  if (!event) return showAlert('Event not found', 'error');

  editingEventId = eventId;
  document.getElementById('eventModalTitle').textContent = 'Edit Event';
  document.getElementById('eventSubmitBtn').textContent = 'Update Event';
  document.getElementById('eventName').value = event.name;
  document.getElementById('eventDescription').value = event.description;
  document.getElementById('eventStartDate').value = event.startDate.split('T')[0];
  document.getElementById('eventEndDate').value = event.endDate.split('T')[0];
  document.getElementById('eventStatus').value = event.status;
  document.getElementById('eventModal').classList.add('active');
}

async function deleteEvent(eventId) {
  if (!confirm('Are you sure you want to delete this event?')) return;
  try {
    const response = await fetchAPI(`/events/${eventId}`, 'DELETE');
    if (response.success) {
      showAlert('Event deleted successfully!', 'success');
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error deleting event: ' + error.message, 'error');
  }
}

document.getElementById('eventForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const eventData = {
    name: document.getElementById('eventName').value,
    description: document.getElementById('eventDescription').value,
    startDate: document.getElementById('eventStartDate').value,
    endDate: document.getElementById('eventEndDate').value,
    status: document.getElementById('eventStatus').value
  };

  try {
    let response;
    if (editingEventId) {
      response = await fetchAPI(`/events/${editingEventId}`, 'PATCH', eventData);
    } else {
      response = await fetchAPI('/events', 'POST', eventData);
    }
    
    if (response.success) {
      showAlert(editingEventId ? 'Event updated successfully!' : 'Event created successfully!', 'success');
      closeEventModal();
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
});

// ==================== TEAM OPERATIONS ====================
async function openTeamModal() {
  try {
    editingTeamId = null;
    document.getElementById('teamModalTitle').textContent = 'Create New Team';
    document.getElementById('teamSubmitBtn').textContent = 'Create Team';
    document.getElementById('editingTeamId').value = '';
    document.getElementById('teamForm').reset();

    const usersRes = await fetchAPI('/users');
    const userData = usersRes.data || {};
    const students = userData.students || [];
    const mentors = userData.mentors || [];

    // Populate events
    let eventOptions = '<option value="">Select Event</option>';
    allEvents.forEach(event => {
      eventOptions += `<option value="${event._id}">${event.name}</option>`;
    });
    document.getElementById('teamEvent').innerHTML = eventOptions;

    // Populate students
    let studentOptions = '';
    if (students.length === 0) {
      studentOptions = '<option value="">No students registered yet</option>';
    } else {
      students.forEach(student => {
        studentOptions += `<option value="${student._id}">${student.name} (${student.email})</option>`;
      });
    }
    document.getElementById('teamStudents').innerHTML = studentOptions;

    // Populate mentors
    let mentorOptions = '<option value="">No Mentor</option>';
    mentors.forEach(mentor => {
      mentorOptions += `<option value="${mentor._id}">${mentor.name} (${mentor.email})</option>`;
    });
    document.getElementById('teamMentor').innerHTML = mentorOptions;

    document.getElementById('teamModal').classList.add('active');
  } catch (error) {
    showAlert('Error loading team form: ' + error.message, 'error');
  }
}

function closeTeamModal() {
  document.getElementById('teamModal').classList.remove('active');
  document.getElementById('teamForm').reset();
  editingTeamId = null;
}

function editTeam(teamId) {
  const team = allTeams.find(t => t._id === teamId);
  if (!team) return showAlert('Team not found', 'error');

  editingTeamId = teamId;
  document.getElementById('teamModalTitle').textContent = 'Edit Team';
  document.getElementById('teamSubmitBtn').textContent = 'Update Team';
  document.getElementById('editingTeamId').value = teamId;
  document.getElementById('teamName').value = team.name;
  document.getElementById('projectName').value = team.projectName;
  document.getElementById('teamDescription').value = team.description;
  document.getElementById('teamEvent').value = team.eventId._id || team.eventId;
  document.getElementById('teamMentor').value = team.mentor ? team.mentor._id : '';

  // Set selected students
  const studentIds = team.students.map(s => s._id);
  Array.from(document.getElementById('teamStudents').options).forEach(option => {
    option.selected = studentIds.includes(option.value);
  });

  document.getElementById('teamModal').classList.add('active');
}

async function deleteTeam(teamId) {
  if (!confirm('Are you sure you want to delete this team?')) return;
  try {
    const response = await fetchAPI(`/teams/${teamId}`, 'DELETE');
    if (response.success) {
      showAlert('Team deleted successfully!', 'success');
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error deleting team: ' + error.message, 'error');
  }
}

async function deleteUser(userId) {
  if (!confirm('Are you sure you want to delete this user?')) return;
  try {
    const response = await fetchAPI(`/users/${userId}`, 'DELETE');
    if (response.success) {
      showAlert('User deleted successfully!', 'success');
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error deleting user: ' + error.message, 'error');
  }
}

document.getElementById('teamForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const selectedStudents = Array.from(document.getElementById('teamStudents').selectedOptions)
    .map(option => option.value).filter(v => v);

  if (selectedStudents.length === 0) {
    showAlert('Please select at least one student', 'error');
    return;
  }

  const teamData = {
    name: document.getElementById('teamName').value,
    projectName: document.getElementById('projectName').value,
    description: document.getElementById('teamDescription').value,
    eventId: document.getElementById('teamEvent').value,
    studentIds: selectedStudents,
    mentorId: document.getElementById('teamMentor').value || null
  };

  try {
    let response;
    if (editingTeamId) {
      response = await fetchAPI(`/teams/${editingTeamId}`, 'PATCH', teamData);
    } else {
      response = await fetchAPI('/teams', 'POST', teamData);
    }
    
    if (response.success) {
      showAlert(editingTeamId ? 'Team updated successfully!' : 'Team created successfully!', 'success');
      closeTeamModal();
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error: ' + error.message, 'error');
  }
});

// ==================== GRADING MODAL ====================
function setupGradingSliders() {
  const criteria = ['functionality', 'performance', 'backend', 'security', 'documentation', 
                   'deployment', 'feedback', 'presentation', 'demo', 'citations'];
  
  criteria.forEach(criterion => {
    const slider = document.getElementById(criterion);
    const valueDisplay = document.getElementById(criterion + 'Value');
    
    if (slider && valueDisplay) {
      slider.addEventListener('input', (e) => {
        valueDisplay.textContent = e.target.value;
        updateTotalScore();
      });
    }
  });
}

function updateTotalScore() {
  const criteria = ['functionality', 'performance', 'backend', 'security', 'documentation', 
                   'deployment', 'feedback', 'presentation', 'demo', 'citations'];
  
  let total = 0;
  criteria.forEach(criterion => {
    const elem = document.getElementById(criterion);
    if (elem) total += parseInt(elem.value);
  });
  
  const totalElem = document.getElementById('totalScore');
  if (totalElem) totalElem.textContent = total;
}

function openGradeModal(teamId, teamName) {
  document.getElementById('gradingTeamId').value = teamId;
  document.getElementById('gradingTeamName').textContent = teamName;
  document.getElementById('gradeModal').classList.add('active');
}

function closeGradeModal() {
  document.getElementById('gradeModal').classList.remove('active');
  document.getElementById('gradeForm').reset();
  
  const criteria = ['functionality', 'performance', 'backend', 'security', 'documentation', 
                   'deployment', 'feedback', 'presentation', 'demo', 'citations'];
  criteria.forEach(criterion => {
    const elem = document.getElementById(criterion);
    const valueElem = document.getElementById(criterion + 'Value');
    if (elem) elem.value = 0;
    if (valueElem) valueElem.textContent = 0;
  });
  const totalElem = document.getElementById('totalScore');
  if (totalElem) totalElem.textContent = 0;
}

document.getElementById('gradeForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const teamId = document.getElementById('gradingTeamId').value;
  
  const scores = {
    functionality: parseInt(document.getElementById('functionality').value),
    performance: parseInt(document.getElementById('performance').value),
    backend: parseInt(document.getElementById('backend').value),
    security: parseInt(document.getElementById('security').value),
    documentation: parseInt(document.getElementById('documentation').value),
    deployment: parseInt(document.getElementById('deployment').value),
    feedback: parseInt(document.getElementById('feedback').value),
    presentation: parseInt(document.getElementById('presentation').value),
    demo: parseInt(document.getElementById('demo').value),
    citations: parseInt(document.getElementById('citations').value)
  };

  const gradeData = {
    scores: scores,
    comments: document.getElementById('gradeComments').value
  };

  try {
    const response = await fetchAPI(`/teams/${teamId}/grade`, 'POST', gradeData);
    if (response.success) {
      showAlert('Grade submitted successfully!', 'success');
      closeGradeModal();
      loadJudgeDashboard();
    }
  } catch (error) {
    showAlert('Error submitting grade: ' + error.message, 'error');
  }
});

// ==================== CERTIFICATE OPERATIONS ====================
async function generateTeamCertificates(teamId) {
  try {
    const teamRes = await fetchAPI(`/teams/${teamId}`);
    const team = teamRes.data;

    if (!team.students || team.students.length === 0) {
      showAlert('No students in this team', 'error');
      return;
    }

    let generatedCount = 0;
    for (const student of team.students) {
      try {
        const certData = {
          studentId: student._id,
          teamId: team._id,
          eventId: team.eventId._id || team.eventId
        };

        await fetchAPI('/certificates/generate', 'POST', certData);
        generatedCount++;
      } catch (error) {
        console.log('Certificate may already exist for this student');
      }
    }

    showAlert(`${generatedCount} certificate(s) generated successfully!`, 'success');
    loadCoordinatorDashboard();
  } catch (error) {
    showAlert('Error generating certificates: ' + error.message, 'error');
  }
}

function downloadCertificate(certId, studentName, teamName, eventName, score) {
  const element = document.createElement('div');
  element.innerHTML = `
    <div style="padding: 40px; text-align: center; font-family: Arial, sans-serif; border: 3px solid #2563eb;">
      <h1 style="color: #2563eb; margin: 20px 0;">Certificate of Achievement</h1>
      <p style="font-size: 18px; margin: 20px 0;">This certifies that</p>
      <h2 style="color: #764ba2; margin: 20px 0;">${studentName}</h2>
      <p style="font-size: 16px; margin: 20px 0;">has successfully participated in the project</p>
      <h3 style="margin: 20px 0;">"${teamName}"</h3>
      <p style="font-size: 16px; margin: 20px 0;">as part of the</p>
      <h3 style="color: #2563eb; margin: 20px 0;">${eventName}</h3>
      <p style="font-size: 18px; margin: 30px 0; font-weight: bold;">Performance Score: ${score}/100</p>
      <p style="margin-top: 40px; color: #666;">Issued on: ${new Date().toLocaleDateString()}</p>
    </div>
  `;

  const opt = {
    margin: 10,
    filename: `Certificate_${studentName}_${Date.now()}.pdf`,
    image: { type: 'jpeg', quality: 0.98 },
    html2canvas: { scale: 2 },
    jsPDF: { orientation: 'portrait', unit: 'mm', format: 'a4' }
  };

  html2pdf().set(opt).from(element).save();
  showAlert('Certificate downloaded!', 'success');
}

async function deleteCertificate(certId) {
  if (!confirm('Are you sure you want to delete this certificate?')) return;
  try {
    const response = await fetchAPI(`/certificates/${certId}`, 'DELETE');
    if (response.success) {
      showAlert('Certificate deleted successfully!', 'success');
      loadCoordinatorDashboard();
    }
  } catch (error) {
    showAlert('Error deleting certificate: ' + error.message, 'error');
  }
}

// ==================== UTILITY FUNCTIONS ====================
function scrollToUsersTable() {
  document.getElementById('usersTable').scrollIntoView({ behavior: 'smooth' });
}

async function fetchAPI(endpoint, method = 'GET', body = null) {
  const options = {
    method,
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    }
  };

  if (body) {
    options.body = JSON.stringify(body);
  }

  const response = await fetch(`${API_URL}${endpoint}`, options);
  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'API request failed');
  }

  return data;
}

function showAlert(message, type = 'error') {
  const alertContainer = document.getElementById('alert-container');
  const alertClass = type === 'success' ? 'alert-success' : 'alert-error';
  alertContainer.innerHTML = `<div class="alert ${alertClass}">${message}</div>`;
  
  setTimeout(() => {
    alertContainer.innerHTML = '';
  }, 5000);
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = '/';
}
