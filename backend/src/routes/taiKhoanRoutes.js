import { Router } from 'express';
import { chiAdmin } from '../middleware/xacThuc.js';
import { authService } from '../services/authService.js';

// US16 – Quản lý tài khoản, chỉ dành cho quản trị viên
export function taiKhoanRoutes(db) {
  const r = Router();
  const sv = authService(db);
  r.use(chiAdmin('Chỉ quản trị viên được quản lý tài khoản'));

  r.get('/', (req, res) => res.json(sv.danhSach()));
  r.post('/:id/dat-lai-mat-khau', (req, res) => res.json(sv.datLaiMatKhau(req.nguoiDung.id, Number(req.params.id))));

  return r;
}
