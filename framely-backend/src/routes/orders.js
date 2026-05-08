const express = require('express');
const db = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { sendOrderConfirmation } = require('../utils/email');

const router = express.Router();

// ─── POST /api/orders ─────────────────────────────
// Create a new order (requires login)
router.post('/', authenticate, async (req, res) => {
  const {
    items,             // [{ item_type, artwork_id, frame_id, size_id, image_url, quantity }]
    payment_method,
    delivery_name,
    delivery_phone,
    delivery_city,
    delivery_district,
    delivery_address,
    notes,
  } = req.body;

  if (!items || items.length === 0)
    return res.status(400).json({ error: 'Order must have at least one item' });

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    // ── Calculate total ──────────────────────────
    let total = 0;
    for (const item of items) {
      const [artRow, frameRow, sizeRow] = await Promise.all([
        item.artwork_id ? client.query('SELECT base_price FROM artworks WHERE id=$1', [item.artwork_id]) : { rows: [{ base_price: 0 }] },
        item.frame_id   ? client.query('SELECT extra_price FROM frames  WHERE id=$1', [item.frame_id])   : { rows: [{ extra_price: 0 }] },
        item.size_id    ? client.query('SELECT price       FROM sizes   WHERE id=$1', [item.size_id])    : { rows: [{ price: 0 }] },
      ]);
      const printing = item.item_type === 'custom' ? 150 : 0;
      const unitPrice =
        (artRow.rows[0]?.base_price   || 0) +
        (frameRow.rows[0]?.extra_price || 0) +
        (sizeRow.rows[0]?.price        || 0) +
        printing;
      item._unitPrice = unitPrice;
      total += unitPrice * (item.quantity || 1);
    }

    // ── Insert order ─────────────────────────────
    const orderResult = await client.query(`
      INSERT INTO orders
        (user_id, total_amount, payment_method, delivery_name, delivery_phone,
         delivery_city, delivery_district, delivery_address, notes)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)
      RETURNING *
    `, [
      req.user.id, total, payment_method,
      delivery_name, delivery_phone,
      delivery_city, delivery_district, delivery_address,
      notes || null,
    ]);
    const order = orderResult.rows[0];

    // ── Insert order items ────────────────────────
    for (const item of items) {
      await client.query(`
        INSERT INTO order_items
          (order_id, item_type, artwork_id, frame_id, size_id, image_url, quantity, unit_price)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8)
      `, [
        order.id, item.item_type,
        item.artwork_id || null,
        item.frame_id   || null,
        item.size_id    || null,
        item.image_url  || null,
        item.quantity   || 1,
        item._unitPrice,
      ]);
    }

    await client.query('COMMIT');

    // ── Send confirmation email (non-blocking) ────
    const userResult = await db.query('SELECT email, name FROM users WHERE id=$1', [req.user.id]);
    sendOrderConfirmation(userResult.rows[0], order).catch(console.error);

    res.status(201).json({ order, message: 'Order placed successfully!' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ─── GET /api/orders ──────────────────────────────
// Get all orders for the logged-in user
router.get('/', authenticate, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT o.*,
        json_agg(json_build_object(
          'id', oi.id, 'item_type', oi.item_type,
          'quantity', oi.quantity, 'unit_price', oi.unit_price,
          'artwork_name', a.name, 'frame_name', f.name, 'size_label', s.label
        )) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN artworks a ON a.id = oi.artwork_id
      LEFT JOIN frames   f ON f.id = oi.frame_id
      LEFT JOIN sizes    s ON s.id = oi.size_id
      WHERE o.user_id = $1
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `, [req.user.id]);

    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/orders/:id ──────────────────────────
router.get('/:id', authenticate, async (req, res) => {
  try {
    const result = await db.query(`
      SELECT o.*,
        json_agg(json_build_object(
          'id', oi.id, 'item_type', oi.item_type, 'image_url', oi.image_url,
          'quantity', oi.quantity, 'unit_price', oi.unit_price,
          'artwork_name', a.name, 'frame_name', f.name, 'size_label', s.label
        )) AS items
      FROM orders o
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN artworks a ON a.id = oi.artwork_id
      LEFT JOIN frames   f ON f.id = oi.frame_id
      LEFT JOIN sizes    s ON s.id = oi.size_id
      WHERE o.id=$1 AND o.user_id=$2
      GROUP BY o.id
    `, [req.params.id, req.user.id]);

    if (!result.rows[0]) return res.status(404).json({ error: 'Order not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
