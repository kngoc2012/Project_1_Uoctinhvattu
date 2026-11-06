const COT_SUA_DUOC = ['ten', 'chu_nha', 'dia_chi', 'dien_tich_san', 'so_tang', 'loai_mong', 'loai_mai', 'co_tang_ham'];

export const congTrinhRepo = (db) => ({
  COT_SUA_DUOC,

  danhSach(nguoiDungId, trangThai) {
    const sql = `SELECT * FROM cong_trinh WHERE nguoi_dung_id = ? ${trangThai ? 'AND trang_thai = ?' : ''}
                 ORDER BY cap_nhat_luc DESC, id DESC`;
    const thamSo = trangThai ? [nguoiDungId, trangThai] : [nguoiDungId];
    return db.prepare(sql).all(...thamSo);
  },

  layTheoId: (id, nguoiDungId) =>
    db.prepare('SELECT * FROM cong_trinh WHERE id = ? AND nguoi_dung_id = ?').get(id, nguoiDungId),

  them(nguoiDungId, d) {
    const r = db.prepare(
      `INSERT INTO cong_trinh (nguoi_dung_id, ten, chu_nha, dia_chi, dien_tich_san, so_tang, loai_mong, loai_mai, co_tang_ham)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    ).run(nguoiDungId, d.ten, d.chu_nha ?? null, d.dia_chi ?? null, d.dien_tich_san ?? null, d.so_tang ?? null,
      d.loai_mong ?? null, d.loai_mai ?? null, d.co_tang_ham ? 1 : 0);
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
      `INSERT INTO cong_trinh (nguoi_dung_id, ten, chu_nha, dia_chi, dien_tich_san, so_tang, loai_mong, loai_mai, co_tang_ham)
       SELECT nguoi_dung_id, ten || ' (bản sao)', chu_nha, dia_chi, dien_tich_san, so_tang, loai_mong, loai_mai, co_tang_ham
       FROM cong_trinh WHERE id = ?`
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
