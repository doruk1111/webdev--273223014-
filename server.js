require("dotenv").config();
const express = require('express');
const session = require('express-session');
const pgSession = require('connect-pg-simple')(session);
const { Pool } = require('pg');

const app = express();
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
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

app.get('/', (req, res) => {
  res.redirect('/login');
});

app.use(require('./routes/auth'));
app.use(require('./routes/groups'));
app.use(require('./routes/sessions'));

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
