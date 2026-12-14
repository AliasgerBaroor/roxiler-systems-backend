import { Router } from 'express';
import db from '../db';
import { auth, allow } from '../middleware/auth';
import { checkName, checkEmail, checkAddress } from '../validators';

const router = Router();

const sortColumns: Record<string, string> = {
  name: 's.name',
  email: 's.email',
  address: 's.address',
  rating: 'rating',
};

router.use(auth);

router.get('/', async (req, res) => {
  const { name = '', email = '', address = '', sortBy, order } = req.query as Record<string, string>;
  const column = sortColumns[sortBy] || sortColumns.name;
  const direction = order === 'desc' ? 'DESC' : 'ASC';

  const { rows } = await db.query(
    `SELECT s.id, s.name, s.email, s.address,
            ROUND(AVG(r.rating), 1)::float AS rating,
            MAX(CASE WHEN r.user_id = $1 THEN r.rating END) AS my_rating
     FROM stores s
     LEFT JOIN ratings r ON r.store_id = s.id
     WHERE s.name ILIKE $2 AND s.email ILIKE $3 AND s.address ILIKE $4
     GROUP BY s.id
     ORDER BY ${column} ${direction} NULLS LAST`,
    [req.user.id, `%${name}%`, `%${email}%`, `%${address}%`]
  );

  res.json(rows);
});

router.post('/', allow('admin'), async (req, res) => {
  const { name, email, address, ownerId } = req.body;

  if (!checkName(name)) {

    res.status(400).json({ message: 'Name must be between 20 and 60 characters' })

    return;

  }
  if (!checkEmail(email)) {
    res.status(400).json({ message: 'Enter a valid email' })
    return;
  }
  if (!checkAddress(address)) {
    res.status(400).json({ message: 'Address is required and can be at most 400 characters' })
    return;
  }

  if (ownerId) {
    const owner = await db.query("SELECT id FROM users WHERE id = $1 AND role = 'owner'", [ownerId]);
    if (!owner.rows.length) {
      res.status(400).json({ message: 'Selected owner does not exist' })
      return;
    }
  }

  const existing = await db.query('SELECT id FROM stores WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) {
    res.status(409).json({ message: 'A store with this email already exists' })
    return;
  }

  const { rows } = await db.query(
    `INSERT INTO stores (name, email, address, owner_id)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, address, owner_id`,
    [name, email.toLowerCase(), address, ownerId || null]
  );

  res.status(201).json(rows[0]);
});

export default router;
