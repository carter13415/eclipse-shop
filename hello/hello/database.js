const initSqlJs = require('sql.js');
const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, 'data', 'shop.db');

let db;

async function initDb() {
  const SQL = await initSqlJs();

  fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

  if (fs.existsSync(DB_PATH)) {
    const buffer = fs.readFileSync(DB_PATH);
    db = new SQL.Database(buffer);
  } else {
    db = new SQL.Database();
  }

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL,
      category TEXT NOT NULL DEFAULT 'General',
      image TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id TEXT UNIQUE NOT NULL,
      customer_name TEXT NOT NULL,
      minecraft_username TEXT NOT NULL,
      product_id INTEGER NOT NULL,
      product_name TEXT NOT NULL,
      price REAL NOT NULL,
      note TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id)
    )
  `);

  const count = db.exec('SELECT COUNT(*) as count FROM products');
  if (!count.length || count[0].values[0][0] === 0) {
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['VIP', 'Daily /kit vip (basic tools + food) | +$500 daily money | 1.1x AFK money boost | VIP chat tag', 5.00, 'Ranks', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['VIP+', 'Daily /kit vip+ (better tools) | +$1,500 daily money | 1.25x AFK boost | /enderchest (limited) | VIP+ chat tag', 10.00, 'Ranks', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['LEGEND', 'Daily /kit legend (enchanted gear) | +$3,000 daily money | 1.5x AFK boost | Extra bonus crate | legend chat tag + glow', 20.00, 'Ranks', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['CHAMPION', 'Daily /kit champion (high-tier gear) | +$7,500 daily money | 2x AFK boost | 2x daily rewards | Shop discounts | Purple champion tag + effects', 40.00, 'Ranks', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['Common Key', 'Basic loot + small money rewards', 2.00, 'Crate Keys', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['Rare Key', 'Better gear + mid cash rewards', 3.50, 'Crate Keys', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['Epic Key', 'Enchanted items + good money rewards', 6.00, 'Crate Keys', null]);
    db.run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)', ['Legendary Key', 'High-tier gear + big cash rewards + rare drops', 10.00, 'Crate Keys', null]);
    saveDb();
  }

  return db;
}

function saveDb() {
  if (!db) return;
  const data = db.export();
  const buffer = Buffer.from(data);
  fs.writeFileSync(DB_PATH, buffer);
}

function all(sql, params = []) {
  const stmt = db.prepare(sql);
  if (params.length) stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

function get(sql, params = []) {
  const rows = all(sql, params);
  return rows[0] || null;
}

function run(sql, params = []) {
  db.run(sql, params);
  saveDb();
}

module.exports = { initDb, all, get, run, saveDb };
