import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { randomUUID } from 'crypto';
import { prisma } from './config/prisma';
import authRoutes from './routes/auth';
import teamRoutes from './routes/teams';
import playerRoutes from './routes/players';
import formationRoutes from './routes/formations';
import matchEventRoutes from './routes/matchEvents';
import substitutionRoutes from './routes/substitutions';
import statsRoutes from './routes/stats';
import fixtureRoutes from './routes/fixtures';
import injuryRoutes from './routes/injuries';
import insightRoutes from './routes/insights';
import templateRoutes from './routes/templates';
import trainingRoutes from './routes/training';
import workspaceRoutes from './routes/workspace';
import collaborationRoutes, { publicRoutes } from './routes/collaboration';
import { requireAuth } from './middleware/auth';
import { teamContext } from './middleware/teamContext';
import { errorHandler, notFoundHandler } from './middleware/error';
import adminRoutes from './routes/admin';

const app = express();

// Middleware
app.use(helmet());
app.disable('x-powered-by');
app.use((req, res, next) => {
  res.setHeader('X-Request-Id', randomUUID());
  const started = Date.now();
  res.on('finish', () => {
    if (process.env.NODE_ENV === 'test') return;
    console.info(
      JSON.stringify({
        event: 'http_request',
        requestId: res.getHeader('X-Request-Id'),
        method: req.method,
        route: req.route?.path || 'unmatched',
        status: res.statusCode,
        durationMs: Date.now() - started,
      }),
    );
  });
  next();
});
app.use(
  cors({
    origin: (process.env.CORS_ORIGIN || 'http://localhost:5173')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    credentials: true,
    exposedHeaders: ['X-Next-Cursor', 'X-Request-Id'],
  }),
);
app.use(express.json({ limit: '2mb' }));

// Routes
app.use('/api/public', publicRoutes);
app.use('/api/collaboration', collaborationRoutes);
app.use('/api/teams/:teamId', requireAuth, teamContext);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/teams', teamRoutes);
app.use('/api/teams/:teamId/players', playerRoutes);
app.use('/api/teams/:teamId/formations', formationRoutes);
app.use('/api/teams/:teamId/formations/:formationId/events', matchEventRoutes);
app.use('/api/teams/:teamId/formations/:formationId/substitutions', substitutionRoutes);
app.use('/api/teams/:teamId/stats', statsRoutes);
app.use('/api/teams/:teamId/fixtures', fixtureRoutes);
app.use('/api/teams/:teamId/injuries', injuryRoutes);
app.use('/api/teams/:teamId/insights', insightRoutes);
app.use('/api/exercise-templates', templateRoutes);
app.use('/api/training-sessions', trainingRoutes);
app.use('/api/workspace', workspaceRoutes);

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});
app.get('/api/ready', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: 'ready' });
  } catch {
    res.status(503).json({ status: 'unavailable' });
  }
});

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
