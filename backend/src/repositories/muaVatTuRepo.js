// US15 – Các lần mua vật tư của công trình
export const muaVatTuRepo = (db) => ({
  cuaCongTrinh: (congTrinhId) =>
    db.prepare(
      `SELECT m.*, v.ma, v.ten, v.don_vi_mua
       FROM lan_mua m JOIN vat_tu v ON v.id = m.vat_tu_id
       WHERE m.cong_trinh_id = ? ORDER BY m.ngay_mua DESC, m.id DESC`
    ).all(congTrinhId),

  // Kèm trạng thái công trình; không phải công trình của người dùng này thì không thấy
  lay: (id, nguoiDungId) =>
    db.prepare(
      `SELECT m.*, c.trang_thai FROM lan_mua m JOIN cong_trinh c ON c.id = m.cong_trinh_id
       WHERE m.id = ? AND c.nguoi_dung_id = ?`
    ).get(id, nguoiDungId),

  them: (congTrinhId, d) =>
    Number(db.prepare(
      'INSERT INTO lan_mua (cong_trinh_id, vat_tu_id, so_luong, don_gia, ngay_mua, ghi_chu) VALUES (?, ?, ?, ?, ?, ?)'
    ).run(congTrinhId, d.vat_tu_id, d.so_luong, d.don_gia, d.ngay_mua, d.ghi_chu).lastInsertRowid),

  sua: (id, d) =>
    db.prepare('UPDATE lan_mua SET vat_tu_id = ?, so_luong = ?, don_gia = ?, ngay_mua = ?, ghi_chu = ? WHERE id = ?')
      .run(d.vat_tu_id, d.so_luong, d.don_gia, d.ngay_mua, d.ghi_chu, id),

  xoa: (id) => db.prepare('DELETE FROM lan_mua WHERE id = ?').run(id),
});
