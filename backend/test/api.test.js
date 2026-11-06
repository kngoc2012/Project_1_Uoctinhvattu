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

describe('US03 – Dữ liệu nền', () => {
  it('Danh sách vật tư kèm giá hiện hành (R6)', async () => {
    const { data } = await goi('GET', '/du-lieu-nen/vat-tu?ngay=2026-11-06');
    const xm = data.find((v) => v.ma === 'XM_PCB30');
    assert.equal(xm.gia_hien_hanh, 1400);
  });

  it('R6 – thêm giá mới thì giá hiện hành đổi theo ngày áp dụng', async () => {
    const xm = (await goi('GET', '/du-lieu-nen/vat-tu')).data.find((v) => v.ma === 'XM_PCB30');
    await goi('POST', '/du-lieu-nen/don-gia', { vat_tu_id: xm.id, gia: 1500, ngay_ap_dung: '2026-12-01' });
    const truoc = (await goi('GET', '/du-lieu-nen/vat-tu?ngay=2026-11-30')).data.find((v) => v.id === xm.id);
    const sau = (await goi('GET', '/du-lieu-nen/vat-tu?ngay=2026-12-05')).data.find((v) => v.id === xm.id);
    assert.equal(truoc.gia_hien_hanh, 1400);
    assert.equal(sau.gia_hien_hanh, 1500);
  });

  it('R5 – hao hụt 3% hợp lệ; 15% và -1% bị chặn', async () => {
    const vt = (await goi('GET', '/du-lieu-nen/vat-tu')).data[0];
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: 0.03 })).status, 200);
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: 0.15 })).status, 400);
    assert.equal((await goi('PUT', `/du-lieu-nen/vat-tu/${vt.id}`, { ty_le_hao_hut: -0.01 })).status, 400);
  });

  it('Công tác kèm định mức; sửa và xác nhận định mức', async () => {
    const ct = (await goi('GET', '/du-lieu-nen/cong-tac')).data.find((c) => c.ma === 'LANG_NEN');
    const dm = ct.dinh_muc[0];
    assert.equal(dm.da_xac_nhan, 0);
    const r = await goi('PUT', `/du-lieu-nen/dinh-muc/${ct.id}/${dm.vat_tu_id}`, { so_luong: 6.5, da_xac_nhan: 1 });
    assert.equal(r.data.so_luong, 6.5);
    assert.equal(r.data.da_xac_nhan, 1);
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
