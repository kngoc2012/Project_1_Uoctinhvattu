import { Router } from 'express';
import { bocTachService } from '../services/bocTachService.js';

export function bocTachRoutes(db) {
  const r = Router();
  const sv = bocTachService(db);
  const id = (req) => Number(req.params.id);
  const nd = (req) => req.nguoiDung.id;
  const b = (req) => req.body ?? {};
  const xongKhongNoiDung = (res) => res.status(204).end();

  r.get('/cong-trinh/:id/hang-muc', (req, res) => res.json(sv.danhSachHangMuc(id(req), nd(req))));
  r.post('/cong-trinh/:id/hang-muc', (req, res) => res.status(201).json(sv.themHangMuc(id(req), nd(req), b(req))));
  r.get('/cong-trinh/:id/boc-tach', (req, res) => res.json(sv.bocTach(id(req), nd(req))));
  // US11 – trả về file .xlsx thay vì JSON. Hàm async nên lỗi phải chuyển cho next() (Express 4 không tự bắt)
  r.get('/cong-trinh/:id/xuat-excel', (req, res, next) => {
    sv.xuatExcel(id(req), nd(req))
      .then(({ tenFile, noiDung }) => {
        // Content-Type: loại file .xlsx. Content-Disposition: "attachment" = file để tải về, kèm tên file.
        // Header HTTP chỉ an toàn với chữ không dấu, nên tên có dấu tiếng Việt gửi ở dạng mã hóa filename*=UTF-8''
        res.type('xlsx');
        res.set('Content-Disposition', `attachment; filename="vat-tu.xlsx"; filename*=UTF-8''${encodeURIComponent(tenFile)}`);
        res.send(noiDung);
      })
      .catch(next);
  });

  r.put('/hang-muc/:id', (req, res) => res.json(sv.suaHangMuc(id(req), nd(req), b(req))));
  r.delete('/hang-muc/:id', (req, res) => xongKhongNoiDung(res, sv.xoaHangMuc(id(req), nd(req))));
  r.post('/hang-muc/:id/sao-chep', (req, res) => res.status(201).json(sv.saoChepHangMuc(id(req), nd(req), b(req))));
  r.post('/hang-muc/:id/cau-kien', (req, res) => res.status(201).json(sv.themCauKien(id(req), nd(req), b(req))));

  r.put('/cau-kien/:id', (req, res) => res.json(sv.suaCauKien(id(req), nd(req), b(req))));
  r.delete('/cau-kien/:id', (req, res) => xongKhongNoiDung(res, sv.xoaCauKien(id(req), nd(req))));
  r.post('/cau-kien/:id/nhan-ban', (req, res) => res.status(201).json(sv.nhanBanCauKien(id(req), nd(req))));

  return r;
}
