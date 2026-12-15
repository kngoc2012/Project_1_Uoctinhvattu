// US10 – Chi phí theo bóc tách cấu kiện (chế độ 2)
//   Tiền vật tư = Σ (số lượng mua × hệ số quy đổi × đơn giá)
//   Nhân công   = đơn giá nhân công / m² sàn × diện tích sàn × số tầng
//   Dự phòng    = (tiền vật tư + nhân công) × tỷ lệ dự phòng
//   Tổng cộng   = tiền vật tư + nhân công + dự phòng
// Hàm thuần (không đụng CSDL): đơn giá, tham số truyền vào để unit test dễ dàng.

// Thành tiền một dòng vật tư. Đơn giá tính theo đơn vị trong định mức (đồng/kg),
// còn số lượng đã quy ra đơn vị mua (bao) nên nhân lại hệ số: 17 bao × 50 kg × giá 1 kg.
// Tính theo số MUA (đã làm tròn lên) vì đó là số tiền chủ thầu thực trả.
export function thanhTien(vt, donGia) {
  if (donGia == null) return null; // chưa có giá: không âm thầm tính là 0
  return Math.round(vt.so_luong_mua * (vt.he_so_mua ?? 1) * donGia);
}

// Gắn đơn giá, thành tiền vào danh sách vật tư; trả về cả tổng tiền và các vật tư thiếu giá
export function tinhTienVatTu(dsVatTu, giaVatTu) {
  const vatTu = dsVatTu.map((vt) => {
    const gia = giaVatTu.get(vt.vat_tu_id) ?? null; // { gia, loai_gia, so_van_ban, ... } hoặc null
    return { ...vt, don_gia: gia?.gia ?? null, nguon_don_gia: gia, thanh_tien: thanhTien(vt, gia?.gia) };
  });
  return {
    vatTu,
    tongTien: vatTu.reduce((s, vt) => s + (vt.thanh_tien ?? 0), 0),
    thieuGia: vatTu.filter((vt) => vt.thanh_tien == null).map((vt) => vt.ten),
  };
}

/**
 * Tổng chi phí công trình.
 * @param d { tongVatTu, hangMuc: [{ id, ten, tongVatTu }], giaVatTu: Map<vat_tu_id, {gia,...}>,
 *            dienTichSan, soTang, nhanCongM2, tyLeDuPhong }
 */
export function tinhChiPhi({ tongVatTu, hangMuc = [], giaVatTu, dienTichSan, soTang, nhanCongM2, tyLeDuPhong = 0 }) {
  const { vatTu, tongTien: tienVatTu, thieuGia } = tinhTienVatTu(tongVatTu, giaVatTu);

  // Nhân công: cần diện tích sàn và số tầng của công trình (tab Thông tin)
  const coDienTich = dienTichSan > 0 && soTang > 0;
  const nhanCong = coDienTich && nhanCongM2 != null
    ? { dienTich: dienTichSan * soTang, donGia: nhanCongM2, soTien: Math.round(dienTichSan * soTang * nhanCongM2) }
    : null;

  const truocDuPhong = tienVatTu + (nhanCong?.soTien ?? 0);
  const duPhong = { tyLe: tyLeDuPhong, soTien: Math.round(truocDuPhong * tyLeDuPhong) };

  // Tiền vật tư theo từng hạng mục, để vẽ biểu đồ tỷ lệ
  const theoHangMuc = hangMuc.map((hm) => ({
    id: hm.id, ten: hm.ten, tien: tinhTienVatTu(hm.tongVatTu, giaVatTu).tongTien,
  }));

  return {
    vatTu, thieuGia, tienVatTu, nhanCong, duPhong,
    tongCong: truocDuPhong + duPhong.soTien,
    theoHangMuc,
  };
}
