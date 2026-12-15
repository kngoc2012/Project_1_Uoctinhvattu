// US11 – Kiểm tra file Excel: tạo file rồi đọc ngược lại bằng exceljs, so từng ô.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import ExcelJS from 'exceljs';
import { taoFileExcel } from '../src/services/xuatExcel.js';

const congTrinh = { ten: 'Nhà anh Tuấn', ten_tinh: 'Ninh Bình', ten_khu_vuc: 'Khu vực 5', nguon_gia: 'cong_bo' };
const chiPhi = {
  vatTu: [
    { ten: 'Xi măng PCB30', quy_cach: 'Bao 50 kg', so_luong_mua: 17, don_vi_mua: 'bao', he_so_mua: 50, don_gia: 1732, thanh_tien: 1472200 },
    { ten: 'Gạch đặc', quy_cach: null, so_luong_mua: 7262, don_vi_mua: 'vien', he_so_mua: 1, don_gia: 2000, thanh_tien: 14524000 },
    { ten: 'Nước thi công', quy_cach: null, so_luong_mua: 2.01, don_vi_mua: 'm3', he_so_mua: 1, don_gia: null, thanh_tien: null },
  ],
  tienVatTu: 15996200,
  thieuGia: ['Nước thi công'],
};

async function moFile(buffer) {
  const wb = new ExcelJS.Workbook();
  await wb.xlsx.load(buffer);
  return wb.getWorksheet('Vật tư');
}

describe('US11 – File Excel danh sách vật tư', () => {
  it('phần đầu có tên công trình, khu vực, ngày lập', async () => {
    const ws = await moFile(await taoFileExcel({ congTrinh, chiPhi, ngayLap: new Date(2026, 11, 15) }));
    assert.equal(ws.getCell('A1').value, 'BẢNG DỰ TRÙ VẬT TƯ');
    assert.equal(ws.getCell('C2').value, 'Nhà anh Tuấn');
    assert.equal(ws.getCell('C3').value, 'Ninh Bình – Khu vực 5');
    assert.equal(ws.getCell('C4').value, '15/12/2026');
  });

  it('mỗi vật tư một dòng: số lượng theo đơn vị mua, đơn giá quy ra đ/bao', async () => {
    const ws = await moFile(await taoFileExcel({ congTrinh, chiPhi }));
    assert.deepEqual(ws.getRow(7).values.slice(1),
      ['STT', 'Vật tư', 'Quy cách', 'Số lượng', 'Đơn vị', 'Đơn giá (đ)', 'Thành tiền (đ)']);
    // Xi măng: 1.732 đ/kg × 50 = 86.600 đ/bao; 17 bao × 86.600 = 1.472.200
    assert.deepEqual(ws.getRow(8).values.slice(1), [1, 'Xi măng PCB30', 'Bao 50 kg', 17, 'bao', 86600, 1472200]);
    assert.equal(ws.getCell('E9').value, 'viên');
    assert.equal(ws.getCell('F8').numFmt, '#,##0');
  });

  it('vật tư chưa có giá ghi rõ, không ghi 0; có dòng tổng và ghi chú', async () => {
    const ws = await moFile(await taoFileExcel({ congTrinh, chiPhi }));
    assert.equal(ws.getCell('F10').value, 'Chưa có giá');
    assert.equal(ws.getCell('G10').value, null);
    assert.equal(ws.getCell('B11').value, 'Cộng tiền vật tư');
    assert.equal(ws.getCell('G11').value, 15996200);
    assert.match(ws.getCell('A13').value, /chưa có giá Nước thi công/);
  });

  it('công trình chưa chọn khu vực vẫn xuất được', async () => {
    const ws = await moFile(await taoFileExcel({ congTrinh: { ten: 'Nhà thử' }, chiPhi: { vatTu: [], tienVatTu: 0, thieuGia: [] } }));
    assert.equal(ws.getCell('C3').value, 'Chưa chọn khu vực');
    assert.equal(ws.getCell('B8').value, 'Cộng tiền vật tư');
  });
});
