let products = [];
let currentCategory = 'all';

function emojiForCat(cat) {
  if (cat === 'Ranks') return '💎';
  if (cat === 'Crate Keys') return '🎁';
  return '📦';
}

function rankEmoji(name) {
  const n = name.toLowerCase();
  if (n.includes('vip+')) return '🟣';
  if (n.includes('vip')) return '🟣';
  if (n.includes('legend')) return '🟣';
  if (n.includes('champion')) return '🌌';
  if (n.includes('common')) return '⚪';
  if (n.includes('rare')) return '🔵';
  if (n.includes('epic')) return '🟣';
  if (n.includes('legendary')) return '🟡';
  return '✨';
}

function formatDesc(desc) {
  return desc.split('|').map(s => `• ${s.trim()}`).join('<br>');
}

async function loadProducts() {
  const res = await fetch('/api/products');
  products = await res.json();
  renderCategories();
  renderProducts();
}

function renderCategories() {
  const cats = [...new Set(products.map(p => p.category))];
  const container = document.getElementById('category-filters');
  container.innerHTML = `<button class="cat-btn active" data-cat="all">All</button>` +
    cats.map(c =>
      `<button class="cat-btn" data-cat="${c}">${c}</button>`
    ).join('');

  container.addEventListener('click', e => {
    const btn = e.target.closest('.cat-btn');
    if (!btn) return;
    container.querySelectorAll('.cat-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    currentCategory = btn.dataset.cat;
    renderProducts();
  });
}

function renderProducts() {
  const grid = document.getElementById('products-grid');
  const filtered = currentCategory === 'all'
    ? products
    : products.filter(p => p.category === currentCategory);

  grid.innerHTML = filtered.map(p => `
    <div class="product-card" data-id="${p.id}">
      <div class="category">${emojiForCat(p.category)} ${p.category}</div>
      <h3>${rankEmoji(p.name)} ${p.name}</h3>
      ${p.description ? `<p class="desc">${formatDesc(p.description)}</p>` : ''}
      <div class="price">$${p.price.toFixed(2)}</div>
    </div>
  `).join('');

  grid.addEventListener('click', e => {
    const card = e.target.closest('.product-card');
    if (!card) return;
    openOrder(parseInt(card.dataset.id));
  });
}

function openOrder(productId) {
  const product = products.find(p => p.id === productId);
  if (!product) return;

  document.getElementById('product-id').value = product.id;
  document.getElementById('order-product-info').innerHTML = `
    <h3>${product.name}</h3>
    <p>${product.description || ''}</p>
    <div class="price">$${product.price.toFixed(2)}</div>
  `;

  showSection('order-section');
}

async function placeOrder(e) {
  e.preventDefault();

  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      customerName: document.getElementById('customer-name').value,
      minecraftUsername: document.getElementById('minecraft-username').value,
      productId: parseInt(document.getElementById('product-id').value),
      note: document.getElementById('order-note').value,
    }),
  });

  if (!res.ok) {
    alert('Failed to place order. Please try again.');
    return;
  }

  const data = await res.json();
  document.getElementById('confirm-order-id').textContent = data.orderId;
  document.getElementById('confirm-amount').textContent = data.amount.toFixed(2);
  document.getElementById('confirm-cashtag').textContent = data.cashtag;
  const discordContainer = document.getElementById('confirm-discord-users');
  const users = [data.discordUser1, data.discordUser2].filter(Boolean);
  discordContainer.innerHTML = users.map(u => `<code>${u}</code>`).join(' & ');
  document.getElementById('order-form').reset();
  showSection('confirmation-section');
}

async function checkOrderStatus(e) {
  e.preventDefault();
  const orderId = document.getElementById('status-order-id').value.trim().toUpperCase();
  const resultDiv = document.getElementById('status-result');
  resultDiv.classList.remove('hidden');

  const res = await fetch(`/api/orders/${orderId}`);
  if (!res.ok) {
    resultDiv.innerHTML = `<p style="color:#c44;">Order not found. Check your Order ID.</p>`;
    return;
  }

  const order = await res.json();
  resultDiv.innerHTML = `
    <div class="order-card">
      <span class="status-badge status-${order.status}">${order.status}</span>
      <p><strong>${order.product_name}</strong> — $${order.price.toFixed(2)}</p>
      <p>For: ${order.minecraft_username}</p>
      <p>Ordered: ${order.created_at}</p>
    </div>
  `;
}

function showSection(id) {
  ['products-section', 'order-section', 'confirmation-section', 'status-section'].forEach(s => {
    document.getElementById(s).classList.toggle('hidden', s !== id);
  });
}

document.addEventListener('DOMContentLoaded', () => {
  loadProducts();

  document.getElementById('order-form').addEventListener('submit', placeOrder);
  document.getElementById('status-form').addEventListener('submit', checkOrderStatus);

  document.getElementById('back-btn').addEventListener('click', () => showSection('products-section'));
  document.getElementById('new-order-btn').addEventListener('click', () => showSection('products-section'));
  document.getElementById('status-back-btn').addEventListener('click', () => showSection('products-section'));
  document.getElementById('check-status-btn').addEventListener('click', () => {
    document.getElementById('status-result').classList.add('hidden');
    document.getElementById('status-form').reset();
    showSection('status-section');
  });
});
