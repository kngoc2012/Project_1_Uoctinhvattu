// Các luật kiểm tra dữ liệu dùng chung (đánh số theo báo cáo, Mục 6)

export const LOAI_MONG = ['don', 'bang', 'coc', 'be'];
export const LOAI_MAI = ['ton', 'btct', 'ngoi'];
export const GOI = ['xay_tho', 'tron_goi'];
export const MUC = ['pho_thong', 'kha', 'cao_cap'];

const laSo = (v) => typeof v === 'number' && Number.isFinite(v);

// R1: diện tích sàn > 0 và <= 1000 m2
export function kiemTraDienTich(v, loi, truong = 'dien_tich_san') {
  if (!laSo(v) || v <= 0 || v > 1000) loi.push(`${truong}: diện tích sàn phải lớn hơn 0 và không quá 1000 m²`);
}

// R1: số tầng là số nguyên từ 1 đến 5
export function kiemTraSoTang(v, loi) {
  if (!Number.isInteger(v) || v < 1 || v > 5) loi.push('so_tang: số tầng phải là số nguyên từ 1 đến 5');
}

export function kiemTraThuoc(v, danhSach, truong, loi) {
  if (!danhSach.includes(v)) loi.push(`${truong}: phải là một trong ${danhSach.join(', ')}`);
}

export function kiemTraKhongAm(v, truong, loi) {
  if (!laSo(v) || v < 0) loi.push(`${truong}: phải là số không âm`);
}
