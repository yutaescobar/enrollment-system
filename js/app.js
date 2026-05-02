
document.querySelectorAll('.nav-item').forEach(item => {
  item.addEventListener('click', function (e) {
    e.preventDefault();
    const page = this.dataset.page;

    document.querySelectorAll('.nav-item').forEach(i => i.classList.remove('active'));
    document.querySelectorAll('.page').forEach(p => p.classList.remove('active'));

    this.classList.add('active');
    document.getElementById('page-' + page).classList.add('active');

    const titles = {
      students: 'Student Management',
      subjects: 'Subject Management',
      faculty: 'Faculty Management',
      enrollment: 'Enrollment Module'
    };
    document.getElementById('pageTitle').textContent = titles[page];

    if (page === 'enrollment') loadEnrollmentTable();
    if (page === 'subjects') populateFacultyFilter();
  });
});


document.getElementById('menuToggle').addEventListener('click', function () {
  document.getElementById('sidebar').classList.toggle('open');
});


function openModal(id) {
  document.getElementById(id).classList.add('open');
}
function closeModal(id) {
  document.getElementById(id).classList.remove('open');
}

document.querySelectorAll('.modal-overlay').forEach(overlay => {
  overlay.addEventListener('click', function (e) {
    if (e.target === this) this.classList.remove('open');
  });
});

function showToast(msg, type = 'success') {
  const toast = document.getElementById('toast');
  const icon = document.getElementById('toastIcon');
  document.getElementById('toastMsg').textContent = msg;
  toast.className = 'toast ' + type + ' show';
  icon.className = type === 'success' ? 'fas fa-check-circle' : 'fas fa-exclamation-circle';
  setTimeout(() => toast.classList.remove('show'), 3000);
}


function previewPhoto(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    const preview = document.getElementById('photoPreview');
    const placeholder = document.getElementById('fileUploadPlaceholder');
    preview.src = e.target.result;
    preview.style.display = 'block';
    placeholder.style.display = 'none';
  };
  reader.readAsDataURL(file);
}


document.getElementById('searchInput').addEventListener('input', function () {
  const q = this.value.toLowerCase().trim();
  const activePage = document.querySelector('.page.active').id;

  if (activePage === 'page-students') searchTable('studentTableBody', q);
  else if (activePage === 'page-subjects') searchTable('subjectTableBody', q);
  else if (activePage === 'page-faculty') searchTable('facultyTableBody', q);
  else if (activePage === 'page-enrollment') searchTable('enrollmentTableBody', q);
});

function searchTable(tbodyId, q) {
  const rows = document.querySelectorAll('#' + tbodyId + ' tr:not(.empty-row)');
  rows.forEach(row => {
    const text = row.textContent.toLowerCase();
    row.style.display = text.includes(q) ? '' : 'none';
  });
}


function courseBadge(course) {
  const map = { BSIT: 'badge-blue', BSCS: 'badge-green', BSIS: 'badge-amber', BSCpE: 'badge-purple', BSECE: 'badge-rose' };
  return `<span class="badge ${map[course] || 'badge-blue'}">${course}</span>`;
}


function loadStudents() {
  fetch('php/students.php?action=list')
    .then(r => r.json())
    .then(data => renderStudentTable(data))
    .catch(() => renderStudentTable([]));
}

function renderStudentTable(students) {
  const tbody = document.getElementById('studentTableBody');
  if (!students.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6"><i class="fas fa-user-graduate"></i>No students found.</td></tr>`;
    return;
  }
  tbody.innerHTML = students.map(s => `
    <tr>
      <td>${s.id}</td>
      <td>
        ${s.photo
          ? `<img src="uploads/${s.photo}" class="student-avatar" />`
          : `<div class="avatar-placeholder">${s.name.charAt(0).toUpperCase()}</div>`}
      </td>
      <td>${s.name}</td>
      <td>${s.email}</td>
      <td>${courseBadge(s.course)}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon btn-view" onclick="viewStudent(${s.id})"><i class="fas fa-eye"></i> View</button>
          <button class="btn-icon btn-edit" onclick="editStudent(${s.id})"><i class="fas fa-edit"></i> Edit</button>
          <button class="btn-icon btn-delete" onclick="deleteStudent(${s.id})"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td>
    </tr>`).join('');
  populateStudentDropdowns();
}

