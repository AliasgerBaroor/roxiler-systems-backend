import { Router } from 'express';
import db from '../db';
import { auth, allow } from '../middleware/auth';

const router = Router();

router.get('/admin', auth, allow('admin'), async (req, res) => {
  const { rows } = await db.query(
    `SELECT (SELECT COUNT(*) FROM users)::int   AS users,
            (SELECT COUNT(*) FROM stores)::int  AS stores,
            (SELECT COUNT(*) FROM ratings)::int AS ratings`
  );
  res.json(rows[0]);
});

router.get('/owner', auth, allow('owner'), async (req, res) => {
  const stores = await db.query(
    `SELECT s.id, s.name, s.address,
            ROUND(AVG(r.rating), 1)::float AS average_rating,
            COUNT(r.id)::int AS total_ratings
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.owner_id = $1
     GROUP BY s.id
     ORDER BY s.name`,
    [req.user.id]
  );

  const raters = await db.query(
    `SELECT u.id, u.name, u.email, r.rating, r.updated_at, s.name AS store_name
     FROM ratings r
     JOIN users u ON u.id = r.user_id
     JOIN stores s ON s.id = r.store_id
     WHERE s.owner_id = $1
     ORDER BY r.updated_at DESC`,
    [req.user.id]
  );

  res.json({ stores: stores.rows, raters: raters.rows });
});

export default router;
