const db = require('../db');

module.exports = async (req, res, next) => {
  const key = req.headers['idempotency-key'];
  if (!key) return res.status(400).json({ error: 'Idempotency-Key required' });

  const existing = await db.query(
    'SELECT response FROM idempotency_keys WHERE key=$1',
    [key]
  );

  if (existing.rows.length) {
    return res.json(existing.rows[0].response);
  }

  res.locals.idempotencyKey = key;
  next();
};