function saveStudent() {
  const id     = document.getElementById('studentId').value;
  const name   = document.getElementById('studentName').value.trim();
  const email  = document.getElementById('studentEmail').value.trim();
  const course = document.getElementById('studentCourse').value;
  const photo  = document.getElementById('studentPhoto').files[0];

  if (!name || !email || !course) { showToast('Please fill in all required fields.', 'error'); return; }

  const fd = new FormData();
  fd.append('action', id ? 'update' : 'add');
  if (id) fd.append('id', id);
  fd.append('name', name);
  fd.append('email', email);
  fd.append('course', course);
  if (photo) fd.append('photo', photo);

  fetch('php/students.php', { method: 'POST', body: fd })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast(id ? 'Student updated!' : 'Student added!');
        closeModal('modal-add-student');
        resetStudentForm();
        loadStudents();
      } else { showToast(res.message || 'Error saving student.', 'error'); }
    })
    .catch(() => showToast('Server error.', 'error'));
}

function resetStudentForm() {
  document.getElementById('studentId').value = '';
  document.getElementById('studentName').value = '';
  document.getElementById('studentEmail').value = '';
  document.getElementById('studentCourse').value = '';
  document.getElementById('studentPhoto').value = '';
  document.getElementById('photoPreview').style.display = 'none';
  document.getElementById('fileUploadPlaceholder').style.display = 'flex';
  document.getElementById('studentModalTitle').textContent = 'Add New Student';
}

function editStudent(id) {
  fetch(`php/students.php?action=get&id=${id}`)
    .then(r => r.json())
    .then(s => {
      document.getElementById('studentId').value = s.id;
      document.getElementById('studentName').value = s.name;
      document.getElementById('studentEmail').value = s.email;
      document.getElementById('studentCourse').value = s.course;
      document.getElementById('studentModalTitle').textContent = 'Edit Student';
      if (s.photo) {
        const preview = document.getElementById('photoPreview');
        preview.src = `uploads/${s.photo}`;
        preview.style.display = 'block';
        document.getElementById('fileUploadPlaceholder').style.display = 'none';
      }
      openModal('modal-add-student');
    });
}

function deleteStudent(id) {
  if (!confirm('Are you sure you want to delete this student?')) return;
  fetch('php/students.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `action=delete&id=${id}`
  }).then(r => r.json()).then(res => {
    if (res.success) { showToast('Student deleted.'); loadStudents(); }
    else showToast('Error deleting student.', 'error');
  });
}

function viewStudent(id) {
  fetch(`php/students.php?action=get&id=${id}`)
    .then(r => r.json())
    .then(s => {
      fetch(`php/enrollment.php?action=byStudent&student_id=${id}`)
        .then(r => r.json())
        .then(subjects => {
          const photoHtml = s.photo
            ? `<img src="uploads/${s.photo}" />`
            : `<div class="profile-initial">${s.name.charAt(0).toUpperCase()}</div>`;
          const subjectList = subjects.length
            ? subjects.map(sub => `
                <div class="enrolled-subject">
                  <i class="fas fa-book"></i>
                  <span><strong>${sub.code}</strong> - ${sub.name} &nbsp;|&nbsp; ${sub.day} ${sub.time}</span>
                </div>`).join('')
            : '<p style="font-size:13px;color:#94a3b8;">No enrolled subjects.</p>';

          document.getElementById('viewStudentBody').innerHTML = `
            <div class="profile-view">
              ${photoHtml}
              <h3>${s.name}</h3>
              <p>${s.email}</p>
              ${courseBadge(s.course)}
              <div class="profile-enrolled">
                <h4><i class="fas fa-list-check"></i> Enrolled Subjects</h4>
                ${subjectList}
              </div>
            </div>`;
          openModal('modal-view-student');
        });
    });
}

function loadFaculty() {
  fetch('php/faculty.php?action=list')
    .then(r => r.json())
    .then(data => renderFacultyTable(data))
    .catch(() => renderFacultyTable([]));
}

function renderFacultyTable(faculty) {
  const tbody = document.getElementById('facultyTableBody');
  if (!faculty.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="5"><i class="fas fa-chalkboard-teacher"></i>No faculty added yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = faculty.map(f => `
    <tr>
      <td>${f.id}</td>
      <td>${f.name}</td>
      <td>${f.email}</td>
      <td>${f.department}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon btn-edit" onclick="editFaculty(${f.id})"><i class="fas fa-edit"></i> Edit</button>
          <button class="btn-icon btn-delete" onclick="deleteFaculty(${f.id})"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td>
    </tr>`).join('');
  populateFacultyDropdowns();
}

function saveFaculty() {
  const id   = document.getElementById('facultyId').value;
  const name = document.getElementById('facultyName').value.trim();
  const email = document.getElementById('facultyEmail').value.trim();
  const dept = document.getElementById('facultyDept').value.trim();

  if (!name || !email) { showToast('Please fill in all required fields.', 'error'); return; }

  const fd = new FormData();
  fd.append('action', id ? 'update' : 'add');
  if (id) fd.append('id', id);
  fd.append('name', name);
  fd.append('email', email);
  fd.append('department', dept);

  fetch('php/faculty.php', { method: 'POST', body: fd })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast(id ? 'Faculty updated!' : 'Faculty added!');
        closeModal('modal-add-faculty');
        resetFacultyForm();
        loadFaculty();
      } else showToast(res.message || 'Error saving faculty.', 'error');
    });
}

