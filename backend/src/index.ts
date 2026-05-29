import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import path from 'path';
import { env } from './config/env';
import { initDb } from './config/db';

// Import Route modules
import authRoutes from './routes/authRoutes';
import partnerRoutes from './routes/partnerRoutes';
import agreementRoutes from './routes/agreementRoutes';
import contractRoutes from './routes/contractRoutes';
import regionRoutes from './routes/regionRoutes';
import communicationRoutes from './routes/communicationRoutes';
import notificationRoutes from './routes/notificationRoutes';
import analyticsRoutes from './routes/analyticsRoutes';
import aiRoutes from './routes/aiRoutes';
import searchRoutes from './routes/searchRoutes';

const app = express();

// Initialize Database (Schema Creation & Seeding)
initDb()
  .then(() => {
    console.log('Database system initialized and ready.');
  })
  .catch((err) => {
    console.error('CRITICAL: Database initialization failed:', err);
  });

// Express Config Middleware
app.use(cors({
  origin: '*', // Allow all client connections in local dev environment
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve Uploaded Files statically (e.g. PDFs)
app.use('/uploads', express.static(path.join(__dirname, '../uploads')));

// Mount API Routers
app.use('/api/auth', authRoutes);
app.use('/api/partners', partnerRoutes);
app.use('/api/agreements', agreementRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/regions', regionRoutes);
app.use('/api/communications', communicationRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api', searchRoutes);

// Health Check Endpoint
app.get('/health', (req: Request, res: Response) => {
  res.json({ 
    status: 'healthy', 
    timestamp: new Date().toISOString(),
    postgres: require('./config/db').db.isPostgres ? 'active' : 'sqlite-fallback'
  });
});

// 404 Route handler
app.use((req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Global Error Handler Middleware
app.use((err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Express Error Handler caught:', err);
  res.status(err.status || 500).json({ 
    error: err.message || 'An unexpected internal server error occurred.' 
  });
});

// Start Server
app.listen(env.PORT, () => {
  console.log(`====================================================`);
  console.log(` CargoLink Pro Backend running on port ${env.PORT}`);
  console.log(` Mode: ${env.NODE_ENV}`);
  console.log(` API Endpoint: http://localhost:${env.PORT}/api`);
  console.log(`====================================================`);
});
