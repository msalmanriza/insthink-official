import type { Server } from 'http';
import app from './app';
import { connectDB, disconnectDB } from './config/db';
import { env } from './config/env';

let server: Server | undefined;

const shutdown = (signal: string): void => {
  console.log(`[api] received ${signal}, shutting down...`);

  const timer = setTimeout(() => {
    console.error('[api] forced shutdown after timeout');
    process.exit(1);
  }, 10_000);
  timer.unref();

  if (!server) {
    void disconnectDB().finally(() => process.exit(0));
    return;
  }

  server.close(() => {
    void disconnectDB().finally(() => {
      clearTimeout(timer);
      process.exit(0);
    });
  });
};

const start = async (): Promise<void> => {
  try {
    await connectDB();

    server = app.listen(env.PORT, () => {
      console.log(`[api] listening on http://localhost:${env.PORT} (${env.NODE_ENV})`);
    });

    server.on('error', (error) => {
      console.error('[api] server error:', error.message);
      process.exit(1);
    });

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));

    process.on('unhandledRejection', (reason) => {
      console.error('[api] unhandled rejection:', reason);
    });

    process.on('uncaughtException', (error) => {
      console.error('[api] uncaught exception:', error);
      shutdown('uncaughtException');
    });
  } catch (error) {
    console.error(
      '[startup] failed to start server:',
      error instanceof Error ? error.message : error
    );
    process.exit(1);
  }
};

void start();
