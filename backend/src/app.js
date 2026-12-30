import cors from 'cors';
import express from 'express';
import { xuLyLoi } from './loi.js';
import { chanMatKhauTam, yeuCauDangNhap } from './middleware/xacThuc.js';
import { authRoutes } from './routes/authRoutes.js';
import { bocTachRoutes } from './routes/bocTachRoutes.js';
import { congTrinhRoutes } from './routes/congTrinhRoutes.js';
import { duLieuNenRoutes } from './routes/duLieuNenRoutes.js';
import { muaVatTuRoutes } from './routes/muaVatTuRoutes.js';
import { taiKhoanRoutes } from './routes/taiKhoanRoutes.js';
import { duLieuNenService } from './services/duLieuNenService.js';
import { uocTinhNhanh } from './services/uocTinhNhanh.js';

export function taoApp(db) {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/suc-khoe', (req, res) => res.json({ ok: true }));
  app.use('/api/auth', authRoutes(db));

  app.use('/api', yeuCauDangNhap(db), chanMatKhauTam);
  app.use('/api/cong-trinh', congTrinhRoutes(db));
  app.use('/api/du-lieu-nen', duLieuNenRoutes(db));
  app.use('/api/tai-khoan', taiKhoanRoutes(db));
  app.use('/api', bocTachRoutes(db));
  app.use('/api', muaVatTuRoutes(db));

  const duLieuNen = duLieuNenService(db);
  app.post('/api/uoc-tinh-nhanh', (req, res) => res.json(uocTinhNhanh(req.body ?? {}, duLieuNen.bangUocTinh())));

  app.use('/api', (req, res) => res.status(404).json({ loi: 'Không có API này' }));
  app.use(xuLyLoi);
  return app;
}
