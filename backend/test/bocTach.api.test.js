// Test API Sprint 2: hạng mục, cấu kiện, bóc tách (CSDL tạm, dữ liệu định mức thật từ seed)
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import ExcelJS from 'exceljs';
import { taoCsdl } from '../db/init-db.mjs';
import { taoApp } from '../src/app.js';
import { moCsdl } from '../src/db.js';

let server, db, base, token, congTac;
const thuMuc = mkdtempSync(join(tmpdir(), 'boc-tach-'));

async function goi(phuongThuc, duongDan, body) {
  const res = await fetch(base + duongDan, {
    method: phuongThuc,
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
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
  const dk = await goi('POST', '/auth/dang-ky', {
    ho_ten: 'Chủ thầu', email: 'bo@test.vn', so_dien_thoai: '0912345678', mat_khau: 'matkhau1',
  });
  token = dk.data.token;
  congTac = Object.fromEntries((await goi('GET', '/du-lieu-nen/cong-tac')).data.map((c) => [c.ma, c.id]));
});

after(() => {
  server.close();
  db.close();
  rmSync(thuMuc, { recursive: true, force: true });
});

const tim = (ds, ma) => ds.find((x) => x.ma === ma);

describe('Sprint 2 – bóc tách theo cấu kiện', () => {
  let ctId, tang1, cot;

  it('US05 – tạo công trình và các hạng mục theo thứ tự', async () => {
    ctId = (await goi('POST', '/cong-trinh', { ten: 'Nhà 5×20' })).data.id;
    for (const ten of ['Móng', 'Tầng 1', 'Mái']) {
      assert.equal((await goi('POST', `/cong-trinh/${ctId}/hang-muc`, { ten })).status, 201);
    }
    const ds = (await goi('GET', `/cong-trinh/${ctId}/hang-muc`)).data;
    assert.deepEqual(ds.map((h) => [h.ten, h.thu_tu]), [['Móng', 1], ['Tầng 1', 2], ['Mái', 3]]);
    tang1 = ds[1].id;
  });

  it('US06 – thêm 12 cột M250 và 1 tường 220', async () => {
    const r = await goi('POST', `/hang-muc/${tang1}/cau-kien`, {
      loai: 'cot', ten: 'Cột C1', dai: 0.22, rong: 0.22, cao: 3.6, so_luong: 12, cong_tac_id: congTac.BT_M250, ham_luong_thep: 150,
    });
    assert.equal(r.status, 201);
    cot = r.data.id;
    assert.equal((await goi('POST', `/hang-muc/${tang1}/cau-kien`, {
      loai: 'tuong', ten: 'Tường trục A', dai: 20, cao: 3.3, rong: 0.22, cong_tac_id: congTac.XAY_GACH_DAC, dien_tich_tru: 6,
    })).status, 201);
  });

  it('R3, R4 và công tác sai loại bị chặn', async () => {
    const coSai = { loai: 'cot', ten: 'X', dai: 0.22, rong: 0.22, cao: 0, so_luong: 1, cong_tac_id: congTac.BT_M250 };
    assert.equal((await goi('POST', `/hang-muc/${tang1}/cau-kien`, coSai)).status, 400);
    assert.equal((await goi('POST', `/hang-muc/${tang1}/cau-kien`, {
      loai: 'tuong', ten: 'T', dai: 20, cao: 3.3, rong: 0.22, cong_tac_id: congTac.XAY_GACH_DAC, dien_tich_tru: 70,
    })).status, 400);
    assert.equal((await goi('POST', `/hang-muc/${tang1}/cau-kien`, { ...coSai, cao: 3, cong_tac_id: congTac.TRAT_TUONG })).status, 400);
  });

  it('US07 – bóc tách công trình: vật tư của 12 cột khớp ví dụ tính tay', async () => {
    const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`);
    const hm = data.hangMuc.find((h) => h.id === tang1);
    const c = hm.cauKien.find((k) => k.id === cot);
    assert.equal(tim(c.khoiLuong, 'BT_M250').khoi_luong, 2.0909);
    assert.equal(tim(c.vatTu, 'XM_PCB30').so_luong, 777.815); // 2,0909 m³ × 372 kg (TT38/2026 mã 11.11324)
    // Tường 13,2 m³ × 542 viên (TT38/2026 mã 12.21103)
    assert.equal(tim(data.tongVatTu, 'GACH_DAC').so_luong, 7154.4);
    // Xi măng toàn công trình = cột + vữa xây tường (13,2 m³ × 97,15 kg)
    assert.equal(tim(data.tongVatTu, 'XM_PCB30').so_luong, Math.round((2.0909 * 372 + 13.2 * 97.15) * 1000) / 1000);
  });

  it('US09 – vật tư cả công trình có hao hụt và số lượng mua (dữ liệu lấy từ CSDL)', async () => {
    const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`);
    const xm = tim(data.tongVatTu, 'XM_PCB30');
    // Cột: 777,815 kg × 3,525% (vữa bê tông 2,5% và xi măng 1%); tường: 1282,38 kg × 1% (chỉ hao hụt xi măng)
    assert.equal(xm.hao_hut, Math.round((777.815 * 0.03525 + 1282.38 * 0.01) * 1000) / 1000);
    assert.equal(xm.don_vi_mua, 'bao');
    assert.equal(xm.so_luong_mua, 43); // 2100,4 kg ÷ 50 = 42,01 → 43 bao
    const gach = tim(data.tongVatTu, 'GACH_DAC');
    assert.equal(gach.so_luong_mua, 7262); // 7154,4 viên × 1,015 = 7261,7 → 7262 viên
  });

  it('US10 – chưa chọn khu vực thì chưa có giá, báo cho giao diện biết', async () => {
    const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`);
    assert.equal(data.chiPhi.chuaChonKhuVuc, true);
    assert.equal(data.chiPhi.tienVatTu, 0);
    assert.ok(data.chiPhi.thieuGia.includes('Xi măng PCB30'));
    assert.equal(data.chiPhi.nhanCong, null); // chưa nhập diện tích sàn, số tầng
  });

  it('US10 – giá công bố Ninh Bình khu vực 5 (11452/CB-SXD), nhân công, dự phòng 10%', async () => {
    const kv5 = db.prepare("SELECT id FROM khu_vuc WHERE tinh_ma = 'ninh-binh' AND ten = 'Khu vực 5'").get().id;
    await goi('PUT', `/cong-trinh/${ctId}`, { khu_vuc_id: kv5, nguon_gia: 'cong_bo', dien_tich_san: 100, so_tang: 3 });
    const { chiPhi } = (await goi('GET', `/cong-trinh/${ctId}/boc-tach`)).data;
    const xm = tim(chiPhi.vatTu, 'XM_PCB30');
    assert.equal(xm.don_gia, 1732); // đồng/kg
    assert.equal(xm.nguon_don_gia.so_van_ban, '11452/CB-SXD');
    assert.equal(xm.thanh_tien, 43 * 50 * 1732); // 43 bao
    assert.equal(tim(chiPhi.vatTu, 'GACH_DAC').thanh_tien, 7262 * 2000);
    assert.ok(chiPhi.thieuGia.includes('Nước thi công')); // công bố giá không có nước
    assert.equal(chiPhi.nhanCong.soTien, 1500000 * 100 * 3);
    assert.equal(chiPhi.duPhong.soTien, Math.round((chiPhi.tienVatTu + chiPhi.nhanCong.soTien) * 0.1));
    assert.equal(chiPhi.tongCong, chiPhi.tienVatTu + chiPhi.nhanCong.soTien + chiPhi.duPhong.soTien);
  });

  it('US10 – dùng giá thực tế: lấy giá chủ thầu đã nhập, vật tư chưa nhập thì dùng giá công bố', async () => {
    // Giả sử chủ thầu chưa nhập giá thực tế của gạch (CSDL tạm của test)
    db.prepare("DELETE FROM don_gia WHERE loai_gia = 'thuc_te' AND vat_tu_id = (SELECT id FROM vat_tu WHERE ma = 'GACH_DAC')").run();
    await goi('PUT', `/cong-trinh/${ctId}`, { nguon_gia: 'thuc_te' });
    const { chiPhi } = (await goi('GET', `/cong-trinh/${ctId}/boc-tach`)).data;
    const xm = tim(chiPhi.vatTu, 'XM_PCB30');
    assert.equal(xm.don_gia, 1400); // giá mẫu thực tế 70.000 đ/bao
    assert.equal(xm.nguon_don_gia.loai_gia, 'thuc_te');
    const gach = tim(chiPhi.vatTu, 'GACH_DAC');
    assert.equal(gach.nguon_don_gia.loai_gia, 'cong_bo'); // chưa có giá thực tế → dùng giá công bố
    assert.equal(gach.don_gia, 2000);
  });

  it('US08 – nhân bản cấu kiện và sao chép cả tầng', async () => {
    assert.equal((await goi('POST', `/cau-kien/${cot}/nhan-ban`)).data.ten, 'Cột C1 (bản sao)');
    const tang2 = await goi('POST', `/hang-muc/${tang1}/sao-chep`, { ten: 'Tầng 2' });
    assert.equal(tang2.status, 201);
    const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`);
    const t1 = data.hangMuc.find((h) => h.id === tang1);
    const t2 = data.hangMuc.find((h) => h.id === tang2.data.id);
    assert.equal(t2.cauKien.length, t1.cauKien.length);
    assert.deepEqual(t2.tongVatTu, t1.tongVatTu);
  });

  it('Sửa cấu kiện thì kết quả tính lại; xóa cấu kiện', async () => {
    const r = await goi('PUT', `/cau-kien/${cot}`, { so_luong: 6 });
    assert.equal(r.data.so_luong, 6);
    assert.equal((await goi('DELETE', `/cau-kien/${cot}`)).status, 204);
    assert.equal((await goi('PUT', `/cau-kien/${cot}`, { so_luong: 2 })).status, 404);
  });

  it('Nhân bản công trình sao chép cả hạng mục và cấu kiện', async () => {
    const banSao = (await goi('POST', `/cong-trinh/${ctId}/nhan-ban`)).data;
    const goc = (await goi('GET', `/cong-trinh/${ctId}/boc-tach`)).data;
    const moi = (await goi('GET', `/cong-trinh/${banSao.id}/boc-tach`)).data;
    assert.deepEqual(moi.tongVatTu, goc.tongVatTu);
  });

  it('R7 – công trình hoàn thành thì không sửa được hạng mục, cấu kiện', async () => {
    for (const tt of ['dang_bao_gia', 'dang_thi_cong', 'hoan_thanh']) {
      await goi('PUT', `/cong-trinh/${ctId}/trang-thai`, { trang_thai: tt });
    }
    assert.equal((await goi('POST', `/cong-trinh/${ctId}/hang-muc`, { ten: 'Tum' })).status, 409);
    assert.equal((await goi('POST', `/hang-muc/${tang1}/cau-kien`, {
      loai: 'san', ten: 'Sàn', dai: 5, rong: 20, cao: 0.1, cong_tac_id: congTac.BT_M250,
    })).status, 409);
    assert.equal((await goi('GET', `/cong-trinh/${ctId}/boc-tach`)).status, 200);
  });
  it('US11 – xuất Excel: trả file .xlsx đúng tên, đúng nội dung; công trình người khác thì 404', async () => {
    const res = await fetch(`${base}/cong-trinh/${ctId}/xuat-excel`, { headers: { Authorization: `Bearer ${token}` } });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('content-type'), 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    const tenFile = decodeURIComponent(res.headers.get('content-disposition').split("filename*=UTF-8''")[1]);
    assert.equal(tenFile, `Vat tu - ${(await goi('GET', `/cong-trinh/${ctId}`)).data.ten}.xlsx`); // giữ nguyên dấu tiếng Việt
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(Buffer.from(await res.arrayBuffer()));
    const ws = wb.getWorksheet('Vật tư');
    const { data } = await goi('GET', `/cong-trinh/${ctId}/boc-tach`);
    assert.equal(ws.getCell('C2').value, (await goi('GET', `/cong-trinh/${ctId}`)).data.ten);
    assert.equal(ws.getCell('B8').value, data.chiPhi.vatTu[0].ten);
    assert.equal(ws.getCell(`G${8 + data.chiPhi.vatTu.length}`).value, data.chiPhi.tienVatTu);

    assert.equal((await fetch(`${base}/cong-trinh/99999/xuat-excel`, { headers: { Authorization: `Bearer ${token}` } })).status, 404);
    assert.equal((await fetch(`${base}/cong-trinh/${ctId}/xuat-excel`)).status, 401); // không có token
  });
});
