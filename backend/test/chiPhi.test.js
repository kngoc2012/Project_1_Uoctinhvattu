// Unit test US10 – chi phí theo bóc tách cấu kiện; giá theo công bố 11452/CB-SXD (Ninh Bình, khu vực 5)
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { thanhTien, tinhChiPhi } from '../src/services/chiPhi.js';

// Vật tư cần mua của 12 cột M250 (kết quả US09)
const XM = { vat_tu_id: 1, ten: 'Xi măng PCB30', so_luong_mua: 17, don_vi_mua: 'bao', he_so_mua: 50 };
const THEP = { vat_tu_id: 8, ten: 'Thép cốt bê tông', so_luong_mua: 320, don_vi_mua: 'kg', he_so_mua: 1 };
const NUOC = { vat_tu_id: 5, ten: 'Nước thi công', so_luong_mua: 0.46, don_vi_mua: 'm3', he_so_mua: 1000 };

const giaVatTu = new Map([
  [1, { gia: 1732, loai_gia: 'cong_bo', so_van_ban: '11452/CB-SXD' }], // đồng / kg
  [8, { gia: 16700, loai_gia: 'cong_bo', so_van_ban: '11452/CB-SXD' }], // đồng / kg
]);

describe('US10 – Thành tiền vật tư', () => {
  it('Xi măng: 17 bao × 50 kg × 1.732 đ/kg = 1.472.200 đ', () => {
    assert.equal(thanhTien(XM, 1732), 1472200);
  });

  it('Chưa có giá thì trả về null, không tính là 0', () => {
    assert.equal(thanhTien(NUOC, null), null);
  });
});

describe('US10 – Tổng chi phí', () => {
  const kq = tinhChiPhi({
    tongVatTu: [XM, NUOC, THEP],
    hangMuc: [{ id: 1, ten: 'Tầng 1', tongVatTu: [XM, THEP] }, { id: 2, ten: 'Tầng 2', tongVatTu: [XM] }],
    giaVatTu, dienTichSan: 100, soTang: 3, nhanCongM2: 1500000, tyLeDuPhong: 0.1,
  });

  it('Tiền vật tư = xi măng 1.472.200 + thép 320 × 16.700 = 6.816.200 đ', () => {
    assert.equal(kq.tienVatTu, 6816200);
    assert.equal(kq.vatTu.find((v) => v.vat_tu_id === 8).thanh_tien, 5344000);
  });

  it('Vật tư thiếu giá được liệt kê để báo người dùng', () => {
    assert.deepEqual(kq.thieuGia, ['Nước thi công']);
  });

  it('Nhân công = 1.500.000 đ/m² × 100 m² × 3 tầng = 450 triệu', () => {
    assert.equal(kq.nhanCong.dienTich, 300);
    assert.equal(kq.nhanCong.soTien, 450000000);
  });

  it('Dự phòng 10% tính trên vật tư + nhân công; tổng cộng khớp tính tay', () => {
    assert.equal(kq.duPhong.soTien, 45681620); // (6.816.200 + 450.000.000) × 10%
    assert.equal(kq.tongCong, 502497820);
  });

  it('Tiền vật tư theo hạng mục (dùng cho biểu đồ)', () => {
    assert.deepEqual(kq.theoHangMuc.map((h) => [h.ten, h.tien]), [['Tầng 1', 6816200], ['Tầng 2', 1472200]]);
  });

  it('Công trình chưa nhập diện tích sàn, số tầng thì chưa tính nhân công', () => {
    const k = tinhChiPhi({ tongVatTu: [XM], giaVatTu, nhanCongM2: 1500000, tyLeDuPhong: 0.1 });
    assert.equal(k.nhanCong, null);
    assert.equal(k.tongCong, 1472200 + 147220);
  });
});
