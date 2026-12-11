import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.routes.js';
import authRoutes from './routes/auth.routes.js';
import groupRoutes from './routes/group.routes.js';

const app = express();

// Security headers
app.use(helmet());

// CORS with explicit allow-list and credentials for httpOnly cookies
app.use(
  cors({
    origin(origin, callback) {
      // Allow requests without Origin header (e.g. curl, mobile clients, same-origin)
      if (!origin || env.corsOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`));
    },
    credentials: true,
  })
);

// Request logging (disabled in test to keep test output clean)
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Body & cookie parsing
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: false, limit: '100kb' }));
app.use(cookieParser());

// Input sanitisation against NoSQL operator injection
app.use(sanitizeInput);

// Routes
app.use('/api/health', healthRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/groups', groupRoutes);

// 404 & central error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
