const express = require('express');
const swaggerUi = require('swagger-ui-express');
const openapiDocument = require('../openapi.json');

const app = express();

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(openapiDocument));

module.exports = app;
