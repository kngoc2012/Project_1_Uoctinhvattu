// Chế độ 1 – Ước tính nhanh theo m² (US04)
//   S_quy_doi = Σ S_i × k_i      Chi phí = S_quy_doi × Đơn giá/m²
// Hàm thuần (không đụng CSDL) để unit test dễ dàng; bảng hệ số và đơn giá truyền vào.
import { loiDauVao } from '../loi.js';
import {
  GOI, MUC, LOAI_MAI, LOAI_MONG,
  kiemTraDienTich, kiemTraKhongAm, kiemTraSoTang, kiemTraThuoc,
} from './kiemTra.js';

const TEN_MONG = { don: 'Móng đơn', bang: 'Móng băng', coc: 'Móng cọc', be: 'Móng bè' };
const TEN_MAI = { ton: 'Mái tôn', btct: 'Mái bê tông', ngoi: 'Mái ngói' };
const TEN_PHU = { san: 'Sân', ban_cong: 'Ban công', tum: 'Tum' };

const lamTron2 = (x) => Math.round(x * 100) / 100;

export function kiemTraDauVaoUocTinh(dv) {
  const loi = [];
  kiemTraDienTich(dv.dien_tich_san, loi);
  kiemTraSoTang(dv.so_tang, loi);
  kiemTraThuoc(dv.loai_mong, LOAI_MONG, 'loai_mong', loi);
  kiemTraThuoc(dv.loai_mai, LOAI_MAI, 'loai_mai', loi);
  kiemTraThuoc(dv.goi, GOI, 'goi', loi);
  kiemTraThuoc(dv.muc, MUC, 'muc', loi);
  for (const k of Object.keys(TEN_PHU)) {
    if (dv.phu?.[k] !== undefined) kiemTraKhongAm(dv.phu[k], `phu.${k}`, loi);
  }
  if (dv.don_gia_m2 != null && !(typeof dv.don_gia_m2 === 'number' && dv.don_gia_m2 > 0)) {
    loi.push('don_gia_m2: đơn giá riêng phải lớn hơn 0');
  }
  if (loi.length) throw loiDauVao(loi);
}

/**
 * @param dv   { dien_tich_san, so_tang, loai_mong, loai_mai, co_tang_ham, phu: { san, ban_cong, tum }, goi, muc,
 *               don_gia_m2? — giá riêng người dùng tự nhập, thay cho giá mặc định của gói/mức }
 * @param bang { heSo: { 'mong.bang': 0.5, ... }, donGiaM2: { 'xay_tho.pho_thong': 4000000, ... }, duPhong: 0.1 }
 */
export function uocTinhNhanh(dv, bang) {
  kiemTraDauVaoUocTinh(dv);
  const S = dv.dien_tich_san;
  const heSo = (nhom, loai) => {
    const k = bang.heSo[`${nhom}.${loai}`];
    if (k === undefined) throw loiDauVao([`Chưa có hệ số quy đổi cho ${nhom}.${loai}`]);
    return k;
  };

  const chiTiet = [];
  const them = (hang_muc, dien_tich, he_so) =>
    chiTiet.push({ hang_muc, dien_tich, he_so, quy_doi: lamTron2(dien_tich * he_so) });

  them(TEN_MONG[dv.loai_mong], S, heSo('mong', dv.loai_mong));
  if (dv.co_tang_ham) them('Tầng hầm', S, heSo('tang_ham', 'thuong'));
  them(`${dv.so_tang} tầng`, S * dv.so_tang, heSo('tang', 'thuong'));
  them(TEN_MAI[dv.loai_mai], S, heSo('mai', dv.loai_mai));
  for (const [k, ten] of Object.entries(TEN_PHU)) {
    const dienTich = dv.phu?.[k] ?? 0;
    if (dienTich > 0) them(ten, dienTich, heSo('phu', k));
  }

  const tongQuyDoi = lamTron2(chiTiet.reduce((s, r) => s + r.quy_doi, 0));
  const donGiaMacDinh = bang.donGiaM2[`${dv.goi}.${dv.muc}`];
  const laGiaRieng = dv.don_gia_m2 != null;
  if (donGiaMacDinh === undefined && !laGiaRieng) {
    throw loiDauVao([`Chưa có đơn giá/m² cho gói ${dv.goi}, mức ${dv.muc}`]);
  }
  const donGiaM2 = laGiaRieng ? dv.don_gia_m2 : donGiaMacDinh;

  const chiPhi = Math.round(tongQuyDoi * donGiaM2);
  const duPhong = Math.round(chiPhi * (bang.duPhong ?? 0));
  return {
    chiTiet,
    tongQuyDoi,
    donGiaM2,
    donGiaMacDinh: donGiaMacDinh ?? null,
    laGiaRieng,
    chiPhi,
    duPhong: { tyLe: bang.duPhong ?? 0, soTien: duPhong },
    tongCong: chiPhi + duPhong,
  };
}
