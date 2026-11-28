const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');

const app = express();
app.use(cors());
app.use(express.json());

let pool;

async function initDb() {
  for (let i = 1; i <= 30; i++) {
    try {
      pool = mysql.createPool({
        host: process.env.DB_HOST,
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME,
        waitForConnections: true,
        connectionLimit: 10,
        dateStrings: true,
      });
      await pool.query('SELECT 1');
      await pool.query(`
        CREATE TABLE IF NOT EXISTS expenses (
          id INT AUTO_INCREMENT PRIMARY KEY,
          title VARCHAR(255) NOT NULL,
          amount DECIMAL(10,2) NOT NULL,
          category VARCHAR(100) NOT NULL,
          expense_date DATE NOT NULL,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )
      `);
      console.log('Database ready');
      return;
    } catch (err) {
      console.log(`Database not ready (${i}/30): ${err.message}`);
      await new Promise((r) => setTimeout(r, 2000));
    }
  }
  console.error('Could not connect to database');
  process.exit(1);
}

app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.get('/api/expenses', async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, title, amount, category, expense_date FROM expenses ORDER BY expense_date DESC, id DESC'
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/expenses', async (req, res) => {
  const { title, amount, category, expense_date } = req.body;
  if (!title || !amount || !category || !expense_date) {
    return res.status(400).json({ error: 'All fields are required' });
  }
  try {
    const [result] = await pool.query(
      'INSERT INTO expenses (title, amount, category, expense_date) VALUES (?, ?, ?, ?)',
      [title, amount, category, expense_date]
    );
    res.status(201).json({ id: result.insertId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/expenses/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM expenses WHERE id = ?', [req.params.id]);
    res.json({ deleted: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 5000;
initDb().then(() => app.listen(PORT, () => console.log(`API running on ${PORT}`)));
