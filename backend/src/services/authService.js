// US01 – Đăng ký, đăng nhập. Mật khẩu băm bằng scrypt (có sẵn trong Node), phiên đăng nhập bằng JWT.
import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { LoiNghiepVu, loiDauVao } from '../loi.js';
import { nguoiDungRepo } from '../repositories/nguoiDungRepo.js';

const JWT_SECRET = process.env.JWT_SECRET ?? 'chi-dung-khi-phat-trien';
const THOI_HAN = '7d';

export function bamMatKhau(matKhau) {
  const muoi = randomBytes(16).toString('hex');
  return `${muoi}:${scryptSync(matKhau, muoi, 64).toString('hex')}`;
}

export function soMatKhau(matKhau, daBam) {
  const [muoi, hash] = daBam.split(':');
  const thu = scryptSync(matKhau, muoi, 64);
  return timingSafeEqual(thu, Buffer.from(hash, 'hex'));
}

export const xacThucToken = (token) => jwt.verify(token, JWT_SECRET);

// "0912 345 678", "0912.345.678", "+84912345678" -> "0912345678"
export const chuanHoaSoDienThoai = (sdt) =>
  String(sdt ?? '').replace(/[\s.-]/g, '').replace(/^\+84/, '0');

export const matKhauDuManh = (mk) =>
  typeof mk === 'string' && mk.length >= 8 && /[A-Za-z]/.test(mk) && /\d/.test(mk);

export function authService(db) {
  const repo = nguoiDungRepo(db);
  const taoToken = (nd) => jwt.sign({ id: nd.id, vai_tro: nd.vai_tro }, JWT_SECRET, { expiresIn: THOI_HAN });

  return {
    dangKy({ ho_ten, email, so_dien_thoai, tinh_thanh, mat_khau } = {}) {
      const loi = [];
      const sdt = chuanHoaSoDienThoai(so_dien_thoai);
      if (!ho_ten?.trim()) loi.push('ho_ten: không được để trống');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '')) loi.push('email: không đúng định dạng');
      if (!/^0\d{9}$/.test(sdt)) loi.push('so_dien_thoai: gồm 10 chữ số, bắt đầu bằng 0');
      if (!matKhauDuManh(mat_khau)) loi.push('mat_khau: ít nhất 8 ký tự, có cả chữ và số');
      if (loi.length) throw loiDauVao(loi);

      const emailChuan = email.trim().toLowerCase();
      if (repo.timTheoEmail(emailChuan)) throw new LoiNghiepVu(409, 'Email đã được đăng ký');
      if (repo.timTheoSoDienThoai(sdt)) throw new LoiNghiepVu(409, 'Số điện thoại đã được đăng ký');

      // Người đăng ký đầu tiên là admin
      const vai_tro = repo.demSoLuong() === 0 ? 'admin' : 'chu_thau';
      const id = repo.them({
        ho_ten: ho_ten.trim(), email: emailChuan, so_dien_thoai: sdt,
        tinh_thanh: tinh_thanh?.trim() || null, mat_khau_hash: bamMatKhau(mat_khau), vai_tro,
      });
      if (vai_tro === 'admin') repo.nhanGiaThucTeMau(id);
      const nd = repo.timTheoId(id);
      return { nguoiDung: nd, token: taoToken(nd) };
    },

    // Đăng nhập bằng email hoặc số điện thoại
    dangNhap({ tai_khoan, mat_khau } = {}) {
      const giaTri = (tai_khoan ?? '').trim();
      const nd = giaTri.includes('@')
        ? repo.timTheoEmail(giaTri.toLowerCase())
        : repo.timTheoSoDienThoai(chuanHoaSoDienThoai(giaTri));
      if (!nd || !soMatKhau(mat_khau ?? '', nd.mat_khau_hash)) {
        throw new LoiNghiepVu(401, 'Tài khoản hoặc mật khẩu không đúng');
      }
      return { nguoiDung: repo.timTheoId(nd.id), token: taoToken(nd) };
    },

    layThongTin: (id) => repo.timTheoId(id),
  };
}
