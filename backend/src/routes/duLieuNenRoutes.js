import { Router } from 'express';
import { yeuCauAdmin } from '../middleware/xacThuc.js';
import { duLieuNenService } from '../services/duLieuNenService.js';

export function duLieuNenRoutes(db) {
  const r = Router();
  const sv = duLieuNenService(db);
  const b = (req) => req.body ?? {};
  const soHoacNull = (v) => (v == null || v === '' ? null : Number(v));

  r.get('/khu-vuc', (req, res) => res.json(sv.danhSachKhuVuc()));
  r.get('/vat-tu', (req, res) => res.json(sv.danhSachVatTu(soHoacNull(req.query.khu_vuc_id), req.query.ngay, req.nguoiDung.id)));
  r.put('/vat-tu/:id', yeuCauAdmin, (req, res) => res.json(sv.capNhatVatTu(Number(req.params.id), b(req))));

  r.get('/cong-tac', (req, res) => res.json(sv.danhSachCongTac(req.nguoiDung.id)));
  r.put('/dinh-muc/:congTacId/:vatTuId', yeuCauAdmin, (req, res) =>
    res.json(sv.capNhatDinhMuc(Number(req.params.congTacId), Number(req.params.vatTuId), b(req))));

  // Định mức riêng: ai cũng sửa được, chỉ ảnh hưởng công trình của chính mình
  r.put('/dinh-muc-rieng/:congTacId/:vatTuId', (req, res) =>
    res.json(sv.luuDinhMucRieng(req.nguoiDung.id, Number(req.params.congTacId), Number(req.params.vatTuId), b(req))));
  r.delete('/dinh-muc-rieng/:congTacId/:vatTuId', (req, res) => {
    sv.xoaDinhMucRieng(req.nguoiDung.id, Number(req.params.congTacId), Number(req.params.vatTuId));
    res.status(204).end();
  });

  r.get('/don-gia/:vatTuId', (req, res) =>
    res.json(sv.lichSuGia(Number(req.params.vatTuId), soHoacNull(req.query.khu_vuc_id), req.nguoiDung.id)));
  r.post('/don-gia', (req, res) => res.status(201).json(sv.themGia(b(req), req.nguoiDung)));
  r.post('/don-gia/nhap', (req, res) => res.status(201).json(sv.nhapBangGia(b(req), req.nguoiDung)));

  r.get('/he-so', (req, res) => res.json(sv.danhSachHeSo()));
  r.put('/he-so/:nhom/:loai', yeuCauAdmin, (req, res) => res.json(sv.capNhatHeSo(req.params.nhom, req.params.loai, b(req).he_so)));

  r.get('/don-gia-m2', (req, res) => res.json(sv.danhSachDonGiaM2()));
  r.put('/don-gia-m2/:goi/:muc', yeuCauAdmin, (req, res) =>
    res.json(sv.capNhatDonGiaM2(req.params.goi, req.params.muc, b(req).don_gia)));

  r.get('/tham-so', (req, res) => res.json(sv.danhSachThamSo()));
  r.put('/tham-so/:ma', yeuCauAdmin, (req, res) => res.json(sv.capNhatThamSo(req.params.ma, b(req).gia_tri)));

  return r;
}
