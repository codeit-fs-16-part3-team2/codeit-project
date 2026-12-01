const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('../openapi.json');
const healthRouter = require('./routes/health.routes');
const authRouter = require('./routes/auth.routes');
const { errorHandler, notFoundHandler } = require('./middlewares/error.middleware');

const app = express();

app.disable('x-powered-by');
app.use(express.json());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
app.use('/api', healthRouter);
app.use('/api', authRouter);

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
