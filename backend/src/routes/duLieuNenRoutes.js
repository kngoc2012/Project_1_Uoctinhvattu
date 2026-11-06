import { Router } from 'express';
import { duLieuNenService } from '../services/duLieuNenService.js';

export function duLieuNenRoutes(db) {
  const r = Router();
  const sv = duLieuNenService(db);
  const b = (req) => req.body ?? {};

  r.get('/vat-tu', (req, res) => res.json(sv.danhSachVatTu(req.query.ngay)));
  r.put('/vat-tu/:id', (req, res) => res.json(sv.capNhatVatTu(Number(req.params.id), b(req))));

  r.get('/cong-tac', (req, res) => res.json(sv.danhSachCongTac()));
  r.put('/dinh-muc/:congTacId/:vatTuId', (req, res) =>
    res.json(sv.capNhatDinhMuc(Number(req.params.congTacId), Number(req.params.vatTuId), b(req))));

  r.get('/don-gia/:vatTuId', (req, res) => res.json(sv.lichSuGia(Number(req.params.vatTuId))));
  r.post('/don-gia', (req, res) => res.status(201).json(sv.themGia(b(req))));

  r.get('/he-so', (req, res) => res.json(sv.danhSachHeSo()));
  r.put('/he-so/:nhom/:loai', (req, res) => res.json(sv.capNhatHeSo(req.params.nhom, req.params.loai, b(req).he_so)));

  r.get('/don-gia-m2', (req, res) => res.json(sv.danhSachDonGiaM2()));
  r.put('/don-gia-m2/:goi/:muc', (req, res) =>
    res.json(sv.capNhatDonGiaM2(req.params.goi, req.params.muc, b(req).don_gia)));

  r.get('/tham-so', (req, res) => res.json(sv.danhSachThamSo()));
  r.put('/tham-so/:ma', (req, res) => res.json(sv.capNhatThamSo(req.params.ma, b(req).gia_tri)));

  return r;
}
