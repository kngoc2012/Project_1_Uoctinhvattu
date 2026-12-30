import { Router } from 'express';
import { yeuCauDangNhap } from '../middleware/xacThuc.js';
import { authService } from '../services/authService.js';

export function authRoutes(db) {
  const r = Router();
  const sv = authService(db);

  r.post('/dang-ky', (req, res) => res.status(201).json(sv.dangKy(req.body)));
  r.post('/dang-nhap', (req, res) => res.json(sv.dangNhap(req.body)));
  const dangNhap = yeuCauDangNhap(db);
  r.get('/toi', dangNhap, (req, res) => res.json(sv.layThongTin(req.nguoiDung.id)));
  r.put('/toi', dangNhap, (req, res) => res.json(sv.suaThongTin(req.nguoiDung.id, req.body)));
  r.put('/mat-khau', dangNhap, (req, res) => res.json(sv.doiMatKhau(req.nguoiDung.id, req.body)));

  return r;
}
