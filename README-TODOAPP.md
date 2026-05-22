# Task Manager - To-Do List Application

A simple yet powerful web application to manage daily tasks efficiently. Features user authentication, task creation/edit/delete, and task status tracking.

## Project Structure

```
├── todo.html          # Main frontend HTML
├── todo.js            # Frontend JavaScript (client-side logic)
├── todo.css           # Styling
├── todo-server.js     # Optional Node.js backend server
├── package.json       # Dependencies
└── data/              # Server-side data storage (auto-created)
    ├── users.json
    └── tasks.json
```

## Features

### 1. **User Authentication**
- Sign up with username, email, and password
- Simple login with username/email and password
- Session management with localStorage
- Demo accounts pre-configured for testing

### 2. **Add Tasks**
- Create new tasks with title and optional description
- Tasks automatically timestamped
- Real-time UI updates

### 3. **Manage Tasks**
- **Mark as Complete/Incomplete**: Toggle task status with checkbox
- **Edit Tasks**: Modify title and description using edit modal
- **Delete Tasks**: Remove tasks with confirmation dialog
- Visual distinction between completed and pending tasks

### 4. **View Tasks**
- Dashboard displays all tasks organized by status
- **Pending Tasks**: Shows incomplete tasks
- **Completed Tasks**: Shows finished tasks with completion date
- Task statistics showing total, pending, and completed counts
- Empty state messages for better UX

## Getting Started

### Option 1: Frontend Only (Using localStorage)

1. **Open the application:**
   - Simply open `todo.html` in your web browser
   - Or open Visual Studio Code, right-click on `todo.html`, and select "Open with Live Server"

2. **Demo Accounts (Pre-configured):**
   ```
   Username: demo
   Password: demo123
   
   OR
   
   Username: john
   Password: john123
   ```

3. **Create New Account:**
   - Click "Sign up here" link
   - Enter username, email, and password
   - Data is stored in browser's localStorage

**Note**: Data persists locally but clears if browser data is deleted.

### Option 2: Full Stack (Frontend + Backend Server)

#### Setup Backend Server

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Update `todo.js` to use API endpoints** (optional feature):
   - The current implementation uses localStorage
   - To use backend, modify the TaskManager and UserSession objects to make API calls
   - API endpoints are already defined in `todo-server.js`

3. **Start the server:**
   ```bash
   node todo-server.js
   ```
   - Server runs on `http://localhost:3001`
   - Data persists in `data/users.json` and `data/tasks.json`

4. **Access the application:**
   - Open `http://localhost:3001/todo.html` in browser

## API Endpoints (Backend Server)

### Authentication

- **POST** `/api/auth/signup`
  ```json
  {
    "username": "john",
    "email": "john@example.com",
    "password": "password123"
  }
  ```

- **POST** `/api/auth/login`
  ```json
  {
    "username": "john",
    "password": "password123"
  }
  ```

### Tasks

- **GET** `/api/tasks/:userId` - Get all tasks for a user
- **POST** `/api/tasks/:userId` - Create new task
  ```json
  {
    "title": "Buy groceries",
    "description": "Milk, eggs, bread"
  }
  ```

- **PATCH** `/api/tasks/:userId/:taskId` - Update task
  ```json
  {
    "title": "Updated title",
    "description": "Updated description"
  }
  ```

- **DELETE** `/api/tasks/:userId/:taskId` - Delete task

- **PATCH** `/api/tasks/:userId/:taskId/toggle` - Toggle completion status

- **GET** `/api/stats/:userId` - Get task statistics

## Usage Guide

### Creating an Account

1. Click "Sign up here" on the login page
2. Enter desired username (minimum 3 characters), email, and password
3. Click "Sign Up"
4. You'll be redirected to login
5. Login with your credentials

### Adding a Task

1. After login, you'll see the dashboard
2. In the "Add New Task" section:
   - Enter task title (required)
   - Enter optional description
   - Click "Add Task" button
3. Task appears in "Pending Tasks" section

### Managing Tasks

**Mark as Complete:**
- Check the checkbox next to the task
- Task moves to "Completed Tasks" section
- Uncheck to mark incomplete again

**Edit Task:**
- Click the edit icon (pencil) on the task
- Modal opens with current title and description
- Make changes and click "Save Changes"

**Delete Task:**
- Click the delete icon (trash) on the task
- Confirm deletion in popup dialog
- Task is permanently removed

### Viewing Tasks

The dashboard shows two sections:
- **Pending Tasks**: Incomplete tasks with creation date
- **Completed Tasks**: Finished tasks with completion date

Statistics at the top show:
- Total tasks created
- Number of pending tasks
- Number of completed tasks

## Technical Details

### Frontend (Client-Side)

- **Storage**: localStorage for user sessions and tasks
- **Framework**: Vanilla JavaScript (no dependencies)
- **Styling**: Pure CSS with responsive design
- **Features**: 
  - HTML5 modal dialogs
  - CSS Grid and Flexbox layouts
  - Animated transitions
  - Mobile responsive

### Backend (Server-Side)

- **Framework**: Express.js
- **Storage**: JSON files
- **Security Note**: 
  - This is a demo implementation
  - Passwords stored as plain text (use bcrypt in production)
  - No authentication tokens (use JWT in production)

## Browser Compatibility

- Chrome/Edge (recommended)
- Firefox
- Safari
- Opera
- Mobile browsers

## Customization

### Change Color Scheme

Edit CSS variables in `todo.css`:
```css
:root {
    --primary: #3b82f6;        /* Main blue */
    --secondary: #8b5cf6;      /* Purple accent */
    --success: #10b981;        /* Green for completion */
    --danger: #ef4444;         /* Red for delete */
    /* ... more colors ... */
}
```

### Change Server Port

In `todo-server.js`:
```javascript
const PORT = process.env.PORT || 3001;  // Change 3001 to desired port
```

### Add Persistence to Frontend

Modify `todo.js` to make API calls instead of using localStorage:
```javascript
// Replace localStorage calls with fetch() to API endpoints
const response = await fetch(`/api/tasks/${userId}`);
const tasks = await response.json();
```

## Future Enhancements

- [ ] Due dates for tasks
- [ ] Task categories/tags
- [ ] Task priority levels
- [ ] Recurring tasks
- [ ] Task reminders/notifications
- [ ] Dark mode
- [ ] Export tasks to PDF
- [ ] Collaborative tasks (share with others)
- [ ] Cloud synchronization
- [ ] Mobile app version

## Troubleshooting

### Tasks not saving
- Check if localStorage is enabled in browser
- Or use backend server for persistent storage
- Check browser console for errors

### Server won't start
- Ensure Node.js is installed
- Check if port 3001 is not in use
- Run `npm install` first

### Login fails
- Verify account was created (check demo accounts work)
- Clear localStorage: `localStorage.clear()` in console
- Check for typos in username/password

## License

MIT License - Feel free to use and modify

## Support

For issues or questions:
1. Check console for error messages (F12 → Console)
2. Verify all files are in correct directory
3. Try clearing browser cache
4. Restart the server if using backend

---

**Happy task managing! 🚀**
