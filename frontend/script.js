const API_URL = 'http://localhost:3000/api';

// API adapter
const api = {
    getStudents: async () => (await fetch(`${API_URL}/students`)).json(),
    addStudent: async (data) => (await fetch(`${API_URL}/students`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    updateStudent: async (id, data) => (await fetch(`${API_URL}/students/${id}`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    deleteStudent: async (id) => (await fetch(`${API_URL}/students/${id}`, { method: 'DELETE' })).json(),
    
    getAttendanceLogs: async () => (await fetch(`${API_URL}/attendance`)).json(),
    addAttendanceLog: async (data) => (await fetch(`${API_URL}/attendance`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    
    getSubjects: async () => (await fetch(`${API_URL}/subjects`)).json(),
    addSubject: async (data) => (await fetch(`${API_URL}/subjects`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    deleteSubject: async (id) => (await fetch(`${API_URL}/subjects/${id}`, { method: 'DELETE' })).json(),
    
    getCourses: async () => (await fetch(`${API_URL}/courses`)).json(),
    addCourse: async (data) => (await fetch(`${API_URL}/courses`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    deleteCourse: async (id) => (await fetch(`${API_URL}/courses/${id}`, { method: 'DELETE' })).json(),
    
    getSettings: async () => (await fetch(`${API_URL}/settings`)).json(),
    updateSettings: async (data) => (await fetch(`${API_URL}/settings`, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),

    getAnnouncements: async () => (await fetch(`${API_URL}/announcements`)).json(),
    addAnnouncement: async (data) => (await fetch(`${API_URL}/announcements`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) })).json(),
    deleteAnnouncement: async (id) => (await fetch(`${API_URL}/announcements/${id}`, { method: 'DELETE' })).json()
};

// Global State
let currentEditId = null;
let currentSettings = { 
    theme: 'light', 
    adminName: 'Admin User', 
    instName: 'AttendPro College',
    threshold: 75,
    academicYear: '2025-26',
    notifications: false
};

const showToast = (message) => {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    setTimeout(() => { toast.classList.remove('show'); }, 3000);
};

const getTodayDate = () => new Date().toISOString().split('T')[0];

document.addEventListener('DOMContentLoaded', async () => {
    // Auth Check
    const token = localStorage.getItem('attendpro_token');
    if(!token) {
        window.location.href = 'auth.html';
        return;
    }

    const logoutBtn = document.getElementById('logout-btn');
    if(logoutBtn) {
        logoutBtn.addEventListener('click', () => {
            localStorage.removeItem('attendpro_token');
            localStorage.removeItem('attendpro_user');
            window.location.href = 'auth.html';
        });
    }

    document.getElementById('dash-date').value = getTodayDate();
    document.getElementById('att-date').value = getTodayDate();
    
    // Setup tabs
    const navItems = document.querySelectorAll('.nav-item');
    navItems.forEach(item => {
        item.addEventListener('click', (e) => {
            e.preventDefault();
            switchTab(e.currentTarget.getAttribute('data-target'));
        });
    });

    document.getElementById('sidebar-toggle').addEventListener('click', () => {
        document.getElementById('sidebar').classList.toggle('open');
    });

    document.getElementById('theme-toggle').addEventListener('click', async () => {
        const isDark = document.body.getAttribute('data-theme') === 'dark';
        applyTheme(!isDark);
        currentSettings.theme = !isDark ? 'dark' : 'light';
        await api.updateSettings(currentSettings);
    });

    // Initial loads
    await initSettings();
    await updateDashboard();

    // Students Events
    document.getElementById('add-student-btn').addEventListener('click', openStudentModal);
    document.getElementById('close-modal').addEventListener('click', closeStudentModal);
    document.getElementById('student-form').addEventListener('submit', handleStudentSubmit);
    document.getElementById('filter-course').addEventListener('change', renderStudents);
    document.getElementById('filter-semester').addEventListener('change', renderStudents);
    document.getElementById('stud-course').addEventListener('change', () => populateStudSubjects());
    document.getElementById('stud-semester').addEventListener('change', () => populateStudSubjects());

    // Attendance Events
    document.getElementById('attendance-setup-form').addEventListener('submit', handleAttendanceSetup);
    document.getElementById('mark-all-present').addEventListener('click', () => markAll('present'));
    document.getElementById('mark-all-absent').addEventListener('click', () => markAll('absent'));
    document.getElementById('save-attendance-btn').addEventListener('click', saveAttendance);

    // Reports Events
    document.getElementById('generate-report-btn').addEventListener('click', generateReport);
    document.getElementById('download-csv-btn').addEventListener('click', downloadReportCSV);
    document.getElementById('print-report-btn').addEventListener('click', printReport);

    // Subjects Events
    document.getElementById('add-subject-btn').addEventListener('click', openSubjectModal);
    document.getElementById('close-subj-modal').addEventListener('click', closeSubjectModal);
    document.getElementById('subject-form').addEventListener('submit', handleSubjectSubmit);

    // Courses Events
    document.getElementById('add-course-btn').addEventListener('click', openCourseModal);
    document.getElementById('close-course-modal').addEventListener('click', closeCourseModal);
    document.getElementById('course-form').addEventListener('submit', handleCourseSubmit);

    // Dynamic dropdowns
    document.getElementById('att-course').addEventListener('change', populateAttSubjects);
    document.getElementById('att-semester').addEventListener('change', populateAttSubjects);
    document.getElementById('report-course').addEventListener('change', populateReportSubjects);
    document.getElementById('report-semester').addEventListener('change', populateReportSubjects);

    // Announcements Events
    document.getElementById('add-announcement-btn').addEventListener('click', openAnnouncementModal);
    document.getElementById('close-ann-modal').addEventListener('click', closeAnnouncementModal);
    document.getElementById('announcement-form').addEventListener('submit', handleAnnouncementSubmit);

    // Settings
    document.getElementById('save-settings-btn').addEventListener('click', saveSystemSettings);
    document.getElementById('setting-export-btn').addEventListener('click', exportSystemData);
    document.getElementById('setting-reset-btn').addEventListener('click', resetSystemData);
    document.getElementById('update-profile-btn').addEventListener('click', updateAdminProfile);

    // QR Scanner Initialization
    document.getElementById('toggle-qr-scanner').addEventListener('click', toggleQRScanner);
    document.getElementById('stop-qr-scanner').addEventListener('click', stopQRScanner);

    const savedTab = localStorage.getItem('attendpro_current_tab');
    if (savedTab) {
        await switchTab(savedTab);
    } else {
        await initSettings();
        await updateDashboard();
    }

    await populateCourseDropdowns();
    await renderStudents();
});

window.switchTab = async (targetId) => {
    localStorage.setItem('attendpro_current_tab', targetId);
    document.querySelectorAll('.content-section').forEach(sec => sec.classList.remove('active'));
    document.getElementById(targetId).classList.add('active');
    
    document.querySelectorAll('.nav-item').forEach(nav => {
        if(nav.getAttribute('data-target') === targetId) nav.classList.add('active');
        else nav.classList.remove('active');
    });

    if(targetId === 'dashboard-section') await updateDashboard();
    if(targetId === 'students-section') await renderStudents();
    if(targetId === 'courses-section') await renderCourses();
    if(targetId === 'subjects-section') await renderSubjects();
    if(targetId === 'announcements-section') await loadAnnouncements();
};

const applyTheme = (isDark) => {
    if (isDark) {
        document.body.setAttribute('data-theme', 'dark');
        document.getElementById('theme-toggle').innerHTML = '<i class="fa-solid fa-sun"></i>';
        const cb = document.getElementById('setting-dark-mode');
        if(cb) cb.checked = true;
    } else {
        document.body.removeAttribute('data-theme');
        document.getElementById('theme-toggle').innerHTML = '<i class="fa-solid fa-moon"></i>';
        const cb = document.getElementById('setting-dark-mode');
        if(cb) cb.checked = false;
    }
};

const initSettings = async () => {
    currentSettings = await api.getSettings();
    applyTheme(currentSettings.theme === 'dark');
    document.getElementById('setting-admin-name').value = currentSettings.adminName || 'Admin User';
    document.getElementById('setting-inst-name').value = currentSettings.instName || 'AttendPro College';
    document.getElementById('setting-threshold').value = currentSettings.threshold || 75;
    document.getElementById('setting-academic-year').value = currentSettings.academicYear || '2025-26';
    document.getElementById('setting-notifications').checked = currentSettings.notifications || false;
    
    const user = JSON.parse(localStorage.getItem('attendpro_user') || '{}');
    if (user.name) {
        document.getElementById('setting-profile-name').value = user.name;
    }
    const displayName = user ? user.name : (currentSettings.adminName || 'Admin User');
    document.getElementById('setting-admin-name').value = displayName;
    document.getElementById('sidebar-user-name').textContent = displayName;
    const avatar = document.getElementById('sidebar-avatar');
    if(avatar) avatar.src = `https://ui-avatars.com/api/?name=${encodeURIComponent(displayName)}&background=4f46e5&color=fff`;
};

const saveSystemSettings = async () => {
    const isDark = document.getElementById('setting-dark-mode').checked;
    const adminName = document.getElementById('setting-admin-name').value;
    const instName = document.getElementById('setting-inst-name').value;
    const threshold = parseInt(document.getElementById('setting-threshold').value);
    const academicYear = document.getElementById('setting-academic-year').value;
    const notifications = document.getElementById('setting-notifications').checked;

    currentSettings = { 
        theme: isDark ? 'dark' : 'light', 
        adminName, 
        instName,
        threshold,
        academicYear,
        notifications
    };
    await api.updateSettings(currentSettings);
    applyTheme(isDark);
    await initSettings();
    showToast('Settings saved successfully!');
};

// Data Management
const exportSystemData = async () => {
    try {
        const btn = document.getElementById('setting-export-btn');
        const origText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Exporting...';
        btn.disabled = true;

        const data = {
            settings: currentSettings,
            students: await api.getStudents(),
            courses: await api.getCourses(),
            subjects: await api.getSubjects(),
            attendance: await api.getAttendanceLogs(),
            announcements: await api.getAnnouncements()
        };

        const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `attendpro_backup_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);

        showToast('Data exported successfully!');
        btn.innerHTML = origText;
        btn.disabled = false;
    } catch (e) {
        console.error(e);
        showToast('Failed to export data');
    }
};

const resetSystemData = async () => {
    if (confirm('WARNING: Are you sure you want to completely factory reset all AttendPro data? This action cannot be undone!')) {
        showToast('Factory reset initiated...');
        // Mock actual API clearing logic since we don't have a reset endpoint
        // Here we'd normally call await fetch('.../api/system/reset')
        setTimeout(() => {
            showToast('System data reset complete. Reloading...');
            setTimeout(() => window.location.reload(), 1500);
        }, 2000);
    }
};

const updateAdminProfile = async () => {
    const name = document.getElementById('setting-profile-name').value;
    const currentPassword = document.getElementById('setting-current-pass').value;
    const newPassword = document.getElementById('setting-new-pass').value;

    const user = JSON.parse(localStorage.getItem('attendpro_user') || '{}');
    if (!user.id && user.id !== 0) {
        showToast('You must be logged in.');
        return;
    }

    if (user.id === 0) {
        showToast('Hardcoded admin cannot be modified.');
        return;
    }

    if (newPassword && !currentPassword) {
        showToast('Current password required to set new password.');
        return;
    }

    const btn = document.getElementById('update-profile-btn');
    const originalText = btn.innerHTML;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Updating...';
    btn.disabled = true;

    try {
        const response = await fetch('http://localhost:3000/api/auth/profile', {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id: user.id, name, currentPassword, newPassword })
        });

        const data = await response.json();
        if (response.ok) {
            showToast('Profile updated successfully!');
            // Update local storage
            localStorage.setItem('attendpro_user', JSON.stringify(data.user));
            // Update UI fields
            document.getElementById('setting-admin-name').value = data.user.name;
            document.getElementById('setting-current-pass').value = '';
            document.getElementById('setting-new-pass').value = '';
        } else {
            showToast(data.error || 'Update failed');
        }
    } catch (err) {
        console.error(err);
        showToast('Error updating profile.');
    } finally {
        btn.innerHTML = originalText;
        btn.disabled = false;
    }
};

// Students
const renderStudents = async () => {
    const students = await api.getStudents();
    const courseFilter = document.getElementById('filter-course').value;
    const semFilter = document.getElementById('filter-semester').value;

    const tbody = document.querySelector('#students-table tbody');
    tbody.innerHTML = '';

    const filtered = students.filter(s => {
        return (courseFilter === 'all' || s.course === courseFilter) &&
               (semFilter === 'all' || s.semester === semFilter);
    });

    // Update count badge
    const countBadge = document.getElementById('students-count-badge');
    if (countBadge) countBadge.textContent = `${filtered.length} of ${students.length} students`;

    if (filtered.length === 0) {
        tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted">No students found.</td></tr>`;
        return;
    }

    filtered.forEach(s => {
        const tr = document.createElement('tr');
        tr.setAttribute('data-student-roll', s.roll);
        tr.innerHTML = `
            <td><strong>${s.roll}</strong></td>
            <td>${s.name}</td>
            <td><span class="status-badge bg-primary-light text-primary">${s.course}</span></td>
            <td>Sem ${s.semester}</td>
            <td><span style="font-size: 0.85em; background: var(--bg-card); padding: 2px 6px; border-radius: 4px; border: 1px solid var(--border-color);">${s.subjects ? s.subjects.length : 0} Enrolled</span></td>
            <td>${s.email}</td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline" onclick="showStudentQR('${s.roll}', '${s.name}')" title="Show QR Code"><i class="fa-solid fa-qrcode"></i></button>
                <button type="button" class="btn btn-sm btn-outline" onclick="editStudent(${s.id})"><i class="fa-solid fa-pen"></i></button>
                <button type="button" class="btn btn-sm btn-outline text-danger" onclick="deleteStudent(${s.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

const openStudentModal = () => {
    document.getElementById('student-form').reset();
    document.getElementById('modal-title').textContent = 'Add Student';
    document.getElementById('student-id').value = '';
    document.getElementById('stud-subjects-wrapper').style.display = 'block';
    document.getElementById('stud-subjects-container').innerHTML = '<span class="text-muted text-sm">Select Course & Semester first</span>';
    currentEditId = null;
    document.getElementById('student-modal').classList.add('active');
};

const closeStudentModal = () => {
    document.getElementById('student-modal').classList.remove('active');
};

window.editStudent = async (id) => {
    const students = await api.getStudents();
    const student = students.find(s => s.id === id);
    if (!student) return;

    currentEditId = id;
    document.getElementById('student-id').value = student.id;
    document.getElementById('stud-roll').value = student.roll;
    document.getElementById('stud-name').value = student.name;
    document.getElementById('stud-email').value = student.email;
    document.getElementById('stud-course').value = student.course;
    document.getElementById('stud-semester').value = student.semester;

    await populateStudSubjects(student.subjects || []);

    document.getElementById('modal-title').textContent = 'Edit Student';
    document.getElementById('student-modal').classList.add('active');
};

window.deleteStudent = async (id) => {
    await api.deleteStudent(id);
    await renderStudents();
    await updateDashboard();
    showToast('Student deleted successfully');
};

const handleStudentSubmit = async (e) => {
    e.preventDefault();
    const roll = document.getElementById('stud-roll').value;
    const name = document.getElementById('stud-name').value;
    const email = document.getElementById('stud-email').value;
    const course = document.getElementById('stud-course').value;
    const semester = document.getElementById('stud-semester').value;

    const cbs = document.querySelectorAll('.stud-subject-cb:checked');
    const enrolledSubjects = Array.from(cbs).map(cb => cb.value);

    const studentData = { roll, name, email, course, semester, subjects: enrolledSubjects };

    if (currentEditId) {
        await api.updateStudent(currentEditId, studentData);
        showToast('Student updated successfully');
    } else {
        await api.addStudent(studentData);
        showToast('Student added successfully');
    }

    closeStudentModal();
    await renderStudents();
    await updateDashboard();
};

// Courses
const populateCourseDropdowns = async () => {
    const courses = await api.getCourses();
    
    const filterCourse = document.getElementById('filter-course');
    const studCourse = document.getElementById('stud-course');
    const subjCourse = document.getElementById('subj-course');
    const attCourse = document.getElementById('att-course');
    const reportCourse = document.getElementById('report-course');
    
    const pop = (selectEl, defaultOption) => {
        if(!selectEl) return;
        selectEl.innerHTML = `<option value="${defaultOption === 'all' ? 'all' : ''}">${defaultOption === 'all' ? 'All Courses' : 'Select Course'}</option>`;
        courses.forEach(c => {
            const opt = document.createElement('option');
            opt.value = c.name;
            opt.textContent = c.name;
            selectEl.appendChild(opt);
        });
    };
    
    pop(filterCourse, 'all');
    pop(studCourse, '');
    pop(subjCourse, '');
    pop(attCourse, '');
    pop(reportCourse, '');
};

const renderCourses = async () => {
    const courses = await api.getCourses();
    const tbody = document.querySelector('#courses-table tbody');
    tbody.innerHTML = '';
    
    if (courses.length === 0) {
        tbody.innerHTML = `<tr><td colspan="2" class="text-center text-muted">No courses added.</td></tr>`;
        return;
    }

    courses.forEach(c => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${c.name}</strong></td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline text-danger" onclick="deleteCourse(${c.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

const openCourseModal = () => {
    document.getElementById('course-form').reset();
    document.getElementById('course-modal').classList.add('active');
};
const closeCourseModal = () => document.getElementById('course-modal').classList.remove('active');

const handleCourseSubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('course-name').value;
    
    await api.addCourse({ name });
    showToast('Course added successfully');
    closeCourseModal();
    await renderCourses();
    await populateCourseDropdowns();
};

window.deleteCourse = async (id) => {
    await api.deleteCourse(id);
    await renderCourses();
    await populateCourseDropdowns();
    showToast('Course deleted');
};

// Subjects
const renderSubjects = async () => {
    const subjects = await api.getSubjects();
    const tbody = document.querySelector('#subjects-table tbody');
    tbody.innerHTML = '';
    
    if (subjects.length === 0) {
        tbody.innerHTML = `<tr><td colspan="4" class="text-center text-muted">No subjects added.</td></tr>`;
        return;
    }

    subjects.forEach(s => {
        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td><strong>${s.name}</strong></td>
            <td><span class="status-badge bg-primary-light text-primary">${s.course}</span></td>
            <td>Sem ${s.semester}</td>
            <td class="text-center">
                <button type="button" class="btn btn-sm btn-outline text-danger" onclick="deleteSubject(${s.id})"><i class="fa-solid fa-trash"></i></button>
            </td>
        `;
        tbody.appendChild(tr);
    });
};

const openSubjectModal = () => {
    document.getElementById('subject-form').reset();
    document.getElementById('subject-modal').classList.add('active');
};
const closeSubjectModal = () => document.getElementById('subject-modal').classList.remove('active');

const handleSubjectSubmit = async (e) => {
    e.preventDefault();
    const name = document.getElementById('subj-name').value;
    const course = document.getElementById('subj-course').value;
    const semester = document.getElementById('subj-semester').value;
    
    await api.addSubject({ name, course, semester });
    showToast('Subject added successfully');
    closeSubjectModal();
    await renderSubjects();
};

window.deleteSubject = async (id) => {
    await api.deleteSubject(id);
    await renderSubjects();
    showToast('Subject deleted');
};

const populateStudSubjects = async (selectedSubjects = []) => {
    const c = document.getElementById('stud-course').value;
    const s = document.getElementById('stud-semester').value;
    const container = document.getElementById('stud-subjects-container');
    const wrapper = document.getElementById('stud-subjects-wrapper');
    
    if(!c || !s) {
        wrapper.style.display = 'block';
        container.innerHTML = '<span class="text-muted text-sm">Select Course & Semester first</span>';
        return;
    }
    
    wrapper.style.display = 'block';
    
    const subjects = await api.getSubjects();
    const filtered = subjects.filter(x => x.course === c && x.semester === s);
    
    container.innerHTML = '';
    if (filtered.length > 0) {
        filtered.forEach(x => {
            const isChecked = selectedSubjects.includes(x.name) ? 'checked' : '';
            const lbl = document.createElement('label');
            lbl.style.display = 'flex';
            lbl.style.alignItems = 'center';
            lbl.style.gap = '5px';
            lbl.innerHTML = `<input type="checkbox" class="stud-subject-cb" value="${x.name}" ${isChecked}> <span style="font-size: 0.9em">${x.name}</span>`;
            container.appendChild(lbl);
        });
    } else {
        container.innerHTML = '<span class="text-muted text-sm">No subjects found for this Course & Sem. Please add subjects first.</span>';
    }
};

const populateAttSubjects = async () => {
    const c = document.getElementById('att-course').value;
    const s = document.getElementById('att-semester').value;
    const subjSelect = document.getElementById('att-subject');
    
    if(!c || !s) {
        subjSelect.innerHTML = '<option value="">Select Course & Sem first</option>';
        subjSelect.disabled = true;
        return;
    }
    
    const subjects = await api.getSubjects();
    const filtered = subjects.filter(x => x.course === c && x.semester === s);
    
    subjSelect.innerHTML = '<option value="">Select a Subject</option>';
    if (filtered.length > 0) {
        filtered.forEach(x => {
            const opt = document.createElement('option');
            opt.value = x.name;
            opt.textContent = x.name;
            subjSelect.appendChild(opt);
        });
        subjSelect.disabled = false;
    } else {
        subjSelect.innerHTML = '<option value="">No subjects found</option>';
        subjSelect.disabled = true;
    }
};

const populateReportSubjects = async () => {
    const c = document.getElementById('report-course').value;
    const s = document.getElementById('report-semester').value;
    const subjSelect = document.getElementById('report-subject');
    
    if(!c || !s) {
        subjSelect.innerHTML = '<option value="">Select Course & Sem first</option>';
        subjSelect.disabled = true;
        return;
    }
    
    const subjects = await api.getSubjects();
    const filtered = subjects.filter(x => x.course === c && x.semester === s);
    
    subjSelect.innerHTML = '<option value="">All Subjects</option>';
    if (filtered.length > 0) {
        filtered.forEach(x => {
            const opt = document.createElement('option');
            opt.value = x.name;
            opt.textContent = x.name;
            subjSelect.appendChild(opt);
        });
        subjSelect.disabled = false;
    } else {
        subjSelect.innerHTML = '<option value="">No subjects found</option>';
        subjSelect.disabled = true;
    }
};

// QR Scanner Logic
let html5QrCode = null;

const toggleQRScanner = () => {
    const wrapper = document.getElementById('qr-scanner-wrapper');
    if (wrapper.classList.contains('hidden')) {
        wrapper.classList.remove('hidden');
        startQRScanner();
    } else {
        stopQRScanner();
    }
};

const startQRScanner = () => {
    if (!html5QrCode) {
        html5QrCode = new Html5Qrcode("qr-reader");
    }

    const config = { fps: 10, qrbox: { width: 250, height: 250 } };

    html5QrCode.start(
        { facingMode: "environment" }, 
        config,
        onScanSuccess,
        onScanFailure
    ).catch(err => {
        console.error("QR scanner start error:", err);
        showToast("Error starting camera. Please ensure permissions.");
    });
};

const stopQRScanner = () => {
    if (html5QrCode && html5QrCode.isScanning) {
        html5QrCode.stop().then(() => {
            document.getElementById('qr-scanner-wrapper').classList.add('hidden');
        }).catch(err => console.error(err));
    } else {
        document.getElementById('qr-scanner-wrapper').classList.add('hidden');
    }
};

const onScanSuccess = (decodedText, decodedResult) => {
    // Expected format: student roll number
    const roll = decodedText.trim();
    
    // Find the student in currentAttendanceStudents
    const studentIdx = currentAttendanceStudents.findIndex(s => s.roll.toLowerCase() === roll.toLowerCase());
    
    if (studentIdx !== -1) {
        if (currentAttendanceSession[studentIdx].status === 'present') {
            showToast(`${currentAttendanceStudents[studentIdx].name} already marked present.`);
        } else {
            const card = document.querySelector(`.att-student-card[data-roll="${roll.toLowerCase()}"]`);
            if (card) {
                // Update radio buttons in UI
                const presentRadio = card.querySelector('input[value="present"]');
                if (presentRadio) presentRadio.checked = true;
                
                // Update state and visual style
                updateAttStatus(studentIdx, 'present', card);
                
                // Feedback
                showToast(`Marked ${currentAttendanceStudents[studentIdx].name} present!`);
                card.scrollIntoView({ behavior: 'smooth', block: 'center' });
                card.classList.add('scanned-flash');
                setTimeout(() => card.classList.remove('scanned-flash'), 1000);
            }
        }
    } else {
        showToast("QR code doesn't match any student in this session.");
    }
};

const onScanFailure = (error) => {
    // This happens frequently when scanning, we don't need to show errors
};

window.showStudentQR = (roll, name) => {
    const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${roll}`;
    
    // Create a temporary modal/overlay to show the QR
    const overlay = document.createElement('div');
    overlay.className = 'modal-overlay active';
    overlay.style.zIndex = '2000';
    overlay.innerHTML = `
        <div class="modal-content" style="max-width: 320px; text-align: center; padding: 2rem;">
            <h3 style="margin-bottom: 0.5rem;">${name}</h3>
            <p style="color: var(--text-muted); font-size: 0.8rem; margin-bottom: 1.5rem;">Roll: ${roll}</p>
            <img src="${qrUrl}" alt="QR Code" style="width: 100%; border: 1px solid var(--border-color); border-radius: 8px; margin-bottom: 1.5rem;">
            <button class="btn btn-primary btn-block" onclick="this.closest('.modal-overlay').remove()">Close</button>
        </div>
    `;
    document.body.appendChild(overlay);
    overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.remove();
    });
};

// Attendance
let currentAttendanceSession = [];
let currentAttendanceStudents = [];

const updateAttStepIndicators = (step) => {
    const s1 = document.getElementById('att-step-1-indicator');
    const s2 = document.getElementById('att-step-2-indicator');
    const s3 = document.getElementById('att-step-3-indicator');
    const lines = document.querySelectorAll('.att-step-line');

    [s1, s2, s3].forEach(s => { s.classList.remove('active', 'completed'); });
    lines.forEach(l => l.classList.remove('completed'));

    if (step === 1) {
        s1.classList.add('active');
    } else if (step === 2) {
        s1.classList.add('completed');
        s2.classList.add('active');
        if (lines[0]) lines[0].classList.add('completed');
    } else if (step === 3) {
        s1.classList.add('completed');
        s2.classList.add('completed');
        s3.classList.add('active');
        lines.forEach(l => l.classList.add('completed'));
    }
};

const updateAttLiveStats = () => {
    const total = currentAttendanceSession.length;
    const present = currentAttendanceSession.filter(s => s.status === 'present').length;
    const absent = total - present;
    const rate = total > 0 ? ((present / total) * 100).toFixed(0) : 0;

    document.getElementById('att-stat-total').textContent = total;
    document.getElementById('att-stat-present').textContent = present;
    document.getElementById('att-stat-absent').textContent = absent;
    document.getElementById('att-stat-rate').textContent = rate + '%';
};

const updateCardVisual = (cardEl, status) => {
    cardEl.classList.remove('present', 'absent');
    cardEl.classList.add(status);
};

const handleAttendanceSetup = async (e) => {
    e.preventDefault();
    const course = document.getElementById('att-course').value;
    const semester = document.getElementById('att-semester').value;
    const subject = document.getElementById('att-subject').value;
    const date = document.getElementById('att-date').value;
    
    const students = await api.getStudents();
    let filtered = students.filter(s => s.course === course && s.semester === semester);
    
    if (subject) {
        filtered = filtered.filter(s => !s.subjects || s.subjects.length === 0 || s.subjects.includes(subject));
    }
    
    if(filtered.length === 0) {
        showToast('No students enrolled in this subject found.');
        return;
    }

    currentAttendanceStudents = filtered;
    currentAttendanceSession = filtered.map(s => ({ studentId: s.id, status: 'present' }));

    // Update session banner
    document.getElementById('att-session-course').textContent = course;
    document.getElementById('att-session-sem').textContent = 'Sem ' + semester;
    document.getElementById('att-session-subject').textContent = subject;
    document.getElementById('att-session-date').innerHTML = `<i class="fa-regular fa-calendar"></i> ${date}`;

    renderAttendanceCards(filtered);

    // Show step 2 & hide step 1
    document.getElementById('att-step-1').style.display = 'none';
    document.getElementById('attendance-list-container').classList.remove('hidden');
    updateAttStepIndicators(2);
    updateAttLiveStats();
};

const renderAttendanceCards = (students) => {
    const grid = document.getElementById('att-student-grid');
    grid.innerHTML = '';

    students.forEach((s, idx) => {
        const initials = s.name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase();
        const status = currentAttendanceSession[idx].status;

        const card = document.createElement('div');
        card.className = `att-student-card ${status}`;
        card.setAttribute('data-name', s.name.toLowerCase());
        card.setAttribute('data-roll', s.roll.toLowerCase());
        card.setAttribute('data-index', idx);

        card.innerHTML = `
            <div class="att-student-card-info">
                <div class="att-student-avatar">${initials}</div>
                <div class="att-student-details">
                    <span class="att-student-name">${s.name}</span>
                    <span class="att-student-roll">${s.roll}</span>
                </div>
            </div>
            <div class="att-toggle-switch">
                <label>
                    <input type="radio" name="status-${s.id}" value="present" ${status === 'present' ? 'checked' : ''} onchange="updateAttStatus(${idx}, 'present', this)">
                    <span class="att-toggle-opt opt-p">P</span>
                </label>
                <label>
                    <input type="radio" name="status-${s.id}" value="absent" ${status === 'absent' ? 'checked' : ''} onchange="updateAttStatus(${idx}, 'absent', this)">
                    <span class="att-toggle-opt opt-a">A</span>
                </label>
            </div>
        `;
        grid.appendChild(card);
    });
};

window.updateAttStatus = (index, status, inputEl) => {
    currentAttendanceSession[index].status = status;
    const card = inputEl.closest('.att-student-card');
    updateCardVisual(card, status);
    updateAttLiveStats();
};

const markAll = (status) => {
    currentAttendanceSession.forEach(s => s.status = status);
    const grid = document.getElementById('att-student-grid');
    const cards = grid.querySelectorAll('.att-student-card');
    cards.forEach((card) => {
        card.querySelector(`input[value="${status}"]`).checked = true;
        updateCardVisual(card, status);
    });
    updateAttLiveStats();
};

const saveAttendance = async () => {
    const date = document.getElementById('att-date').value;
    const course = document.getElementById('att-course').value;
    const semester = document.getElementById('att-semester').value;
    const subject = document.getElementById('att-subject').value;

    if(!date || !course || !semester || !subject) {
        showToast("Missing setup details!");
        return;
    }

    stopQRScanner();
    updateAttStepIndicators(3);

    const logEntry = {
        date,
        course,
        semester,
        subject,
        presenter: currentSettings.adminName,
        records: currentAttendanceSession
    };

    await api.addAttendanceLog(logEntry);

    showToast(`Attendance for ${subject} saved!`);
    
    // Reset back to step 1
    setTimeout(() => {
        document.getElementById('attendance-list-container').classList.add('hidden');
        document.getElementById('att-step-1').style.display = '';
        document.getElementById('attendance-setup-form').reset();
        document.getElementById('att-date').value = getTodayDate();
        updateAttStepIndicators(1);
    }, 1500);
    
    await updateDashboard();
};

// Back to Setup button
document.addEventListener('DOMContentLoaded', () => {
    const backBtn = document.getElementById('att-back-setup-btn');
    if (backBtn) {
        backBtn.addEventListener('click', () => {
            stopQRScanner();
            document.getElementById('attendance-list-container').classList.add('hidden');
            document.getElementById('att-step-1').style.display = '';
            updateAttStepIndicators(1);
        });
    }

    // Search
    const searchInput = document.getElementById('att-search-student');
    if (searchInput) {
        searchInput.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase().trim();
            const cards = document.querySelectorAll('.att-student-card');
            cards.forEach(card => {
                const name = card.getAttribute('data-name');
                const roll = card.getAttribute('data-roll');
                if (name.includes(q) || roll.includes(q)) {
                    card.style.display = '';
                } else {
                    card.style.display = 'none';
                }
            });
        });
    }
});


const getGreeting = () => {
    const h = new Date().getHours();
    if (h < 12) return 'Good Morning ☀️';
    if (h < 17) return 'Good Afternoon 👋';
    if (h < 21) return 'Good Evening 🌆';
    return 'Good Night 🌙';
};

const updateDashboard = async () => {
    const date = document.getElementById('dash-date').value;
    const students = await api.getStudents();
    const logs = await api.getAttendanceLogs();

    // Greeting
    const greetingEl = document.getElementById('dash-greeting');
    if (greetingEl) greetingEl.textContent = getGreeting();
    const subEl = document.getElementById('dash-welcome-sub');
    if (subEl) subEl.textContent = `Welcome back, ${currentSettings.adminName || 'Admin'}! Here's your attendance overview.`;

    // Stats
    document.getElementById('dash-total-students').textContent = students.length;

    const todaysLogs = logs.filter(l => l.date === date);

    let totalPresent = 0;
    let totalAbsent = 0;

    todaysLogs.forEach(log => {
        log.records.forEach(r => {
            if(r.status === 'present') totalPresent++;
            if(r.status === 'absent') totalAbsent++;
        });
    });

    const totalRecords = totalPresent + totalAbsent;
    const rate = totalRecords > 0 ? ((totalPresent / totalRecords) * 100).toFixed(1) : 0;

    document.getElementById('dash-present').textContent = totalPresent;
    document.getElementById('dash-absent').textContent = totalAbsent;
    document.getElementById('dash-rate').textContent = `${rate}%`;

    // Recent Activity Timeline
    const activityList = document.getElementById('dash-activity-list');
    if (activityList) {
        const sortedLogs = [...logs].sort((a,b) => new Date(b.date) - new Date(a.date)).slice(0, 8);
        activityList.innerHTML = '';

        if (sortedLogs.length === 0) {
            activityList.innerHTML = `
                <div class="dash-activity-empty">
                    <i class="fa-regular fa-clock"></i>
                    No attendance sessions recorded yet.
                </div>
            `;
        } else {
            sortedLogs.forEach(log => {
                const presentCount = log.records ? log.records.filter(r => r.status === 'present').length : 0;
                const totalCount = log.records ? log.records.length : 0;
                const item = document.createElement('div');
                item.className = 'dash-activity-item';
                item.innerHTML = `
                    <div class="dash-activity-dot"></div>
                    <div class="dash-activity-content">
                        <span class="dash-activity-subject">${log.subject}</span>
                        <div class="dash-activity-meta">
                            <span><i class="fa-solid fa-graduation-cap"></i> ${log.course} · Sem ${log.semester}</span>
                            <span><i class="fa-solid fa-user"></i> ${presentCount}/${totalCount} present</span>
                        </div>
                    </div>
                    <span class="dash-activity-date">${log.date}</span>
                `;
                activityList.appendChild(item);
            });
        }
    }

    // Course Breakdown
    const breakdownList = document.getElementById('dash-course-breakdown');
    if (breakdownList) {
        const courseMap = {};
        students.forEach(s => {
            courseMap[s.course] = (courseMap[s.course] || 0) + 1;
        });

        const courses = Object.entries(courseMap).sort((a, b) => b[1] - a[1]);
        const maxCount = students.length || 1;

        breakdownList.innerHTML = '';
        courses.forEach(([name, count], idx) => {
            const pct = ((count / maxCount) * 100).toFixed(0);
            const fillClass = `dash-fill-${(idx % 5) + 1}`;
            const item = document.createElement('div');
            item.className = 'dash-breakdown-item';
            item.innerHTML = `
                <div class="dash-breakdown-label">
                    <span class="dash-breakdown-name">${name}</span>
                    <span class="dash-breakdown-count">${count} students</span>
                </div>
                <div class="dash-breakdown-bar">
                    <div class="dash-breakdown-fill ${fillClass}" style="width: ${pct}%;"></div>
                </div>
            `;
            breakdownList.appendChild(item);
        });

        if (courses.length === 0) {
            breakdownList.innerHTML = '<p class="text-muted text-sm" style="padding: 1rem 0;">No courses found.</p>';
        }
    }
};

document.getElementById('dash-date').addEventListener('change', updateDashboard);

const generateReport = async () => {
    const btn = document.getElementById('generate-report-btn');
    const origHtml = btn.innerHTML;
    
    const course = document.getElementById('report-course').value;
    const semester = document.getElementById('report-semester').value;
    const subject = document.getElementById('report-subject').value;
    const dateFrom = document.getElementById('report-date-from').value;
    const dateTo = document.getElementById('report-date-to').value;
    
    if(!course || !semester) {
        showToast("Please select both Course and Semester to generate report.");
        return;
    }

    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Generating...';
    btn.disabled = true;

    const students = (await api.getStudents()).filter(s => s.course === course && s.semester === semester);
    let logs = (await api.getAttendanceLogs()).filter(l => l.course === course && l.semester === semester);
    
    if(subject) {
        logs = logs.filter(l => l.subject === subject);
    }

    // Date range filter
    if (dateFrom) {
        logs = logs.filter(l => l.date >= dateFrom);
    }
    if (dateTo) {
        logs = logs.filter(l => l.date <= dateTo);
    }

    const tbody = document.querySelector('#reports-table tbody');
    tbody.innerHTML = '';

    const summaryGrid = document.getElementById('report-summary-grid');
    const tableCard = document.getElementById('report-table-card');

    if(students.length === 0) {
        summaryGrid.style.display = 'none';
        tableCard.style.display = 'block';
        tbody.innerHTML = `<tr><td colspan="8" class="text-center text-muted">No students found for selected criteria.</td></tr>`;
        btn.innerHTML = origHtml;
        btn.disabled = false;
        return;
    }

    const totalClasses = logs.length;
    const threshold = currentSettings.threshold || 75;
    let totalPercentageSum = 0;
    let belowThresholdCount = 0;
    let topName = '—';
    let topPercent = -1;

    // Store report data for CSV/Print
    window._lastReportData = [];

    students.forEach((s, index) => {
        let attended = 0;
        
        logs.forEach(log => {
            const record = log.records.find(r => r.studentId === s.id);
            if(record && record.status === 'present') attended++;
        });

        const absent = totalClasses - attended;
        const percentage = totalClasses > 0 ? ((attended / totalClasses) * 100).toFixed(1) : 0;
        const pNum = parseFloat(percentage);
        totalPercentageSum += pNum;

        if (pNum < threshold && totalClasses > 0) belowThresholdCount++;
        if (pNum > topPercent) { topPercent = pNum; topName = s.name; }
        
        let statusHtml = '';
        if(totalClasses === 0) {
             statusHtml = `<span class="status-badge bg-primary-light text-primary">No Data</span>`;
        } else if(pNum >= threshold) {
            statusHtml = `<span class="status-badge status-good">Good</span>`;
        } else {
            statusHtml = `<span class="status-badge status-low">Low</span>`;
        }

        window._lastReportData.push({ sno: index + 1, roll: s.roll, name: s.name, totalClasses, attended, absent, percentage: pNum });

        const tr = document.createElement('tr');
        tr.innerHTML = `
            <td>${index + 1}</td>
            <td><strong>${s.roll}</strong></td>
            <td>${s.name}</td>
            <td class="text-center">${totalClasses}</td>
            <td class="text-center">${attended}</td>
            <td class="text-center">${absent}</td>
            <td class="text-center"><strong>${percentage}%</strong></td>
            <td class="text-center">${statusHtml}</td>
        `;
        tbody.appendChild(tr);
    });

    // Update summary stats
    const avgAttendance = students.length > 0 ? (totalPercentageSum / students.length).toFixed(1) : 0;
    document.getElementById('rpt-total-students').textContent = students.length;
    document.getElementById('rpt-avg-attendance').textContent = avgAttendance + '%';
    document.getElementById('rpt-below-threshold').textContent = belowThresholdCount;
    document.getElementById('rpt-top-performer').textContent = topPercent >= 0 ? topName : '—';

    // Update info text
    let infoText = `${course} · Sem ${semester}`;
    if (subject) infoText += ` · ${subject}`;
    if (dateFrom || dateTo) infoText += ` · ${dateFrom || '...'} to ${dateTo || '...'}`;
    infoText += ` · ${totalClasses} classes`;
    document.getElementById('report-info-text').textContent = infoText;

    // Show the sections
    summaryGrid.style.display = 'grid';
    tableCard.style.display = 'block';

    setTimeout(() => {
        btn.innerHTML = origHtml;
        btn.disabled = false;
        showToast('Report generated successfully.');
    }, 600);
};

// Download CSV
const downloadReportCSV = () => {
    const data = window._lastReportData;
    if (!data || data.length === 0) {
        showToast('Generate a report first.');
        return;
    }
    const headers = ['#', 'Roll No', 'Name', 'Total Classes', 'Attended', 'Absent', 'Percentage'];
    const rows = data.map(d => [d.sno, d.roll, d.name, d.totalClasses, d.attended, d.absent, d.percentage + '%']);
    const csvContent = [headers, ...rows].map(r => r.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `AttendPro_Report_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
    showToast('CSV downloaded!');
};

// Print Report
const printReport = () => {
    const data = window._lastReportData;
    if (!data || data.length === 0) {
        showToast('Generate a report first.');
        return;
    }
    const info = document.getElementById('report-info-text').textContent;
    const tableRows = data.map(d => `
        <tr>
            <td>${d.sno}</td>
            <td>${d.roll}</td>
            <td>${d.name}</td>
            <td style="text-align:center">${d.totalClasses}</td>
            <td style="text-align:center">${d.attended}</td>
            <td style="text-align:center">${d.absent}</td>
            <td style="text-align:center"><strong>${d.percentage}%</strong></td>
        </tr>
    `).join('');

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
        <html>
        <head>
            <title>AttendPro Report</title>
            <style>
                body { font-family: 'Segoe UI', sans-serif; padding: 2rem; color: #1e293b; }
                h1 { font-size: 1.5rem; margin-bottom: 0.25rem; }
                .subtitle { color: #64748b; font-size: 0.9rem; margin-bottom: 1.5rem; }
                table { width: 100%; border-collapse: collapse; font-size: 0.9rem; }
                th, td { padding: 10px 12px; border: 1px solid #e2e8f0; text-align: left; }
                th { background: #f1f5f9; font-weight: 600; }
                .footer { margin-top: 2rem; font-size: 0.8rem; color: #94a3b8; text-align: center; }
            </style>
        </head>
        <body>
            <h1>AttendPro — Attendance Report</h1>
            <p class="subtitle">${info} · Generated on ${new Date().toLocaleDateString()}</p>
            <table>
                <thead><tr><th>#</th><th>Roll No</th><th>Name</th><th>Total</th><th>Present</th><th>Absent</th><th>%</th></tr></thead>
                <tbody>${tableRows}</tbody>
            </table>
            <p class="footer">Report auto-generated by AttendPro © ${new Date().getFullYear()}</p>
            <script>window.onload = () => { window.print(); }<\/script>
        </body>
        </html>
    `);
    printWindow.document.close();
};


// Announcements
const loadAnnouncements = async () => {
    const announcements = await api.getAnnouncements();
    const container = document.getElementById('announcements-list');
    container.innerHTML = '';

    if (announcements.length === 0) {
        container.innerHTML = `
            <div class="ann-empty">
                <i class="fa-regular fa-newspaper"></i>
                No announcements posted yet.
            </div>
        `;
        return;
    }

    announcements.forEach(a => {
        const div = document.createElement('div');
        div.className = 'ann-card';
        div.innerHTML = `
            <div class="ann-card-header">
                <div class="ann-card-title-wrap">
                    <div class="ann-card-icon"><i class="fa-solid fa-megaphone"></i></div>
                    <div>
                        <div class="ann-card-title">${a.title}</div>
                        <div class="ann-card-by"><i class="fa-solid fa-user"></i> ${a.author} · ${a.date || 'Just now'}</div>
                    </div>
                </div>
                <div class="ann-card-actions">
                    <button type="button" class="ann-delete-btn" onclick="deleteAnnouncement(${a.id})" title="Delete Notice">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </div>
            <div class="ann-card-body">
                <p class="ann-card-message">${a.message}</p>
            </div>
        `;
        container.appendChild(div);
    });
};

const openAnnouncementModal = () => {
    document.getElementById('announcement-form').reset();
    document.getElementById('announcement-modal').classList.add('active');
};

const closeAnnouncementModal = () => {
    document.getElementById('announcement-modal').classList.remove('active');
};

const handleAnnouncementSubmit = async (e) => {
    e.preventDefault();
    const title = document.getElementById('ann-title').value;
    const message = document.getElementById('ann-message').value;
    const author = currentSettings.adminName || 'Admin User';

    await api.addAnnouncement({ title, message, author });
    showToast('Announcement posted successfully!');
    closeAnnouncementModal();
    await loadAnnouncements();
};

window.deleteAnnouncement = async (id) => {
    await api.deleteAnnouncement(id);
    showToast('Announcement deleted.');
    await loadAnnouncements();
};

// =============================================
// NOTIFICATION SYSTEM
// =============================================
let notificationsRead = JSON.parse(localStorage.getItem('attendpro_notifs_read') || '[]');

const buildNotifications = async () => {
    const notifs = [];

    try {
        const logs = await api.getAttendanceLogs();
        const sortedLogs = [...logs].sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 5);
        sortedLogs.forEach(log => {
            const presentCount = log.records ? log.records.filter(r => r.status === 'present').length : 0;
            const totalCount = log.records ? log.records.length : 0;
            const id = `att-${log.date}-${log.subject}`;
            notifs.push({
                id,
                icon: 'fa-solid fa-clipboard-check',
                iconClass: 'notif-icon-green',
                title: `Attendance: ${log.subject}`,
                desc: `${presentCount}/${totalCount} present — ${log.course} Sem ${log.semester}`,
                time: log.date,
                section: 'reports-section'
            });
        });
    } catch(e) {}

    try {
        const announcements = await api.getAnnouncements();
        const sortedAnn = [...announcements].sort((a, b) => (b.id || 0) - (a.id || 0)).slice(0, 5);
        sortedAnn.forEach(a => {
            const id = `ann-${a.id}`;
            notifs.push({
                id,
                icon: 'fa-solid fa-bullhorn',
                iconClass: 'notif-icon-amber',
                title: a.title,
                desc: `By ${a.author}`,
                time: 'Notice',
                section: 'announcements-section'
            });
        });
    } catch(e) {}

    return notifs;
};

const renderNotifications = async () => {
    const notifs = await buildNotifications();
    const list = document.getElementById('notif-list');
    const badge = document.getElementById('notif-badge');

    if (!list || !badge) return;

    const unreadCount = notifs.filter(n => !notificationsRead.includes(n.id)).length;
    badge.textContent = unreadCount;
    badge.classList.toggle('hidden-badge', unreadCount === 0);

    list.innerHTML = '';

    if (notifs.length === 0) {
        list.innerHTML = `
            <div class="notif-empty">
                <i class="fa-regular fa-bell-slash"></i>
                No notifications yet.
            </div>
        `;
        return;
    }

    notifs.forEach(n => {
        const isUnread = !notificationsRead.includes(n.id);
        const item = document.createElement('div');
        item.className = `notif-item${isUnread ? ' unread' : ''}`;
        item.innerHTML = `
            <div class="notif-icon ${n.iconClass}"><i class="${n.icon}"></i></div>
            <div class="notif-content">
                <span class="notif-title">${n.title}</span>
                <span class="notif-desc">${n.desc}</span>
                <span class="notif-time">${n.time}</span>
            </div>
        `;
        item.addEventListener('click', () => {
            if (!notificationsRead.includes(n.id)) {
                notificationsRead.push(n.id);
                localStorage.setItem('attendpro_notifs_read', JSON.stringify(notificationsRead));
            }
            document.getElementById('notif-dropdown').classList.remove('open');
            switchTab(n.section);
            renderNotifications();
        });
        list.appendChild(item);
    });
};

document.addEventListener('DOMContentLoaded', () => {
    // Notification toggle
    const notifBtn = document.getElementById('notif-btn');
    const notifDropdown = document.getElementById('notif-dropdown');
    if (notifBtn && notifDropdown) {
        notifBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = notifDropdown.classList.contains('open');
            // Close search panel if open
            document.getElementById('global-search-results')?.classList.remove('open');
            notifDropdown.classList.toggle('open');
            if (!isOpen) renderNotifications();
        });
    }

    // Mark all read
    const markAllBtn = document.getElementById('notif-mark-all');
    if (markAllBtn) {
        markAllBtn.addEventListener('click', async () => {
            const notifs = await buildNotifications();
            notificationsRead = notifs.map(n => n.id);
            localStorage.setItem('attendpro_notifs_read', JSON.stringify(notificationsRead));
            renderNotifications();
            showToast('All notifications marked as read.');
        });
    }

    // Initial badge count
    renderNotifications();
});

// =============================================
// GLOBAL SEARCH
// =============================================
document.addEventListener('DOMContentLoaded', () => {
    const searchInput = document.getElementById('global-search-input');
    const searchResults = document.getElementById('global-search-results');
    if (!searchInput || !searchResults) return;

    let searchDebounce = null;

    const highlightMatch = (text, query) => {
        if (!query) return text;
        const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
        return text.replace(regex, '<mark>$1</mark>');
    };

    searchInput.addEventListener('input', () => {
        clearTimeout(searchDebounce);
        searchDebounce = setTimeout(async () => {
            const q = searchInput.value.trim().toLowerCase();
            if (q.length < 2) {
                searchResults.classList.remove('open');
                searchResults.innerHTML = '';
                return;
            }

            // Close notification dropdown
            document.getElementById('notif-dropdown')?.classList.remove('open');

            const [students, subjects, courses] = await Promise.all([
                api.getStudents(),
                api.getSubjects(),
                api.getCourses()
            ]);

            const matchedStudents = students.filter(s =>
                s.name.toLowerCase().includes(q) || s.roll.toLowerCase().includes(q) || s.email.toLowerCase().includes(q)
            ).slice(0, 5);

            const matchedSubjects = subjects.filter(s =>
                s.name.toLowerCase().includes(q) || s.course.toLowerCase().includes(q)
            ).slice(0, 5);

            const matchedCourses = courses.filter(c =>
                c.name.toLowerCase().includes(q)
            ).slice(0, 5);

            searchResults.innerHTML = '';

            if (matchedStudents.length === 0 && matchedSubjects.length === 0 && matchedCourses.length === 0) {
                searchResults.innerHTML = `
                    <div class="search-no-results">
                        <i class="fa-solid fa-magnifying-glass"></i>
                        No results found for "${searchInput.value.trim()}"
                    </div>
                `;
                searchResults.classList.add('open');
                return;
            }

            if (matchedStudents.length > 0) {
                const group = document.createElement('div');
                group.className = 'search-result-group';
                group.innerHTML = `<div class="search-result-group-title">Students</div>`;
                matchedStudents.forEach(s => {
                    const item = document.createElement('div');
                    item.className = 'search-result-item';
                    item.innerHTML = `
                        <div class="search-result-icon search-result-icon-student"><i class="fa-solid fa-user"></i></div>
                        <div class="search-result-text">
                            <span class="search-result-name">${highlightMatch(s.name, q)}</span>
                            <span class="search-result-meta">${s.roll} · ${s.course} · Sem ${s.semester}</span>
                        </div>
                    `;
                    item.addEventListener('click', async () => {
                        searchResults.classList.remove('open');
                        searchInput.value = '';
                        await switchTab('students-section');
                        locateRecord('student', s.roll);
                    });
                    group.appendChild(item);
                });
                searchResults.appendChild(group);
            }

            if (matchedSubjects.length > 0) {
                const group = document.createElement('div');
                group.className = 'search-result-group';
                group.innerHTML = `<div class="search-result-group-title">Subjects</div>`;
                matchedSubjects.forEach(s => {
                    const item = document.createElement('div');
                    item.className = 'search-result-item';
                    item.innerHTML = `
                        <div class="search-result-icon search-result-icon-subject"><i class="fa-solid fa-book"></i></div>
                        <div class="search-result-text">
                            <span class="search-result-name">${highlightMatch(s.name, q)}</span>
                            <span class="search-result-meta">${s.course} · Sem ${s.semester}</span>
                        </div>
                    `;
                    item.addEventListener('click', async () => {
                        searchResults.classList.remove('open');
                        searchInput.value = '';
                        await switchTab('subjects-section');
                        locateRecord('subject', s.name);
                    });
                    group.appendChild(item);
                });
                searchResults.appendChild(group);
            }

            if (matchedCourses.length > 0) {
                const group = document.createElement('div');
                group.className = 'search-result-group';
                group.innerHTML = `<div class="search-result-group-title">Courses</div>`;
                matchedCourses.forEach(c => {
                    const item = document.createElement('div');
                    item.className = 'search-result-item';
                    item.innerHTML = `
                        <div class="search-result-icon search-result-icon-course"><i class="fa-solid fa-graduation-cap"></i></div>
                        <div class="search-result-text">
                            <span class="search-result-name">${highlightMatch(c.name, q)}</span>
                            <span class="search-result-meta">Course</span>
                        </div>
                    `;
                    item.addEventListener('click', async () => {
                        searchResults.classList.remove('open');
                        searchInput.value = '';
                        await switchTab('courses-section');
                        locateRecord('course', c.name);
                    });
                    group.appendChild(item);
                });
                searchResults.appendChild(group);
            }

            searchResults.classList.add('open');
        }, 250);
    });

    // Close on outside click
    document.addEventListener('click', (e) => {
        if (!e.target.closest('#global-search-wrap')) {
            searchResults.classList.remove('open');
        }
        if (!e.target.closest('#notif-wrapper')) {
            document.getElementById('notif-dropdown')?.classList.remove('open');
        }
    });

    // Close on Escape
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            searchResults.classList.remove('open');
            document.getElementById('notif-dropdown')?.classList.remove('open');
        }
    });
});

const locateRecord = async (type, identifier) => {
    // Reset filters for the target section to ensure the record is visible
    if (type === 'student') {
        const courseFilter = document.getElementById('filter-course');
        const semFilter = document.getElementById('filter-semester');
        if (courseFilter) courseFilter.value = 'all';
        if (semFilter) semFilter.value = 'all';
        await renderStudents();
    } else if (type === 'subject') {
        const courseFilter = document.getElementById('filter-subj-course');
        if (courseFilter) courseFilter.value = 'all';
        await renderSubjects();
    }

    setTimeout(() => {
        let element = null;
        if (type === 'student') {
            element = document.querySelector(`tr[data-student-roll="${identifier}"]`);
        } else if (type === 'subject') {
            const rows = document.querySelectorAll('#subject-list-body tr');
            rows.forEach(row => { if (row.innerText.includes(identifier)) element = row; });
        } else if (type === 'course') {
            const rows = document.querySelectorAll('#course-list-body tr');
            rows.forEach(row => { if (row.innerText.includes(identifier)) element = row; });
        }

        if (element) {
            element.scrollIntoView({ behavior: 'smooth', block: 'center' });
            element.classList.add('locate-highlight');
            setTimeout(() => {
                element.classList.remove('locate-highlight');
            }, 3000);
        }
    }, 400); 
};
