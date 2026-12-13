// Unit test chế độ 2 – Bóc tách theo cấu kiện (US07, R3, R4); đối chiếu ví dụ tính tay trong báo cáo
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { bocTachCauKien, congDonVatTu, khoiLuongCauKien, kiemTraCauKien, soLuongMua, tyLeHaoHut } from '../src/services/khoiLuong.js';

const CT = {
  BT_M250: { id: 1, ma: 'BT_M250', ten: 'Bê tông M250 đá 1x2', don_vi: 'm3', nhom: 'be_tong' },
  XAY: { id: 2, ma: 'XAY_GACH_DAC', ten: 'Xây tường gạch đặc', don_vi: 'm3', nhom: 'xay' },
  TRAT: { id: 3, ma: 'TRAT_TUONG', ten: 'Trát tường', don_vi: 'm2', nhom: 'hoan_thien' },
  THEP: { id: 4, ma: 'COT_THEP', ten: 'Cốt thép', don_vi: 'kg', nhom: 'cot_thep' },
  VK: { id: 5, ma: 'VAN_KHUON', ten: 'Ván khuôn', don_vi: 'm2', nhom: 'van_khuon' },
};
// Thông tin mua và tỷ lệ hao hụt của vật tư (giống backend/db/seed/vat-tu.csv)
const MUA = {
  XM: { ty_le_hao_hut: 0.01, don_vi_mua: 'bao', he_so_mua: 50 },
  CAT_VANG: { ty_le_hao_hut: 0.02, don_vi_mua: 'm3', he_so_mua: 1 },
  CAT_DEN: { ty_le_hao_hut: 0.035, don_vi_mua: 'm3', he_so_mua: 1 },
  DA: { ty_le_hao_hut: 0.03, don_vi_mua: 'm3', he_so_mua: 1 },
  NUOC: { ty_le_hao_hut: 0, don_vi_mua: 'm3', he_so_mua: 1000 },
  GACH: { ty_le_hao_hut: 0.015, don_vi_mua: 'vien', he_so_mua: 1 },
  THEP: { ty_le_hao_hut: 0.02, don_vi_mua: 'kg', he_so_mua: 1 },
  VAN: { ty_le_hao_hut: 0, don_vi_mua: 'm2', he_so_mua: 1 },
};
const vt = (vat_tu_id, ma, don_vi, so_luong, da_gom_hao_hut = 0) =>
  ({ vat_tu_id, ma_vat_tu: ma, ten_vat_tu: ma, don_vi, so_luong, da_gom_hao_hut, ...MUA[ma] });
const bang = {
  congTac: new Map(Object.values(CT).map((c) => [c.id, c])),
  dinhMuc: new Map([
    // Định mức theo Phụ lục VII Thông tư 38/2026 (giống backend/db/seed/dinh-muc.csv)
    [1, [vt(10, 'XM', 'kg', 372), vt(11, 'CAT_VANG', 'm3', 0.486), vt(12, 'DA', 'm3', 0.793), vt(13, 'NUOC', 'lit', 191)]],
    [2, [vt(14, 'GACH', 'vien', 542), vt(10, 'XM', 'kg', 97.15), vt(15, 'CAT_DEN', 'm3', 0.3219)]],
    // Trát: định mức vữa đã gồm hao hụt thi công
    [3, [vt(10, 'XM', 'kg', 5.695, 1), vt(15, 'CAT_DEN', 'm3', 0.01887, 1)]],
    [4, [vt(16, 'THEP', 'kg', 1)]],
    [5, [vt(17, 'VAN', 'm2', 1)]],
  ]),
  idCotThep: 4,
  idVanKhuon: 5,
  haoHutVuaBeTong: 0.025, // tham số HAO_HUT_VUA_BE_TONG
};

const cot12 = { loai: 'cot', ten: 'Cột C1', dai: 0.22, rong: 0.22, cao: 3.6, so_luong: 12, cong_tac_id: 1, ham_luong_thep: 150 };
const tim = (ds, ma) => ds.find((x) => x.ma === ma);

