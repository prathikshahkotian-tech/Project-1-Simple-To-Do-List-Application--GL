const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3001;
const DATA_DIR = path.join(__dirname, 'data');
const USERS_FILE = path.join(DATA_DIR, 'users.json');
const TASKS_FILE = path.join(DATA_DIR, 'tasks.json');

// Middleware
app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Initialize data directory and files
if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
}

if (!fs.existsSync(USERS_FILE)) {
    fs.writeFileSync(USERS_FILE, JSON.stringify([]));
}

if (!fs.existsSync(TASKS_FILE)) {
    fs.writeFileSync(TASKS_FILE, JSON.stringify({}));
}

// ── UTILITY FUNCTIONS ──
function readUsers() {
    return JSON.parse(fs.readFileSync(USERS_FILE, 'utf8'));
}

function saveUsers(users) {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function readTasks() {
    return JSON.parse(fs.readFileSync(TASKS_FILE, 'utf8'));
}

function saveTasks(tasks) {
    fs.writeFileSync(TASKS_FILE, JSON.stringify(tasks, null, 2));
}

// ── AUTHENTICATION ENDPOINTS ──

// Sign Up
app.post('/api/auth/signup', (req, res) => {
    try {
        const { username, email, password } = req.body;

        if (!username || !email || !password) {
            return res.status(400).json({ error: 'Missing required fields' });
        }

        if (username.length < 3) {
            return res.status(400).json({ error: 'Username must be at least 3 characters' });
        }

        const users = readUsers();
        if (users.find(u => u.username === username || u.email === email)) {
            return res.status(409).json({ error: 'Username or email already exists' });
        }

        const newUser = {
            id: 'user-' + Date.now(),
            username,
            email,
            password, // In production, use bcrypt to hash passwords
            createdAt: new Date().getTime()
        };

        users.push(newUser);
        saveUsers(users);

        res.status(201).json({
            success: true,
            message: 'Account created successfully',
            userId: newUser.id
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Login
app.post('/api/auth/login', (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({ error: 'Missing credentials' });
        }

        const users = readUsers();
        const user = users.find(u =>
            (u.username === username || u.email === username) &&
            u.password === password
        );

        if (!user) {
            return res.status(401).json({ error: 'Invalid credentials' });
        }

        // Create session token (simple approach - use JWT in production)
        const token = Buffer.from(`${user.id}:${Date.now()}`).toString('base64');

        res.json({
            success: true,
            token,
            user: {
                id: user.id,
                username: user.username,
                email: user.email
            }
        });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// ── TASK ENDPOINTS ──

// Get all tasks for a user
app.get('/api/tasks/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const tasks = readTasks();
        const userTasks = tasks[userId] || [];
        res.json(userTasks);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Create a new task
app.post('/api/tasks/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const { title, description } = req.body;

        if (!title) {
            return res.status(400).json({ error: 'Task title is required' });
        }

        const newTask = {
            id: 'task-' + Date.now(),
            title,
            description: description || '',
            completed: false,
            createdAt: new Date().getTime(),
            completedAt: null
        };

        const tasks = readTasks();
        if (!tasks[userId]) {
            tasks[userId] = [];
        }

        tasks[userId].unshift(newTask);
        saveTasks(tasks);

        res.status(201).json(newTask);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Update a task
app.patch('/api/tasks/:userId/:taskId', (req, res) => {
    try {
        const { userId, taskId } = req.params;
        const updates = req.body;

        const tasks = readTasks();
        if (!tasks[userId]) {
            return res.status(404).json({ error: 'User tasks not found' });
        }

        const taskIndex = tasks[userId].findIndex(t => t.id === taskId);
        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }

        tasks[userId][taskIndex] = {
            ...tasks[userId][taskIndex],
            ...updates,
            updatedAt: new Date().getTime()
        };

        saveTasks(tasks);
        res.json(tasks[userId][taskIndex]);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Delete a task
app.delete('/api/tasks/:userId/:taskId', (req, res) => {
    try {
        const { userId, taskId } = req.params;

        const tasks = readTasks();
        if (!tasks[userId]) {
            return res.status(404).json({ error: 'User tasks not found' });
        }

        tasks[userId] = tasks[userId].filter(t => t.id !== taskId);
        saveTasks(tasks);

        res.json({ success: true, message: 'Task deleted' });
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Toggle task completion
app.patch('/api/tasks/:userId/:taskId/toggle', (req, res) => {
    try {
        const { userId, taskId } = req.params;

        const tasks = readTasks();
        if (!tasks[userId]) {
            return res.status(404).json({ error: 'User tasks not found' });
        }

        const taskIndex = tasks[userId].findIndex(t => t.id === taskId);
        if (taskIndex === -1) {
            return res.status(404).json({ error: 'Task not found' });
        }

        const task = tasks[userId][taskIndex];
        task.completed = !task.completed;
        task.completedAt = task.completed ? new Date().getTime() : null;

        saveTasks(tasks);
        res.json(task);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Get task statistics
app.get('/api/stats/:userId', (req, res) => {
    try {
        const { userId } = req.params;
        const tasks = readTasks();
        const userTasks = tasks[userId] || [];

        const stats = {
            total: userTasks.length,
            completed: userTasks.filter(t => t.completed).length,
            pending: userTasks.filter(t => !t.completed).length
        };

        res.json(stats);
    } catch (error) {
        res.status(500).json({ error: error.message });
    }
});

// Health check
app.get('/api/health', (req, res) => {
    res.json({ status: 'Server is running', timestamp: new Date().toISOString() });
});

// Start server
app.listen(PORT, () => {
    console.log(`Task Manager Server running at http://localhost:${PORT}`);
    console.log('API endpoints:');
    console.log('  POST   /api/auth/signup');
    console.log('  POST   /api/auth/login');
    console.log('  GET    /api/tasks/:userId');
    console.log('  POST   /api/tasks/:userId');
    console.log('  PATCH  /api/tasks/:userId/:taskId');
    console.log('  DELETE /api/tasks/:userId/:taskId');
    console.log('  PATCH  /api/tasks/:userId/:taskId/toggle');
    console.log('  GET    /api/stats/:userId');
});
