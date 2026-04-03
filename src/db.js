const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const DB_PATH = path.join(__dirname, '..', 'database.sqlite');

let db;

function getDb() {
  if (!db) {
    db = new sqlite3.Database(DB_PATH);
  }
  return db;
}

// Promise wrappers
function run(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ lastID: this.lastID, changes: this.changes });
    });
  });
}

function get(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

function all(sql, params = []) {
  return new Promise((resolve, reject) => {
    getDb().all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
}

async function initializeDb() {
  await run(`
    CREATE TABLE IF NOT EXISTS product_review (
      review_id   INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id  INTEGER NOT NULL,
      user_id     INTEGER NOT NULL,
      username    VARCHAR(255) NOT NULL,
      rating      INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
      review_text VARCHAR(1000),
      review_date DATE DEFAULT (date('now')),
      status      TEXT NOT NULL DEFAULT 'Visible'
                  CHECK (status IN ('Visible', 'Hidden', 'Reported')),
      created_at  DATETIME DEFAULT (datetime('now')),
      updated_at  DATETIME DEFAULT (datetime('now'))
    )
  `);

  await run(`
    CREATE TRIGGER IF NOT EXISTS update_review_timestamp
    AFTER UPDATE ON product_review
    BEGIN
      UPDATE product_review SET updated_at = datetime('now')
      WHERE review_id = NEW.review_id;
    END
  `);

  // Seed sample data if empty
  const count = await get('SELECT COUNT(*) as c FROM product_review');
  if (count.c === 0) {
    const sql = `INSERT INTO product_review (product_id, user_id, username, rating, review_text, status) VALUES (?, ?, ?, ?, ?, ?)`;
    await run(sql, [1, 101, 'Alice', 5, 'Absolutely love this product! Works perfectly and arrived quickly.', 'Visible']);
    await run(sql, [1, 102, 'Bob', 4, 'Great quality, minor packaging issue but product is excellent.', 'Visible']);
    await run(sql, [1, 103, 'Charlie', 3, 'Average product, meets expectations nothing more.', 'Visible']);
    await run(sql, [2, 104, 'Diana', 5, 'Best purchase I made this year. Highly recommend!', 'Visible']);
    await run(sql, [2, 105, 'Evan', 2, 'Disappointed with the build quality, expected more.', 'Reported']);
    await run(sql, [2, 106, 'Fiona', 4, 'Solid product, good value for money.', 'Visible']);
    await run(sql, [3, 107, 'George', 1, 'Does not work as advertised. Very frustrating.', 'Hidden']);
    await run(sql, [3, 108, 'Hannah', 5, 'Perfect! Exceeded all my expectations.', 'Visible']);
  }
}

module.exports = { getDb, run, get, all, initializeDb };
