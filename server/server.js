const express = require('express');
const mysql = require('mysql2/promise');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();
const PORT = 3001;

// Middleware
app.use(cors());
app.use(express.json());

// MySQL Connection Pool
const pool = mysql.createPool({
  host: 'localhost',
  user: 'root',
  password: 'Jemshit.com', 
  database: 'math_game',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Initialize database tables
async function initDatabase() {
  try {
    const connection = await pool.getConnection();
    
    // Create users table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(100) NOT NULL,
        surname VARCHAR(100) NOT NULL,
        username VARCHAR(50) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);
    
    // Create scores table
    await connection.query(`
      CREATE TABLE IF NOT EXISTS scores (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        score INT NOT NULL,
        difficulty VARCHAR(20) NOT NULL,
        streak INT DEFAULT 0,
        played_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      )
    `);
    
    connection.release();
    console.log('Database tables initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error.message);
    console.log('Make sure MySQL is running and database "math_game" exists');
  }
}

// Register endpoint
app.post('/api/register', async (req, res) => {
  const { name, surname, username, password } = req.body;
  
  if (!name || !surname || !username || !password) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  
  try {
    // Check if username exists
    const [existing] = await pool.query('SELECT id FROM users WHERE username = ?', [username]);
    if (existing.length > 0) {
      return res.status(400).json({ error: 'Username already exists' });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Insert user
    const [result] = await pool.query(
      'INSERT INTO users (name, surname, username, password) VALUES (?, ?, ?, ?)',
      [name, surname, username, hashedPassword]
    );
    
    res.json({ 
      success: true, 
      user: { 
        id: result.insertId, 
        name, 
        surname, 
        username 
      } 
    });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Login endpoint
app.post('/api/login', async (req, res) => {
  const { username, password } = req.body;
  
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' });
  }
  
  try {
    const [users] = await pool.query('SELECT * FROM users WHERE username = ?', [username]);
    
    if (users.length === 0) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    const user = users[0];
    const validPassword = await bcrypt.compare(password, user.password);
    
    if (!validPassword) {
      return res.status(401).json({ error: 'Invalid credentials' });
    }
    
    res.json({ 
      success: true, 
      user: { 
        id: user.id, 
        name: user.name, 
        surname: user.surname, 
        username: user.username 
      } 
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Save score endpoint
app.post('/api/scores', async (req, res) => {
  const { userId, score, difficulty, streak } = req.body;
  
  if (!userId || score === undefined || !difficulty) {
    return res.status(400).json({ error: 'User ID, score, and difficulty are required' });
  }
  
  try {
    const [result] = await pool.query(
      'INSERT INTO scores (user_id, score, difficulty, streak) VALUES (?, ?, ?, ?)',
      [userId, score, difficulty, streak || 0]
    );
    
    res.json({ success: true, scoreId: result.insertId });
  } catch (error) {
    console.error('Save score error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get user scores endpoint
app.get('/api/scores/:userId', async (req, res) => {
  const { userId } = req.params;
  
  try {
    const [scores] = await pool.query(
      `SELECT * FROM scores WHERE user_id = ? ORDER BY played_at DESC LIMIT 10`,
      [userId]
    );
    
    // Get high scores per difficulty
    const [highScores] = await pool.query(
      `SELECT difficulty, MAX(score) as high_score 
       FROM scores WHERE user_id = ? 
       GROUP BY difficulty`,
      [userId]
    );
    
    res.json({ scores, highScores });
  } catch (error) {
    console.error('Get scores error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Get leaderboard
app.get('/api/leaderboard', async (req, res) => {
  const { difficulty } = req.query;
  
  try {
    let query = `
      SELECT u.name, u.surname, u.username, MAX(s.score) as score, s.difficulty
      FROM scores s
      JOIN users u ON s.user_id = u.id
    `;
    
    if (difficulty) {
      query += ` WHERE s.difficulty = ?`;
    }
    
    query += ` GROUP BY u.id, u.name, u.surname, u.username, s.difficulty ORDER BY score DESC LIMIT 20`;
    
    const [leaderboard] = await pool.query(query, difficulty ? [difficulty] : []);
    res.json({ leaderboard });
  } catch (error) {
    console.error('Leaderboard error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  initDatabase();
});
