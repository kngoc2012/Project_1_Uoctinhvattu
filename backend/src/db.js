import { DatabaseSync } from 'node:sqlite';
import { existsSync, readFileSync } from 'node:fs';
import { DUONG_DAN_MAC_DINH } from '../db/init-db.mjs';

const SCHEMA = new URL('../db/schema.sql', import.meta.url);

// Bổ sung bảng, cột mới cho CSDL đang dùng mà không mất dữ liệu; đã có thì bỏ qua nên chạy lại bao nhiêu lần cũng được
const COT_BO_SUNG = [
  ['nguoi_dung', 'phien_ban_token', 'INTEGER NOT NULL DEFAULT 0'],
  ['nguoi_dung', 'phai_doi_mat_khau', 'INTEGER NOT NULL DEFAULT 0'],
];

export function nangCapCsdl(db) {
  db.exec(readFileSync(SCHEMA, 'utf8')); // toàn CREATE ... IF NOT EXISTS: chỉ tạo bảng còn thiếu
  for (const [bang, cot, kieu] of COT_BO_SUNG) {
    const daCo = db.prepare(`PRAGMA table_info(${bang})`).all().some((c) => c.name === cot);
    if (!daCo) db.exec(`ALTER TABLE ${bang} ADD COLUMN ${cot} ${kieu}`);
  }
}

export function moCsdl(dbPath = process.env.DB_PATH ?? DUONG_DAN_MAC_DINH) {
  if (!existsSync(dbPath)) {
    throw new Error(`Chưa có CSDL tại ${dbPath}. Chạy "npm run db:reset" trước.`);
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA foreign_keys = ON');
  nangCapCsdl(db);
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
