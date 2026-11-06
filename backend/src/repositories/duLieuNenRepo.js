export const duLieuNenRepo = (db) => ({
  // Vật tư kèm giá đang áp dụng tại ngày cho trước (R6)
  danhSachVatTu: (ngay) =>
    db.prepare(
      `SELECT v.*,
         (SELECT g.gia FROM don_gia g WHERE g.vat_tu_id = v.id AND g.ngay_ap_dung <= ?
          ORDER BY g.ngay_ap_dung DESC, g.id DESC LIMIT 1) AS gia_hien_hanh,
         (SELECT g.ngay_ap_dung FROM don_gia g WHERE g.vat_tu_id = v.id AND g.ngay_ap_dung <= ?
          ORDER BY g.ngay_ap_dung DESC, g.id DESC LIMIT 1) AS ngay_gia
       FROM vat_tu v ORDER BY v.id`
    ).all(ngay, ngay),

  layVatTu: (id) => db.prepare('SELECT * FROM vat_tu WHERE id = ?').get(id),

  capNhatVatTu(id, d) {
    const cot = ['ten', 'quy_cach', 'don_vi_mua', 'he_so_mua', 'ty_le_hao_hut'].filter((c) => c in d);
    if (!cot.length) return;
    db.prepare(`UPDATE vat_tu SET ${cot.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`).run(...cot.map((c) => d[c]), id);
  },

  danhSachCongTac: () => db.prepare('SELECT * FROM cong_tac ORDER BY nhom, id').all(),

  dinhMucCuaCongTac: () =>
    db.prepare(
      `SELECT d.*, v.ma AS ma_vat_tu, v.ten AS ten_vat_tu, v.don_vi
       FROM dinh_muc d JOIN vat_tu v ON v.id = d.vat_tu_id ORDER BY d.cong_tac_id, v.id`
    ).all(),

  layDinhMuc: (congTacId, vatTuId) =>
    db.prepare('SELECT * FROM dinh_muc WHERE cong_tac_id = ? AND vat_tu_id = ?').get(congTacId, vatTuId),

  capNhatDinhMuc: (congTacId, vatTuId, { so_luong, da_xac_nhan, ghi_chu }) =>
    db.prepare(
      `UPDATE dinh_muc SET so_luong = COALESCE(?, so_luong), da_xac_nhan = COALESCE(?, da_xac_nhan),
         ghi_chu = COALESCE(?, ghi_chu) WHERE cong_tac_id = ? AND vat_tu_id = ?`
    ).run(so_luong ?? null, da_xac_nhan ?? null, ghi_chu ?? null, congTacId, vatTuId),

  lichSuGia: (vatTuId) =>
    db.prepare('SELECT * FROM don_gia WHERE vat_tu_id = ? ORDER BY ngay_ap_dung DESC, id DESC').all(vatTuId),

  themGia: ({ vat_tu_id, gia, ngay_ap_dung, nha_cung_cap, nguon }) =>
    Number(
      db.prepare('INSERT INTO don_gia (vat_tu_id, gia, ngay_ap_dung, nha_cung_cap, nguon) VALUES (?, ?, ?, ?, ?)')
        .run(vat_tu_id, gia, ngay_ap_dung, nha_cung_cap ?? null, nguon ?? null).lastInsertRowid
    ),

  danhSachHeSo: () => db.prepare('SELECT * FROM he_so_quy_doi ORDER BY nhom, loai').all(),
  capNhatHeSo: (nhom, loai, heSo) =>
    db.prepare('UPDATE he_so_quy_doi SET he_so = ? WHERE nhom = ? AND loai = ?').run(heSo, nhom, loai).changes,

  danhSachDonGiaM2: () => db.prepare('SELECT * FROM don_gia_m2 ORDER BY goi, don_gia').all(),
  capNhatDonGiaM2: (goi, muc, donGia) =>
    db.prepare('UPDATE don_gia_m2 SET don_gia = ? WHERE goi = ? AND muc = ?').run(donGia, goi, muc).changes,

  danhSachThamSo: () => db.prepare('SELECT * FROM tham_so ORDER BY ma').all(),
  capNhatThamSo: (ma, giaTri) => db.prepare('UPDATE tham_so SET gia_tri = ? WHERE ma = ?').run(giaTri, ma).changes,
});
