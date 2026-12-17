import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import morgan from 'morgan';
import env from './config/env.js';
import { errorHandler, notFoundHandler } from './middleware/errorMiddleware.js';
import { apiRateLimiter } from './middleware/rateLimiter.js';
import authRoutes from './routes/authRoutes.js';
import assistantRoutes from './routes/assistantRoutes.js';
import configurationRoutes from './routes/configurationRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import deploymentRoutes from './routes/deploymentRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import incidentRoutes from './routes/incidentRoutes.js';
import notificationRoutes from './routes/notificationRoutes.js';
import projectRoutes from './routes/projectRoutes.js';
import riskRoutes from './routes/riskRoutes.js';
import rollbackRoutes from './routes/rollbackRoutes.js';

const app = express();
app.set('trust proxy', 1);

const configuredOrigins = env.clientUrl
  .split(',')
  .map((origin) => origin.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const allowedOrigins = Array.from(
  new Set([
    ...configuredOrigins,
    'https://deployguard-frontend.onrender.com',
    'http://localhost:5173',
  ])
);

const corsOptions = {
  origin: (origin, callback) => {
    if (!origin) {
      return callback(null, true);
    }
    const normalizedOrigin = origin.trim().replace(/\/+$/, '');
    if (allowedOrigins.includes(normalizedOrigin)) {
      return callback(null, true);
    }
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(helmet());
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}

app.use('/api', apiRateLimiter);

app.get('/', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'DeployGuard API is running successfully',
    environment: env.nodeEnv,
  });
});

app.get('/health', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'DeployGuard server is healthy',
  });
});

app.get('/favicon.ico', (_req, res) => {
  res.status(204).end();
});

app.get('/api/ping', (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'DeployGuard API is running',
    data: {
      environment: env.nodeEnv,
      timestamp: new Date().toISOString(),
    },
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/assistant', assistantRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/projects', projectRoutes);
app.use('/api/configurations', configurationRoutes);
app.use('/api/risk', riskRoutes);
app.use('/api/deployments', deploymentRoutes);
app.use('/api/rollbacks', rollbackRoutes);
app.use('/api/health', healthRoutes);
app.use('/api/incidents', incidentRoutes);
app.use('/api/notifications', notificationRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
