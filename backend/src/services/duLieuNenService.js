// US03 – Quản lý dữ liệu nền: vật tư, định mức, đơn giá, hệ số quy đổi, đơn giá/m², tham số
import { khongTimThay, loiDauVao } from '../loi.js';
import { duLieuNenRepo } from '../repositories/duLieuNenRepo.js';

const laSo = (v) => typeof v === 'number' && Number.isFinite(v);
const homNay = () => new Date().toISOString().slice(0, 10);
const NGAY_HOP_LE = /^\d{4}-\d{2}-\d{2}$/;

function dongLoi(loi) {
  if (loi.length) throw loiDauVao(loi);
}

export function duLieuNenService(db) {
  const repo = duLieuNenRepo(db);

  return {
    danhSachVatTu: (ngay = homNay()) => {
      dongLoi(NGAY_HOP_LE.test(ngay) ? [] : ['ngay: định dạng YYYY-MM-DD']);
      return repo.danhSachVatTu(ngay);
    },

    capNhatVatTu(id, d = {}) {
      if (!repo.layVatTu(id)) throw khongTimThay('vật tư');
      const loi = [];
      // R5: hao hụt 0–10%
      if ('ty_le_hao_hut' in d && (!laSo(d.ty_le_hao_hut) || d.ty_le_hao_hut < 0 || d.ty_le_hao_hut > 0.1)) {
        loi.push('ty_le_hao_hut: phải trong khoảng 0 đến 0,10 (0–10%)');
      }
      if ('he_so_mua' in d && (!laSo(d.he_so_mua) || d.he_so_mua <= 0)) loi.push('he_so_mua: phải lớn hơn 0');
      if ('ten' in d && !d.ten?.trim()) loi.push('ten: không được để trống');
      dongLoi(loi);
      repo.capNhatVatTu(id, d);
      return repo.layVatTu(id);
    },

    // Công tác kèm danh sách định mức của từng công tác
    danhSachCongTac() {
      const dinhMuc = repo.dinhMucCuaCongTac();
      return repo.danhSachCongTac().map((ct) => ({
        ...ct,
        dinh_muc: dinhMuc.filter((d) => d.cong_tac_id === ct.id),
      }));
    },

    capNhatDinhMuc(congTacId, vatTuId, d = {}) {
      if (!repo.layDinhMuc(congTacId, vatTuId)) throw khongTimThay('định mức');
      const loi = [];
      if ('so_luong' in d && (!laSo(d.so_luong) || d.so_luong <= 0)) loi.push('so_luong: phải lớn hơn 0');
      if ('da_xac_nhan' in d && ![0, 1, true, false].includes(d.da_xac_nhan)) loi.push('da_xac_nhan: 0 hoặc 1');
      dongLoi(loi);
      const da_xac_nhan = 'da_xac_nhan' in d ? Number(d.da_xac_nhan) : undefined;
      repo.capNhatDinhMuc(congTacId, vatTuId, { ...d, da_xac_nhan });
      return repo.layDinhMuc(congTacId, vatTuId);
    },

    lichSuGia(vatTuId) {
      if (!repo.layVatTu(vatTuId)) throw khongTimThay('vật tư');
      return repo.lichSuGia(vatTuId);
    },

    // Giá mới được thêm thành một dòng, không ghi đè, để giữ lịch sử giá
    themGia(d = {}) {
      const loi = [];
      if (!repo.layVatTu(d.vat_tu_id)) loi.push('vat_tu_id: không tồn tại');
      if (!laSo(d.gia) || d.gia < 0) loi.push('gia: phải là số không âm');
      if (!NGAY_HOP_LE.test(d.ngay_ap_dung ?? '')) loi.push('ngay_ap_dung: định dạng YYYY-MM-DD');
      dongLoi(loi);
      const id = repo.themGia(d);
      return repo.lichSuGia(d.vat_tu_id).find((g) => g.id === id);
    },

    danhSachHeSo: () => repo.danhSachHeSo(),
    capNhatHeSo(nhom, loai, heSo) {
      dongLoi(laSo(heSo) && heSo > 0 ? [] : ['he_so: phải lớn hơn 0']);
      if (!repo.capNhatHeSo(nhom, loai, heSo)) throw khongTimThay('hệ số quy đổi');
      return repo.danhSachHeSo().find((h) => h.nhom === nhom && h.loai === loai);
    },

    danhSachDonGiaM2: () => repo.danhSachDonGiaM2(),
    capNhatDonGiaM2(goi, muc, donGia) {
      dongLoi(laSo(donGia) && donGia > 0 ? [] : ['don_gia: phải lớn hơn 0']);
      if (!repo.capNhatDonGiaM2(goi, muc, donGia)) throw khongTimThay('đơn giá/m²');
      return repo.danhSachDonGiaM2().find((d) => d.goi === goi && d.muc === muc);
    },

    danhSachThamSo: () => repo.danhSachThamSo(),
    capNhatThamSo(ma, giaTri) {
      dongLoi(laSo(giaTri) && giaTri >= 0 ? [] : ['gia_tri: phải là số không âm']);
      if (!repo.capNhatThamSo(ma, giaTri)) throw khongTimThay('tham số');
      return repo.danhSachThamSo().find((t) => t.ma === ma);
    },

    // Bảng dùng cho ước tính nhanh
    bangUocTinh() {
      const heSo = Object.fromEntries(repo.danhSachHeSo().map((h) => [`${h.nhom}.${h.loai}`, h.he_so]));
      const donGiaM2 = Object.fromEntries(repo.danhSachDonGiaM2().map((d) => [`${d.goi}.${d.muc}`, d.don_gia]));
      const duPhong = repo.danhSachThamSo().find((t) => t.ma === 'DU_PHONG')?.gia_tri ?? 0;
      return { heSo, donGiaM2, duPhong };
    },
  };
}
