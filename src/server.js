import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import projectRoutes from './routes/projects.js';

dotenv.config(); // load .env

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

// routes
app.use('/api/projects', projectRoutes);

// health
app.get('/health', (req, res) => res.json({ ok: true }));

// 404
app.use((req, res) => res.status(404).json({ error: { message: 'Not found' } }));

// error handler
app.use((err, req, res, next) => {
  console.error('Unhandled error', err);
  res.status(500).json({ error: { message: 'Internal server error' } });
});

const PORT = process.env.PORT || 3333;
app.listen(PORT, () => console.log(`✅ Server running at http://localhost:${PORT}`));
