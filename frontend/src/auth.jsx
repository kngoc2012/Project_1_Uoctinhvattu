import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, layToken, luuToken } from './api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [nguoiDung, setNguoiDung] = useState(null);
  const [dangTai, setDangTai] = useState(Boolean(layToken()));

  useEffect(() => {
    if (!layToken()) return;
    api('/auth/toi')
      .then(setNguoiDung)
      .catch(() => luuToken(null))
      .finally(() => setDangTai(false));
  }, []);

  useEffect(() => {
    const khiHetPhien = () => setNguoiDung(null);
    window.addEventListener('het-phien', khiHetPhien);
    return () => window.removeEventListener('het-phien', khiHetPhien);
  }, []);

  const xuLyKetQua = ({ token, nguoiDung: nd }, ghiNho = true) => {
    luuToken(token, ghiNho);
    setNguoiDung(nd);
  };

  const dangNhap = useCallback(async ({ ghi_nho, ...d }) =>
    xuLyKetQua(await api('/auth/dang-nhap', { method: 'POST', body: d }), ghi_nho !== false), []);
  const dangKy = useCallback(async (d) => xuLyKetQua(await api('/auth/dang-ky', { method: 'POST', body: d })), []);
  const dangXuat = useCallback(() => {
    luuToken(null);
    setNguoiDung(null);
  }, []);

  return (
    <AuthContext.Provider value={{ nguoiDung, dangTai, dangNhap, dangKy, dangXuat }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
export const useLaAdmin = () => useAuth().nguoiDung?.vai_tro === 'admin';
