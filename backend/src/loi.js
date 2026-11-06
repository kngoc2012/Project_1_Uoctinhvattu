// Lỗi nghiệp vụ trả về cho client với mã HTTP và thông báo rõ ràng
export class LoiNghiepVu extends Error {
  constructor(status, thongBao, chiTiet) {
    super(thongBao);
    this.status = status;
    this.chiTiet = chiTiet;
  }
}

export const loiDauVao = (chiTiet) => new LoiNghiepVu(400, 'Dữ liệu không hợp lệ', chiTiet);
export const khongTimThay = (doiTuong) => new LoiNghiepVu(404, `Không tìm thấy ${doiTuong}`);

// Middleware xử lý lỗi cuối cùng của Express
export function xuLyLoi(err, req, res, next) {
  if (err instanceof LoiNghiepVu) {
    return res.status(err.status).json({ loi: err.message, chiTiet: err.chiTiet });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ loi: 'JSON không hợp lệ' });
  }
  console.error(err);
  res.status(500).json({ loi: 'Lỗi máy chủ' });
}
