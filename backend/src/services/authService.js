// US01 – Đăng ký, đăng nhập. Mật khẩu băm bằng scrypt (có sẵn trong Node), phiên đăng nhập bằng JWT.
import { randomBytes, randomInt, scryptSync, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { khongTimThay, LoiNghiepVu, loiDauVao } from '../loi.js';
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

const soDienThoaiHopLe = (sdt) => /^0\d{9}$/.test(sdt);
const emailHopLe = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email ?? '');

// Mật khẩu tạm 10 ký tự, bỏ các ký tự dễ đọc nhầm (0/o, 1/l/i) vì admin có thể đọc qua điện thoại
const KY_TU_MAT_KHAU_TAM = 'abcdefghjkmnpqrstuvwxyz23456789';
function taoMatKhauTam() {
  let mk;
  do {
    mk = Array.from({ length: 10 }, () => KY_TU_MAT_KHAU_TAM[randomInt(KY_TU_MAT_KHAU_TAM.length)]).join('');
  } while (!matKhauDuManh(mk));
  return mk;
}

export function authService(db) {
  const repo = nguoiDungRepo(db);
  // phien_ban trong token phải khớp phien_ban_token trong CSDL (xem middleware/xacThuc.js)
  const taoToken = (id) => {
    const { vai_tro, phien_ban_token } = repo.layXacThuc(id);
    return jwt.sign({ id, vai_tro, phien_ban: phien_ban_token }, JWT_SECRET, { expiresIn: THOI_HAN });
  };

  return {
    dangKy({ ho_ten, email, so_dien_thoai, tinh_thanh, mat_khau } = {}) {
      const loi = [];
      const sdt = chuanHoaSoDienThoai(so_dien_thoai);
      if (!ho_ten?.trim()) loi.push('ho_ten: không được để trống');
      if (!emailHopLe(email)) loi.push('email: không đúng định dạng');
      if (!soDienThoaiHopLe(sdt)) loi.push('so_dien_thoai: gồm 10 chữ số, bắt đầu bằng 0');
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
      return { nguoiDung: nd, token: taoToken(id) };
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
      return { nguoiDung: repo.timTheoId(nd.id), token: taoToken(nd.id) };
    },

    // US16 – người dùng tự đổi mật khẩu; trả token mới để phiên đang dùng không bị thoát
    // Sai mật khẩu cũ trả 400 chứ không phải 401, vì giao diện hiểu 401 là hết phiên đăng nhập
    doiMatKhau(id, { mat_khau_cu, mat_khau_moi } = {}) {
      const { mat_khau_hash, phai_doi_mat_khau } = repo.layXacThuc(id);
      // Đang dùng mật khẩu tạm thì vừa nhập nó lúc đăng nhập, không hỏi lại
      if (!phai_doi_mat_khau && !soMatKhau(String(mat_khau_cu ?? ''), mat_khau_hash)) {
        throw new LoiNghiepVu(400, 'Mật khẩu hiện tại không đúng');
      }
      if (!matKhauDuManh(mat_khau_moi)) throw loiDauVao(['mat_khau_moi: ít nhất 8 ký tự, có cả chữ và số']);
      if (soMatKhau(mat_khau_moi, mat_khau_hash)) throw new LoiNghiepVu(400, 'Mật khẩu mới phải khác mật khẩu hiện tại');
      repo.datMatKhau(id, bamMatKhau(mat_khau_moi), false);
      return { nguoiDung: repo.timTheoId(id), token: taoToken(id) };
    },

    layThongTin: (id) => repo.timTheoId(id),

    // US16 – sửa thông tin cá nhân. Email và số điện thoại dùng để đăng nhập nên không được trùng tài khoản khác
    suaThongTin(id, { ho_ten, email, so_dien_thoai, tinh_thanh } = {}) {
      const sdt = chuanHoaSoDienThoai(so_dien_thoai);
      const hoTen = String(ho_ten ?? '').trim();
      const emailChuan = String(email ?? '').trim().toLowerCase();
      const loi = [];
      if (!hoTen) loi.push('ho_ten: không được để trống');
      if (!emailHopLe(emailChuan)) loi.push('email: không đúng định dạng');
      if (!soDienThoaiHopLe(sdt)) loi.push('so_dien_thoai: gồm 10 chữ số, bắt đầu bằng 0');
      if (loi.length) throw loiDauVao(loi);
      const cuaNguoiKhac = (nd) => nd && nd.id !== id;
      if (cuaNguoiKhac(repo.timTheoEmail(emailChuan))) throw new LoiNghiepVu(409, 'Email đã được đăng ký');
      if (cuaNguoiKhac(repo.timTheoSoDienThoai(sdt))) throw new LoiNghiepVu(409, 'Số điện thoại đã được đăng ký');
      repo.suaThongTin(id, { ho_ten: hoTen, email: emailChuan, so_dien_thoai: sdt, tinh_thanh: String(tinh_thanh ?? '').trim() || null });
      return repo.timTheoId(id);
    },

    // US16 – admin xem danh sách tài khoản (không có mật khẩu) và đặt lại mật khẩu cho người quên
    danhSach: () => repo.danhSach(),

    // Mật khẩu tạm chỉ trả về đúng một lần ở đây; CSDL chỉ lưu bản đã băm. Admin tự báo cho người dùng
    datLaiMatKhau(adminId, id) {
      const nd = repo.timTheoId(id);
      if (!nd) throw khongTimThay('tài khoản');
      if (nd.id === adminId) throw new LoiNghiepVu(400, 'Tài khoản của bạn thì dùng chức năng Đổi mật khẩu');
      const mat_khau_tam = taoMatKhauTam();
      repo.datMatKhau(id, bamMatKhau(mat_khau_tam), true);
      return { nguoiDung: repo.timTheoId(id), mat_khau_tam };
    },
  };
}
