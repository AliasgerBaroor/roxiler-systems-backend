import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import db from '../db';
import { auth } from '../middleware/auth';
import { jwtSecret } from '../config';
import { Role } from '../types';
import { validateUser, checkPassword } from '../validators';

const router = Router();

function makeToken(user: { id: number; role: Role }) {
  return jwt.sign({ id: user.id, role: user.role }, jwtSecret, { expiresIn: '1d' });
}

router.post('/signup', async (req, res) => {
  const errors = validateUser(req.body);
  if (errors.length) {
    res.status(400).json({ message: errors[0], errors })
    return;
  }

  const { name, email, address, password } = req.body;
  const existing = await db.query('SELECT id FROM users WHERE email = $1', [email.toLowerCase()]);
  if (existing.rows.length) {
    res.status(409).json({ message: 'Email is already registered' })
    return;
  }

  const hash = await bcrypt.hash(password, 10);
  const { rows } = await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'user')
     RETURNING id, name, email, role`,
    [name, email.toLowerCase(), hash, address]
  );

  res.status(201).json({ token: makeToken(rows[0]), user: rows[0] });
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    res.status(400).json({ message: 'Email and password are required' })
    return;
  }

  const { rows } = await db.query('SELECT * FROM users WHERE email = $1', [email.toLowerCase()]);
  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    res.status(401).json({ message: 'Invalid email or password' });
    return;
  }

  res.json({
    token: makeToken(user),
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  });
});

router.patch('/password', auth, async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!checkPassword(newPassword)) {
    res.status(400).json({
      message: 'Password must be 8-16 characters with one uppercase letter and one special character',
    });
    return;
  }

  const { rows } = await db.query('SELECT password_hash FROM users WHERE id = $1', [req.user.id]);
  if (!rows[0] || !(await bcrypt.compare(currentPassword || '', rows[0].password_hash))) {
    res.status(400).json({ message: 'Current password is incorrect' });
    return;
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await db.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, req.user.id]);
  res.json({ message: 'Password updated' });
});

export default router;
