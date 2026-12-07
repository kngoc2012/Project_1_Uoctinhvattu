import { App as AntApp, ConfigProvider } from 'antd';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { StrictMode, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import { AuthProvider } from './auth.jsx';
import { ganMessageApi } from './dinhDang.js';
import './index.css';

function GanThongBao() {
  const { message } = AntApp.useApp();
  useEffect(() => ganMessageApi(message), [message]);
  return null;
}

dayjs.locale('vi');

// Màu cam đất (gợi màu gạch); đủ tương phản cho chữ trắng trên nút
const THEME = {
  token: {
    colorPrimary: '#A0620F',
    colorLink: '#A0620F',
    colorBgLayout: '#F4F5F0',
    colorBorder: '#C9CCC4',
    borderRadius: 12,
    borderRadiusLG: 16,
    controlHeight: 42,
    fontFamily: "'Be Vietnam Pro', system-ui, -apple-system, 'Segoe UI', sans-serif",
    fontSize: 14,
  },
  components: {
    Button: { fontWeight: 500, controlHeightLG: 48 },
    Card: { headerFontSize: 16 },
    Table: { headerBg: '#F7EEE1', headerColor: '#7A4A0B', rowHoverBg: '#FDF8F1' },
  },
};

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ConfigProvider locale={viVN} theme={THEME}>
      <AntApp>
        <GanThongBao />
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      </AntApp>
    </ConfigProvider>
  </StrictMode>
);
