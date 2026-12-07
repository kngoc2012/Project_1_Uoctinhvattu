import { LoiNghiepVu } from '../loi.js';
import { xacThucToken } from '../services/authService.js';

// Yêu cầu header "Authorization: Bearer <token>"; gắn req.nguoiDung = { id, vai_tro }
export function yeuCauDangNhap(req, res, next) {
  const [kieu, token] = (req.headers.authorization ?? '').split(' ');
  if (kieu !== 'Bearer' || !token) return next(new LoiNghiepVu(401, 'Cần đăng nhập'));
  try {
    const { id, vai_tro } = xacThucToken(token);
    req.nguoiDung = { id, vai_tro };
    next();
  } catch {
    next(new LoiNghiepVu(401, 'Phiên đăng nhập hết hạn hoặc không hợp lệ'));
  }
}

// Dữ liệu dùng chung (định mức của Bộ, giá công bố, hệ số...) chỉ quản trị viên được sửa
export const CHI_ADMIN = 'Chỉ quản trị viên được sửa dữ liệu dùng chung';

export function yeuCauAdmin(req, res, next) {
  if (req.nguoiDung?.vai_tro !== 'admin') return next(new LoiNghiepVu(403, CHI_ADMIN));
  next();
}
