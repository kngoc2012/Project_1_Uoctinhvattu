// Unit test chế độ 1 – Ước tính nhanh theo m² (R1, R2 trong báo cáo)
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { uocTinhNhanh } from '../src/services/uocTinhNhanh.js';

const bang = {
  heSo: {
    'mong.don': 0.3, 'mong.bang': 0.5, 'mong.coc': 0.4, 'mong.be': 0.35,
    'mai.ton': 0.3, 'mai.btct': 0.5, 'mai.ngoi': 0.7,
    'tang.thuong': 1.0, 'tang_ham.thuong': 1.3,
    'phu.san': 0.1, 'phu.ban_cong': 0.1, 'phu.tum': 0.1,
  },
  donGiaM2: { 'xay_tho.pho_thong': 4_000_000, 'tron_goi.kha': 8_500_000 },
  duPhong: 0.1,
};

const nhaMau = {
  dien_tich_san: 100, so_tang: 3, loai_mong: 'bang', loai_mai: 'btct', goi: 'xay_tho', muc: 'pho_thong',
};

const loiDauVao = (fn) => assert.throws(fn, (e) => e.status === 400);

describe('Ước tính nhanh – ví dụ trong báo cáo', () => {
  it('Nhà 100 m², 3 tầng, móng băng, mái BTCT: 400 m² quy đổi × 4 triệu = 1,6 tỷ', () => {
    const kq = uocTinhNhanh(nhaMau, bang);
    assert.deepEqual(kq.chiTiet.map((r) => r.quy_doi), [50, 300, 50]);
    assert.equal(kq.tongQuyDoi, 400);
    assert.equal(kq.chiPhi, 1_600_000_000);
    assert.equal(kq.duPhong.soTien, 160_000_000);
    assert.equal(kq.tongCong, 1_760_000_000);
  });

  it('Đổi sang mái tôn (30%) thì còn 380 m², 1,52 tỷ', () => {
    const kq = uocTinhNhanh({ ...nhaMau, loai_mai: 'ton' }, bang);
    assert.equal(kq.tongQuyDoi, 380);
    assert.equal(kq.chiPhi, 1_520_000_000);
  });

  it('Tầng hầm cộng thêm 130% diện tích sàn', () => {
    const kq = uocTinhNhanh({ ...nhaMau, co_tang_ham: true }, bang);
    assert.equal(kq.tongQuyDoi, 530);
    assert.ok(kq.chiTiet.some((r) => r.hang_muc === 'Tầng hầm' && r.quy_doi === 130));
  });

  it('Sân, ban công, tum tính 10% diện tích của từng phần', () => {
    const kq = uocTinhNhanh({ ...nhaMau, phu: { san: 20, ban_cong: 10, tum: 15 } }, bang);
    assert.equal(kq.tongQuyDoi, 404.5);
  });

  it('R2 – hệ số móng theo bảng quyết định (móng đơn 30%, móng cọc 40%)', () => {
    assert.equal(uocTinhNhanh({ ...nhaMau, loai_mong: 'don' }, bang).chiTiet[0].quy_doi, 30);
    assert.equal(uocTinhNhanh({ ...nhaMau, loai_mong: 'coc' }, bang).chiTiet[0].quy_doi, 40);
    const be = uocTinhNhanh({ ...nhaMau, loai_mong: 'be' }, bang).chiTiet[0];
    assert.equal(be.hang_muc, 'Móng bè');
    assert.equal(be.quy_doi, 35);
  });
});

describe('R1 – giá trị biên diện tích và số tầng', () => {
  it('Diện tích 1000 m² hợp lệ; 0 và 1000,01 bị chặn', () => {
    assert.doesNotThrow(() => uocTinhNhanh({ ...nhaMau, dien_tich_san: 1000 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, dien_tich_san: 0 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, dien_tich_san: 1000.01 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, dien_tich_san: -5 }, bang));
  });

  it('Số tầng 1 và 5 hợp lệ; 0, 6 và 2,5 bị chặn', () => {
    assert.doesNotThrow(() => uocTinhNhanh({ ...nhaMau, so_tang: 1 }, bang));
    assert.doesNotThrow(() => uocTinhNhanh({ ...nhaMau, so_tang: 5 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, so_tang: 0 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, so_tang: 6 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, so_tang: 2.5 }, bang));
  });

  it('Loại móng, mái, gói không hợp lệ bị chặn', () => {
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, loai_mong: 'abc' }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, goi: 'abc' }, bang));
  });

  it('Diện tích phần phụ âm bị chặn', () => {
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, phu: { ban_cong: -1 } }, bang));
  });

  it('Đơn giá riêng thay cho giá mặc định; vẫn trả về giá mặc định để so sánh', () => {
    const kq = uocTinhNhanh({ ...nhaMau, don_gia_m2: 4_500_000 }, bang);
    assert.equal(kq.chiPhi, 1_800_000_000);
    assert.equal(kq.laGiaRieng, true);
    assert.equal(kq.donGiaMacDinh, 4_000_000);
    assert.equal(uocTinhNhanh(nhaMau, bang).laGiaRieng, false);
  });

  it('Đơn giá riêng bằng 0 hoặc âm bị chặn', () => {
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, don_gia_m2: 0 }, bang));
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, don_gia_m2: -1 }, bang));
  });

  it('Thiếu đơn giá cho gói/mức đã chọn thì báo lỗi rõ ràng', () => {
    loiDauVao(() => uocTinhNhanh({ ...nhaMau, goi: 'tron_goi', muc: 'cao_cap' }, bang));
  });
});
