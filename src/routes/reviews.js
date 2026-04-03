const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const { run, get, all } = require('../db');

const router = express.Router();

const handleValidation = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) return res.status(400).json({ success: false, errors: errors.array() });
  next();
};

const reviewValidators = [
  body('product_id').isInt({ min: 1 }).withMessage('product_id must be a positive integer'),
  body('user_id').isInt({ min: 1 }).withMessage('user_id must be a positive integer'),
  body('username').trim().notEmpty().withMessage('username is required').isLength({ max: 255 }),
  body('rating').isInt({ min: 1, max: 5 }).withMessage('rating must be between 1 and 5'),
  body('review_text').optional({ nullable: true }).isLength({ max: 1000 }),
  body('status').optional().isIn(['Visible', 'Hidden', 'Reported']),
];

// GET /api/reviews
router.get('/', [
  query('product_id').optional().isInt({ min: 1 }),
  query('status').optional().isIn(['Visible', 'Hidden', 'Reported']),
], handleValidation, async (req, res) => {
  try {
    let sql = 'SELECT * FROM product_review';
    const params = [];
    const conditions = [];
    if (req.query.product_id) { conditions.push('product_id = ?'); params.push(Number(req.query.product_id)); }
    if (req.query.status)     { conditions.push('status = ?');     params.push(req.query.status); }
    if (conditions.length) sql += ' WHERE ' + conditions.join(' AND ');
    sql += ' ORDER BY created_at DESC';
    const reviews = await all(sql, params);
    res.json({ success: true, data: reviews });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reviews/products
router.get('/products', async (req, res) => {
  try {
    const rows = await all(`
      SELECT product_id,
             COUNT(*) as total_reviews,
             ROUND(AVG(CAST(rating AS FLOAT)), 2) as average_rating
      FROM product_review GROUP BY product_id ORDER BY product_id
    `);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// GET /api/reviews/:id
router.get('/:id', [param('id').isInt({ min: 1 })], handleValidation, async (req, res) => {
  try {
    const review = await get('SELECT * FROM product_review WHERE review_id = ?', [Number(req.params.id)]);
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });
    res.json({ success: true, data: review });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// POST /api/reviews
router.post('/', reviewValidators, handleValidation, async (req, res) => {
  try {
    const { product_id, user_id, username, rating, review_text, status } = req.body;
    const result = await run(
      `INSERT INTO product_review (product_id, user_id, username, rating, review_text, status) VALUES (?, ?, ?, ?, ?, ?)`,
      [product_id, user_id, username, rating, review_text || null, status || 'Visible']
    );
    const created = await get('SELECT * FROM product_review WHERE review_id = ?', [result.lastID]);
    res.status(201).json({ success: true, data: created, message: 'Review created successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PUT /api/reviews/:id
router.put('/:id', [param('id').isInt({ min: 1 }), ...reviewValidators], handleValidation, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM product_review WHERE review_id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Review not found' });
    const { product_id, user_id, username, rating, review_text, status } = req.body;
    await run(
      `UPDATE product_review SET product_id=?, user_id=?, username=?, rating=?, review_text=?, status=? WHERE review_id=?`,
      [product_id, user_id, username, rating, review_text || null, status || existing.status, id]
    );
    const updated = await get('SELECT * FROM product_review WHERE review_id = ?', [id]);
    res.json({ success: true, data: updated, message: 'Review updated successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// PATCH /api/reviews/:id/status
router.patch('/:id/status', [
  param('id').isInt({ min: 1 }),
  body('status').isIn(['Visible', 'Hidden', 'Reported']),
], handleValidation, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM product_review WHERE review_id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Review not found' });
    await run('UPDATE product_review SET status=? WHERE review_id=?', [req.body.status, id]);
    const updated = await get('SELECT * FROM product_review WHERE review_id = ?', [id]);
    res.json({ success: true, data: updated, message: 'Status updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

// DELETE /api/reviews/:id
router.delete('/:id', [param('id').isInt({ min: 1 })], handleValidation, async (req, res) => {
  try {
    const id = Number(req.params.id);
    const existing = await get('SELECT * FROM product_review WHERE review_id = ?', [id]);
    if (!existing) return res.status(404).json({ success: false, message: 'Review not found' });
    await run('DELETE FROM product_review WHERE review_id = ?', [id]);
    res.json({ success: true, message: 'Review deleted successfully' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
});

module.exports = router;
