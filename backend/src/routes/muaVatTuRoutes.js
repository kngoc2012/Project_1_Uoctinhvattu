import { Router } from 'express';
import { muaVatTuService } from '../services/muaVatTuService.js';

// US15 – Vật tư đã mua
export function muaVatTuRoutes(db) {
  const r = Router();
  const sv = muaVatTuService(db);
  const id = (req) => Number(req.params.id);
  const nd = (req) => req.nguoiDung.id;

  r.get('/cong-trinh/:id/lan-mua', (req, res) => res.json(sv.xem(id(req), nd(req))));
  r.post('/cong-trinh/:id/lan-mua', (req, res) => res.status(201).json(sv.them(id(req), nd(req), req.body)));
  r.put('/lan-mua/:id', (req, res) => res.json(sv.sua(id(req), nd(req), req.body)));
  r.delete('/lan-mua/:id', (req, res) => res.json(sv.xoa(id(req), nd(req))));

  return r;
}
