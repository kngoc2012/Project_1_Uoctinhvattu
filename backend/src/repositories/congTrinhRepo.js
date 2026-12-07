const COT_SUA_DUOC = [
  'ten', 'chu_nha', 'dia_chi', 'dien_tich_san', 'so_tang', 'loai_mong', 'loai_mai', 'co_tang_ham', 'khu_vuc_id', 'nguon_gia',
];
// Các cột được chép khi nhân bản (trừ tên và trạng thái)
const COT_SAO_CHEP = COT_SUA_DUOC.filter((c) => c !== 'ten');

// Kèm tên khu vực, tỉnh để hiển thị
const CHON_CONG_TRINH = `
  SELECT c.*, k.ten AS ten_khu_vuc, k.goi_y AS goi_y_khu_vuc, t.ten AS ten_tinh
  FROM cong_trinh c LEFT JOIN khu_vuc k ON k.id = c.khu_vuc_id LEFT JOIN tinh_thanh t ON t.ma = k.tinh_ma`;

export const congTrinhRepo = (db) => ({
  COT_SUA_DUOC,

  danhSach(nguoiDungId, trangThai) {
    const sql = `${CHON_CONG_TRINH} WHERE c.nguoi_dung_id = ? ${trangThai ? 'AND c.trang_thai = ?' : ''}
                 ORDER BY c.cap_nhat_luc DESC, c.id DESC`;
    const thamSo = trangThai ? [nguoiDungId, trangThai] : [nguoiDungId];
    return db.prepare(sql).all(...thamSo);
  },

  layTheoId: (id, nguoiDungId) =>
    db.prepare(`${CHON_CONG_TRINH} WHERE c.id = ? AND c.nguoi_dung_id = ?`).get(id, nguoiDungId),

  them(nguoiDungId, d) {
    const r = db.prepare(
      `INSERT INTO cong_trinh (nguoi_dung_id, ${COT_SUA_DUOC.join(', ')}) VALUES (?, ${COT_SUA_DUOC.map(() => '?').join(', ')})`
    ).run(nguoiDungId, ...COT_SUA_DUOC.map((c) => {
      if (c === 'co_tang_ham') return d[c] ? 1 : 0;
      if (c === 'nguon_gia') return d[c] ?? 'cong_bo';
      return d[c] ?? null;
    }));
    return Number(r.lastInsertRowid);
  },

  capNhat(id, d) {
    const cot = COT_SUA_DUOC.filter((c) => c in d);
    if (!cot.length) return;
    const gan = cot.map((c) => `${c} = ?`).join(', ');
    const giaTri = cot.map((c) => (c === 'co_tang_ham' ? (d[c] ? 1 : 0) : d[c]));
    db.prepare(`UPDATE cong_trinh SET ${gan}, cap_nhat_luc = datetime('now') WHERE id = ?`).run(...giaTri, id);
  },

  doiTrangThai: (id, trangThai) =>
    db.prepare("UPDATE cong_trinh SET trang_thai = ?, cap_nhat_luc = datetime('now') WHERE id = ?").run(trangThai, id),

  xoa: (id) => db.prepare('DELETE FROM cong_trinh WHERE id = ?').run(id),

  // Nhân bản công trình kèm hạng mục và cấu kiện; bản sao luôn ở trạng thái nháp
  nhanBan(id) {
    const moiId = Number(db.prepare(
      `INSERT INTO cong_trinh (nguoi_dung_id, ten, ${COT_SAO_CHEP.join(', ')})
       SELECT nguoi_dung_id, ten || ' (bản sao)', ${COT_SAO_CHEP.join(', ')} FROM cong_trinh WHERE id = ?`
    ).run(id).lastInsertRowid);

    const hangMucs = db.prepare('SELECT * FROM hang_muc WHERE cong_trinh_id = ? ORDER BY thu_tu, id').all(id);
    const themHangMuc = db.prepare('INSERT INTO hang_muc (cong_trinh_id, ten, thu_tu) VALUES (?, ?, ?)');
    const saoCauKien = db.prepare(
      `INSERT INTO cau_kien (hang_muc_id, loai, ten, dai, rong, cao, so_luong, cong_tac_id, ham_luong_thep, dien_tich_tru)
       SELECT ?, loai, ten, dai, rong, cao, so_luong, cong_tac_id, ham_luong_thep, dien_tich_tru
       FROM cau_kien WHERE hang_muc_id = ?`
    );
    for (const hm of hangMucs) {
      const hmMoi = Number(themHangMuc.run(moiId, hm.ten, hm.thu_tu).lastInsertRowid);
      saoCauKien.run(hmMoi, hm.id);
    }
    return moiId;
  },
});
