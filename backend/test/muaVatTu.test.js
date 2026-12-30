// US15 – Vật tư đã mua so với dự trù: hàm so sánh và API (CSDL tạm)
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { taoCsdl } from '../db/init-db.mjs';
import { taoApp } from '../src/app.js';
import { moCsdl } from '../src/db.js';
import { doiChieuMua } from '../src/services/doiChieuMua.js';

describe('US15 – Hàm so sánh đã mua với dự trù', () => {
  const duTru = [
    { vat_tu_id: 1, ten: 'Xi măng', don_vi_mua: 'bao', so_luong_mua: 85, thanh_tien: 7361000 },
    { vat_tu_id: 2, ten: 'Cát', don_vi_mua: 'm3', so_luong_mua: 0.3, thanh_tien: 201000 },
    { vat_tu_id: 3, ten: 'Nước', don_vi_mua: 'm3', so_luong_mua: 2, thanh_tien: null },
  ];
  const mua = (vat_tu_id, so_luong, don_gia, ten = 'Khác') => ({ vat_tu_id, so_luong, don_gia, ten, don_vi_mua: 'bao' });

  it('Cộng dồn các lần mua; mua 50 + 45 bao so với 85 bao là vượt 10 bao', () => {
    const kq = doiChieuMua(duTru, [mua(1, 50, 86000), mua(1, 45, 90000)]);
    const xm = kq.vatTu[0];
    assert.deepEqual([xm.da_mua, xm.con_lai, xm.vuot], [95, 0, 10]);
    assert.equal(xm.ty_le.toFixed(3), '1.118');
    assert.equal(xm.tien_da_mua, 50 * 86000 + 45 * 90000);
    assert.equal(kq.soVatTuVuot, 1);
  });

  it('Mua vừa đủ thì không vượt, kể cả số lẻ 0,1 + 0,2', () => {
    const cat = doiChieuMua(duTru, [mua(2, 0.1, 0), mua(2, 0.2, 0)]).vatTu[1];
    assert.deepEqual([cat.da_mua, cat.con_lai, cat.vuot], [0.3, 0, 0]);
  });

  it('Mua thứ ngoài dự trù vẫn hiện và tính là vượt; vật tư chưa có giá được báo riêng', () => {
    const kq = doiChieuMua(duTru, [mua(9, 5, 1000, 'Đinh')]);
    const dinh = kq.vatTu.at(-1);
    assert.deepEqual([dinh.ten, dinh.du_tru, dinh.vuot, dinh.ty_le], ['Đinh', 0, 5, null]);
    assert.equal(kq.tienDuTru, 7562000);
    assert.equal(kq.tienDaMua, 5000);
    assert.deepEqual(kq.thieuGia, ['Nước']);
  });
});

