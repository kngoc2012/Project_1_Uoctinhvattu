// Tạo lại CSDL SQLite từ schema.sql và nạp dữ liệu nền từ thư mục seed/ (file CSV, mở được bằng Excel).
// Chạy: npm run db:reset (trong thư mục backend). CẢNH BÁO: xóa toàn bộ dữ liệu cũ.
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const dir = dirname(fileURLToPath(import.meta.url));
export const DUONG_DAN_MAC_DINH = join(dir, 'app.db');

// CSV đơn giản: phân tách bằng dấu phẩy, giá trị không chứa dấu phẩy; ô trống -> null
function readCsv(name) {
  const text = readFileSync(join(dir, 'seed', name), 'utf8').replace(/^﻿/, '');
  const [header, ...lines] = text.split(/\r?\n/).filter((l) => l.trim() !== '');
  const cols = header.split(',');
  return lines.map((line) => {
    const cells = line.split(',');
    return Object.fromEntries(cols.map((c, i) => [c, cells[i]?.trim() || null]));
  });
}

export function taoCsdl(dbPath = DUONG_DAN_MAC_DINH) {
  rmSync(dbPath, { force: true });
  const db = new DatabaseSync(dbPath);
  db.exec(readFileSync(join(dir, 'schema.sql'), 'utf8'));

  // 34 tỉnh, thành; mỗi tỉnh có sẵn khu vực "Toàn tỉnh", rồi đến các khu vực con theo công bố giá
  const insertTinh = db.prepare('INSERT INTO tinh_thanh (ma, ten, loai, sap_nhap_tu) VALUES (?, ?, ?, ?)');
  const insertKhuVuc = db.prepare('INSERT INTO khu_vuc (tinh_ma, ten, goi_y, mo_ta, thu_tu) VALUES (?, ?, ?, ?, ?)');
  for (const r of readCsv('tinh-thanh.csv')) {
    insertTinh.run(r.ma, r.ten, r.loai, r.sap_nhap_tu);
    insertKhuVuc.run(r.ma, 'Toàn tỉnh', null, 'Áp dụng khi Sở Xây dựng không chia khu vực', 0);
  }
  for (const r of readCsv('khu-vuc.csv')) {
    insertKhuVuc.run(r.tinh, r.ten, r.goi_y, r.mo_ta, Number(r.thu_tu));
  }
  const timKhuVuc = db.prepare('SELECT id FROM khu_vuc WHERE tinh_ma = ? AND ten = ?');
  const idKhuVuc = (tinh, ten) => {
    const kv = timKhuVuc.get(tinh, ten);
    if (!kv) throw new Error(`Không tìm thấy khu vực "${ten}" của ${tinh}`);
    return kv.id;
  };

  const insertVatTu = db.prepare(
    `INSERT INTO vat_tu (ma, ten, don_vi, quy_cach, don_vi_mua, he_so_mua, ty_le_hao_hut, nguon_hao_hut)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of readCsv('vat-tu.csv')) {
    insertVatTu.run(r.ma, r.ten, r.don_vi, r.quy_cach, r.don_vi_mua, Number(r.he_so_mua), Number(r.ty_le_hao_hut), r.nguon_hao_hut);
  }

  const insertCongTac = db.prepare('INSERT INTO cong_tac (ma, ten, don_vi, nhom, nguon) VALUES (?, ?, ?, ?, ?)');
  for (const r of readCsv('cong-tac.csv')) {
    insertCongTac.run(r.ma, r.ten, r.don_vi, r.nhom, r.nguon);
  }

  const idVatTu = Object.fromEntries(db.prepare('SELECT ma, id FROM vat_tu').all().map((r) => [r.ma, r.id]));
  const idCongTac = Object.fromEntries(db.prepare('SELECT ma, id FROM cong_tac').all().map((r) => [r.ma, r.id]));
  const idOf = (map, ma, bang) => {
    if (!(ma in map)) throw new Error(`Không tìm thấy mã "${ma}" trong bảng ${bang}`);
    return map[ma];
  };

  const insertDinhMuc = db.prepare(
    `INSERT INTO dinh_muc (cong_tac_id, vat_tu_id, so_luong, da_gom_hao_hut, nguon, ghi_chu)
     VALUES (?, ?, ?, ?, ?, ?)`
  );
  for (const r of readCsv('dinh-muc.csv')) {
    insertDinhMuc.run(
      idOf(idCongTac, r.cong_tac, 'cong_tac'),
      idOf(idVatTu, r.vat_tu, 'vat_tu'),
      Number(r.so_luong),
      Number(r.da_gom_hao_hut ?? 0),
      r.nguon,
      r.ghi_chu
    );
  }

  const insertDonGia = db.prepare(
    `INSERT INTO don_gia (vat_tu_id, khu_vuc_id, loai_gia, gia, ngay_ap_dung, so_van_ban, nha_cung_cap, nguon)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  );
  for (const r of readCsv('don-gia.csv')) {
    insertDonGia.run(
      idOf(idVatTu, r.vat_tu, 'vat_tu'), idKhuVuc(r.tinh, r.khu_vuc), r.loai_gia, Number(r.gia),
      r.ngay_ap_dung, r.so_van_ban, r.nha_cung_cap, r.nguon
    );
  }

  const insertHeSo = db.prepare('INSERT INTO he_so_quy_doi (nhom, loai, he_so, ghi_chu) VALUES (?, ?, ?, ?)');
  for (const r of readCsv('he-so-quy-doi.csv')) {
    insertHeSo.run(r.nhom, r.loai, Number(r.he_so), r.ghi_chu);
  }

  const insertDonGiaM2 = db.prepare('INSERT INTO don_gia_m2 (goi, muc, don_gia, nguon) VALUES (?, ?, ?, ?)');
  for (const r of readCsv('don-gia-m2.csv')) {
    insertDonGiaM2.run(r.goi, r.muc, Number(r.don_gia), r.nguon);
  }

  const insertThamSo = db.prepare('INSERT INTO tham_so (ma, gia_tri, don_vi, mo_ta, nguon) VALUES (?, ?, ?, ?, ?)');
  for (const r of readCsv('tham-so.csv')) {
    insertThamSo.run(r.ma, Number(r.gia_tri), r.don_vi, r.mo_ta, r.nguon);
  }

  const bangs = ['tinh_thanh', 'khu_vuc', 'vat_tu', 'cong_tac', 'dinh_muc', 'don_gia', 'he_so_quy_doi', 'don_gia_m2', 'tham_so'];
  const thongKe = Object.fromEntries(bangs.map((b) => [b, db.prepare(`SELECT COUNT(*) AS n FROM ${b}`).get().n]));
  db.close();
  return thongKe;
}

// Chạy trực tiếp bằng `node db/init-db.mjs`
if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const dbPath = process.env.DB_PATH ?? DUONG_DAN_MAC_DINH;
  const thongKe = taoCsdl(dbPath);
  for (const [bang, n] of Object.entries(thongKe)) console.log(`${bang.padEnd(14)} ${n} dòng`);
  console.log(`Đã tạo CSDL: ${dbPath}`);
}
