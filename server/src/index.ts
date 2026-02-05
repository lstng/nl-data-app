import express from 'express';
import cors from 'cors';
import swaggerUi from 'swagger-ui-express';
import { config } from '@/config';
import routes from '@/routes';
import { errorHandler, notFoundHandler, requestLogger } from '@/middleware';
import { swaggerSpec } from '@/swagger';

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(requestLogger);

// API Documentation
app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// Routes
app.use('/api', routes);

// Error handling
app.use(notFoundHandler);
app.use(errorHandler);

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
  if (config.isDev) {
    console.log('Running in development mode');
  }
});

export { app };
