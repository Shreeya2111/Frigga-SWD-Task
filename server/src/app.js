// Builds the Express app. It does not connect or listen, so tests can use it.
const express = require('express');
const cors = require('cors');
const bugRoutes = require('./routes/bugRoutes');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.use(cors()); // allows any origin
app.use(express.json()); // parses JSON request bodies

app.use('/api/bugs', bugRoutes);

// These two must stay last
app.use(notFound);
app.use(errorHandler);

module.exports = app;
