// Tra giá theo khu vực (R6): giá có ngày áp dụng gần nhất <= ngày tính, đúng loại giá;
// ưu tiên đúng khu vực, nếu chưa có thì lấy giá "Toàn tỉnh" của cùng tỉnh.
// Giá thực tế chỉ người nhập mới thấy; giá công bố dùng chung.
const SQL_GIA = `
  SELECT g.gia, g.ngay_ap_dung, g.so_van_ban, g.nguon, g.nha_cung_cap, g.khu_vuc_id, k.ten AS ten_khu_vuc
  FROM don_gia g JOIN khu_vuc k ON k.id = g.khu_vuc_id
  WHERE g.vat_tu_id = ? AND g.loai_gia = ? AND g.ngay_ap_dung <= ?
    AND (g.loai_gia = 'cong_bo' OR g.nguoi_dung_id = ?)
    AND (g.khu_vuc_id = ? OR (k.tinh_ma = (SELECT tinh_ma FROM khu_vuc WHERE id = ?) AND k.ten = 'Toàn tỉnh'))
  ORDER BY (g.khu_vuc_id = ?) DESC, g.ngay_ap_dung DESC, g.id DESC
  LIMIT 1`;

export const duLieuNenRepo = (db) => {
  const timGia = db.prepare(SQL_GIA);
  const giaTaiKhuVuc = (vatTuId, khuVucId, loaiGia, ngay, nguoiDungId) =>
    timGia.get(vatTuId, loaiGia, ngay, nguoiDungId ?? null, khuVucId, khuVucId, khuVucId) ?? null;

  return {
    giaTaiKhuVuc,

    danhSachTinhThanh: () => db.prepare('SELECT * FROM tinh_thanh ORDER BY loai DESC, ten').all(),
    danhSachKhuVuc: () => db.prepare('SELECT * FROM khu_vuc ORDER BY tinh_ma, thu_tu, id').all(),
    layKhuVuc: (id) => db.prepare('SELECT * FROM khu_vuc WHERE id = ?').get(id),

    danhSachVatTu: () => db.prepare('SELECT * FROM vat_tu ORDER BY id').all(),
    layVatTu: (id) => db.prepare('SELECT * FROM vat_tu WHERE id = ?').get(id),
    timVatTuTheoMa: (ma) => db.prepare('SELECT * FROM vat_tu WHERE ma = ?').get(ma),

    capNhatVatTu(id, d) {
      const cot = ['ten', 'quy_cach', 'don_vi_mua', 'he_so_mua', 'ty_le_hao_hut'].filter((c) => c in d);
      if (!cot.length) return;
      db.prepare(`UPDATE vat_tu SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((c) => d[c]), id);
    },

    danhSachCongTac: () => db.prepare('SELECT * FROM cong_tac ORDER BY nhom, id').all(),

    // Định mức của Bộ kèm định mức riêng (nếu có) của người dùng
    dinhMucCuaCongTac: (nguoiDungId) =>
      db.prepare(
        `SELECT d.*, v.ma AS ma_vat_tu, v.ten AS ten_vat_tu, v.don_vi, r.so_luong AS so_luong_rieng
         FROM dinh_muc d JOIN vat_tu v ON v.id = d.vat_tu_id
         LEFT JOIN dinh_muc_rieng r ON r.cong_tac_id = d.cong_tac_id AND r.vat_tu_id = d.vat_tu_id AND r.nguoi_dung_id = ?
         ORDER BY d.cong_tac_id, v.id`
      ).all(nguoiDungId ?? null),

    layDinhMuc: (congTacId, vatTuId) =>
      db.prepare('SELECT * FROM dinh_muc WHERE cong_tac_id = ? AND vat_tu_id = ?').get(congTacId, vatTuId),

    capNhatDinhMuc: (congTacId, vatTuId, { so_luong, ghi_chu }) =>
      db.prepare(
        `UPDATE dinh_muc SET so_luong = COALESCE(?, so_luong), ghi_chu = COALESCE(?, ghi_chu)
         WHERE cong_tac_id = ? AND vat_tu_id = ?`
      ).run(so_luong ?? null, ghi_chu ?? null, congTacId, vatTuId),

    luuDinhMucRieng: (nguoiDungId, congTacId, vatTuId, soLuong) =>
      db.prepare(
        `INSERT INTO dinh_muc_rieng (nguoi_dung_id, cong_tac_id, vat_tu_id, so_luong) VALUES (?, ?, ?, ?)
         ON CONFLICT (nguoi_dung_id, cong_tac_id, vat_tu_id)
         DO UPDATE SET so_luong = excluded.so_luong, cap_nhat_luc = datetime('now')`
      ).run(nguoiDungId, congTacId, vatTuId, soLuong),

    xoaDinhMucRieng: (nguoiDungId, congTacId, vatTuId) =>
      db.prepare('DELETE FROM dinh_muc_rieng WHERE nguoi_dung_id = ? AND cong_tac_id = ? AND vat_tu_id = ?')
        .run(nguoiDungId, congTacId, vatTuId),

    lichSuGia: (vatTuId, khuVucId, nguoiDungId) =>
      db.prepare(
        `SELECT g.*, k.ten AS ten_khu_vuc, t.ten AS ten_tinh FROM don_gia g
         JOIN khu_vuc k ON k.id = g.khu_vuc_id JOIN tinh_thanh t ON t.ma = k.tinh_ma
         WHERE g.vat_tu_id = ? AND (? IS NULL OR g.khu_vuc_id = ?)
           AND (g.loai_gia = 'cong_bo' OR g.nguoi_dung_id = ?)
         ORDER BY g.ngay_ap_dung DESC, g.id DESC`
      ).all(vatTuId, khuVucId ?? null, khuVucId ?? null, nguoiDungId ?? null),

    layGia: (id) => db.prepare('SELECT * FROM don_gia WHERE id = ?').get(id),

    themGia: ({ vat_tu_id, khu_vuc_id, loai_gia, nguoi_dung_id, gia, ngay_ap_dung, so_van_ban, nha_cung_cap, nguon }) =>
      Number(
        db.prepare(
          `INSERT INTO don_gia (vat_tu_id, khu_vuc_id, loai_gia, nguoi_dung_id, gia, ngay_ap_dung, so_van_ban, nha_cung_cap, nguon)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        ).run(vat_tu_id, khu_vuc_id, loai_gia, nguoi_dung_id ?? null, gia, ngay_ap_dung, so_van_ban ?? null, nha_cung_cap ?? null, nguon ?? null)
          .lastInsertRowid
      ),

    danhSachHeSo: () => db.prepare('SELECT * FROM he_so_quy_doi ORDER BY nhom, loai').all(),
    capNhatHeSo: (nhom, loai, heSo) =>
      db.prepare('UPDATE he_so_quy_doi SET he_so = ? WHERE nhom = ? AND loai = ?').run(heSo, nhom, loai).changes,

    danhSachDonGiaM2: () => db.prepare('SELECT * FROM don_gia_m2 ORDER BY goi, don_gia').all(),
    capNhatDonGiaM2: (goi, muc, donGia) =>
      db.prepare('UPDATE don_gia_m2 SET don_gia = ? WHERE goi = ? AND muc = ?').run(donGia, goi, muc).changes,

    danhSachThamSo: () => db.prepare('SELECT * FROM tham_so ORDER BY ma').all(),
    capNhatThamSo: (ma, giaTri) => db.prepare('UPDATE tham_so SET gia_tri = ? WHERE ma = ?').run(giaTri, ma).changes,
  };
};
