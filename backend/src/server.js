const app = require('./app');

const port = Number(process.env.PORT || 10000);

app.listen(port, '0.0.0.0', () => {
  console.log(`Server listening on port ${port}. Swagger UI: /api-docs`);
});
