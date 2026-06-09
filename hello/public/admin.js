let token = '';
let allOrders = [];
let allProducts = [];

async function api(path, options = {}) {
  const headers = { ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  const res = await fetch(path, { ...options, headers });
  if (res.status === 401) { logout(); return null; }
  return res.json();
}

function login(e) {
  e.preventDefault();
  token = document.getElementById('admin-password').value;
  loadOrders();
}

function logout() {
  token = '';
  document.getElementById('login-section').classList.remove('hidden');
  document.getElementById('admin-section').classList.add('hidden');
}

async function loadOrders(filter = 'all') {
  if (!token) return;
  const data = await api('/api/admin/orders');
  if (!data) return;

  document.getElementById('login-section').classList.add('hidden');
  document.getElementById('admin-section').classList.remove('hidden');

  allOrders = data;
  renderOrders(filter);

  const res = await fetch('/api/products');
  allProducts = await res.json();
  renderProducts();
}

function renderOrders(filter) {
  const container = document.getElementById('orders-list');
  const filtered = filter === 'all' ? allOrders : allOrders.filter(o => o.status === filter);

  if (filtered.length === 0) {
    container.innerHTML = '<p style="color:#666;">No orders found.</p>';
    return;
  }

  container.innerHTML = filtered.map(o => `
    <div class="admin-order">
      <div class="info">
        <strong>${o.product_name}</strong> — $${o.price.toFixed(2)}
        <div class="meta">
          ${o.order_id} &middot; ${o.customer_name} &middot; ${o.minecraft_username}
          &middot; ${o.created_at}
          ${o.note ? `&middot; Note: ${o.note}` : ''}
        </div>
      </div>
      <div class="actions">
        <span class="status-badge status-${o.status}">${o.status}</span>
        ${o.status === 'pending' ? `<button class="btn btn-success" onclick="updateStatus('${o.order_id}','paid')">Paid</button>` : ''}
        ${o.status === 'paid' ? `<button class="btn btn-primary" onclick="updateStatus('${o.order_id}','delivered')">Delivered</button>` : ''}
        ${o.status !== 'cancelled' && o.status !== 'delivered' ? `<button class="btn btn-danger" onclick="updateStatus('${o.order_id}','cancelled')">Cancel</button>` : ''}
      </div>
    </div>
  `).join('');
}

async function updateStatus(orderId, status) {
  await api(`/api/admin/orders/${orderId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  loadOrders(document.querySelector('.filter-btn.active')?.dataset?.filter || 'all');
}

function renderProducts() {
  const container = document.getElementById('products-list');
  container.innerHTML = allProducts.map(p => `
    <div class="admin-product">
      <div>
        <strong>${p.name}</strong> &middot; $${p.price.toFixed(2)}
        <span style="color:#666;font-size:0.85rem;margin-left:8px;">${p.category}</span>
      </div>
      <button class="btn btn-danger" onclick="deleteProduct(${p.id})" style="padding:4px 10px;font-size:0.8rem;">Delete</button>
    </div>
  `).join('');
}

async function deleteProduct(id) {
  if (!confirm('Delete this product?')) return;
  await api(`/api/admin/products/${id}`, { method: 'DELETE' });
  const res = await fetch('/api/products');
  allProducts = await res.json();
  renderProducts();
}

async function addProduct(e) {
  e.preventDefault();
  const data = {
    name: document.getElementById('product-name').value,
    description: document.getElementById('product-desc').value,
    price: parseFloat(document.getElementById('product-price').value),
    category: document.getElementById('product-category').value || 'General',
  };
  await api('/api/admin/products', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  });
  document.getElementById('product-form').classList.add('hidden');
  document.getElementById('product-form').reset();
  document.getElementById('add-product-btn').classList.remove('hidden');
  const res = await fetch('/api/products');
  allProducts = await res.json();
  renderProducts();
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('login-form').addEventListener('submit', login);

  document.getElementById('add-product-btn').addEventListener('click', () => {
    document.getElementById('product-form').classList.remove('hidden');
    document.getElementById('add-product-btn').classList.add('hidden');
  });

  document.getElementById('cancel-product-btn').addEventListener('click', () => {
    document.getElementById('product-form').classList.add('hidden');
    document.getElementById('product-form').reset();
    document.getElementById('add-product-btn').classList.remove('hidden');
  });

  document.getElementById('product-form').addEventListener('submit', addProduct);

  document.querySelectorAll('.order-filters').forEach(group => {
    group.addEventListener('click', e => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;
      group.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      renderOrders(btn.dataset.filter);
    });
  });

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
  });
});
