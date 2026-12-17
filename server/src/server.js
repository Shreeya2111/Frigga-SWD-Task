// Entry point: load settings, connect to MongoDB, then start the server
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const mongoose = require('mongoose');
const app = require('./app');

const PORT = process.env.PORT || 5000;
const { MONGODB_URI } = process.env;

async function start() {
  if (!MONGODB_URI) {
    throw new Error('MONGODB_URI is not set. Copy .env.example to .env and fill it in.');
  }

  await mongoose.connect(MONGODB_URI);
  console.log('Connected to MongoDB');

  app.listen(PORT, (error) => {
    if (error) {
      console.error('Failed to start:', error.message);
      process.exit(1);
    }
    console.log(`FixTrail API running on http://localhost:${PORT}`);
  });
}

start().catch((error) => {
  console.error('Failed to start:', error.message);
  process.exit(1);
});
