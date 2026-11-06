import { Router } from 'express';
import { congTrinhService } from '../services/congTrinhService.js';

export function congTrinhRoutes(db) {
  const r = Router();
  const sv = congTrinhService(db);
  const id = (req) => Number(req.params.id);

  r.get('/', (req, res) => res.json(sv.danhSach(req.nguoiDung.id, req.query.trang_thai)));
  r.post('/', (req, res) => res.status(201).json(sv.tao(req.nguoiDung.id, req.body)));
  r.get('/:id', (req, res) => res.json(sv.lay(id(req), req.nguoiDung.id)));
  r.put('/:id', (req, res) => res.json(sv.capNhat(id(req), req.nguoiDung.id, req.body)));
  r.delete('/:id', (req, res) => {
    sv.xoa(id(req), req.nguoiDung.id);
    res.status(204).end();
  });
  r.post('/:id/nhan-ban', (req, res) => res.status(201).json(sv.nhanBan(id(req), req.nguoiDung.id)));
  r.put('/:id/trang-thai', (req, res) => res.json(sv.doiTrangThai(id(req), req.nguoiDung.id, req.body?.trang_thai)));

  return r;
}
