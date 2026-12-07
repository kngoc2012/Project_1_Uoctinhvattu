// Chế độ 2 – Bóc tách theo cấu kiện (US07)
//   Khối lượng cấu kiện × Định mức = Vật tư
// Hàm thuần (không đụng CSDL); bảng công tác, định mức truyền vào để unit test dễ dàng.
//
// Quy ước kích thước (đơn vị mét) theo loại cấu kiện:
//   mong       dai × rong × cao                 (dài, rộng, cao của móng / đài)
//   cot        dai × rong × cao                 (2 cạnh tiết diện, chiều cao)
//   dam        dai = chiều dài, rong = bề rộng b, cao = chiều cao h
//   san        dai × rong × cao                 (cao = độ dày sàn)
//   tuong      dai = chiều dài, cao = chiều cao, rong = độ dày; trừ diện tích cửa
//   hoan_thien dai × rong (m²); trừ diện tích cửa / lỗ mở

export const LOAI_CAU_KIEN = ['mong', 'cot', 'dam', 'san', 'tuong', 'hoan_thien'];

// Nhóm công tác hợp lệ cho từng loại cấu kiện
export const NHOM_THEO_LOAI = {
  mong: 'be_tong', cot: 'be_tong', dam: 'be_tong', san: 'be_tong', tuong: 'xay', hoan_thien: 'hoan_thien',
};

const laBeTong = (loai) => NHOM_THEO_LOAI[loai] === 'be_tong';
const laSoDuong = (v) => typeof v === 'number' && Number.isFinite(v) && v > 0;
const lamTron = (x, so = 4) => Math.round(x * 10 ** so) / 10 ** so;

// Diện tích mặt dùng để kiểm tra phần trừ (R4)
const dienTichMat = (ck) => (ck.loai === 'tuong' ? ck.dai * ck.cao : ck.dai * ck.rong);

// R3, R4 và sự phù hợp giữa loại cấu kiện với công tác
export function kiemTraCauKien(ck, congTac) {
  const loi = [];
  if (!LOAI_CAU_KIEN.includes(ck.loai)) loi.push(`loai: phải là một trong ${LOAI_CAU_KIEN.join(', ')}`);
  if (typeof ck.ten !== 'string' || !ck.ten.trim()) loi.push('ten: không được để trống');
  if (!laSoDuong(ck.dai)) loi.push('dai: kích thước phải lớn hơn 0');
  if (!laSoDuong(ck.rong)) loi.push('rong: kích thước phải lớn hơn 0');
  if (ck.loai !== 'hoan_thien' && !laSoDuong(ck.cao)) loi.push('cao: kích thước phải lớn hơn 0');
  if (!Number.isInteger(ck.so_luong) || ck.so_luong < 1) loi.push('so_luong: phải là số nguyên lớn hơn 0');
  if (ck.ham_luong_thep != null && !(typeof ck.ham_luong_thep === 'number' && ck.ham_luong_thep >= 0)) {
    loi.push('ham_luong_thep: phải là số không âm');
  }

  if (!congTac) loi.push('cong_tac_id: không tồn tại');
  else if (LOAI_CAU_KIEN.includes(ck.loai) && congTac.nhom !== NHOM_THEO_LOAI[ck.loai]) {
    loi.push(`cong_tac_id: "${congTac.ten}" không dùng cho loại cấu kiện này`);
  }

  const tru = ck.dien_tich_tru ?? 0;
  if (typeof tru !== 'number' || tru < 0) loi.push('dien_tich_tru: phải là số không âm');
  else if (tru > 0 && ['tuong', 'hoan_thien'].includes(ck.loai) && laSoDuong(ck.dai) && tru >= dienTichMat(ck)) {
    loi.push('dien_tich_tru: diện tích cửa phải nhỏ hơn diện tích mặt'); // R4
  }
  return loi;
}

// Khối lượng chính (theo đơn vị công tác), ván khuôn (m²), cốt thép (kg)
export function khoiLuongCauKien(ck) {
  const n = ck.so_luong;
  const { dai: d, rong: r, cao: c } = ck;
  const tru = ck.dien_tich_tru ?? 0;
  let chinh = 0;
  let vanKhuon = 0;

  switch (ck.loai) {
    case 'mong':
    case 'cot':
      chinh = d * r * c;
      vanKhuon = 2 * (d + r) * c; // 4 mặt bên
      break;
    case 'dam':
      chinh = d * r * c;
      vanKhuon = (r + 2 * c) * d; // đáy + 2 thành
      break;
    case 'san':
      chinh = d * r * c;
      vanKhuon = d * r; // đáy sàn
      break;
    case 'tuong':
      chinh = (d * c - tru) * r; // m³ xây
      break;
    case 'hoan_thien':
      chinh = d * r - tru; // m²
      break;
  }

  chinh *= n;
  vanKhuon *= n;
  const thep = laBeTong(ck.loai) ? chinh * (ck.ham_luong_thep ?? 0) : 0;
  return { chinh: lamTron(chinh), vanKhuon: lamTron(vanKhuon), thep: lamTron(thep, 2) };
}

/**
 * Bóc tách một cấu kiện ra khối lượng các công tác và vật tư (chưa cộng hao hụt).
 * @param bang { congTac: Map<id, {id, ma, ten, don_vi, nhom}>, dinhMuc: Map<congTacId, [{vat_tu_id, ma_vat_tu, ten_vat_tu, don_vi, so_luong}]>,
 *               idCotThep, idVanKhuon }
 */
export function bocTachCauKien(ck, bang) {
  const kl = khoiLuongCauKien(ck);
  const cacCongTac = [{ congTac: bang.congTac.get(ck.cong_tac_id), khoi_luong: kl.chinh }];
  if (laBeTong(ck.loai)) {
    if (kl.vanKhuon > 0 && bang.idVanKhuon) cacCongTac.push({ congTac: bang.congTac.get(bang.idVanKhuon), khoi_luong: kl.vanKhuon });
    if (kl.thep > 0 && bang.idCotThep) cacCongTac.push({ congTac: bang.congTac.get(bang.idCotThep), khoi_luong: kl.thep });
  }

  const khoiLuong = cacCongTac
    .filter((x) => x.congTac)
    .map(({ congTac, khoi_luong }) => ({
      cong_tac_id: congTac.id, ma: congTac.ma, ten: congTac.ten, don_vi: congTac.don_vi, khoi_luong,
    }));

  const vatTu = congDonVatTu(
    khoiLuong.map((k) =>
      (bang.dinhMuc.get(k.cong_tac_id) ?? []).map((dm) => ({
        vat_tu_id: dm.vat_tu_id, ma: dm.ma_vat_tu, ten: dm.ten_vat_tu, don_vi: dm.don_vi,
        so_luong: k.khoi_luong * dm.so_luong,
      }))
    )
  );
  return { khoiLuong, vatTu };
}

// Cộng dồn nhiều danh sách vật tư theo vat_tu_id
export function congDonVatTu(danhSachCacNhom) {
  const tong = new Map();
  for (const vt of danhSachCacNhom.flat()) {
    const cu = tong.get(vt.vat_tu_id);
    if (cu) cu.so_luong += vt.so_luong;
    else tong.set(vt.vat_tu_id, { ...vt });
  }
  return [...tong.values()]
    .map((vt) => ({ ...vt, so_luong: lamTron(vt.so_luong, 3) }))
    .sort((a, b) => a.vat_tu_id - b.vat_tu_id);
}
