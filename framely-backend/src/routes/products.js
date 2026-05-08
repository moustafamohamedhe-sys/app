const express = require('express');
const db = require('../config/db');
const router = express.Router();

// ─── GET /api/products/artworks ───────────────────
// ?category=abstract&page=1&limit=12
router.get('/artworks', async (req, res) => {
  const { category, page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  try {
    let query = 'SELECT * FROM artworks WHERE in_stock=true';
    const params = [];

    if (category && category !== 'all') {
      params.push(category);
      query += ` AND category=$${params.length}`;
    }

    query += ` ORDER BY created_at DESC LIMIT $${params.length + 1} OFFSET $${params.length + 2}`;
    params.push(limit, offset);

    const result = await db.query(query, params);
    const countResult = await db.query(
      'SELECT COUNT(*) FROM artworks WHERE in_stock=true' + (category && category !== 'all' ? ' AND category=$1' : ''),
      category && category !== 'all' ? [category] : []
    );

    res.json({
      artworks: result.rows,
      total: parseInt(countResult.rows[0].count),
      page: parseInt(page),
      pages: Math.ceil(countResult.rows[0].count / limit),
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/products/artworks/:id ───────────────
router.get('/artworks/:id', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM artworks WHERE id=$1', [req.params.id]);
    if (!result.rows[0]) return res.status(404).json({ error: 'Artwork not found' });
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/products/frames ─────────────────────
router.get('/frames', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM frames WHERE in_stock=true ORDER BY extra_price ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ─── GET /api/products/sizes ──────────────────────
router.get('/sizes', async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM sizes ORDER BY sort_order ASC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
