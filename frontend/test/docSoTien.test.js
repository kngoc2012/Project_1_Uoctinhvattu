// US12 – Kiểm tra đọc số tiền thành chữ, theo cách đọc tiền thông dụng trong chứng từ
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { docSoTien } from '../src/docSoTien.js';

describe('US12 – Đọc số tiền thành chữ', () => {
  const bang = [
    [0, 'Không đồng'],
    [5, 'Năm đồng'],
    [10, 'Mười đồng'],
    [15, 'Mười lăm đồng'],
    [21, 'Hai mươi mốt đồng'],
    [25, 'Hai mươi lăm đồng'],
    [105, 'Một trăm linh năm đồng'],
    [110, 'Một trăm mười đồng'],
    [2005, 'Hai nghìn không trăm linh năm đồng'],
    [1000000, 'Một triệu đồng'],
    [1000500, 'Một triệu năm trăm đồng'],
    [1001000, 'Một triệu không trăm linh một nghìn đồng'],
    [1500000000, 'Một tỷ năm trăm triệu đồng'],
    [553942510, 'Năm trăm năm mươi ba triệu chín trăm bốn mươi hai nghìn năm trăm mười đồng'],
    [2000000000000, 'Hai nghìn tỷ đồng'],
  ];
  for (const [so, chu] of bang) {
    it(`${so} → ${chu}`, () => assert.equal(docSoTien(so), chu));
  }

  it('làm tròn số lẻ, không lỗi khi thiếu dữ liệu', () => {
    assert.equal(docSoTien(1234.6), 'Một nghìn hai trăm ba mươi lăm đồng');
    assert.equal(docSoTien(null), 'Không đồng');
  });
});
