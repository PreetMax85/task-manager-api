import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import cors from 'cors';
import express from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import YAML from 'yaml';
import { env } from './config/env.js';
import { errorHandler } from './middleware/errorHandler.js';
import { notFound } from './middleware/notFound.js';
import { requestId } from './middleware/requestId.js';
import authRoutes from './routes/authRoutes.js';
import healthRoutes from './routes/healthRoutes.js';
import tasksRoutes from './routes/tasksRoutes.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const openApiPath = resolve(__dirname, '../docs/openapi.yaml');

const app = express();

app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors({ origin: env.corsOrigin }));
app.use(requestId);
app.use(express.json({ limit: '16kb' }));

app.use('/health', healthRoutes);
app.use('/auth', authRoutes);
app.use('/tasks', tasksRoutes);

try {
  const openApiDoc = YAML.parse(readFileSync(openApiPath, 'utf8'));
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDoc));
} catch {
  // OpenAPI spec is optional in minimal environments
}

app.use(notFound);
app.use(errorHandler);

export default app;
