// ════════════════════════════════════════════════════════════════
// TASK MANAGER - TO-DO LIST APPLICATION
// ════════════════════════════════════════════════════════════════

// ── SESSION & USER MANAGEMENT ──
const UserSession = {
    currentUser: null,
    isLoggedIn() {
        const stored = localStorage.getItem('tm_currentUser');
        if (stored) {
            this.currentUser = JSON.parse(stored);
            return true;
        }
        return false;
    },
    login(username, password) {
        const users = this.getAllUsers();
        const user = users.find(u => 
            (u.username === username || u.email === username) && 
            u.password === password
        );
        if (user) {
            this.currentUser = { id: user.id, username: user.username, email: user.email };
            localStorage.setItem('tm_currentUser', JSON.stringify(this.currentUser));
            localStorage.setItem('tm_sessionTime', new Date().getTime());
            return true;
        }
        return false;
    },
    signup(username, email, password) {
        const users = this.getAllUsers();
        if (users.find(u => u.username === username || u.email === email)) {
            return false; // User already exists
        }
        const newUser = {
            id: 'user-' + Date.now(),
            username,
            email,
            password,
            createdAt: new Date().getTime()
        };
        users.push(newUser);
        localStorage.setItem('tm_users', JSON.stringify(users));
        return true;
    },
    logout() {
        localStorage.removeItem('tm_currentUser');
        localStorage.removeItem('tm_sessionTime');
        this.currentUser = null;
    },
    getAllUsers() {
        return JSON.parse(localStorage.getItem('tm_users') || '[]');
    }
};

// ── TASK MANAGEMENT ──
const TaskManager = {
    getTasks(userId) {
        const key = `tm_tasks_${userId}`;
        return JSON.parse(localStorage.getItem(key) || '[]');
    },
    saveTasks(userId, tasks) {
        const key = `tm_tasks_${userId}`;
        localStorage.setItem(key, JSON.stringify(tasks));
    },
    addTask(userId, title, description) {
        const tasks = this.getTasks(userId);
        const newTask = {
            id: 'task-' + Date.now(),
            title,
            description,
            completed: false,
            createdAt: new Date().getTime(),
            completedAt: null
        };
        tasks.unshift(newTask);
        this.saveTasks(userId, tasks);
        return newTask;
    },
    updateTask(userId, taskId, updates) {
        const tasks = this.getTasks(userId);
        const taskIndex = tasks.findIndex(t => t.id === taskId);
        if (taskIndex !== -1) {
            tasks[taskIndex] = { ...tasks[taskIndex], ...updates };
            this.saveTasks(userId, tasks);
            return tasks[taskIndex];
        }
        return null;
    },
    deleteTask(userId, taskId) {
        let tasks = this.getTasks(userId);
        tasks = tasks.filter(t => t.id !== taskId);
        this.saveTasks(userId, tasks);
    },
    toggleComplete(userId, taskId) {
        const task = this.getTasks(userId).find(t => t.id === taskId);
        if (task) {
            const completed = !task.completed;
            const completedAt = completed ? new Date().getTime() : null;
            return this.updateTask(userId, taskId, { completed, completedAt });
        }
        return null;
    },
    getPendingTasks(userId) {
        return this.getTasks(userId).filter(t => !t.completed);
    },
    getCompletedTasks(userId) {
        return this.getTasks(userId).filter(t => t.completed);
    }
};

// ── UI STATE ──
let currentEditingTaskId = null;

// ── AUTHENTICATION EVENT HANDLERS ──
function toggleAuthMode(event) {
    event.preventDefault();
    const loginView = document.getElementById('loginView');
    const signupView = document.getElementById('signupView');
    
    loginView.classList.toggle('active');
    signupView.classList.toggle('active');
}

function handleLogin(event) {
    event.preventDefault();
    
    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;
    
    if (UserSession.login(username, password)) {
        showNotification('Login successful!', 'success');
        showDashboard();
    } else {
        showNotification('Invalid credentials. Please try again.', 'error');
        document.getElementById('password').value = '';
    }
}

function handleSignup(event) {
    event.preventDefault();
    
    const username = document.getElementById('signupUsername').value;
    const email = document.getElementById('signupEmail').value;
    const password = document.getElementById('signupPassword').value;
    
    if (username.length < 3) {
        showNotification('Username must be at least 3 characters', 'error');
        return;
    }
    
    if (UserSession.signup(username, email, password)) {
        showNotification('Account created! Please login.', 'success');
        toggleAuthMode({ preventDefault: () => {} });
        document.getElementById('signupForm').reset();
    } else {
        showNotification('Username or email already exists', 'error');
    }
}

function handleLogout() {
    UserSession.logout();
    showNotification('Logged out successfully', 'info');
    showLoginView();
}

// ── TASK EVENT HANDLERS ──
function handleAddTask(event) {
    event.preventDefault();
    
    const title = document.getElementById('taskTitle').value.trim();
    const description = document.getElementById('taskDescription').value.trim();
    
    if (!title) {
        showNotification('Task title cannot be empty', 'error');
        return;
    }
    
    TaskManager.addTask(UserSession.currentUser.id, title, description);
    showNotification('Task added successfully!', 'success');
    
    document.getElementById('taskForm').reset();
    renderTasks();
    updateStats();
}

