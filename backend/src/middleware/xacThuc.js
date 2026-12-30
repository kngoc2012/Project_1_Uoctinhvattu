import { LoiNghiepVu } from '../loi.js';
import { nguoiDungRepo } from '../repositories/nguoiDungRepo.js';
import { xacThucToken } from '../services/authService.js';

// Yêu cầu header "Authorization: Bearer <token>"; gắn req.nguoiDung = { id, vai_tro, phai_doi_mat_khau }
export function yeuCauDangNhap(db) {
  const repo = nguoiDungRepo(db);
  return (req, res, next) => {
    const [kieu, token] = (req.headers.authorization ?? '').split(' ');
    if (kieu !== 'Bearer' || !token) return next(new LoiNghiepVu(401, 'Cần đăng nhập'));
    const hetPhien = new LoiNghiepVu(401, 'Phiên đăng nhập hết hạn hoặc không hợp lệ');
    let noiDung;
    try {
      noiDung = xacThucToken(token);
    } catch {
      return next(hetPhien);
    }
    // US16: đổi mật khẩu làm phien_ban_token tăng, token cũ không còn khớp nên bị từ chối.
    // Token cấp trước khi có US16 không ghi phien_ban, coi như 0
    const nd = repo.layXacThuc(noiDung.id);
    if (!nd || nd.phien_ban_token !== (noiDung.phien_ban ?? 0)) return next(hetPhien);
    req.nguoiDung = { id: nd.id, vai_tro: nd.vai_tro, phai_doi_mat_khau: nd.phai_doi_mat_khau };
    next();
  };
}

// US16: đang dùng mật khẩu tạm thì chỉ gọi được /api/auth (xem thông tin, đổi mật khẩu)
export function chanMatKhauTam(req, res, next) {
  if (req.nguoiDung.phai_doi_mat_khau) return next(new LoiNghiepVu(403, 'Cần đổi mật khẩu tạm trước khi dùng tiếp'));
  next();
}

// Dữ liệu dùng chung (định mức của Bộ, giá công bố, hệ số...) chỉ quản trị viên được sửa
export const CHI_ADMIN = 'Chỉ quản trị viên được sửa dữ liệu dùng chung';

export const chiAdmin = (thongBao) => (req, res, next) => {
  if (req.nguoiDung?.vai_tro !== 'admin') return next(new LoiNghiepVu(403, thongBao));
  next();
};
export const yeuCauAdmin = chiAdmin(CHI_ADMIN);
