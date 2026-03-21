const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const { pool, testConnection } = require('./database/pool');
const applicationRoutes = require('./routes/application');
const initDatabase = require('./database/init');

const app = express();
const PORT = process.env.PORT || 5002;

// Middleware
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'", 'https:'],
      imgSrc: ["'self'", 'data:'],
      connectSrc: ["'self'"],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'self'"]
    }
  }
}));

const allowedOrigins = process.env.NODE_ENV === 'production'
  ? ['https://your-production-domain.com'] // Replace with your actual frontend domain
  : ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5002'];

app.use(cors({
  origin: allowedOrigins
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(morgan('dev'));

// Test database connection on startup
const startServer = async () => {
  try {
    // Test database connection
    const connected = await testConnection();
    if (!connected) {
      console.error('❌ Database connection failed. Exiting...');
      process.exit(1);
    }
    
    console.log('✅ Database connection established');
    
    // Static frontend files (serve index.html and assets)
    app.use(express.static(path.join(__dirname)));

    // Root page
    app.get('/', (req, res) => {
      res.sendFile(path.join(__dirname, 'index.html'));
    });

    // Admin Login Page
    app.get('/login', (req, res) => {
      res.sendFile(path.join(__dirname, 'login.html'));
    });

    // Admin Dashboard
    app.get('/admin', (req, res) => {
      res.sendFile(path.join(__dirname, 'admin.html'));
    });

    // Auth Endpoint (Simple hardcoded check for demonstration)
    app.post('/api/auth/login', (req, res) => {
      const { username, password } = req.body;
      // In a real app, use database hash check and proper JWT
      if (username === 'support@landolakesemployment.com' && password === 'Benjamin123@') {
        res.json({ success: true, token: 'demo-access-token-' + Date.now() });
      } else {
        res.status(401).json({ success: false, error: 'Invalid username or password' });
      }
    });

    // Routes
    app.use('/api/applications', applicationRoutes);
    
    // Health check endpoint
    app.get('/health', async (req, res) => {
      const dbConnected = await testConnection();
      res.status(200).json({ 
        status: 'OK', 
        database: dbConnected ? 'connected' : 'disconnected',
        timestamp: new Date().toISOString()
      });
    });
    
    // 404 handler
    app.use((req, res) => {
      res.status(404).json({ error: 'Route not found' });
    });
    
    // Error handling middleware
    app.use((err, req, res, next) => {
      console.error(err.stack);
      res.status(500).json({ 
        error: 'Something went wrong!',
        message: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
      });
    });
    
    // Start server
    app.listen(PORT, () => {
      console.log(`🚀 Server running on port ${PORT}`);
      console.log(`📍 http://localhost:${PORT}`);
      console.log(`📊 API endpoints:`);
      console.log(`   GET    /api/applications`);
      console.log(`   POST   /api/applications`);
      console.log(`   GET    /api/applications/:id`);
      console.log(`   PATCH  /api/applications/:id/status`);
      console.log(`   DELETE /api/applications/:id`);
      console.log(`   GET    /api/applications/stats/summary`);
    });
  } catch (error) {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Optional: Run database initialization (uncomment for first time setup)
// initDatabase().then(() => startServer()).catch(console.error);

startServer();

// Graceful shutdown
process.on('SIGTERM', async () => {
  console.log('SIGTERM signal received: closing HTTP server');
  await pool.end();
  console.log('Database pool closed');
  process.exit(0);
});