import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import * as OpenApiValidator from 'express-openapi-validator';
import path from 'path';
import swaggerUi from 'swagger-ui-express';
import * as fs from 'fs';
import * as yaml from 'js-yaml';

import { authRouter } from './routes/auth';
import { usersRouter } from './routes/users';
import { errorHandler } from './middleware/errorHandler';
import { logger } from './utils/logger';

const app = express();
const PORT = process.env.PORT || 3000;

// Load OpenAPI specification
const openApiPath = path.join(__dirname, '../auth-spec.yaml');
const openApiSpec = yaml.load(fs.readFileSync(openApiPath, 'utf8')) as any;

// Middleware setup
app.use(cors());
app.use(bodyParser.json({ limit: '14MB' }));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'OK', timestamp: new Date().toISOString() });
});

// OpenAPI documentation endpoints
app.get('/openapi', (req, res) => {
  res.sendFile(openApiPath);
});

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

// OpenAPI validation middleware
app.use(OpenApiValidator.middleware({
  apiSpec: openApiPath,
  validateRequests: true,
  validateResponses: true,
}));

// Route handlers
app.use('/login', authRouter);
app.use('/users', usersRouter);

// Error handling middleware (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  logger.info(`SDD Auth Management server running on port ${PORT}`);
  logger.info(`API documentation available at http://localhost:${PORT}/api-docs`);
});

export { app };