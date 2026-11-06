// Ô nhập số sửa trực tiếp trong bảng: lưu khi rời ô hoặc nhấn Enter
import { InputNumber } from 'antd';
import { useEffect, useState } from 'react';
import { hienLoi, thongBao } from '../dinhDang.js';

export default function OSo({ value, onLuu, heSoHienThi = 1, ...props }) {
  const hienThi = value == null ? null : Math.round(value * heSoHienThi * 1e6) / 1e6;
  const [giaTri, setGiaTri] = useState(hienThi);
  useEffect(() => setGiaTri(hienThi), [hienThi]);

  const luu = async () => {
    if (giaTri == null || giaTri === hienThi) return setGiaTri(hienThi);
    try {
      await onLuu(giaTri / heSoHienThi);
      thongBao.success('Đã lưu');
    } catch (e) {
      hienLoi(e);
      setGiaTri(hienThi);
    }
  };

  return (
    <InputNumber size="small" value={giaTri} onChange={setGiaTri} onBlur={luu} onPressEnter={luu}
      decimalSeparator="," style={{ width: 120 }} {...props} />
  );
}
