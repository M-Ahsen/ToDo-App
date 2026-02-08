const express = require('express');
const { Pool } = require('pg');
const cors = require('cors');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 5000;

// Database connection
const pool = new Pool({
    connectionString: process.env.DATABASE_URL
});

// Middleware
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static('uploads'));

// File upload configuration
const storage = multer.diskStorage({
    destination: (req, file, cb) => {
        cb(null, 'uploads/');
    },
    filename: (req, file, cb) => {
        cb(null, Date.now() + '-' + file.originalname);
    }
});
const upload = multer({ storage });

// Initialize database
const initDB = async () => {
    try {
        await pool.query(`
      CREATE TABLE IF NOT EXISTS todos (
        id SERIAL PRIMARY KEY,
        title VARCHAR(255) NOT NULL,
        description TEXT,
        image_path VARCHAR(500),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
        console.log('Database initialized');
    } catch (err) {
        console.error('Database init error:', err);
    }
};

initDB();

// Routes

// GET all todos
app.get('/api/todos', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM todos ORDER BY created_at DESC');
        res.json(result.rows);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// GET single todo
app.get('/api/todos/:id', async (req, res) => {
    try {
        const result = await pool.query('SELECT * FROM todos WHERE id = $1', [req.params.id]);
        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Todo not found' });
        }
        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// POST new todo with image
app.post('/api/todos', upload.single('image'), async (req, res) => {
    try {
        const { title, description } = req.body;
        const imagePath = req.file ? `/uploads/${req.file.filename}` : null;

        const result = await pool.query(
            'INSERT INTO todos (title, description, image_path) VALUES ($1, $2, $3) RETURNING *',
            [title, description, imagePath]
        );
        res.status(201).json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// PUT update todo
app.put('/api/todos/:id', upload.single('image'), async (req, res) => {
    try {
        const { title, description, removeImage } = req.body;
        const { id } = req.params;

        // Get old todo to delete old image if new one uploaded
        const oldTodo = await pool.query('SELECT image_path FROM todos WHERE id = $1', [id]);

        let imagePath = oldTodo.rows[0]?.image_path;

        if (removeImage === 'true') {
            // Delete old image if exists
            if (imagePath) {
                const oldPath = path.join(__dirname, imagePath);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            imagePath = null;
        } else if (req.file) {
            // Delete old image if exists
            if (imagePath) {
                const oldPath = path.join(__dirname, imagePath);
                if (fs.existsSync(oldPath)) {
                    fs.unlinkSync(oldPath);
                }
            }
            imagePath = `/uploads/${req.file.filename}`;
        }

        const result = await pool.query(
            'UPDATE todos SET title = $1, description = $2, image_path = $3 WHERE id = $4 RETURNING *',
            [title, description, imagePath, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Todo not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// DELETE todo
app.delete('/api/todos/:id', async (req, res) => {
    try {
        const { id } = req.params;

        // Get todo to delete image
        const todo = await pool.query('SELECT image_path FROM todos WHERE id = $1', [id]);

        if (todo.rows.length === 0) {
            return res.status(404).json({ error: 'Todo not found' });
        }

        // Delete image if exists
        if (todo.rows[0].image_path) {
            const imagePath = path.join(__dirname, todo.rows[0].image_path);
            if (fs.existsSync(imagePath)) {
                fs.unlinkSync(imagePath);
            }
        }

        await pool.query('DELETE FROM todos WHERE id = $1', [id]);
        res.json({ message: 'Todo deleted successfully' });
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
});

// Health check
app.get('/health', (req, res) => {
    res.json({ status: 'OK' });
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});