describe('Khối lượng theo loại cấu kiện', () => {
  it('Ví dụ báo cáo: 12 cột 22×22 cm, cao 3,6 m → ≈ 2,09 m³ bê tông', () => {
    const kl = khoiLuongCauKien(cot12);
    assert.equal(kl.chinh, 2.0909);
    assert.equal(kl.vanKhuon, 38.016); // 2 × (0,22 + 0,22) × 3,6 × 12
    assert.equal(kl.thep, 313.63); // 2,09088 × 150 kg/m³ (tính trên số chưa làm tròn)
  });

  it('Dầm: ván khuôn gồm đáy và 2 thành', () => {
    const kl = khoiLuongCauKien({ loai: 'dam', dai: 4.5, rong: 0.22, cao: 0.3, so_luong: 8 });
    assert.equal(kl.chinh, 2.376);
    assert.equal(kl.vanKhuon, 29.52); // (0,22 + 2×0,3) × 4,5 × 8
  });

  it('Sàn: ván khuôn là diện tích đáy', () => {
    const kl = khoiLuongCauKien({ loai: 'san', dai: 5, rong: 20, cao: 0.1, so_luong: 1 });
    assert.equal(kl.chinh, 10);
    assert.equal(kl.vanKhuon, 100);
  });

  it('Tường 220 dài 20 m, cao 3,3 m, trừ cửa 6 m² → 13,2 m³ xây, không có thép, ván khuôn', () => {
    const kl = khoiLuongCauKien({ loai: 'tuong', dai: 20, cao: 3.3, rong: 0.22, so_luong: 1, dien_tich_tru: 6 });
    assert.equal(kl.chinh, 13.2);
    assert.equal(kl.vanKhuon, 0);
    assert.equal(kl.thep, 0);
  });

  it('Hoàn thiện: diện tích trừ phần cửa', () => {
    assert.equal(khoiLuongCauKien({ loai: 'hoan_thien', dai: 20, rong: 3.3, so_luong: 2, dien_tich_tru: 6 }).chinh, 120);
  });
});

describe('Bóc tách ra vật tư', () => {
  it('12 cột M250 → ≈ 778 kg xi măng, 1,02 m³ cát, 1,66 m³ đá (khớp ví dụ tính tay)', () => {
    const { khoiLuong, vatTu } = bocTachCauKien(cot12, bang);
    assert.deepEqual(khoiLuong.map((k) => k.ma), ['BT_M250', 'VAN_KHUON', 'COT_THEP']);
    assert.equal(tim(vatTu, 'XM').so_luong, 777.815); // 2,0909 × 372
    assert.equal(tim(vatTu, 'CAT_VANG').so_luong, 1.016);
    assert.equal(tim(vatTu, 'DA').so_luong, 1.658);
    assert.equal(tim(vatTu, 'THEP').so_luong, 313.63);
    assert.equal(tim(vatTu, 'VAN').so_luong, 38.016);
  });

  it('Không nhập hàm lượng thép thì không tính thép', () => {
    const { khoiLuong } = bocTachCauKien({ ...cot12, ham_luong_thep: null }, bang);
    assert.ok(!tim(khoiLuong, 'COT_THEP'));
  });

  it('Tường gạch: số viên gạch = m³ xây × 542', () => {
    const { vatTu } = bocTachCauKien({ loai: 'tuong', ten: 'T', dai: 20, cao: 3.3, rong: 0.22, so_luong: 1, dien_tich_tru: 6, cong_tac_id: 2 }, bang);
    assert.equal(tim(vatTu, 'GACH').so_luong, 7154.4); // 13,2 m³ × 542
  });

  it('Cộng dồn xi măng từ nhiều cấu kiện', () => {
    const a = bocTachCauKien(cot12, bang).vatTu;
    const b = bocTachCauKien({ loai: 'hoan_thien', ten: 'Trát', dai: 10, rong: 3, so_luong: 1, cong_tac_id: 3 }, bang).vatTu;
    assert.equal(tim(congDonVatTu([a, b]), 'XM').so_luong, 948.665); // 777,815 + 30 m² trát × 5,695
  });
});

