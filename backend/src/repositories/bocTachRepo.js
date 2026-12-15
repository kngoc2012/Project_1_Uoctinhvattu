const COT_CAU_KIEN = ['loai', 'ten', 'dai', 'rong', 'cao', 'so_luong', 'cong_tac_id', 'ham_luong_thep', 'dien_tich_tru'];

export const bocTachRepo = (db) => ({
  COT_CAU_KIEN,

  // ===== Hạng mục =====
  hangMucCuaCongTrinh: (congTrinhId) =>
    db.prepare('SELECT * FROM hang_muc WHERE cong_trinh_id = ? ORDER BY thu_tu, id').all(congTrinhId),

  // Kèm trạng thái và chủ sở hữu công trình để kiểm tra quyền, R7
  layHangMuc: (id, nguoiDungId) =>
    db.prepare(
      `SELECT h.*, c.trang_thai FROM hang_muc h JOIN cong_trinh c ON c.id = h.cong_trinh_id
       WHERE h.id = ? AND c.nguoi_dung_id = ?`
    ).get(id, nguoiDungId),

  themHangMuc(congTrinhId, ten) {
    const { thu_tu } = db.prepare('SELECT COALESCE(MAX(thu_tu), 0) + 1 AS thu_tu FROM hang_muc WHERE cong_trinh_id = ?').get(congTrinhId);
    return Number(db.prepare('INSERT INTO hang_muc (cong_trinh_id, ten, thu_tu) VALUES (?, ?, ?)').run(congTrinhId, ten, thu_tu).lastInsertRowid);
  },

  suaHangMuc: (id, { ten, thu_tu }) =>
    db.prepare('UPDATE hang_muc SET ten = COALESCE(?, ten), thu_tu = COALESCE(?, thu_tu) WHERE id = ?').run(ten ?? null, thu_tu ?? null, id),

  xoaHangMuc: (id) => db.prepare('DELETE FROM hang_muc WHERE id = ?').run(id),

  // Sao chép cả hạng mục (VD: tầng 2 giống tầng 1) kèm toàn bộ cấu kiện
  saoChepHangMuc(id, tenMoi) {
    const hm = db.prepare('SELECT * FROM hang_muc WHERE id = ?').get(id);
    const moiId = this.themHangMuc(hm.cong_trinh_id, tenMoi);
    db.prepare(
      `INSERT INTO cau_kien (hang_muc_id, ${COT_CAU_KIEN.join(', ')})
       SELECT ?, ${COT_CAU_KIEN.join(', ')} FROM cau_kien WHERE hang_muc_id = ? ORDER BY id`
    ).run(moiId, id);
    return moiId;
  },

  // ===== Cấu kiện =====
  cauKienCuaCongTrinh: (congTrinhId) =>
    db.prepare(
      `SELECT k.* FROM cau_kien k JOIN hang_muc h ON h.id = k.hang_muc_id
       WHERE h.cong_trinh_id = ? ORDER BY k.id`
    ).all(congTrinhId),

  layCauKien: (id, nguoiDungId) =>
    db.prepare(
      `SELECT k.*, c.trang_thai FROM cau_kien k
       JOIN hang_muc h ON h.id = k.hang_muc_id JOIN cong_trinh c ON c.id = h.cong_trinh_id
       WHERE k.id = ? AND c.nguoi_dung_id = ?`
    ).get(id, nguoiDungId),

  themCauKien(hangMucId, d) {
    const r = db.prepare(
      `INSERT INTO cau_kien (hang_muc_id, ${COT_CAU_KIEN.join(', ')}) VALUES (?, ${COT_CAU_KIEN.map(() => '?').join(', ')})`
    ).run(hangMucId, ...COT_CAU_KIEN.map((c) => d[c] ?? null));
    return Number(r.lastInsertRowid);
  },

  suaCauKien: (id, d) =>
    db.prepare(`UPDATE cau_kien SET ${COT_CAU_KIEN.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`)
      .run(...COT_CAU_KIEN.map((c) => d[c] ?? null), id),

  xoaCauKien: (id) => db.prepare('DELETE FROM cau_kien WHERE id = ?').run(id),

  nhanBanCauKien: (id) =>
    Number(db.prepare(
      `INSERT INTO cau_kien (hang_muc_id, ${COT_CAU_KIEN.join(', ')})
       SELECT hang_muc_id, ${COT_CAU_KIEN.map((c) => (c === 'ten' ? "ten || ' (bản sao)'" : c)).join(', ')}
       FROM cau_kien WHERE id = ?`
    ).run(id).lastInsertRowid),

  // Bảng công tác và định mức dùng cho tính toán; định mức riêng của người dùng (nếu có) thay số của Bộ
  bangDinhMuc(nguoiDungId) {
    const congTac = db.prepare('SELECT id, ma, ten, don_vi, nhom FROM cong_tac').all();
    const dinhMuc = db.prepare(
      `SELECT d.cong_tac_id, d.vat_tu_id, COALESCE(r.so_luong, d.so_luong) AS so_luong, r.so_luong AS so_luong_rieng,
         d.da_gom_hao_hut, v.ma AS ma_vat_tu, v.ten AS ten_vat_tu, v.don_vi,
         v.quy_cach, v.ty_le_hao_hut, v.don_vi_mua, v.he_so_mua
       FROM dinh_muc d JOIN vat_tu v ON v.id = d.vat_tu_id
       LEFT JOIN dinh_muc_rieng r ON r.cong_tac_id = d.cong_tac_id AND r.vat_tu_id = d.vat_tu_id AND r.nguoi_dung_id = ?`
    ).all(nguoiDungId ?? null);
    const theoCongTac = new Map();
    for (const dm of dinhMuc) {
      if (!theoCongTac.has(dm.cong_tac_id)) theoCongTac.set(dm.cong_tac_id, []);
      theoCongTac.get(dm.cong_tac_id).push(dm);
    }
    return {
      congTac: new Map(congTac.map((c) => [c.id, c])),
      dinhMuc: theoCongTac,
      congTacCoRieng: new Set(dinhMuc.filter((d) => d.so_luong_rieng != null).map((d) => d.cong_tac_id)),
      idCotThep: congTac.find((c) => c.ma === 'COT_THEP')?.id,
      idVanKhuon: congTac.find((c) => c.ma === 'VAN_KHUON')?.id,
      // US09: hao hụt vữa bê tông khi đổ thủ công (Thông tư 38/2026, mã 21.2001)
      haoHutVuaBeTong: db.prepare("SELECT gia_tri FROM tham_so WHERE ma = 'HAO_HUT_VUA_BE_TONG'").get()?.gia_tri ?? 0,
    };
  },
});
