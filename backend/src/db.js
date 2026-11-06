import { DatabaseSync } from 'node:sqlite';
import { existsSync } from 'node:fs';
import { DUONG_DAN_MAC_DINH } from '../db/init-db.mjs';

export function moCsdl(dbPath = process.env.DB_PATH ?? DUONG_DAN_MAC_DINH) {
  if (!existsSync(dbPath)) {
    throw new Error(`Chưa có CSDL tại ${dbPath}. Chạy "npm run db:reset" trước.`);
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  return db;
}

// Chạy fn trong một transaction; lỗi thì rollback
export function giaoDich(db, fn) {
  db.exec('BEGIN');
  try {
    const kq = fn();
    db.exec('COMMIT');
    return kq;
  } catch (e) {
    db.exec('ROLLBACK');
    throw e;
  }
}
