import bcrypt from 'bcryptjs';
import db from '../db';

async function run() {
  const email = 'admin@example.com';
  const hash = await bcrypt.hash('Admin@1234', 10);

  await db.query(
    `INSERT INTO users (name, email, password_hash, address, role)
     VALUES ($1, $2, $3, $4, 'admin')
     ON CONFLICT (email) DO NOTHING`,
    ['System Administrator', email, hash, 'Head Office']
  );

  console.log(`Admin ready: ${email} / Admin@1234`);
  await db.end();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
