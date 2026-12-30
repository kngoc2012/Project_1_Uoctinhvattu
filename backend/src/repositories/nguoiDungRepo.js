const COT_CONG_KHAI = 'id, ho_ten, email, so_dien_thoai, tinh_thanh, vai_tro, tao_luc, phai_doi_mat_khau';

export const nguoiDungRepo = (db) => ({
  timTheoEmail: (email) => db.prepare('SELECT * FROM nguoi_dung WHERE email = ?').get(email),
  timTheoSoDienThoai: (sdt) => db.prepare('SELECT * FROM nguoi_dung WHERE so_dien_thoai = ?').get(sdt),
  timTheoId: (id) => db.prepare(`SELECT ${COT_CONG_KHAI} FROM nguoi_dung WHERE id = ?`).get(id),
  // Dùng nội bộ để xác thực, không trả ra API
  layXacThuc: (id) =>
    db.prepare('SELECT id, vai_tro, mat_khau_hash, phien_ban_token, phai_doi_mat_khau FROM nguoi_dung WHERE id = ?').get(id),
  // Đổi mật khẩu luôn đi kèm tăng phien_ban_token để các phiên đăng nhập cũ hết hiệu lực
  datMatKhau: (id, matKhauHash, phaiDoi) =>
    db.prepare(
      'UPDATE nguoi_dung SET mat_khau_hash = ?, phai_doi_mat_khau = ?, phien_ban_token = phien_ban_token + 1 WHERE id = ?'
    ).run(matKhauHash, phaiDoi ? 1 : 0, id),
  danhSach: () => db.prepare(`SELECT ${COT_CONG_KHAI} FROM nguoi_dung ORDER BY ho_ten, id`).all(),
  suaThongTin: (id, { ho_ten, email, so_dien_thoai, tinh_thanh }) =>
    db.prepare('UPDATE nguoi_dung SET ho_ten = ?, email = ?, so_dien_thoai = ?, tinh_thanh = ? WHERE id = ?')
      .run(ho_ten, email, so_dien_thoai, tinh_thanh, id),
  demSoLuong: () => db.prepare('SELECT COUNT(*) AS n FROM nguoi_dung').get().n,
  // Giá thực tế mẫu nạp sẵn thuộc về quản trị viên (người đăng ký đầu tiên)
  nhanGiaThucTeMau: (id) =>
    db.prepare("UPDATE don_gia SET nguoi_dung_id = ? WHERE loai_gia = 'thuc_te' AND nguoi_dung_id IS NULL").run(id),
  them: ({ ho_ten, email, so_dien_thoai, tinh_thanh, mat_khau_hash, vai_tro }) =>
    Number(
      db.prepare(
        `INSERT INTO nguoi_dung (ho_ten, email, so_dien_thoai, tinh_thanh, mat_khau_hash, vai_tro)
         VALUES (?, ?, ?, ?, ?, ?)`
      ).run(ho_ten, email, so_dien_thoai, tinh_thanh ?? null, mat_khau_hash, vai_tro).lastInsertRowid
    ),
});
