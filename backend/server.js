const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_DIR = path.join(__dirname, '../database');

app.use(cors());
app.use(express.json());

const defaultData = {
    users: [],
    students: [],
    attendanceLogs: [],
    settings: { theme: 'light', adminName: 'Admin User', instName: 'AttendPro College' },
    announcements: [],
    subjects: [],
    courses: [{ id: 1, name: "B.Tech" }, { id: 2, name: "B.Sc" }, { id: 3, name: "B.Com" }]
};

const getFilePath = (resource) => path.join(DATA_DIR, `${resource}.json`);

const readResource = (resource) => {
    const file = getFilePath(resource);
    try {
        if (!fs.existsSync(file)) {
            const def = defaultData[resource] || (Array.isArray(defaultData[resource]) ? [] : {});
            fs.writeFileSync(file, JSON.stringify(def, null, 2), 'utf8');
            return def;
        }
        return JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
        console.error(`Error reading ${resource}`, err);
        return defaultData[resource] || (Array.isArray(defaultData[resource]) ? [] : {});
    }
};

const writeResource = (resource, data) => {
    const file = getFilePath(resource);
    fs.writeFileSync(file, JSON.stringify(data, null, 2), 'utf8');
};

// --- API ROUTES ---

// Auth API
app.post('/api/auth/signup', (req, res) => {
    const users = readResource('users');
    const { name, email, password } = req.body;
    
    if (users.find(u => u.email === email)) {
        return res.status(400).json({ error: 'Email already exists' });
    }
    
    const newUser = {
        id: users.length > 0 ? Math.max(...users.map(u => u.id)) + 1 : 1,
        name,
        email,
        password // Note: In a real app, always hash passwords
    };
    
    users.push(newUser);
    writeResource('users', users);
    
    res.status(201).json({ message: 'User created successfully' });
});

app.post('/api/auth/login', (req, res) => {
    const users = readResource('users');
    const { email, password } = req.body;
    
    // Check if hardcoded admin
    if (email === 'admin@example.com' && password === 'admin123') {
        const token = Buffer.from(`admin-${Date.now()}`).toString('base64');
        return res.json({
            token,
            user: { id: 0, name: 'Main Admin', email: 'admin@example.com' }
        });
    }

    const user = users.find(u => u.email === email && u.password === password);
    if (!user) {
        return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    // Generate simple token for demo
    const token = Buffer.from(`${user.id}-${Date.now()}`).toString('base64');
    
    res.json({
        token,
        user: {
            id: user.id,
            name: user.name,
            email: user.email
        }
    });
});

app.put('/api/auth/profile', (req, res) => {
    const users = readResource('users');
    const { id, name, currentPassword, newPassword } = req.body;
    
    // For id 0 (hardcoded admin), we don't allow permanent changes in this simple setup
    if (id === 0) {
        return res.status(403).json({ error: 'Cannot update hardcoded admin via API' });
    }

    const index = users.findIndex(u => u.id === id);
    if (index === -1) {
        return res.status(404).json({ error: 'User not found' });
    }

    const user = users[index];

    // If password change is requested
    if (currentPassword && newPassword) {
        if (user.password !== currentPassword) {
            return res.status(401).json({ error: 'Current password incorrect' });
        }
        user.password = newPassword;
    }

    if (name) {
        user.name = name;
    }

    users[index] = user;
    writeResource('users', users);

    res.json({
        message: 'Profile updated successfully',
        user: { id: user.id, name: user.name, email: user.email }
    });
});

// Students API
app.get('/api/students', (req, res) => {
    res.json(readResource('students'));
});

app.post('/api/students', (req, res) => {
    const students = readResource('students');
    const newStudent = req.body;
    newStudent.id = students.length > 0 ? Math.max(...students.map(s => s.id)) + 1 : 1;
    students.push(newStudent);
    writeResource('students', students);
    res.status(201).json(newStudent);
});

app.put('/api/students/:id', (req, res) => {
    const students = readResource('students');
    const id = parseInt(req.params.id);
    const index = students.findIndex(s => s.id === id);
    if (index !== -1) {
        students[index] = { ...students[index], ...req.body, id };
        writeResource('students', students);
        res.json(students[index]);
    } else {
        res.status(404).json({ error: 'Student not found' });
    }
});

app.delete('/api/students/:id', (req, res) => {
    let students = readResource('students');
    const id = parseInt(req.params.id);
    students = students.filter(s => s.id !== id);
    writeResource('students', students);
    res.json({ message: 'Deleted successfully' });
});

// Attendance Logs API
app.get('/api/attendance', (req, res) => {
    res.json(readResource('attendanceLogs'));
});

app.post('/api/attendance', (req, res) => {
    const logs = readResource('attendanceLogs');
    const newLog = req.body;
    newLog.id = Date.now(); // Simple ID generation
    logs.push(newLog);
    writeResource('attendanceLogs', logs);
    res.status(201).json(newLog);
});

// Settings API
app.get('/api/settings', (req, res) => {
    res.json(readResource('settings'));
});

app.put('/api/settings', (req, res) => {
    const settings = readResource('settings');
    const newSettings = { ...settings, ...req.body };
    writeResource('settings', newSettings);
    res.json(newSettings);
});

// Subjects API
app.get('/api/subjects', (req, res) => {
    res.json(readResource('subjects'));
});

app.post('/api/subjects', (req, res) => {
    const subjects = readResource('subjects');
    const newSubject = req.body;
    newSubject.id = subjects.length > 0 ? Math.max(...subjects.map(s => s.id)) + 1 : 1;
    subjects.push(newSubject);
    writeResource('subjects', subjects);
    res.status(201).json(newSubject);
});

app.delete('/api/subjects/:id', (req, res) => {
    let subjects = readResource('subjects');
    const id = parseInt(req.params.id);
    subjects = subjects.filter(s => s.id !== id);
    writeResource('subjects', subjects);
    res.json({ message: 'Deleted successfully' });
});

// Courses API
app.get('/api/courses', (req, res) => {
    res.json(readResource('courses'));
});

app.post('/api/courses', (req, res) => {
    const courses = readResource('courses');
    const newCourse = req.body;
    newCourse.id = courses.length > 0 ? Math.max(...courses.map(c => c.id)) + 1 : 1;
    courses.push(newCourse);
    writeResource('courses', courses);
    res.status(201).json(newCourse);
});

app.delete('/api/courses/:id', (req, res) => {
    let courses = readResource('courses');
    const id = parseInt(req.params.id);
    courses = courses.filter(c => c.id !== id);
    writeResource('courses', courses);
    res.json({ message: 'Deleted successfully' });
});

// Announcements API
app.get('/api/announcements', (req, res) => {
    res.json(readResource('announcements'));
});

app.post('/api/announcements', (req, res) => {
    const ann = readResource('announcements');
    const newAnn = req.body;
    newAnn.id = Date.now();
    newAnn.date = new Date().toISOString().split('T')[0];
    ann.unshift(newAnn); // prepend
    writeResource('announcements', ann);
    res.status(201).json(newAnn);
});

app.delete('/api/announcements/:id', (req, res) => {
    let ann = readResource('announcements');
    const id = parseInt(req.params.id);
    ann = ann.filter(a => a.id !== id);
    writeResource('announcements', ann);
    res.json({ message: 'Deleted successfully' });
});

// Start Server
app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
});
