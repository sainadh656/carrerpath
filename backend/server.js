import dotenv from 'dotenv';
dotenv.config();

import './db/database.js';

import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import morgan from 'morgan';

import chatRoutes from './routes/chat.js';
import jobRoutes from './routes/jobs.js';
import pathsRoutes from './routes/paths.js';
import userRoutes from './routes/users.js';

const app = express();

// Middleware
app.use(cors({ origin: ['http://localhost:5173', 'http://localhost:3000'], }));
app.use(express.json());
app.use(morgan('dev'));

// Rate limiting
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 100 }));

// Routes
app.use('/chat', chatRoutes);
app.use('/jobs', jobRoutes);
app.use('/paths', pathsRoutes);
app.use('/users', userRoutes);

// Error handling
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Server error' });
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));