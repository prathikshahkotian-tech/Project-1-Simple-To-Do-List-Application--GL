const express = require('express');
const cors = require('cors');
const bodyParser = require('body-parser');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(__dirname, 'grievances.json');

app.use(cors());
app.use(bodyParser.json());
app.use(express.static(__dirname));

// Initialize data file if it doesn't exist
if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify([]));
}

// API Routes
app.get('/api/grievances', (req, res) => {
    const data = JSON.parse(fs.readFileSync(DATA_FILE));
    res.json(data);
});

app.post('/api/grievances', (req, res) => {
    const grievances = JSON.parse(fs.readFileSync(DATA_FILE));
    const newGrievance = {
        ...req.body,
        id: 'GRV-' + Date.now(),
        status: 'submitted',
        viewed: false,
        timestamp: new Date().getTime(),
        date: new Date().toLocaleDateString()
    };
    grievances.push(newGrievance);
    fs.writeFileSync(DATA_FILE, JSON.stringify(grievances, null, 2));
    res.status(201).json(newGrievance);
});

app.patch('/api/grievances/:id', (req, res) => {
    let grievances = JSON.parse(fs.readFileSync(DATA_FILE));
    const { id } = req.params;
    const updates = req.body;

    grievances = grievances.map(g => {
        if (g.id === id) return { ...g, ...updates };
        return g;
    });

    fs.writeFileSync(DATA_FILE, JSON.stringify(grievances, null, 2));
    res.json({ success: true });
});

app.listen(PORT, () => {
    console.log(`Server running at http://localhost:${PORT}`);
});
