import { Router } from 'express';
import db from '../db';
import { auth, allow } from '../middleware/auth';

const router = Router();

router.post('/', auth, allow('user'), async (req, res) => {
  const { storeId, rating } = req.body;

  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    res.status(400).json({ message: 'Rating must be a whole number from 1 to 5' });
    return;
  }

  const store = await db.query('SELECT id FROM stores WHERE id = $1', [storeId]);
  if (!store.rows.length) {
    res.status(404).json({ message: 'Store not found' })
    return;
  }

  await db.query(
    `INSERT INTO ratings (user_id, store_id, rating)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, store_id)
     DO UPDATE SET rating = EXCLUDED.rating, updated_at = NOW()`,
    [req.user.id, storeId, rating]
  );

  res.json({ message: 'Rating saved' });
});

export default router;
