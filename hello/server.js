require('dotenv').config();
const express = require('express');
const path = require('path');
const crypto = require('crypto');
const { initDb, all, get, run } = require('./database');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';
const CASHTAG = process.env.CASHTAG || 'jccyk';
const DISCORD_USER1 = process.env.DISCORD_USER1 || 'admin';
const DISCORD_USER2 = process.env.DISCORD_USER2 || '';
const DISCORD_WEBHOOK = process.env.DISCORD_WEBHOOK || '';

app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

function generateOrderId() {
  return crypto.randomBytes(4).toString('hex').toUpperCase();
}

function requireAdmin(req, res, next) {
  const auth = req.headers.authorization;
  if (!auth || auth !== `Bearer ${ADMIN_PASSWORD}`) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

async function sendDiscordNotification(order) {
  if (!DISCORD_WEBHOOK) return;
  const embed = {
    embeds: [{
      title: 'New Purchase Order',
      color: 0x6a5acd,
      fields: [
        { name: 'Order ID', value: order.order_id, inline: true },
        { name: 'Customer', value: order.customer_name, inline: true },
        { name: 'Minecraft User', value: order.minecraft_username, inline: true },
        { name: 'Product', value: order.product_name, inline: true },
        { name: 'Price', value: `$${order.price.toFixed(2)}`, inline: true },
        { name: 'Note', value: order.note || '—', inline: false },
      ],
      timestamp: new Date().toISOString(),
    }],
  };
  try {
    const res = await fetch(DISCORD_WEBHOOK, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(embed),
    });
    if (!res.ok) console.error('Discord webhook failed:', res.status);
  } catch (err) {
    console.error('Discord webhook error:', err.message);
  }
}

// ── Products ──

app.get('/api/products', (req, res) => {
  const products = all('SELECT * FROM products ORDER BY category, price');
  res.json(products);
});

// ── Orders ──

app.post('/api/orders', (req, res) => {
  const { customerName, minecraftUsername, productId, note } = req.body;

  if (!customerName || !minecraftUsername || !productId) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const product = get('SELECT * FROM products WHERE id = ?', [productId]);
  if (!product) {
    return res.status(404).json({ error: 'Product not found' });
  }

  const orderId = generateOrderId();

  run(
    'INSERT INTO orders (order_id, customer_name, minecraft_username, product_id, product_name, price, note) VALUES (?, ?, ?, ?, ?, ?, ?)',
    [orderId, customerName, minecraftUsername, product.id, product.name, product.price, note || '']
  );

  sendDiscordNotification({
    order_id: orderId,
    customer_name: customerName,
    minecraft_username: minecraftUsername,
    product_name: product.name,
    price: product.price,
    note: note || '',
  });

  res.json({
    orderId,
    cashtag: CASHTAG,
    amount: product.price,
    productName: product.name,
    discordUser1: DISCORD_USER1,
    discordUser2: DISCORD_USER2,
  });
});

app.get('/api/orders/:orderId', (req, res) => {
  const order = get('SELECT * FROM orders WHERE order_id = ?', [req.params.orderId]);
  if (!order) return res.status(404).json({ error: 'Order not found' });
  res.json(order);
});

// ── Admin ──

app.get('/api/admin/orders', requireAdmin, (req, res) => {
  const orders = all('SELECT * FROM orders ORDER BY created_at DESC');
  res.json(orders);
});

app.patch('/api/admin/orders/:orderId/status', requireAdmin, (req, res) => {
  const { status } = req.body;
  if (!['pending', 'paid', 'delivered', 'cancelled'].includes(status)) {
    return res.status(400).json({ error: 'Invalid status' });
  }
  run('UPDATE orders SET status = ? WHERE order_id = ?', [status, req.params.orderId]);
  res.json({ success: true });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const { name, description, price, category, image } = req.body;
  if (!name || !price) {
    return res.status(400).json({ error: 'Name and price required' });
  }
  run('INSERT INTO products (name, description, price, category, image) VALUES (?, ?, ?, ?, ?)',
    [name, description || '', price, category || 'General', image || null]);
  res.json({ id: get('SELECT last_insert_rowid() as id')?.id });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  run('DELETE FROM products WHERE id = ?', [req.params.id]);
  res.json({ success: true });
});

async function start() {
  await initDb();
  app.listen(PORT, () => {
    console.log(`Eclipse Shop running on http://localhost:${PORT}`);
    console.log(`Admin panel: http://localhost:${PORT}/admin.html`);
    console.log(`CashApp tag: $${CASHTAG}`);
  });
}

start();
