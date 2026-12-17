import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import mongoose from 'mongoose';
import morgan from 'morgan';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { notFound } from './middleware/notFound';
import { apiLimiter } from './middleware/rateLimit';
import { sanitizeRequest } from './middleware/sanitizeInput';
import routes from './routes';
import { ApiError } from './utils/ApiError';
import { UPLOADS_DIR, UPLOADS_PUBLIC_PATH } from './utils/imageStorage';

const app = express();

const allowedOrigins = env.CORS_ORIGIN.split(',')
  .map((origin) => origin.trim().replace(/\/+$/, '').toLowerCase())
  .filter(Boolean);

if (allowedOrigins.includes('*')) {
  throw new Error(
    'CORS_ORIGIN must list explicit origins. Wildcards are not allowed when authorization credentials are used.'
  );
}

app.disable('x-powered-by');
app.set('query parser', 'simple');
if (env.TRUST_PROXY > 0) {
  app.set('trust proxy', env.TRUST_PROXY);
}

app.use(
  helmet({
    // Uploaded product/category photos are loaded by the storefront and admin
    // app on a different origin (e.g. localhost:5173), so allow cross-origin
    // image reads instead of helmet's default same-origin policy.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    referrerPolicy: { policy: 'no-referrer' },
  })
);

const corsOptions: cors.CorsOptions = {
  origin: (origin, callback) => {
    // Same-origin/server-to-server requests have no Origin header.
    const normalizedOrigin = origin?.replace(/\/+$/, '').toLowerCase();
    if (!normalizedOrigin || allowedOrigins.includes(normalizedOrigin)) {
      callback(null, true);
      return;
    }
    callback(new ApiError(403, 'This origin is not allowed by CORS.'));
  },
  credentials: true,
  maxAge: 600,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

// Image data URLs are validated and capped in imageStorage before being
// written to disk. The JSON body stays slightly above that limit.
app.use(express.json({ limit: '6mb' }));
app.use(express.urlencoded({ extended: false, limit: '6mb' }));
app.use(sanitizeRequest);
app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// Serve images stored in backend/uploads at http://<host>/uploads/...
app.use(
  UPLOADS_PUBLIC_PATH,
  express.static(UPLOADS_DIR, {
    fallthrough: false,
    maxAge: env.NODE_ENV === 'production' ? '7d' : 0,
    setHeaders: (res) => {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    },
  })
);

const connectionStates = ['disconnected', 'connected', 'connecting', 'disconnecting'];

app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    data: {
      status: 'ok',
      environment: env.NODE_ENV,
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      database: connectionStates[mongoose.connection.readyState] ?? 'unknown',
    },
  });
});

app.use('/api', apiLimiter, routes);

app.use(notFound);
app.use(errorHandler);

export default app;
