import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { env, validateEnv } from './config/env';
import instagramRoutes from './routes/instagramRoutes';
import aiRoutes from './routes/aiRoutes';
import { streamDownloadByToken } from './services/downloadService';
import { AppError } from './types/instagram';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: false,
    })
  );
  app.use(
    cors({
      origin: env.frontendUrl,
      methods: ['GET', 'POST'],
      allowedHeaders: ['Content-Type'],
    })
  );
  app.use(express.json({ limit: '16kb' }));

  const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: 'Too many requests. Please wait a minute and try again.',
      code: 'RATE_LIMIT_EXCEEDED',
    },
  });

  app.use('/api/instagram', apiLimiter, instagramRoutes);
  app.use('/api/ai', apiLimiter, aiRoutes);

  app.get('/api/download/:id', async (req: Request, res: Response, next: NextFunction) => {
    try {
      const id = String(req.params.id || '').trim();
      if (!id) {
        throw new AppError('Download ID is required.', 400, 'INVALID_URL');
      }
      const inline = req.query.inline === '1';
      await streamDownloadByToken(id, res, inline);
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    const envStatus = validateEnv();
    res.json({
      status: 'ok',
      service: 'instaflux-api',
      provider: env.mediaProvider,
      configured: envStatus.valid,
      timestamp: new Date().toISOString(),
    });
  });

  // Serve built frontend in single-service production mode
  const frontendDist = path.resolve(__dirname, '../../frontend/dist');
  app.use(express.static(frontendDist));
  app.get(/^(?!\/api)(?!.*\.[a-zA-Z0-9]+$).*/, (_req: Request, res: Response, next: NextFunction) => {
    res.sendFile(path.join(frontendDist, 'index.html'), (err) => {
      if (err) next();
    });
  });

  // Centralized error handler (no stack traces or secrets leaked)
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof AppError) {
      res.status(err.statusCode).json({
        success: false,
        error: err.message,
        code: err.code,
      });
      return;
    }

    console.error('[INSTAFLUX ERROR]', err.message);
    res.status(500).json({
      success: false,
      error: 'An unexpected error occurred. Please try again.',
      code: 'PROVIDER_UNAVAILABLE',
    });
  });

  return app;
}
