// US03 – Quản lý dữ liệu nền: vật tư, định mức, đơn giá, hệ số quy đổi, đơn giá/m², tham số
import { giaoDich } from '../db.js';
import { LoiNghiepVu, khongTimThay, loiDauVao } from '../loi.js';
import { CHI_ADMIN } from '../middleware/xacThuc.js';
import { duLieuNenRepo } from '../repositories/duLieuNenRepo.js';

const laSo = (v) => typeof v === 'number' && Number.isFinite(v);
const homNay = () => new Date().toISOString().slice(0, 10);
const NGAY_HOP_LE = /^\d{4}-\d{2}-\d{2}$/;

function dongLoi(loi) {
  if (loi.length) throw loiDauVao(loi);
}

export const LOAI_GIA = ['cong_bo', 'thuc_te'];

export function duLieuNenService(db) {
  const repo = duLieuNenRepo(db);

  const kiemTraKhuVuc = (id, loi) => {
    if (!repo.layKhuVuc(id)) loi.push('khu_vuc_id: khu vực không tồn tại');
  };

  const kiemTraDongGia = (d, loi, tienTo = '') => {
    if (!laSo(d.gia) || d.gia < 0) loi.push(`${tienTo}gia: phải là số không âm`);
  };

  const kiemTraDauGia = (d, loi) => {
    kiemTraKhuVuc(d.khu_vuc_id, loi);
    if (!LOAI_GIA.includes(d.loai_gia)) loi.push('loai_gia: cong_bo (giá công bố) hoặc thuc_te (giá thực tế)');
    if (!NGAY_HOP_LE.test(d.ngay_ap_dung ?? '')) loi.push('ngay_ap_dung: định dạng YYYY-MM-DD');
    if (d.loai_gia === 'cong_bo' && !d.so_van_ban?.trim()) loi.push('so_van_ban: giá công bố phải ghi số văn bản của Sở Xây dựng');
  };

  // Giá công bố dùng chung: chỉ admin nhập. Giá thực tế: thuộc riêng người nhập.
  const kiemTraQuyenGia = (d, nd) => {
    if (d.loai_gia === 'cong_bo' && nd.vai_tro !== 'admin') throw new LoiNghiepVu(403, CHI_ADMIN);
  };
  const chuSoHuu = (d, nd) => (d.loai_gia === 'thuc_te' ? nd.id : null);

  return {
    // 34 tỉnh, thành kèm các khu vực của từng tỉnh
    danhSachKhuVuc() {
      const khuVuc = repo.danhSachKhuVuc();
      return repo.danhSachTinhThanh().map((t) => ({ ...t, khuVuc: khuVuc.filter((k) => k.tinh_ma === t.ma) }));
    },

    // Vật tư kèm giá công bố và giá thực tế tại khu vực, ngày cho trước
    danhSachVatTu: (khuVucId, ngay = homNay(), nguoiDungId) => {
      const loi = [];
      if (!NGAY_HOP_LE.test(ngay)) loi.push('ngay: định dạng YYYY-MM-DD');
      if (khuVucId != null) kiemTraKhuVuc(khuVucId, loi);
      dongLoi(loi);
      return repo.danhSachVatTu().map((vt) => ({
        ...vt,
        gia_cong_bo: khuVucId == null ? null : repo.giaTaiKhuVuc(vt.id, khuVucId, 'cong_bo', ngay, nguoiDungId),
        gia_thuc_te: khuVucId == null ? null : repo.giaTaiKhuVuc(vt.id, khuVucId, 'thuc_te', ngay, nguoiDungId),
      }));
    },

    giaTaiKhuVuc: (vatTuId, khuVucId, loaiGia, ngay = homNay(), nguoiDungId) =>
      repo.giaTaiKhuVuc(vatTuId, khuVucId, loaiGia, ngay, nguoiDungId),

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
    danhSachCongTac(nguoiDungId) {
      const dinhMuc = repo.dinhMucCuaCongTac(nguoiDungId);
      return repo.danhSachCongTac().map((ct) => ({
        ...ct,
        dinh_muc: dinhMuc.filter((d) => d.cong_tac_id === ct.id),
      }));
    },

    capNhatDinhMuc(congTacId, vatTuId, d = {}) {
      if (!repo.layDinhMuc(congTacId, vatTuId)) throw khongTimThay('định mức');
      const loi = [];
      if ('so_luong' in d && (!laSo(d.so_luong) || d.so_luong <= 0)) loi.push('so_luong: phải lớn hơn 0');
      dongLoi(loi);
      repo.capNhatDinhMuc(congTacId, vatTuId, d);
      return repo.layDinhMuc(congTacId, vatTuId);
    },

    // Định mức riêng: chỉ áp dụng cho công trình của chính người dùng, không đổi số của Bộ
    luuDinhMucRieng(nguoiDungId, congTacId, vatTuId, { so_luong } = {}) {
      if (!repo.layDinhMuc(congTacId, vatTuId)) throw khongTimThay('định mức');
      dongLoi(laSo(so_luong) && so_luong > 0 ? [] : ['so_luong: phải lớn hơn 0']);
      repo.luuDinhMucRieng(nguoiDungId, congTacId, vatTuId, so_luong);
      return repo.dinhMucCuaCongTac(nguoiDungId).find((d) => d.cong_tac_id === congTacId && d.vat_tu_id === vatTuId);
    },

    xoaDinhMucRieng(nguoiDungId, congTacId, vatTuId) {
      repo.xoaDinhMucRieng(nguoiDungId, congTacId, vatTuId);
    },

    lichSuGia(vatTuId, khuVucId, nguoiDungId) {
      if (!repo.layVatTu(vatTuId)) throw khongTimThay('vật tư');
      return repo.lichSuGia(vatTuId, khuVucId, nguoiDungId);
    },

    // Giá mới được thêm thành một dòng, không ghi đè, để giữ lịch sử giá
    themGia(d = {}, nd) {
      kiemTraQuyenGia(d, nd);
      const loi = [];
      if (!repo.layVatTu(d.vat_tu_id)) loi.push('vat_tu_id: không tồn tại');
      kiemTraDongGia(d, loi);
      kiemTraDauGia(d, loi);
      dongLoi(loi);
      return repo.layGia(repo.themGia({ ...d, nguoi_dung_id: chuSoHuu(d, nd) }));
    },

    // Nhập cả bảng giá (VD: từ công bố giá tháng của Sở Xây dựng) cho một khu vực.
    // Tất cả hoặc không: một dòng sai thì không lưu dòng nào.
    nhapBangGia({ dong, ...dau } = {}, nd) {
      kiemTraQuyenGia(dau, nd);
      const loi = [];
      kiemTraDauGia(dau, loi);
      if (!Array.isArray(dong) || dong.length === 0) loi.push('dong: bảng giá không có dòng nào');
      const hopLe = [];
      (Array.isArray(dong) ? dong : []).forEach((r, i) => {
        const tienTo = `Dòng ${i + 1}: `;
        const vt = repo.timVatTuTheoMa(String(r.ma_vat_tu ?? '').trim());
        if (!vt) loi.push(`${tienTo}mã vật tư "${r.ma_vat_tu ?? ''}" không có trong danh mục`);
        kiemTraDongGia(r, loi, tienTo);
        if (vt) hopLe.push({ ...dau, nguoi_dung_id: chuSoHuu(dau, nd), vat_tu_id: vt.id, gia: r.gia, nha_cung_cap: r.nha_cung_cap, nguon: r.ghi_chu ?? dau.nguon });
      });
      dongLoi(loi);
      giaoDich(db, () => hopLe.forEach((g) => repo.themGia(g)));
      return { soDong: hopLe.length };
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
