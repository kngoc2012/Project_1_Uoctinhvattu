// Danh mục 34 tỉnh, thành và khu vực giá (tải một lần, dùng chung)
import { useEffect, useState } from 'react';
import { api } from './api.js';
import { hienLoi } from './dinhDang.js';

let boNho = null;

export function useKhuVuc() {
  const [ds, setDs] = useState(boNho);
  useEffect(() => {
    if (boNho) return;
    api('/du-lieu-nen/khu-vuc')
      .then((d) => {
        boNho = d;
        setDs(d);
      })
      .catch(hienLoi);
  }, []);
  return ds;
}

// Lựa chọn cho Cascader: tỉnh -> khu vực
export const luaChonKhuVuc = (ds) =>
  (ds ?? []).map((t) => ({
    value: t.ma,
    label: t.ten,
    children: t.khuVuc.map((k) => ({ value: k.id, label: k.ten, goiY: k.goi_y, title: `${k.goi_y ?? ''} ${k.mo_ta ?? ''}` })),
  }));

// id khu vực -> [mã tỉnh, id khu vực] cho Cascader
export function duongDanKhuVuc(ds, khuVucId) {
  for (const t of ds ?? []) {
    if (t.khuVuc.some((k) => k.id === khuVucId)) return [t.ma, khuVucId];
  }
  return undefined;
}

// Tìm kiếm không phân biệt dấu: gõ "nam dinh" vẫn ra khu vực có "Nam Định"
const boDau = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D').toLowerCase();
export const timKhuVuc = (nhap, duongDan) =>
  duongDan.some((o) => boDau(`${o.label} ${o.title ?? ''}`).includes(boDau(nhap)));

// Dữ liệu lưu phân tách bằng dấu chấm phẩy; hiển thị bằng dấu phẩy
export const hienGoiY = (s) => (s ?? '').replaceAll(';', ',');

export const TEN_NGUON_GIA = { cong_bo: 'Giá công bố (Sở Xây dựng)', thuc_te: 'Giá thực tế (chủ thầu mua)' };
