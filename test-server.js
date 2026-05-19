const express = require('express');
const app = express();

app.all('*', (req, res) => {
  res.json({
    headers: req.headers,
    method: req.method,
    url: req.url
  });
});

app.listen(3001, () => {
  console.log('Mock downstream server listening on port 3001');
});