function handleEditTask(event) {
    event.preventDefault();
    
    const title = document.getElementById('editTitle').value.trim();
    const description = document.getElementById('editDescription').value.trim();
    
    if (!title) {
        showNotification('Task title cannot be empty', 'error');
        return;
    }
    
    TaskManager.updateTask(UserSession.currentUser.id, currentEditingTaskId, {
        title,
        description
    });
    
    showNotification('Task updated successfully!', 'success');
    closeEditModal();
    renderTasks();
}

function openEditModal(taskId) {
    const task = TaskManager.getTasks(UserSession.currentUser.id).find(t => t.id === taskId);
    if (task) {
        currentEditingTaskId = taskId;
        document.getElementById('editTitle').value = task.title;
        document.getElementById('editDescription').value = task.description || '';
        document.getElementById('editModal').classList.add('active');
    }
}

function closeEditModal() {
    currentEditingTaskId = null;
    document.getElementById('editModal').classList.remove('active');
    document.getElementById('editForm').reset();
}

function toggleTaskComplete(taskId) {
    TaskManager.toggleComplete(UserSession.currentUser.id, taskId);
    showNotification('Task updated!', 'success');
    renderTasks();
    updateStats();
}

function deleteTask(taskId) {
    if (confirm('Are you sure you want to delete this task?')) {
        TaskManager.deleteTask(UserSession.currentUser.id, taskId);
        showNotification('Task deleted!', 'info');
        renderTasks();
        updateStats();
    }
}

// ── RENDERING ──
function renderTasks() {
    const userId = UserSession.currentUser.id;
    const pendingTasks = TaskManager.getPendingTasks(userId);
    const completedTasks = TaskManager.getCompletedTasks(userId);
    
    // Render pending tasks
    const pendingList = document.getElementById('pendingTasksList');
    if (pendingTasks.length === 0) {
        pendingList.innerHTML = '<p class="empty-state">No pending tasks. Great job! 🎉</p>';
    } else {
        pendingList.innerHTML = pendingTasks.map(task => createTaskElement(task, false)).join('');
    }
    
    // Render completed tasks
    const completedList = document.getElementById('completedTasksList');
    if (completedTasks.length === 0) {
        completedList.innerHTML = '<p class="empty-state">No completed tasks yet.</p>';
    } else {
        completedList.innerHTML = completedTasks.map(task => createTaskElement(task, true)).join('');
    }
}

function createTaskElement(task, isCompleted) {
    const createdDate = new Date(task.createdAt).toLocaleDateString();
    const completedDate = task.completedAt ? new Date(task.completedAt).toLocaleDateString() : '';
    
    return `
        <div class="task-item ${isCompleted ? 'completed' : ''}">
            <div class="task-checkbox">
                <input type="checkbox" ${isCompleted ? 'checked' : ''} 
                       onchange="toggleTaskComplete('${task.id}')">
            </div>
            <div class="task-content">
                <h3 class="task-title">${escapeHtml(task.title)}</h3>
                ${task.description ? `<p class="task-description">${escapeHtml(task.description)}</p>` : ''}
                <div class="task-meta">
                    <span class="task-date">📅 Created: ${createdDate}</span>
                    ${completedDate ? `<span class="task-date">✅ Completed: ${completedDate}</span>` : ''}
                </div>
            </div>
            <div class="task-actions">
                <button class="btn-icon edit" onclick="openEditModal('${task.id}')" title="Edit">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="btn-icon delete" onclick="deleteTask('${task.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
}

function updateStats() {
    const userId = UserSession.currentUser.id;
    const allTasks = TaskManager.getTasks(userId);
    const pendingTasks = TaskManager.getPendingTasks(userId);
    const completedTasks = TaskManager.getCompletedTasks(userId);
    
    document.getElementById('totalTasks').textContent = allTasks.length;
    document.getElementById('pendingTasks').textContent = pendingTasks.length;
    document.getElementById('completedTasks').textContent = completedTasks.length;
}

// ── VIEW SWITCHING ──
function showView(viewId) {
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.getElementById(viewId).classList.add('active');
}

function showLoginView() {
    document.getElementById('loginView').classList.add('active');
    document.getElementById('signupView').classList.remove('active');
    document.getElementById('dashboardView').classList.remove('active');
    document.getElementById('loginForm').reset();
}

function showDashboard() {
    document.getElementById('loginView').classList.remove('active');
    document.getElementById('signupView').classList.remove('active');
    document.getElementById('dashboardView').classList.add('active');
    
    updateUserDisplay();
    renderTasks();
    updateStats();
}

function updateUserDisplay() {
    const userInfo = `${UserSession.currentUser.username}`;
    document.getElementById('userDisplay').textContent = userInfo;
}

// ── NOTIFICATIONS ──
function showNotification(message, type = 'info') {
    const toast = document.getElementById('notificationToast');
    toast.textContent = message;
    toast.className = `notification show ${type}`;
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

// ── UTILITY ──
function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

// ── INITIALIZATION ──
document.addEventListener('DOMContentLoaded', () => {
    // Check if user is already logged in
    if (UserSession.isLoggedIn()) {
        showDashboard();
    } else {
        showLoginView();
    }
    
    // Close modal when clicking outside
    document.getElementById('editModal').addEventListener('click', (e) => {
        if (e.target.id === 'editModal') {
            closeEditModal();
        }
    });
});

// Demo accounts for testing
window.addEventListener('load', () => {
    // Create demo accounts if they don't exist
    if (UserSession.getAllUsers().length === 0) {
        UserSession.signup('demo', 'demo@example.com', 'demo123');
        UserSession.signup('john', 'john@example.com', 'john123');
        console.log('Demo accounts created. Use demo/demo123 or john/john123');
    }
});
