import { Router } from 'express';
import bcrypt from 'bcryptjs';
import db from '../db';
import { auth, allow } from '../middleware/auth';
import { validateUser } from '../validators';
import { Role } from '../types';

const router = Router();

const sortColumns = ['name', 'email', 'address', 'role'];
const roles: Role[] = ['admin', 'user', 'owner'];

router.use(auth, allow('admin'));

router.get('/', async (req, res) => {
  const { name = '', email = '', address = '', role = '', sortBy, order } = req.query as Record<string, string>;
  const column = sortColumns.includes(sortBy) ? sortBy : 'name';
  const direction = order === 'desc' ? 'DESC' : 'ASC';

  const params = [`%${name}%`, `%${email}%`, `%${address}%`];
  let sql = `SELECT id, name, email, address, role FROM users
             WHERE name ILIKE $1 AND email ILIKE $2 AND address ILIKE $3`;
  if (role) {
    params.push(role);
    sql += ' AND role = $4';
  }
  sql += ` ORDER BY ${column} ${direction}`;

  const { rows } = await db.query(sql, params);
  res.json(rows);
});

router.get('/:id', async (req, res) => {
  const { rows } = await db.query(
    'SELECT id, name, email, address, role FROM users WHERE id = $1',
    [req.params.id]
  );
  const user = rows[0];
  if (!user) {
    res.status(404).json({ message: 'User not found' })
    return;
  }

  if (user.role === 'owner') {
    const result = await db.query(
      `SELECT ROUND(AVG(r.rating), 1)::float AS rating
       FROM ratings r JOIN stores s ON s.id = r.store_id
       WHERE s.owner_id = $1`,
      [user.id]
    );
    user.rating = result.rows[0].rating;
  }

  res.json(user);
});

router.post('/', async (req, res) => {
  const errors = validateUser(req.body);
  if (errors.length) {
    res.status(400).json({ message: errors[0], errors })
    return;
  }

  const { name, email, address, password, role } = req.body;
  if (!roles.includes(role)) {
    res.status(400).json({ message: 'Invalid role' })
    return;
  }

  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) {
    res.status(409).json({ message: 'Email is already registered' })
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, name, email, address, role`,
    [name, email.toLowerCase(), hash, address, role]
  );

  res.status(201).json(rows[0]);
});

export default router;
