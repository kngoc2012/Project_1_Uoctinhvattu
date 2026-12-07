// Test API Sprint 1 trên một CSDL tạm (không đụng tới db/app.db)
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { taoCsdl } from '../db/init-db.mjs';
import { taoApp } from '../src/app.js';
import { moCsdl } from '../src/db.js';

let server, db, base, token;
const thuMuc = mkdtempSync(join(tmpdir(), 'uoc-tinh-'));

async function goi(phuongThuc, duongDan, body, tk = token) {
  const res = await fetch(base + duongDan, {
    method: phuongThuc,
    headers: { 'Content-Type': 'application/json', ...(tk ? { Authorization: `Bearer ${tk}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, data: text ? JSON.parse(text) : null };
}

before(async () => {
  const dbPath = join(thuMuc, 'test.db');
  taoCsdl(dbPath);
  db = moCsdl(dbPath);
  server = taoApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
});

after(() => {
  server.close();
  db.close();
  rmSync(thuMuc, { recursive: true, force: true });
});

describe('US01 – Đăng nhập', () => {
  const bo = { ho_ten: 'Chủ thầu', email: 'Bo@Test.vn', so_dien_thoai: '0912 345 678', tinh_thanh: 'Hà Nội', mat_khau: 'matkhau1' };

  it('Người đăng ký đầu tiên là admin, nhận được token; số điện thoại được chuẩn hóa', async () => {
    const { status, data } = await goi('POST', '/auth/dang-ky', bo);
    assert.equal(status, 201);
    assert.equal(data.nguoiDung.vai_tro, 'admin');
    assert.equal(data.nguoiDung.email, 'bo@test.vn');
    assert.equal(data.nguoiDung.so_dien_thoai, '0912345678');
    assert.ok(!('mat_khau_hash' in data.nguoiDung));
  });

  it('Đăng ký trùng email hoặc số điện thoại bị chặn', async () => {
    assert.equal((await goi('POST', '/auth/dang-ky', { ...bo, so_dien_thoai: '0988888888' })).status, 409);
    assert.equal((await goi('POST', '/auth/dang-ky', { ...bo, email: 'khac@test.vn', so_dien_thoai: '+84912345678' })).status, 409);
  });

  it('Mật khẩu yếu, số điện thoại sai, thiếu họ tên bị chặn', async () => {
    const moi = { ...bo, email: 'a@test.vn', so_dien_thoai: '0977777777' };
    assert.equal((await goi('POST', '/auth/dang-ky', { ...moi, mat_khau: 'abc12' })).status, 400);
    assert.equal((await goi('POST', '/auth/dang-ky', { ...moi, mat_khau: 'chicochu' })).status, 400);
    assert.equal((await goi('POST', '/auth/dang-ky', { ...moi, mat_khau: '12345678' })).status, 400);
    assert.equal((await goi('POST', '/auth/dang-ky', { ...moi, so_dien_thoai: '091234' })).status, 400);
    assert.equal((await goi('POST', '/auth/dang-ky', { ...moi, ho_ten: ' ' })).status, 400);
  });

  it('Đăng nhập bằng email hoặc số điện thoại; sai mật khẩu bị từ chối', async () => {
    assert.equal((await goi('POST', '/auth/dang-nhap', { tai_khoan: 'bo@test.vn', mat_khau: 'sai' })).status, 401);
    assert.equal((await goi('POST', '/auth/dang-nhap', { tai_khoan: '0912.345.678', mat_khau: 'matkhau1' })).status, 200);
    const { status, data } = await goi('POST', '/auth/dang-nhap', { tai_khoan: 'BO@test.vn', mat_khau: 'matkhau1' });
    assert.equal(status, 200);
    token = data.token;
  });

  it('API cần đăng nhập trả 401 khi không có token', async () => {
    assert.equal((await goi('GET', '/cong-trinh', undefined, null)).status, 401);
    assert.equal((await goi('GET', '/cong-trinh', undefined, 'token-gia')).status, 401);
  });
});

describe('US02 – Quản lý công trình', () => {
  let id;

  it('Tạo công trình hợp lệ ở trạng thái nháp', async () => {
    const { status, data } = await goi('POST', '/cong-trinh', {
      ten: 'Nhà anh Hùng', dien_tich_san: 100, so_tang: 3, loai_mong: 'bang', loai_mai: 'btct',
    });
    assert.equal(status, 201);
    assert.equal(data.trang_thai, 'nhap');
    id = data.id;
  });

  it('R1 – tạo công trình 6 tầng hoặc 0 m² bị chặn', async () => {
    const r = await goi('POST', '/cong-trinh', { ten: 'X', so_tang: 6, dien_tich_san: 0 });
    assert.equal(r.status, 400);
    assert.equal(r.data.chiTiet.length, 2);
  });

  it('Sửa, lọc theo trạng thái, nhân bản', async () => {
    assert.equal((await goi('PUT', `/cong-trinh/${id}`, { chu_nha: 'Anh Hùng' })).data.chu_nha, 'Anh Hùng');
    const banSao = await goi('POST', `/cong-trinh/${id}/nhan-ban`);
    assert.equal(banSao.status, 201);
    assert.equal(banSao.data.ten, 'Nhà anh Hùng (bản sao)');
    assert.equal((await goi('GET', '/cong-trinh?trang_thai=nhap')).data.length, 2);
  });

  it('R7 – chuyển trạng thái đúng thứ tự; hoàn thành thì chỉ được xem', async () => {
    assert.equal((await goi('PUT', `/cong-trinh/${id}/trang-thai`, { trang_thai: 'hoan_thanh' })).status, 409);
    for (const tt of ['dang_bao_gia', 'dang_thi_cong', 'hoan_thanh']) {
      assert.equal((await goi('PUT', `/cong-trinh/${id}/trang-thai`, { trang_thai: tt })).data.trang_thai, tt);
    }
    assert.equal((await goi('PUT', `/cong-trinh/${id}`, { ten: 'Đổi tên' })).status, 409);
  });

  it('Không xem được công trình của người khác', async () => {
    const khac = await goi('POST', '/auth/dang-ky', { ho_ten: 'Người khác', email: 'khac@test.vn', so_dien_thoai: '0900000001', mat_khau: 'matkhau2' });
    assert.equal(khac.data.nguoiDung.vai_tro, 'chu_thau');
    assert.equal((await goi('GET', `/cong-trinh/${id}`, undefined, khac.data.token)).status, 404);
  });
});

describe('US03 – Dữ liệu nền, giá theo khu vực', () => {
  let kv; // { kv5, kv6, toanTinhNB, haNoi }
  const giaCua = async (ma, khuVucId, ngay = '2026-11-06') =>
    (await goi('GET', `/du-lieu-nen/vat-tu?khu_vuc_id=${khuVucId}&ngay=${ngay}`)).data.find((v) => v.ma === ma);

  it('Có đủ 34 tỉnh, thành; Ninh Bình có khu vực Toàn tỉnh và 6 khu vực theo công bố giá', async () => {
    const { data } = await goi('GET', '/du-lieu-nen/khu-vuc');
    assert.equal(data.length, 34);
    const nb = data.find((t) => t.ma === 'ninh-binh');
    assert.equal(nb.khuVuc.length, 7);
    kv = {
      kv5: nb.khuVuc.find((k) => k.ten === 'Khu vực 5').id,
      kv6: nb.khuVuc.find((k) => k.ten === 'Khu vực 6').id,
      toanTinhNB: nb.khuVuc.find((k) => k.ten === 'Toàn tỉnh').id,
      haNoi: data.find((t) => t.ma === 'ha-noi').khuVuc[0].id,
    };
  });

  it('Giá công bố và giá thực tế của cùng khu vực (11452/CB-SXD và giá chủ thầu)', async () => {
    const xm = await giaCua('XM_PCB30', kv.kv5);
    assert.equal(xm.gia_cong_bo.gia, 1732);
    assert.equal(xm.gia_cong_bo.so_van_ban, '11452/CB-SXD');
    assert.equal(xm.gia_thuc_te.gia, 1400);
  });

  it('Mỗi khu vực một giá: cát vàng khu vực 5 là 670.000, khu vực 6 là 680.000', async () => {
    assert.equal((await giaCua('CAT_VANG', kv.kv5)).gia_cong_bo.gia, 670000);
    assert.equal((await giaCua('CAT_VANG', kv.kv6)).gia_cong_bo.gia, 680000);
  });

  it('Khu vực chưa có giá trả về null; có giá "Toàn tỉnh" thì dùng giá đó', async () => {
    assert.equal((await giaCua('CAT_VANG', kv.haNoi)).gia_cong_bo, null);
    const { data: vatTu } = await goi('GET', '/du-lieu-nen/vat-tu');
    const catVang = vatTu.find((v) => v.ma === 'CAT_VANG');
    await goi('POST', '/du-lieu-nen/don-gia', {
      vat_tu_id: catVang.id, khu_vuc_id: kv.toanTinhNB, loai_gia: 'cong_bo', gia: 700000, ngay_ap_dung: '2026-09-01', so_van_ban: 'TEST/CB-SXD',
    });
    const kv1 = (await goi('GET', '/du-lieu-nen/khu-vuc')).data.find((t) => t.ma === 'ninh-binh').khuVuc.find((k) => k.ten === 'Khu vực 1').id;
    assert.equal((await giaCua('CAT_VANG', kv1)).gia_cong_bo.gia, 700000); // dùng giá toàn tỉnh
    assert.equal((await giaCua('CAT_VANG', kv.kv5)).gia_cong_bo.gia, 670000); // khu vực riêng được ưu tiên
  });

  it('R6 – thêm giá mới thì giá hiện hành đổi theo ngày áp dụng', async () => {
    const xm = await giaCua('XM_PCB30', kv.kv5);
    await goi('POST', '/du-lieu-nen/don-gia', {
      vat_tu_id: xm.id, khu_vuc_id: kv.kv5, loai_gia: 'thuc_te', gia: 1500, ngay_ap_dung: '2026-12-01',
    });
    assert.equal((await giaCua('XM_PCB30', kv.kv5, '2026-11-30')).gia_thuc_te.gia, 1400);
    assert.equal((await giaCua('XM_PCB30', kv.kv5, '2026-12-05')).gia_thuc_te.gia, 1500);
  });

  it('Giá công bố bắt buộc có số văn bản; thiếu khu vực bị chặn', async () => {
    const xm = await giaCua('XM_PCB30', kv.kv5);
    const coBan = { vat_tu_id: xm.id, khu_vuc_id: kv.kv5, loai_gia: 'cong_bo', gia: 1800, ngay_ap_dung: '2026-10-01' };
    assert.equal((await goi('POST', '/du-lieu-nen/don-gia', coBan)).status, 400);
    assert.equal((await goi('POST', '/du-lieu-nen/don-gia', { ...coBan, so_van_ban: '1/CB', khu_vuc_id: 99999 })).status, 400);
  });

  it('Nhập cả bảng giá cho một khu vực; một dòng sai thì không lưu dòng nào', async () => {
    const dau = { khu_vuc_id: kv.haNoi, loai_gia: 'cong_bo', ngay_ap_dung: '2026-10-01', so_van_ban: '99/CB-SXD' };
    const sai = await goi('POST', '/du-lieu-nen/don-gia/nhap', { ...dau, dong: [{ ma_vat_tu: 'CAT_VANG', gia: 650000 }, { ma_vat_tu: 'KHONG_CO', gia: 1 }] });
    assert.equal(sai.status, 400);
    assert.equal((await giaCua('CAT_VANG', kv.haNoi)).gia_cong_bo, null);
    const dung = await goi('POST', '/du-lieu-nen/don-gia/nhap', { ...dau, dong: [{ ma_vat_tu: 'CAT_VANG', gia: 650000 }, { ma_vat_tu: 'XM_PCB30', gia: 1750 }] });
    assert.equal(dung.data.soDong, 2);
    assert.equal((await giaCua('CAT_VANG', kv.haNoi)).gia_cong_bo.gia, 650000);
  });

  it('Công trình gắn khu vực và nguồn giá; khu vực không tồn tại bị chặn', async () => {
    const ct = await goi('POST', '/cong-trinh', { ten: 'Nhà Nam Định', khu_vuc_id: kv.kv5, nguon_gia: 'thuc_te' });
    assert.equal(ct.data.ten_khu_vuc, 'Khu vực 5');
    assert.equal(ct.data.ten_tinh, 'Ninh Bình');
    assert.equal(ct.data.nguon_gia, 'thuc_te');
    assert.equal((await goi('POST', '/cong-trinh', { ten: 'X', khu_vuc_id: 99999 })).status, 400);
    assert.equal((await goi('POST', '/cong-trinh', { ten: 'X', nguon_gia: 'abc' })).status, 400);
  });

  it('R5 – hao hụt 3% hợp lệ; 15% và -1% bị chặn', async () => {
    const vt = (await goi('GET', '/du-lieu-nen/vat-tu')).data[0];
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: 0.03 })).status, 200);
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: 0.15 })).status, 400);
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: -0.01 })).status, 400);
  });

  it('Công tác kèm định mức; admin sửa được định mức của Bộ', async () => {
    const ct = (await goi('GET', '/du-lieu-nen/cong-tac')).data.find((c) => c.ma === 'LANG_NEN');
    const dm = ct.dinh_muc[0];
    const r = await goi('PUT', `/du-lieu-nen/dinh-muc/${ct.id}/${dm.vat_tu_id}`, { so_luong: 6.5 });
    assert.equal(r.data.so_luong, 6.5);
  });
});

describe('US04 – Ước tính nhanh qua API (dùng hệ số, đơn giá trong CSDL)', () => {
  it('Nhà 100 m², 3 tầng, móng băng, mái BTCT, xây thô phổ thông', async () => {
    const { status, data } = await goi('POST', '/uoc-tinh-nhanh', {
      dien_tich_san: 100, so_tang: 3, loai_mong: 'bang', loai_mai: 'btct', goi: 'xay_tho', muc: 'pho_thong',
    });
    assert.equal(status, 200);
    assert.equal(data.tongQuyDoi, 400);
    assert.equal(data.chiPhi, 1_600_000_000);
    assert.equal(data.duPhong.tyLe, 0.1);
  });

  it('Sửa hệ số tầng hầm thì kết quả đổi theo', async () => {
    await goi('PUT', '/du-lieu-nen/he-so/tang_ham/thuong', { he_so: 1.5 });
    const { data } = await goi('POST', '/uoc-tinh-nhanh', {
      dien_tich_san: 100, so_tang: 1, loai_mong: 'bang', loai_mai: 'btct', co_tang_ham: true, goi: 'xay_tho', muc: 'pho_thong',
    });
    assert.equal(data.tongQuyDoi, 50 + 150 + 100 + 50);
  });
});

describe('Phân quyền admin, giá thực tế riêng và định mức riêng', () => {
  let tokenThuong, kv5, xm, bt250;

  it('Người đăng ký sau là chủ thầu thường', async () => {
    const r = await goi('POST', '/auth/dang-ky', { ho_ten: 'Chủ thầu B', email: 'b@test.vn', so_dien_thoai: '0900000002', mat_khau: 'matkhau2' });
    assert.equal(r.data.nguoiDung.vai_tro, 'chu_thau');
    tokenThuong = r.data.token;
    kv5 = (await goi('GET', '/du-lieu-nen/khu-vuc')).data.find((t) => t.ma === 'ninh-binh').khuVuc.find((k) => k.ten === 'Khu vực 5').id;
    xm = (await goi('GET', `/du-lieu-nen/vat-tu?khu_vuc_id=${kv5}`, undefined, tokenThuong)).data.find((v) => v.ma === 'XM_PCB30');
    bt250 = (await goi('GET', '/du-lieu-nen/cong-tac', undefined, tokenThuong)).data.find((c) => c.ma === 'BT_M250');
  });

  it('Chủ thầu thường không sửa được dữ liệu dùng chung', async () => {
    const dm = bt250.dinh_muc.find((d) => d.ma_vat_tu === 'XM_PCB30');
    const cam = [
      ['PUT', `/du-lieu-nen/vat-tu/${xm.id}`, { ty_le_hao_hut: 0.05 }],
      ['PUT', `/du-lieu-nen/dinh-muc/${bt250.id}/${dm.vat_tu_id}`, { so_luong: 500 }],
      ['PUT', '/du-lieu-nen/he-so/mong/bang', { he_so: 0.9 }],
      ['PUT', '/du-lieu-nen/don-gia-m2/xay_tho/pho_thong', { don_gia: 1 }],
      ['PUT', '/du-lieu-nen/tham-so/DU_PHONG', { gia_tri: 0.5 }],
      ['POST', '/du-lieu-nen/don-gia', { vat_tu_id: xm.id, khu_vuc_id: kv5, loai_gia: 'cong_bo', gia: 1, ngay_ap_dung: '2026-10-01', so_van_ban: 'X' }],
      ['POST', '/du-lieu-nen/don-gia/nhap', { khu_vuc_id: kv5, loai_gia: 'cong_bo', ngay_ap_dung: '2026-10-01', so_van_ban: 'X', dong: [{ ma_vat_tu: 'XM_PCB30', gia: 1 }] }],
    ];
    for (const [pt, url, body] of cam) assert.equal((await goi(pt, url, body, tokenThuong)).status, 403, url);
    const sau = (await goi('GET', '/du-lieu-nen/cong-tac')).data.find((c) => c.ma === 'BT_M250').dinh_muc.find((d) => d.ma_vat_tu === 'XM_PCB30');
    assert.equal(sau.so_luong, 372);
  });

  it('Giá thực tế chỉ người nhập mới thấy', async () => {
    const giaCua = async (tk) => (await goi('GET', `/du-lieu-nen/vat-tu?khu_vuc_id=${kv5}&ngay=2026-11-20`, undefined, tk)).data.find((v) => v.ma === 'CAT_DEN');
    assert.equal((await giaCua(tokenThuong)).gia_thuc_te, null); // giá mẫu thuộc admin
    assert.equal((await giaCua(token)).gia_thuc_te.gia, 430000);
    const catDen = await giaCua(tokenThuong);
    const r = await goi('POST', '/du-lieu-nen/don-gia', { vat_tu_id: catDen.id, khu_vuc_id: kv5, loai_gia: 'thuc_te', gia: 999000, ngay_ap_dung: '2026-11-10', nguoi_dung_id: 1 }, tokenThuong);
    assert.equal(r.status, 201);
    assert.notEqual(r.data.nguoi_dung_id, 1); // không gán hộ được cho người khác
    assert.equal((await giaCua(tokenThuong)).gia_thuc_te.gia, 999000);
    assert.equal((await giaCua(token)).gia_thuc_te.gia, 430000);
    assert.equal((await giaCua(tokenThuong)).gia_cong_bo.gia, 400000); // giá công bố vẫn dùng chung
  });

  it('Định mức riêng chỉ ảnh hưởng công trình của chính mình; có thể về định mức của Bộ', async () => {
    const dm = bt250.dinh_muc.find((d) => d.ma_vat_tu === 'XM_PCB30');
    const url = `/du-lieu-nen/dinh-muc-rieng/${bt250.id}/${dm.vat_tu_id}`;
    const ctId = (await goi('POST', '/cong-trinh', { ten: 'Nhà B' }, tokenThuong)).data.id;
    const hmId = (await goi('POST', `/cong-trinh/${ctId}/hang-muc`, { ten: 'Tầng 1' }, tokenThuong)).data.id;
    await goi('POST', `/hang-muc/${hmId}/cau-kien`, { loai: 'cot', ten: 'C1', dai: 0.22, rong: 0.22, cao: 3.6, so_luong: 12, cong_tac_id: bt250.id }, tokenThuong);
    const xiMang = async () => {
      const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`, undefined, tokenThuong);
      return { sl: data.tongVatTu.find((v) => v.ma === 'XM_PCB30').so_luong, rieng: data.dinhMucRieng };
    };
    assert.deepEqual(await xiMang(), { sl: 777.815, rieng: [] });

    const luu = await goi('PUT', url, { so_luong: 415 }, tokenThuong);
    assert.equal(luu.data.so_luong_rieng, 415);
    assert.equal(luu.data.so_luong, 372); // số của Bộ giữ nguyên
    assert.deepEqual(await xiMang(), { sl: 867.724, rieng: [bt250.ten] });

    const cuaAdmin = (await goi('GET', '/du-lieu-nen/cong-tac')).data.find((c) => c.ma === 'BT_M250').dinh_muc.find((d) => d.ma_vat_tu === 'XM_PCB30');
    assert.equal(cuaAdmin.so_luong_rieng, null);

    assert.equal((await goi('DELETE', url, undefined, tokenThuong)).status, 204);
    assert.deepEqual(await xiMang(), { sl: 777.815, rieng: [] });
  });

  it('Định mức riêng không hợp lệ bị chặn', async () => {
    const dm = bt250.dinh_muc[0];
    assert.equal((await goi('PUT', `/du-lieu-nen/dinh-muc-rieng/${bt250.id}/${dm.vat_tu_id}`, { so_luong: 0 }, tokenThuong)).status, 400);
    assert.equal((await goi('PUT', `/du-lieu-nen/dinh-muc-rieng/${bt250.id}/99999`, { so_luong: 1 }, tokenThuong)).status, 404);
  });
});
