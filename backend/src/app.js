const express = require('express');
const morgan = require('morgan');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('../openapi.json');
const apiRouter = require('./routes');
const { errorHandler } = require('./middlewares/error.middleware');

const app = express();
if (process.env.NODE_ENV === 'production' && !process.env.WEB_ORIGIN) {
  throw new Error('WEB_ORIGIN must be set in production.');
}
const allowedOrigin = process.env.WEB_ORIGIN || 'http://localhost:3000';

morgan.token('path', (req) => req.path);
app.use(morgan(':remote-addr :method :path :status :response-time ms ":user-agent"'));
app.use(helmet());
app.use(cors({ origin: allowedOrigin, credentials: true }));
app.use(['/api/auth', '/api/me'], (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});
app.use(express.json());
app.use(cookieParser());

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));
app.use('/api', apiRouter);
app.use(errorHandler);

module.exports = app;