describe('US09 – Hao hụt và số lượng cần mua', () => {
  it('Tỷ lệ hao hụt: bê tông cộng cả hao hụt vữa 2,5% và hao hụt vật tư', () => {
    assert.equal(tyLeHaoHut({ laCongTacBeTong: true, haoHutVuaBeTong: 0.025, tyLeVatTu: 0.01 }), 0.03525); // 1,025 × 1,01 − 1
    assert.equal(tyLeHaoHut({ laCongTacBeTong: false, haoHutVuaBeTong: 0.025, tyLeVatTu: 0.015 }), 0.015); // xây: chỉ hao hụt gạch
    assert.equal(tyLeHaoHut({ laCongTacBeTong: false, tyLeVatTu: 0.01, daGomHaoHut: true }), 0); // trát: đã gồm
  });

  it('Quy ra đơn vị mua và luôn làm tròn lên', () => {
    assert.equal(soLuongMua(805.233, 'bao', 50), 17); // 16,1 bao → 17 bao
    assert.equal(soLuongMua(800, 'bao', 50), 16); // vừa đủ 16 bao thì không làm tròn thêm
    assert.equal(soLuongMua(1.0624, 'm3', 1), 1.07); // m³ làm tròn lên 0,01
    assert.equal(soLuongMua(458.4, 'm3', 1000), 0.46); // 458,4 lít nước → 0,46 m³
  });

  it('12 cột M250: 777,8 kg xi măng + hao hụt 3,525% → 805,2 kg → 17 bao', () => {
    const xm = tim(congDonVatTu([bocTachCauKien(cot12, bang).vatTu]), 'XM');
    assert.equal(xm.so_luong, 777.815);
    assert.equal(xm.hao_hut, 27.418); // 777,815 × 0,03525
    assert.equal(xm.can_mua, 805.233);
    assert.equal(xm.so_luong_mua, 17);
    assert.equal(xm.don_vi_mua, 'bao');
  });

  it('Thép, ván khuôn: chỉ cộng hao hụt của vật tư, không cộng hao hụt vữa bê tông', () => {
    const ds = congDonVatTu([bocTachCauKien(cot12, bang).vatTu]);
    assert.equal(tim(ds, 'THEP').can_mua, 319.903); // 313,63 × 1,02
    assert.equal(tim(ds, 'THEP').so_luong_mua, 320);
    assert.equal(tim(ds, 'VAN').hao_hut, 0);
  });

  it('Tường gạch: 7154,4 viên + 1,5% → mua 7262 viên', () => {
    const ds = congDonVatTu([bocTachCauKien({ loai: 'tuong', ten: 'T', dai: 20, cao: 3.3, rong: 0.22, so_luong: 1, dien_tich_tru: 6, cong_tac_id: 2 }, bang).vatTu]);
    assert.equal(tim(ds, 'GACH').can_mua, 7261.716);
    assert.equal(tim(ds, 'GACH').so_luong_mua, 7262);
  });

  it('Trát đã gồm hao hụt: không cộng thêm; cộng dồn với cột vẫn đúng', () => {
    const trat = bocTachCauKien({ loai: 'hoan_thien', ten: 'Trát', dai: 10, rong: 3, so_luong: 1, cong_tac_id: 3 }, bang).vatTu;
    assert.equal(tim(congDonVatTu([trat]), 'XM').hao_hut, 0);
    const tong = tim(congDonVatTu([bocTachCauKien(cot12, bang).vatTu, trat]), 'XM');
    assert.equal(tong.so_luong, 948.665);
    assert.equal(tong.hao_hut, 27.418); // chỉ phần của cột
    assert.equal(tong.so_luong_mua, 20); // 976,083 kg → 19,5 bao → 20 bao
  });
});

describe('R3, R4 – kiểm tra dữ liệu cấu kiện', () => {
  const loiCua = (ck, ct = CT.BT_M250) => kiemTraCauKien(ck, ct);

  it('Cấu kiện hợp lệ không có lỗi', () => {
    assert.deepEqual(loiCua({ ...cot12 }), []);
  });

  it('R3: kích thước bằng 0 hoặc âm, số lượng 0 bị chặn', () => {
    assert.equal(loiCua({ ...cot12, cao: 0 }).length, 1);
    assert.equal(loiCua({ ...cot12, dai: -0.2 }).length, 1);
    assert.equal(loiCua({ ...cot12, so_luong: 0 }).length, 1);
    assert.equal(loiCua({ ...cot12, so_luong: 1.5 }).length, 1);
  });

  it('R4: cửa 6 m² trên tường 66 m² hợp lệ; cửa 66 hoặc 70 m² bị chặn', () => {
    const tuong = { loai: 'tuong', ten: 'T', dai: 20, cao: 3.3, rong: 0.22, so_luong: 1, cong_tac_id: 2 };
    assert.deepEqual(loiCua({ ...tuong, dien_tich_tru: 6 }, CT.XAY), []);
    assert.equal(loiCua({ ...tuong, dien_tich_tru: 66 }, CT.XAY).length, 1);
    assert.equal(loiCua({ ...tuong, dien_tich_tru: 70 }, CT.XAY).length, 1);
  });

  it('Công tác không đúng loại cấu kiện bị chặn (cột dùng công tác xây)', () => {
    assert.equal(loiCua({ ...cot12 }, CT.XAY).length, 1);
  });

  it('Hoàn thiện không cần chiều cao', () => {
    assert.deepEqual(loiCua({ loai: 'hoan_thien', ten: 'Trát', dai: 10, rong: 3, so_luong: 1 }, CT.TRAT), []);
  });
});
