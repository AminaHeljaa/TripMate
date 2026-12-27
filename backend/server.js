import express from 'express';
import { pool } from './config/db.js';
import { tripRoutes } from './routes/tripRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import cors from 'cors';
import { profileRoutes } from './routes/profileRoutes.js';
import { expenseRoutes } from './routes/expenseRoutes.js';

const app = express();

app.use(cors({ origin: 'http://localhost:3000' }));
app.use(express.json({ limit: '10mb' }));
app.use('/api/auth', authRoutes);
app.use('/api/trips', tripRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api', expenseRoutes);

// Provjera da Express može dohvatiti lokalnu MySQL bazu.
app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

const port = Number(process.env.API_PORT || 5000);
try {
  await pool.query('SELECT 1');
  console.log('MySQL konekcija uspješna.');
} catch (error) {
  console.error('MySQL konekcija nije uspjela. Provjeri backend/.env i MySQL Server.', error.code || '');
  await pool.end();
  process.exit(1);
}

const server = app.listen(port, '127.0.0.1', () => {
  console.log(`Express API: http://localhost:${port}/api/health`);
});

async function shutdown() {
  server.close(async () => {
    await pool.end();
    process.exit(0);
  });
}
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
