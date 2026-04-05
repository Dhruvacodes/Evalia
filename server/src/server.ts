/**
 * IAAPAS — Express Server Entry Point
 */

import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import cors from 'cors';
import { initPool, closePool } from './db/connection';
import authRoutes from './routes/auth';
import studentRoutes from './routes/students';
import adminRoutes from './routes/admin';
import metaRoutes from './routes/meta';

const app = express();
const PORT = parseInt(process.env.PORT || '5000');

// ========================
// Middleware
// ========================
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.options('*', cors());
app.use(express.json({ limit: '10mb' }));

// ========================
// Routes
// ========================
app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/meta', metaRoutes);

import { executeQuery } from './db/connection';

// Health check
app.get('/api/health', async (_req, res) => {
  try {
    await executeQuery(`SELECT 1 AS ok FROM DUAL`);
    res.json({
      status: 'ok',
      timestamp: new Date().toISOString(),
      db: 'connected',
      version: process.env.npm_package_version || '1.0.0'
    });
  } catch (err: any) {
    res.status(500).json({ status: 'degraded', db: 'disconnected', error: err.message });
  }
});

// ========================
// Global Error Handler
// ========================
import { errorHandler } from './middleware/errorHandler';
app.use(errorHandler);

// ========================
// Start Server
// ========================
async function start() {
  try {
    await initPool();
    app.listen(PORT, () => {
      console.log(`🚀 Evalia server running on http://localhost:${PORT}`);
      console.log(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err);
    process.exit(1);
  }
}

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log('\nShutting down...');
  await closePool();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closePool();
  process.exit(0);
});

start();
