// Nhãn hiển thị và định dạng số liệu
import { message } from 'antd';

const so = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
export const dinhDangSo = (v) => (v == null ? '—' : so.format(v));
export const dinhDangTien = (v) => (v == null ? '—' : `${so.format(Math.round(v))} đ`);

// Đơn vị lưu trong CSDL viết không dấu (vien, m3) -> hiển thị cho dễ đọc
const TEN_DON_VI = { vien: 'viên', lit: 'lít', m3: 'm³', m2: 'm²' };
export const donVi = (dv) => TEN_DON_VI[dv] ?? dv;
export const soVaDonVi = (v, dv) => `${dinhDangSo(v)} ${donVi(dv)}`;

// Ô nhập tiền: hiện dấu chấm hàng nghìn khi gõ, đọc lại chỉ lấy chữ số
export const dinhDangNhap = (v) => (v ? Number(v).toLocaleString('vi-VN') : '');
export const docSoNhap = (v) => v.replace(/\D/g, '');

// 1.600.000.000 -> "1,6 tỷ"
export function tienRutGon(v) {
  if (v == null) return '—';
  if (Math.abs(v) >= 1e9) return `${so.format(Math.round(v / 1e7) / 100)} tỷ`;
  if (Math.abs(v) >= 1e6) return `${so.format(Math.round(v / 1e4) / 100)} triệu`;
  return dinhDangTien(v);
}

export const TRANG_THAI = {
  nhap: { ten: 'Nháp', mau: 'default' },
  dang_bao_gia: { ten: 'Đang báo giá', mau: 'blue' },
  dang_thi_cong: { ten: 'Đang thi công', mau: 'orange' },
  hoan_thanh: { ten: 'Hoàn thành', mau: 'green' },
  luu_tru: { ten: 'Lưu trữ', mau: 'default' },
};

// Các nút chuyển trạng thái (khớp CHUYEN_TRANG_THAI ở backend)
export const NUT_CHUYEN = {
  nhap: [{ den: 'dang_bao_gia', ten: 'Chuyển sang báo giá' }],
  dang_bao_gia: [
    { den: 'dang_thi_cong', ten: 'Khách đồng ý – thi công' },
    { den: 'luu_tru', ten: 'Khách không ký – lưu trữ' },
    { den: 'nhap', ten: 'Về nháp' },
  ],
  dang_thi_cong: [{ den: 'hoan_thanh', ten: 'Bàn giao – hoàn thành' }],
  hoan_thanh: [],
  luu_tru: [],
};

export const chiDuocXem = (trangThai) => trangThai === 'hoan_thanh' || trangThai === 'luu_tru';

export const LOAI_MONG = { don: 'Móng đơn', bang: 'Móng băng', coc: 'Móng cọc', be: 'Móng bè' };
export const LOAI_MAI = { ton: 'Mái tôn', btct: 'Mái bê tông', ngoi: 'Mái ngói' };
export const GOI = { xay_tho: 'Xây thô', tron_goi: 'Trọn gói' };
export const MUC = { pho_thong: 'Phổ thông', kha: 'Khá', cao_cap: 'Cao cấp' };
export const NHOM_HE_SO = { mong: 'Móng', mai: 'Mái', tang: 'Tầng', tang_ham: 'Tầng hầm', phu: 'Phần phụ' };
export const LOAI_HE_SO = { ...LOAI_MONG, ...LOAI_MAI, thuong: 'Thường', san: 'Sân', ban_cong: 'Ban công', tum: 'Tum' };

export const thanhLuaChon = (bang) => Object.entries(bang).map(([value, label]) => ({ value, label }));

// Thông báo nhỏ (toast) theo theme của app; main.jsx gắn instance lấy từ <App> của antd
let messageApi = message;
export const ganMessageApi = (m) => {
  messageApi = m;
};
export const thongBao = {
  success: (noiDung) => messageApi.success(noiDung),
  error: (noiDung) => messageApi.error(noiDung),
};

// Hiện lỗi từ API, kèm danh sách lỗi chi tiết nếu có
export function hienLoi(e) {
  const chiTiet = e.chiTiet?.length ? `: ${e.chiTiet.join('; ')}` : '';
  thongBao.error(`${e.message}${chiTiet}`);
}
