import { randomBytes } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getDb } from '../src/db.mjs';
import { hashPassword, validEmail } from '../src/auth.mjs';

const [emailArg, outputArg, operation] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
if (!validEmail(email) || !outputArg || (operation && operation !== '--rotate')) {
  console.error('Dùng: npm run admin:setup -- <email> <file-mat-khau> [--rotate]');
  process.exit(1);
}

const db = getDb();
const output = resolve(outputArg);
const password = randomBytes(24).toString('base64url');
let fileCreated = false;
db.exec('BEGIN IMMEDIATE');
try {
  const user = db.prepare('SELECT id, role FROM users WHERE email = ? COLLATE NOCASE').get(email);
  if (user && (user.role !== 'admin' || operation !== '--rotate')) {
    throw new Error('Email đã được sử dụng. Chỉ --rotate mới được đổi mật khẩu của quản trị viên có sẵn.');
  }
  writeFileSync(output, `Email: ${email}\nMật khẩu: ${password}\n`, { flag: 'wx', mode: 0o600 });
  fileCreated = true;
  const passwordHash = hashPassword(password);
  if (user) {
    db.prepare("UPDATE users SET password_hash = ?, status = 'active' WHERE id = ?").run(passwordHash, user.id);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(user.id);
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(user.id);
  } else {
    db.prepare("INSERT INTO users (full_name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?)")
      .run('Quản trị viên', email, passwordHash, new Date().toISOString());
  }
  db.exec('COMMIT');
} catch (error) {
  db.exec('ROLLBACK');
  if (fileCreated) rmSync(output);
  throw error;
}
console.log('Thông tin đăng nhập đã được lưu vào file bạn chọn.');
