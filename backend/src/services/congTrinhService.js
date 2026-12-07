// US02 – Quản lý công trình và vòng đời trạng thái (R7, Hình 3 trong báo cáo)
import { giaoDich } from '../db.js';
import { LoiNghiepVu, khongTimThay, loiDauVao } from '../loi.js';
import { congTrinhRepo } from '../repositories/congTrinhRepo.js';
import { LOAI_MAI, LOAI_MONG, kiemTraDienTich, kiemTraSoTang, kiemTraThuoc } from './kiemTra.js';

export const TRANG_THAI = ['nhap', 'dang_bao_gia', 'dang_thi_cong', 'hoan_thanh', 'luu_tru'];

// Các bước chuyển hợp lệ
export const CHUYEN_TRANG_THAI = {
  nhap: ['dang_bao_gia'],
  dang_bao_gia: ['nhap', 'dang_thi_cong', 'luu_tru'],
  dang_thi_cong: ['hoan_thanh'],
  hoan_thanh: [],
  luu_tru: [],
};

// R7: công trình đã hoàn thành hoặc lưu trữ chỉ được xem
export const chiDuocXem = (trangThai) => trangThai === 'hoan_thanh' || trangThai === 'luu_tru';

export const NGUON_GIA = ['cong_bo', 'thuc_te'];

function kiemTra(d, laTaoMoi, coKhuVuc) {
  const loi = [];
  if (laTaoMoi || 'ten' in d) {
    if (typeof d.ten !== 'string' || !d.ten.trim()) loi.push('ten: không được để trống');
  }
  if (d.dien_tich_san != null) kiemTraDienTich(d.dien_tich_san, loi);
  if (d.so_tang != null) kiemTraSoTang(d.so_tang, loi);
  if (d.loai_mong != null) kiemTraThuoc(d.loai_mong, LOAI_MONG, 'loai_mong', loi);
  if (d.loai_mai != null) kiemTraThuoc(d.loai_mai, LOAI_MAI, 'loai_mai', loi);
  if (d.khu_vuc_id != null && !coKhuVuc(d.khu_vuc_id)) loi.push('khu_vuc_id: khu vực không tồn tại');
  if (d.nguon_gia != null) kiemTraThuoc(d.nguon_gia, NGUON_GIA, 'nguon_gia', loi);
  if (loi.length) throw loiDauVao(loi);
}

export function congTrinhService(db) {
  const repo = congTrinhRepo(db);
  const coKhuVuc = (id) => Boolean(db.prepare('SELECT 1 FROM khu_vuc WHERE id = ?').get(id));

  const lay = (id, nguoiDungId) => {
    const ct = repo.layTheoId(id, nguoiDungId);
    if (!ct) throw khongTimThay('công trình');
    return ct;
  };

  return {
    danhSach(nguoiDungId, trangThai) {
      if (trangThai && !TRANG_THAI.includes(trangThai)) throw loiDauVao([`trang_thai: phải là một trong ${TRANG_THAI.join(', ')}`]);
      return repo.danhSach(nguoiDungId, trangThai);
    },

    lay,

    tao(nguoiDungId, d = {}) {
      kiemTra(d, true, coKhuVuc);
      return lay(repo.them(nguoiDungId, { ...d, ten: d.ten.trim() }), nguoiDungId);
    },

    capNhat(id, nguoiDungId, d = {}) {
      const ct = lay(id, nguoiDungId);
      if (chiDuocXem(ct.trang_thai)) throw new LoiNghiepVu(409, 'Công trình đã hoàn thành hoặc lưu trữ, chỉ được xem');
      kiemTra(d, false, coKhuVuc);
      repo.capNhat(id, d);
      return lay(id, nguoiDungId);
    },

    doiTrangThai(id, nguoiDungId, trangThaiMoi) {
      const ct = lay(id, nguoiDungId);
      if (!CHUYEN_TRANG_THAI[ct.trang_thai].includes(trangThaiMoi)) {
        throw new LoiNghiepVu(409, `Không thể chuyển từ "${ct.trang_thai}" sang "${trangThaiMoi}"`);
      }
      repo.doiTrangThai(id, trangThaiMoi);
      return lay(id, nguoiDungId);
    },

    xoa(id, nguoiDungId) {
      lay(id, nguoiDungId);
      repo.xoa(id);
    },

    nhanBan(id, nguoiDungId) {
      lay(id, nguoiDungId);
      return lay(giaoDich(db, () => repo.nhanBan(id)), nguoiDungId);
    },
  };
}
