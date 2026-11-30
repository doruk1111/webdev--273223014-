require('dotenv').config();

const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');

const healthData = require('./data/health');
const { notFound, errorHandler } = require('./middleware/errors');

const app = express();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

pool.on('error', (err) => {
  console.error('Session database error:', err);
});

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static('public'));

app.use(
  session({
    store: new pgSession({
      pool: pool,
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
  })
);

app.get('/health', async (req, res) => {
  try {
    await healthData.checkDatabase();
    return res.status(200).json({ status: 'ok', db: 'ok' });
  } catch (err) {
    console.error('Health check database error:', err);
    return res.status(503).json({ status: 'error', db: 'down' });
  }
});

app.get('/', (req, res) => {
  res.redirect('/login');
});

app.use(require('./routes/auth'));
app.use(require('./routes/groups'));
app.use(require('./routes/sessions'));

app.use(notFound);
app.use(errorHandler);

const port = process.env.PORT || 3000;

if (require.main === module) {
  if (!process.env.DATABASE_URL) {
    console.log('missing DATABASE_URL: see .env.example');
    process.exit(1);
  }

  if (!process.env.SESSION_SECRET) {
    console.log('missing SESSION_SECRET: see .env.example');
    process.exit(1);
  }

  app.listen(port, () => {
    console.log(port);
  });
}

module.exports = app;