function resetFacultyForm() {
  document.getElementById('facultyId').value = '';
  document.getElementById('facultyName').value = '';
  document.getElementById('facultyEmail').value = '';
  document.getElementById('facultyDept').value = '';
  document.getElementById('facultyModalTitle').textContent = 'Add New Faculty';
}

function editFaculty(id) {
  fetch(`php/faculty.php?action=get&id=${id}`)
    .then(r => r.json())
    .then(f => {
      document.getElementById('facultyId').value = f.id;
      document.getElementById('facultyName').value = f.name;
      document.getElementById('facultyEmail').value = f.email;
      document.getElementById('facultyDept').value = f.department;
      document.getElementById('facultyModalTitle').textContent = 'Edit Faculty';
      openModal('modal-add-faculty');
    });
}

function deleteFaculty(id) {
  if (!confirm('Delete this faculty member?')) return;
  fetch('php/faculty.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `action=delete&id=${id}`
  }).then(r => r.json()).then(res => {
    if (res.success) { showToast('Faculty deleted.'); loadFaculty(); }
    else showToast('Error.', 'error');
  });
}


function loadSubjects() {
  fetch('php/subjects.php?action=list')
    .then(r => r.json())
    .then(data => renderSubjectTable(data))
    .catch(() => renderSubjectTable([]));
}

function renderSubjectTable(subjects) {
  const tbody = document.getElementById('subjectTableBody');
  if (!subjects.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="6"><i class="fas fa-book-open"></i>No subjects added yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = subjects.map(s => `
    <tr data-faculty="${s.faculty_name}" data-day="${s.day}">
      <td>${s.id}</td>
      <td><span class="badge badge-blue">${s.code}</span></td>
      <td>${s.name}</td>
      <td><span class="schedule-tag"><i class="fas fa-clock"></i>${s.day} ${s.time}</span></td>
      <td>${s.faculty_name || '<span style="color:#94a3b8">—</span>'}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon btn-edit" onclick="editSubject(${s.id})"><i class="fas fa-edit"></i> Edit</button>
          <button class="btn-icon btn-delete" onclick="deleteSubject(${s.id})"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td>
    </tr>`).join('');
}

function saveSubject() {
  const id      = document.getElementById('subjectId').value;
  const code    = document.getElementById('subjectCode').value.trim();
  const name    = document.getElementById('subjectName').value.trim();
  const day     = document.getElementById('subjectDay').value;
  const time    = document.getElementById('subjectTime').value.trim();
  const faculty = document.getElementById('subjectFaculty').value;

  if (!code || !name || !day || !time) { showToast('Please fill in all required fields.', 'error'); return; }

  const fd = new FormData();
  fd.append('action', id ? 'update' : 'add');
  if (id) fd.append('id', id);
  fd.append('code', code);
  fd.append('name', name);
  fd.append('day', day);
  fd.append('time', time);
  fd.append('faculty_id', faculty);

  fetch('php/subjects.php', { method: 'POST', body: fd })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast(id ? 'Subject updated!' : 'Subject added!');
        closeModal('modal-add-subject');
        resetSubjectForm();
        loadSubjects();
      } else showToast(res.message || 'Error saving subject.', 'error');
    });
}

function resetSubjectForm() {
  document.getElementById('subjectId').value = '';
  document.getElementById('subjectCode').value = '';
  document.getElementById('subjectName').value = '';
  document.getElementById('subjectDay').value = '';
  document.getElementById('subjectTime').value = '';
  document.getElementById('subjectFaculty').value = '';
  document.getElementById('subjectModalTitle').textContent = 'Add New Subject';
}

function editSubject(id) {
  fetch(`php/subjects.php?action=get&id=${id}`)
    .then(r => r.json())
    .then(s => {
      document.getElementById('subjectId').value = s.id;
      document.getElementById('subjectCode').value = s.code;
      document.getElementById('subjectName').value = s.name;
      document.getElementById('subjectDay').value = s.day;
      document.getElementById('subjectTime').value = s.time;
      document.getElementById('subjectFaculty').value = s.faculty_id || '';
      document.getElementById('subjectModalTitle').textContent = 'Edit Subject';
      openModal('modal-add-subject');
    });
}

function deleteSubject(id) {
  if (!confirm('Delete this subject?')) return;
  fetch('php/subjects.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `action=delete&id=${id}`
  }).then(r => r.json()).then(res => {
    if (res.success) { showToast('Subject deleted.'); loadSubjects(); }
    else showToast('Error.', 'error');
  });
}