describe('US15 – API vật tư đã mua', () => {
  const thuMuc = mkdtempSync(join(tmpdir(), 'mua-vat-tu-'));
  let server, db, base, chuThau, nguoiKhac, ctId, xiMang, lanMuaId;

  async function goi(phuongThuc, duongDan, body, token = chuThau) {
    const res = await fetch(base + duongDan, {
      method: phuongThuc,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, data: await res.json().catch(() => null) };
  }
  const dangKy = async (email, sdt) =>
    (await goi('POST', '/auth/dang-ky', { ho_ten: 'Thử', email, so_dien_thoai: sdt, mat_khau: 'matkhau1' }, '')).data.token;
  const doiTrangThai = (trang_thai) =>
    goi('PUT', `/cong-trinh/${ctId}/trang-thai`, { trang_thai });
  const muaXiMang = (d) => ({ vat_tu_id: xiMang, so_luong: 5, don_gia: 90000, ngay_mua: '2026-01-15', ...d });

  before(async () => {
    const duongDan = join(thuMuc, 'test.db');
    taoCsdl(duongDan);
    // CSDL cũ chưa có bảng lan_mua: mở lên phải tự tạo
    const cu = new DatabaseSync(duongDan);
    cu.exec('DROP TABLE lan_mua');
    cu.close();
    db = moCsdl(duongDan);
    server = taoApp(db).listen(0);
    await new Promise((r) => server.once('listening', r));
    base = `http://localhost:${server.address().port}/api`;

    chuThau = await dangKy('a@test.vn', '0911111111');
    nguoiKhac = await dangKy('b@test.vn', '0922222222');
    ctId = (await goi('POST', '/cong-trinh', { ten: 'Nhà thử' })).data.id;
    const hm = (await goi('POST', `/cong-trinh/${ctId}/hang-muc`, { ten: 'Tầng 1' })).data.id;
    const bt = (await goi('GET', '/du-lieu-nen/cong-tac')).data.find((c) => c.ma === 'BT_M250').id;
    await goi('POST', `/hang-muc/${hm}/cau-kien`, { loai: 'cot', ten: 'C1', dai: 0.22, rong: 0.22, cao: 3.6, so_luong: 12, cong_tac_id: bt });
    xiMang = db.prepare("SELECT id FROM vat_tu WHERE ma = 'XM_PCB30'").get().id;
  });

  after(() => {
    server.close();
    db.close();
    rmSync(thuMuc, { recursive: true, force: true });
  });

  it('Chưa thi công thì xem được nhưng không ghi được (409)', async () => {
    assert.equal((await goi('GET', `/cong-trinh/${ctId}/lan-mua`)).status, 200);
    assert.equal((await goi('POST', `/cong-trinh/${ctId}/lan-mua`, muaXiMang())).status, 409);
  });

  it('Đang thi công: ghi được, dự trù bằng đúng số "Cần mua" của bóc tách', async () => {
    await doiTrangThai('dang_bao_gia');
    assert.equal((await doiTrangThai('dang_thi_cong')).status, 200);
    const canMua = (await goi('GET', `/cong-trinh/${ctId}/boc-tach`)).data.tongVatTu.find((v) => v.vat_tu_id === xiMang).so_luong_mua;

    const kq = await goi('POST', `/cong-trinh/${ctId}/lan-mua`, muaXiMang({ ghi_chu: ' Đại lý A ' }));
    assert.equal(kq.status, 201);
    lanMuaId = kq.data.lanMua[0].id;
    assert.equal(kq.data.lanMua[0].ghi_chu, 'Đại lý A');
    const xm = kq.data.doiChieu.vatTu.find((v) => v.vat_tu_id === xiMang);
    assert.deepEqual([xm.du_tru, xm.da_mua, xm.con_lai], [canMua, 5, canMua - 5]);

    const vuot = await goi('POST', `/cong-trinh/${ctId}/lan-mua`, muaXiMang({ so_luong: canMua }));
    assert.equal(vuot.data.doiChieu.vatTu.find((v) => v.vat_tu_id === xiMang).vuot, 5);
  });

  it('Dữ liệu sai bị chặn (400)', async () => {
    for (const sai of [
      { so_luong: 0 }, { so_luong: -3 }, { so_luong: 2.5 }, { so_luong: '5' }, { don_gia: -1 }, { don_gia: null },
      { vat_tu_id: 9999 }, { ngay_mua: '2026-02-30' }, { ngay_mua: '15/01/2026' }, { ngay_mua: '2999-01-01' },
    ]) {
      assert.equal((await goi('POST', `/cong-trinh/${ctId}/lan-mua`, muaXiMang(sai))).status, 400, JSON.stringify(sai));
    }
    assert.equal((await goi('POST', `/cong-trinh/${ctId}/lan-mua`)).status, 400);
  });

  it('Người khác không xem, sửa, xóa được (404)', async () => {
    assert.equal((await goi('GET', `/cong-trinh/${ctId}/lan-mua`, undefined, nguoiKhac)).status, 404);
    assert.equal((await goi('POST', `/cong-trinh/${ctId}/lan-mua`, muaXiMang(), nguoiKhac)).status, 404);
    assert.equal((await goi('PUT', `/lan-mua/${lanMuaId}`, { so_luong: 1 }, nguoiKhac)).status, 404);
    assert.equal((await goi('DELETE', `/lan-mua/${lanMuaId}`, undefined, nguoiKhac)).status, 404);
  });

  it('Sửa, xóa được; hoàn thành rồi thì chỉ xem (R7)', async () => {
    const sua = await goi('PUT', `/lan-mua/${lanMuaId}`, { so_luong: 7 });
    assert.equal(sua.status, 200);
    assert.equal(sua.data.lanMua.find((m) => m.id === lanMuaId).so_luong, 7);
    const khac = sua.data.lanMua.find((m) => m.id !== lanMuaId).id;
    assert.equal((await goi('DELETE', `/lan-mua/${khac}`)).data.lanMua.length, 1);

    await doiTrangThai('hoan_thanh');
    assert.equal((await goi('PUT', `/lan-mua/${lanMuaId}`, { so_luong: 1 })).status, 409);
    assert.equal((await goi('DELETE', `/lan-mua/${lanMuaId}`)).status, 409);
    assert.equal((await goi('GET', `/cong-trinh/${ctId}/lan-mua`)).data.lanMua.length, 1);
  });
});
