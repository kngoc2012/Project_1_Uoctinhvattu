// US11 – Tạo file Excel (.xlsx) danh sách vật tư cần mua, để chủ thầu gửi cửa hàng vật liệu.
// Hàm chỉ "trình bày": mọi con số lấy từ kết quả bóc tách đã tính (chiPhi.vatTu), không tính lại.
import ExcelJS from 'exceljs';

const TEN_DON_VI = { vien: 'viên', lit: 'lít', m3: 'm³', m2: 'm²' };
const donVi = (dv) => TEN_DON_VI[dv] ?? dv;
const ngayVN = (d) => d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
const TIEN = '#,##0'; // Excel hiện dấu phân cách hàng nghìn theo cài đặt máy (VN: 1.732.000)

/**
 * @param congTrinh  dòng công trình (ten, ten_tinh, ten_khu_vuc, nguon_gia)
 * @param chiPhi     trường chiPhi của API bóc tách (vatTu, tienVatTu, thieuGia)
 * @param ngayLap    ngày ghi trên file (mặc định hôm nay)
 * @returns Buffer   nội dung file .xlsx
 */
export async function taoFileExcel({ congTrinh, chiPhi, ngayLap = new Date() }) {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Vật tư', { pageSetup: { paperSize: 9, orientation: 'portrait', fitToPage: true, fitToWidth: 1, fitToHeight: 0 } });
  ws.columns = [
    { key: 'stt', width: 5 }, { key: 'ten', width: 28 }, { key: 'quy_cach', width: 34 },
    { key: 'so_luong', width: 12 }, { key: 'don_vi', width: 9 }, { key: 'don_gia', width: 15 }, { key: 'thanh_tien', width: 17 },
  ];

  // Phần đầu: tiêu đề và thông tin công trình
  ws.mergeCells('A1:G1');
  ws.getCell('A1').value = 'BẢNG DỰ TRÙ VẬT TƯ';
  ws.getCell('A1').font = { bold: true, size: 14 };
  ws.getCell('A1').alignment = { horizontal: 'center' };
  const khuVuc = congTrinh.ten_khu_vuc ? `${congTrinh.ten_tinh} – ${congTrinh.ten_khu_vuc}` : 'Chưa chọn khu vực';
  const nguonGia = congTrinh.nguon_gia === 'thuc_te' ? 'Giá thực tế (thiếu thì dùng giá công bố)' : 'Giá công bố của Sở Xây dựng';
  [['Công trình', congTrinh.ten], ['Khu vực', khuVuc], ['Ngày lập', ngayVN(ngayLap)], ['Đơn giá', `${nguonGia}, chưa gồm VAT`]]
    .forEach(([nhan, gt], i) => {
      ws.getCell(`A${i + 2}`).value = `${nhan}:`;
      ws.getCell(`A${i + 2}`).font = { bold: true };
      ws.mergeCells(`C${i + 2}:G${i + 2}`); // ô B để trống cho nhãn dài tràn sang
      ws.getCell(`C${i + 2}`).value = gt;
    });

  // Bảng vật tư: dòng 6 để trống, dòng 7 là tiêu đề cột, vật tư bắt đầu từ dòng 8
  const dauBang = ws.getRow(7);
  dauBang.values = ['STT', 'Vật tư', 'Quy cách', 'Số lượng', 'Đơn vị', 'Đơn giá (đ)', 'Thành tiền (đ)'];
  dauBang.font = { bold: true };
  dauBang.alignment = { horizontal: 'center', vertical: 'middle', wrapText: true };
  dauBang.eachCell((o) => { o.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5E6D3' } }; });

  chiPhi.vatTu.forEach((vt, i) => {
    // Đơn giá quy theo đơn vị mua (đ/bao), để số lượng × đơn giá = thành tiền như cửa hàng tính
    const donGiaMua = vt.don_gia == null ? null : vt.don_gia * (vt.he_so_mua ?? 1);
    ws.addRow({
      stt: i + 1, ten: vt.ten, quy_cach: vt.quy_cach ?? '', so_luong: vt.so_luong_mua, don_vi: donVi(vt.don_vi_mua),
      don_gia: donGiaMua ?? 'Chưa có giá', thanh_tien: vt.thanh_tien, // null = ô trống
    });
  });

  // Dòng tổng
  const tong = ws.addRow({ ten: 'Cộng tiền vật tư', thanh_tien: chiPhi.tienVatTu });
  ws.mergeCells(`B${tong.number}:F${tong.number}`);
  tong.font = { bold: true };

  // Định dạng số, kẻ khung cho cả bảng (từ đầu bảng tới dòng tổng)
  for (let r = 8; r <= tong.number; r++) {
    const dong = ws.getRow(r);
    dong.getCell('so_luong').numFmt = '#,##0.##';
    dong.getCell('don_gia').numFmt = TIEN;
    dong.getCell('thanh_tien').numFmt = TIEN;
    dong.getCell('quy_cach').alignment = { wrapText: true, vertical: 'top' };
  }
  for (let r = 7; r <= tong.number; r++) {
    ws.getRow(r).eachCell({ includeEmpty: true }, (o) => {
      o.border = { top: { style: 'thin' }, left: { style: 'thin' }, bottom: { style: 'thin' }, right: { style: 'thin' } };
    });
  }

  // Ghi chú: vật tư chưa có giá thì chưa được cộng (báo rõ như trên màn hình)
  if (chiPhi.thieuGia.length > 0) {
    const o = ws.getCell(`A${tong.number + 2}`);
    o.value = `Ghi chú: chưa có giá ${chiPhi.thieuGia.join(', ')} nên chưa cộng vào tổng.`;
    o.font = { italic: true };
  }

  return Buffer.from(await wb.xlsx.writeBuffer());
}