function populateFacultyFilter() {
  fetch('php/faculty.php?action=list')
    .then(r => r.json())
    .then(faculty => {
      const sel = document.getElementById('filterFaculty');
      sel.innerHTML = '<option value="">Filter by Faculty</option>';
      faculty.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.name;
        opt.textContent = f.name;
        sel.appendChild(opt);
      });
    });
}

function filterSubjects() {
  const faculty = document.getElementById('filterFaculty').value.toLowerCase();
  const day = document.getElementById('filterDay').value.toLowerCase();

  document.querySelectorAll('#subjectTableBody tr:not(.empty-row)').forEach(row => {
    const rowFaculty = (row.dataset.faculty || '').toLowerCase();
    const rowDay = (row.dataset.day || '').toLowerCase();
    const matchFaculty = !faculty || rowFaculty.includes(faculty);
    const matchDay = !day || rowDay === day;
    row.style.display = matchFaculty && matchDay ? '' : 'none';
  });
}


function populateStudentDropdowns() {
  fetch('php/students.php?action=list')
    .then(r => r.json())
    .then(students => {
      const sel = document.getElementById('enrollStudent');
      sel.innerHTML = '<option value="">Select Student</option>';
      students.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.name} (${s.course})`;
        sel.appendChild(opt);
      });
    });
}

function populateFacultyDropdowns() {
  fetch('php/faculty.php?action=list')
    .then(r => r.json())
    .then(faculty => {
      const sel = document.getElementById('subjectFaculty');
      sel.innerHTML = '<option value="">Select Faculty</option>';
      faculty.forEach(f => {
        const opt = document.createElement('option');
        opt.value = f.id;
        opt.textContent = f.name;
        sel.appendChild(opt);
      });
    });
}

function populateSubjectDropdown() {
  fetch('php/subjects.php?action=list')
    .then(r => r.json())
    .then(subjects => {
      const sel = document.getElementById('enrollSubject');
      sel.innerHTML = '<option value="">Select Subject</option>';
      subjects.forEach(s => {
        const opt = document.createElement('option');
        opt.value = s.id;
        opt.textContent = `${s.code} - ${s.name} (${s.day} ${s.time})`;
        sel.appendChild(opt);
      });
    });
}


function loadEnrollmentTable() {
  fetch('php/enrollment.php?action=list')
    .then(r => r.json())
    .then(data => renderEnrollmentTable(data))
    .catch(() => renderEnrollmentTable([]));
  populateStudentDropdowns();
  populateSubjectDropdown();
}

function renderEnrollmentTable(records) {
  const tbody = document.getElementById('enrollmentTableBody');
  if (!records.length) {
    tbody.innerHTML = `<tr class="empty-row"><td colspan="7"><i class="fas fa-list-check"></i>No enrollment records yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = records.map(r => `
    <tr>
      <td>${r.id}</td>
      <td>${r.student_name}</td>
      <td>${courseBadge(r.course)}</td>
      <td><span class="badge badge-blue">${r.subject_code}</span> ${r.subject_name}</td>
      <td><span class="schedule-tag"><i class="fas fa-clock"></i>${r.day} ${r.time}</span></td>
      <td>${r.faculty_name || '—'}</td>
      <td>
        <div class="action-btns">
          <button class="btn-icon btn-delete" onclick="deleteEnrollment(${r.id})"><i class="fas fa-times"></i> Remove</button>
        </div>
      </td>
    </tr>`).join('');
}

function saveEnrollment() {
  const student_id = document.getElementById('enrollStudent').value;
  const subject_id = document.getElementById('enrollSubject').value;

  if (!student_id || !subject_id) { showToast('Please select a student and subject.', 'error'); return; }

  const fd = new FormData();
  fd.append('action', 'add');
  fd.append('student_id', student_id);
  fd.append('subject_id', subject_id);

  fetch('php/enrollment.php', { method: 'POST', body: fd })
    .then(r => r.json())
    .then(res => {
      if (res.success) {
        showToast('Student enrolled successfully!');
        closeModal('modal-enroll');
        loadEnrollmentTable();
      } else showToast(res.message || 'Error enrolling student.', 'error');
    });
}

function deleteEnrollment(id) {
  if (!confirm('Remove this enrollment record?')) return;
  fetch('php/enrollment.php', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: `action=delete&id=${id}`
  }).then(r => r.json()).then(res => {
    if (res.success) { showToast('Enrollment removed.'); loadEnrollmentTable(); }
    else showToast('Error.', 'error');
  });
}


document.addEventListener('DOMContentLoaded', () => {
  loadStudents();
  loadFaculty();
  loadSubjects();
});
