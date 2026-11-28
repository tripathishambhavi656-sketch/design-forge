const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const { testDbConnection } = require('./database/db');
const problemsRouter = require('./routes/problems');
const attemptsRouter = require('./routes/attempts');
const authRouter = require('./routes/auth');

// Load environment variables
dotenv.config();

// Ensure production authentication cannot start with a predictable or missing secret
if (process.env.NODE_ENV === 'production') {
  const secret = process.env.JWT_SECRET;
  if (!secret || secret.trim() === '' || secret === 'design_forge_jwt_dev_secret_change_in_prod') {
    console.error('FATAL: JWT_SECRET environment variable is missing, empty, or using an insecure default in production.');
    console.error('Configure a secure, random JWT_SECRET in your production environment settings before starting the server.');
    if (require.main === module) {
      process.exit(1);
    }
  }
}

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
const allowedOrigins = process.env.CLIENT_URL
  ? [process.env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173']
  : true;

app.use(
  cors({
    origin: allowedOrigins,
    credentials: true
  })
);
app.use(express.json({ limit: '1mb' }));

// Request logging middleware
app.use((req, res, next) => {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${req.method} ${req.url}`);
  next();
});

// Health check endpoint
app.get('/api/health', async (req, res) => {
  const dbHealth = await testDbConnection();
  res.status(200).json({
    status: 'ok',
    service: 'Design Forge API',
    version: '1.0.0',
    uptime: process.uptime(),
    database: {
      status: dbHealth.isConnected ? 'connected' : 'offline',
      message: dbHealth.message
    },
    timestamp: new Date().toISOString()
  });
});

// Mount problem catalog, attempt, and auth routes
app.use('/api/auth', authRouter);
app.use('/api/problems', problemsRouter);
app.use('/api/attempts', attemptsRouter);

// Root API info endpoint
app.get('/api', (req, res) => {
  res.status(200).json({
    name: 'Design Forge API',
    description: 'REST API backend for Low-Level Design (LLD) practice and evaluation',
    status: 'operational',
    endpoints: {
      health: '/api/health',
      problems: '/api/problems',
      attempts: '/api/attempts'
    }
  });
});

// 404 handler for unrecognized routes
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Endpoint not found',
    path: req.originalUrl
  });
});

// Global error handler
app.use((err, req, res, next) => {
  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return res.status(400).json({
      success: false,
      error: 'Invalid JSON payload received.'
    });
  }
  console.error('Unhandled server error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`🚀 Design Forge Server running on http://localhost:${PORT}`);
    console.log(`📋 Health check available at http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
