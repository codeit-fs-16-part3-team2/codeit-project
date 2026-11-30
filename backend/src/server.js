const app = require('./app');

const port = Number(process.env.PORT || 3001);

app.listen(port, () => {
  console.log(`Swagger UI is available at http://localhost:${port}/api-docs`);
});
