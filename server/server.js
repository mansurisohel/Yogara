// NOTE: configuration (including loading server/.env) happens inside
// ./src/config/env.js. Do not call dotenv here — see the comment in that file.
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import mongoSanitize from 'express-mongo-sanitize';
import mongoose from 'mongoose';
import { env } from './src/config/env.js';
import { connectDB, disconnectDB } from './src/config/db.js';
import { errorHandler, notFound } from './src/middleware/errorHandler.js';
import { apiLimiter, aiLimiter } from './src/middleware/rateLimiter.js';
import { compress } from './src/middleware/compress.js';
import { ensureReferenceData } from './src/seed/seedData.js';

// Route imports
import authRoutes from './src/routes/auth.routes.js';
import userRoutes from './src/routes/user.routes.js';
import yogaPoseRoutes from './src/routes/yogaPose.routes.js';
import sessionRoutes from './src/routes/session.routes.js';
import moodRoutes from './src/routes/mood.routes.js';
import progressRoutes from './src/routes/progress.routes.js';
import progressionRoutes from './src/routes/progression.routes.js';
import { reconcileIndexes } from './src/utils/indexes.js';
import aiRoutes from './src/routes/ai.routes.js';
import journeyRoutes from './src/routes/journey.routes.js';
import challengeRoutes from './src/routes/challenge.routes.js';
import adminRoutes from './src/routes/admin.routes.js';
import notificationRoutes from './src/routes/notification.routes.js';
import contactRoutes from './src/routes/contact.routes.js';
import newsletterRoutes from './src/routes/newsletter.routes.js';

import dns from 'node:dns';

// Configure DNS servers for MongoDB SRV resolution
dns.setServers(['8.8.8.8', '8.8.4.4']);

const app = express();

// Behind Render/Railway/Heroku the client IP arrives in X-Forwarded-For; without
// this every user shares the proxy's IP and the rate limiter punishes everyone.
if (env.TRUST_PROXY) {
  const n = Number(env.TRUST_PROXY);
  app.set('trust proxy', Number.isInteger(n) ? n : env.TRUST_PROXY);
}

// Security middleware
app.use(helmet());
// gzip JSON/text responses (large lists such as the pose library shrink ~85%)
app.use(compress());

// CORS: allow every origin in CLIENT_URL (comma-separated). Requests with no
// Origin header (curl, health checks, server-to-server) are allowed.
const allowedOrigins = new Set(env.CLIENT_URLS);
if (!env.isProduction) {
  for (const o of env.CLIENT_URLS) allowedOrigins.add(o.replace('localhost', '127.0.0.1'));
}
app.use(
  cors({
    origin(origin, cb) {
      if (!origin || allowedOrigins.has(origin)) return cb(null, true);
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(mongoSanitize());

// Body parsing
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Rate limiting (auth endpoints carry their own, narrower limiters)
app.use('/api/', apiLimiter);
app.use('/api/ai/', aiLimiter);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/yoga/poses', yogaPoseRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/mood', moodRoutes);
app.use('/api/progress', progressRoutes);
app.use('/api/progression', progressionRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/journey', journeyRoutes);
app.use('/api/challenges', challengeRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/newsletter', newsletterRoutes);

// Health check (also reports database state — useful for host health probes)
app.get('/api/health', (req, res) => {
  const dbUp = mongoose.connection.readyState === 1;
  res.status(dbUp ? 200 : 503).json({
    status: dbUp ? 'ok' : 'degraded',
    database: dbUp ? 'connected' : 'disconnected',
    timestamp: new Date().toISOString(),
  });
});

// Error handling
app.use(notFound);
app.use(errorHandler);

const startServer = async () => {
  await connectDB();
  // Drop stale unique indexes left behind by older schemas (the cause of phantom "duplicate" errors).
  try {
    await reconcileIndexes();
  } catch (err) {
    console.error('Index check failed (continuing):', err.message);
  }
  if (env.AUTO_SEED) {
    try {
      await ensureReferenceData();
    } catch (err) {
      console.error('Reference-data check failed (continuing):', err.message);
    }
  }

  const server = app.listen(env.PORT, () => {
    console.log(`🧘 Yogara Server running on port ${env.PORT} in ${env.NODE_ENV} mode`);
  });

  const shutdown = (signal) => {
    console.log(`${signal} received — shutting down gracefully`);
    server.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  };
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
};

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

export default app;
