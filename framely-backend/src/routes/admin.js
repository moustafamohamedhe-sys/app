const express = require('express');
const db = require('../config/db');
const { authenticate, adminOnly } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, adminOnly); // All admin routes require admin role

// ─── GET /api/admin/orders ────────────────────────
// All orders with full details
router.get('/orders', async (req, res) => {
  const { status, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = `
      SELECT o.*, u.name as customer_name, u.email as customer_email,
        COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN users u ON u.id = o.user_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
    `;
    const params = [];

    if (status) {
      params.push(status);
      query += ` WHERE o.status=$${params.length}`;
    }

    query += ` GROUP BY o.id, u.name, u.email ORDER BY o.created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PUT /api/admin/orders/:id/status ────────────
// Update order status: pending → confirmed → crafting → shipped → delivered
router.put('/orders/:id/status', async (req, res) => {
  const validStatuses = ['pending', 'confirmed', 'crafting', 'shipped', 'delivered', 'cancelled'];
  const { status } = req.body;

  if (!validStatuses.includes(status))
    return res.status(400).json({ error: `Status must be one of: ${validStatuses.join(', ')}` });

  try {
    const result = await db.query(
      'UPDATE orders SET status=$1, updated_at=NOW() WHERE id=$2 RETURNING *',
      [status, req.params.id]
    );
    if (!result.rows[0]) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/admin/stats ─────────────────────────
// Dashboard numbers
router.get('/stats', async (req, res) => {
  try {
    const [orders, revenue, customers, pending] = await Promise.all([
      db.query('SELECT COUNT(*) FROM orders'),
      db.query("SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status != 'cancelled'"),
      db.query('SELECT COUNT(*) FROM users WHERE role=\'customer\''),
      db.query("SELECT COUNT(*) FROM orders WHERE status='pending'"),
    ]);

    res.json({
      total_orders:    parseInt(orders.rows[0].count),
      total_revenue:   parseInt(revenue.rows[0].total),
      total_customers: parseInt(customers.rows[0].count),
      pending_orders:  parseInt(pending.rows[0].count),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /api/admin/artworks ─────────────────────
router.post('/artworks', async (req, res) => {
  const { name, description, category, base_price, image_url, badge } = req.body;
  try {
    const result = await db.query(
      'INSERT INTO artworks (name, description, category, base_price, image_url, badge) VALUES ($1,$2,$3,$4,$5,$6) RETURNING *',
      [name, description, category, base_price, image_url, badge || null]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── PUT /api/admin/artworks/:id ──────────────────
router.put('/artworks/:id', async (req, res) => {
  const { name, description, category, base_price, image_url, badge, in_stock } = req.body;
  try {
    const result = await db.query(
      'UPDATE artworks SET name=$1, description=$2, category=$3, base_price=$4, image_url=$5, badge=$6, in_stock=$7 WHERE id=$8 RETURNING *',
      [name, description, category, base_price, image_url, badge, in_stock, req.params.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
