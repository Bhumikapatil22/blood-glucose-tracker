import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import pool from './config/db.js';
import { clientDistDir, clientOrigins, isProduction } from './config/env.js';
import routes from './routes/index.js';
import openApiSpec from './docs/openapi.js';
import clientDate from './middleware/clientDate.js';
import ensureBody from './middleware/jsonBody.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

const app = express();

// Behind a hosting proxy (Render, Fly, ...) the real client IP is in X-Forwarded-For; needed for rate limiting.
if (isProduction) app.set('trust proxy', 1);

app.use(helmet());
app.use(cors({ origin: clientOrigins }));
app.use(express.json({ limit: '10kb' }));
app.use(ensureBody);

// Liveness + database check, used by hosting health checks.
app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  } catch {
    res.status(503).json({ status: 'database unavailable' });
  }
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec, { customSiteTitle: 'Sweety API docs' }));

app.use('/api', clientDate, routes);
app.use('/api', notFound);

// Single-service deployment: if the frontend has been built, serve it from here too.
const indexHtml = path.join(clientDistDir, 'index.html');
if (fs.existsSync(indexHtml)) {
  app.use(express.static(clientDistDir));
  // Client-side routes (/reports, /login) get index.html; paths with a file extension (a missing asset) stay 404.
  app.get(/^\/(?!api(\/|$))[^.]*$/, (req, res) => res.sendFile(indexHtml));
}

app.use(notFound);
app.use(errorHandler);

export default app;
