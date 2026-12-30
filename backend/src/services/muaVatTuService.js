// US15 – Ghi vật tư đã mua khi đang thi công, so với dự trù
import { khongTimThay, LoiNghiepVu, loiDauVao } from '../loi.js';
import { muaVatTuRepo } from '../repositories/muaVatTuRepo.js';
import { bocTachService } from './bocTachService.js';
import { congTrinhService } from './congTrinhService.js';
import { doiChieuMua } from './doiChieuMua.js';

const MUA_NGUYEN = ['bao', 'vien']; // không mua nửa bao, nửa viên

// Ngày có thật trên lịch: 2026-02-30 đúng dạng nhưng không tồn tại
const laNgay = (v) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(v ?? '')) return false;
  const d = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(v);
};
// Ngày hôm nay theo giờ máy chủ (không dùng toISOString vì đó là giờ quốc tế, buổi sáng ở Việt Nam sẽ ra hôm qua)
const homNay = () => {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
};

export function muaVatTuService(db) {
  const repo = muaVatTuRepo(db);
  const congTrinh = congTrinhService(db);
  const bocTach = bocTachService(db);

  const chiKhiThiCong = (trangThai) => {
    if (trangThai !== 'dang_thi_cong') throw new LoiNghiepVu(409, 'Chỉ ghi được vật tư đã mua khi công trình đang thi công');
  };

  const layDeSua = (id, nguoiDungId) => {
    const m = repo.lay(id, nguoiDungId);
    if (!m) throw khongTimThay('lần mua');
    chiKhiThiCong(m.trang_thai);
    return m;
  };

  const kiemTra = ({ vat_tu_id, so_luong, don_gia, ngay_mua, ghi_chu }) => {
    const loi = [];
    const vt = Number.isInteger(vat_tu_id) ? db.prepare('SELECT don_vi_mua FROM vat_tu WHERE id = ?').get(vat_tu_id) : null;
    if (!vt) loi.push('vat_tu_id: vật tư không tồn tại');
    if (!Number.isFinite(so_luong) || so_luong <= 0) loi.push('so_luong: phải là số lớn hơn 0');
    else if (MUA_NGUYEN.includes(vt?.don_vi_mua) && !Number.isInteger(so_luong)) loi.push('so_luong: phải là số nguyên');
    if (!Number.isFinite(don_gia) || don_gia < 0) loi.push('don_gia: phải là số không âm');
    if (!laNgay(ngay_mua)) loi.push('ngay_mua: ngày không hợp lệ');
    else if (ngay_mua > homNay()) loi.push('ngay_mua: không được ở tương lai');
    if (loi.length) throw loiDauVao(loi);
    return { vat_tu_id, so_luong, don_gia, ngay_mua, ghi_chu: String(ghi_chu ?? '').trim() || null };
  };

  // Mọi thao tác đều trả về cả bảng so sánh mới để giao diện vẽ lại ngay
  const xem = (congTrinhId, nguoiDungId) => {
    const { chiPhi } = bocTach.bocTach(congTrinhId, nguoiDungId); // không phải công trình của mình → 404
    const lanMua = repo.cuaCongTrinh(congTrinhId);
    return { lanMua, doiChieu: doiChieuMua(chiPhi.vatTu, lanMua) };
  };

  return {
    xem,

    them(congTrinhId, nguoiDungId, d = {}) {
      chiKhiThiCong(congTrinh.lay(congTrinhId, nguoiDungId).trang_thai);
      repo.them(congTrinhId, kiemTra(d));
      return xem(congTrinhId, nguoiDungId);
    },

    sua(id, nguoiDungId, d = {}) {
      const cu = layDeSua(id, nguoiDungId);
      repo.sua(id, kiemTra({ ...cu, ...d }));
      return xem(cu.cong_trinh_id, nguoiDungId);
    },

    xoa(id, nguoiDungId) {
      const cu = layDeSua(id, nguoiDungId);
      repo.xoa(id);
      return xem(cu.cong_trinh_id, nguoiDungId);
    },
  };
}
