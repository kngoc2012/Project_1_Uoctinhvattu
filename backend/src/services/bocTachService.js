// US05–US08 – Hạng mục, cấu kiện và bóc tách khối lượng, vật tư của cả công trình
import { giaoDich } from '../db.js';
import { LoiNghiepVu, khongTimThay, loiDauVao } from '../loi.js';
import { bocTachRepo } from '../repositories/bocTachRepo.js';
import { chiDuocXem, congTrinhService } from './congTrinhService.js';
import { bocTachCauKien, congDonVatTu, kiemTraCauKien } from './khoiLuong.js';

const CHI_XEM = 'Công trình đã hoàn thành hoặc lưu trữ, chỉ được xem';

const soHoacNull = (v) => (v === '' || v == null ? null : Number(v));

// Chuẩn hóa dữ liệu cấu kiện gửi lên (số dạng chuỗi, giá trị mặc định)
function chuanHoaCauKien(d) {
  return {
    loai: d.loai,
    ten: typeof d.ten === 'string' ? d.ten.trim() : d.ten,
    dai: soHoacNull(d.dai),
    rong: soHoacNull(d.rong),
    cao: d.loai === 'hoan_thien' ? null : soHoacNull(d.cao),
    so_luong: d.so_luong == null ? 1 : Number(d.so_luong),
    cong_tac_id: soHoacNull(d.cong_tac_id),
    ham_luong_thep: soHoacNull(d.ham_luong_thep),
    dien_tich_tru: soHoacNull(d.dien_tich_tru) ?? 0,
  };
}

export function bocTachService(db) {
  const repo = bocTachRepo(db);
  const congTrinh = congTrinhService(db);

  const congTrinhSuaDuoc = (id, nguoiDungId) => {
    const ct = congTrinh.lay(id, nguoiDungId);
    if (chiDuocXem(ct.trang_thai)) throw new LoiNghiepVu(409, CHI_XEM);
    return ct;
  };

  const layHangMuc = (id, nguoiDungId, deSua = true) => {
    const hm = repo.layHangMuc(id, nguoiDungId);
    if (!hm) throw khongTimThay('hạng mục');
    if (deSua && chiDuocXem(hm.trang_thai)) throw new LoiNghiepVu(409, CHI_XEM);
    return hm;
  };

  const layCauKien = (id, nguoiDungId) => {
    const ck = repo.layCauKien(id, nguoiDungId);
    if (!ck) throw khongTimThay('cấu kiện');
    if (chiDuocXem(ck.trang_thai)) throw new LoiNghiepVu(409, CHI_XEM);
    return ck;
  };

  const kiemTra = (ck) => {
    const loi = kiemTraCauKien(ck, repo.bangDinhMuc().congTac.get(ck.cong_tac_id));
    if (loi.length) throw loiDauVao(loi);
  };

  const kiemTraTen = (ten) => {
    if (typeof ten !== 'string' || !ten.trim()) throw loiDauVao(['ten: không được để trống']);
    return ten.trim();
  };

  return {
    // ===== Hạng mục =====
    danhSachHangMuc(congTrinhId, nguoiDungId) {
      congTrinh.lay(congTrinhId, nguoiDungId);
      return repo.hangMucCuaCongTrinh(congTrinhId);
    },

    themHangMuc(congTrinhId, nguoiDungId, { ten } = {}) {
      congTrinhSuaDuoc(congTrinhId, nguoiDungId);
      const id = repo.themHangMuc(congTrinhId, kiemTraTen(ten));
      return repo.hangMucCuaCongTrinh(congTrinhId).find((h) => h.id === id);
    },

    suaHangMuc(id, nguoiDungId, { ten, thu_tu } = {}) {
      const hm = layHangMuc(id, nguoiDungId);
      repo.suaHangMuc(id, { ten: ten === undefined ? undefined : kiemTraTen(ten), thu_tu });
      return repo.hangMucCuaCongTrinh(hm.cong_trinh_id).find((h) => h.id === id);
    },

    xoaHangMuc(id, nguoiDungId) {
      layHangMuc(id, nguoiDungId);
      repo.xoaHangMuc(id);
    },

    // US08 – sao chép cả tầng
    saoChepHangMuc(id, nguoiDungId, { ten } = {}) {
      const hm = layHangMuc(id, nguoiDungId);
      const tenMoi = ten === undefined ? `${hm.ten} (bản sao)` : kiemTraTen(ten);
      const moiId = giaoDich(db, () => repo.saoChepHangMuc(id, tenMoi));
      return repo.hangMucCuaCongTrinh(hm.cong_trinh_id).find((h) => h.id === moiId);
    },

    // ===== Cấu kiện =====
    themCauKien(hangMucId, nguoiDungId, d = {}) {
      layHangMuc(hangMucId, nguoiDungId);
      const ck = chuanHoaCauKien(d);
      kiemTra(ck);
      return repo.layCauKien(repo.themCauKien(hangMucId, ck), nguoiDungId);
    },

    suaCauKien(id, nguoiDungId, d = {}) {
      const cu = layCauKien(id, nguoiDungId);
      const ck = chuanHoaCauKien({ ...cu, ...d });
      kiemTra(ck);
      repo.suaCauKien(id, ck);
      return repo.layCauKien(id, nguoiDungId);
    },

    xoaCauKien(id, nguoiDungId) {
      layCauKien(id, nguoiDungId);
      repo.xoaCauKien(id);
    },

    // US08 – nhân bản cấu kiện
    nhanBanCauKien(id, nguoiDungId) {
      layCauKien(id, nguoiDungId);
      return repo.layCauKien(repo.nhanBanCauKien(id), nguoiDungId);
    },

    // US07 – bóc tách cả công trình: theo cấu kiện, cộng theo hạng mục và toàn công trình (chưa tính hao hụt)
    bocTach(congTrinhId, nguoiDungId) {
      congTrinh.lay(congTrinhId, nguoiDungId);
      const bang = repo.bangDinhMuc(nguoiDungId);
      const cauKien = repo.cauKienCuaCongTrinh(congTrinhId);

      const hangMuc = repo.hangMucCuaCongTrinh(congTrinhId).map((hm) => {
        const ds = cauKien
          .filter((ck) => ck.hang_muc_id === hm.id)
          .map((ck) => ({ ...ck, ten_cong_tac: bang.congTac.get(ck.cong_tac_id)?.ten, ...bocTachCauKien(ck, bang) }));
        return { ...hm, cauKien: ds, tongVatTu: congDonVatTu(ds.map((ck) => ck.vatTu)) };
      });

      // Các công tác trong công trình đang tính theo định mức riêng, để giao diện báo cho người dùng
      const idDung = new Set(hangMuc.flatMap((hm) => hm.cauKien.flatMap((ck) => ck.khoiLuong.map((k) => k.cong_tac_id))));
      const dinhMucRieng = [...idDung].filter((id) => bang.congTacCoRieng.has(id)).map((id) => bang.congTac.get(id).ten);

      return { hangMuc, tongVatTu: congDonVatTu(hangMuc.map((hm) => hm.tongVatTu)), dinhMucRieng };
    },
  };
}
