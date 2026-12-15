import { DatabaseOutlined, HomeOutlined, LogoutOutlined } from '@ant-design/icons';
import { Avatar, Dropdown, Menu, Spin } from 'antd';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import BaoGia from './pages/BaoGia.jsx';
import ChiTietCongTrinh from './pages/ChiTietCongTrinh.jsx';
import DangKy from './pages/DangKy.jsx';
import DangNhap from './pages/DangNhap.jsx';
import DanhSachCongTrinh from './pages/DanhSachCongTrinh.jsx';
import DuLieuNen from './pages/DuLieuNen.jsx';

const chuCaiDau = (ten) => ten.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? '?';

function KhungApp({ children }) {
  const { nguoiDung, dangXuat } = useAuth();
  const { pathname } = useLocation();
  const mucChon = pathname.startsWith('/du-lieu-nen') ? 'du-lieu-nen' : 'cong-trinh';

  return (
    <>
      <header className="dau-trang">
        <Link to="/" className="logo">
          <img src="/icon.svg" alt="" width={32} height={32} />
          <span className="chu">ƯỚC TÍNH VẬT TƯ</span>
        </Link>
        <Menu
          mode="horizontal"
          selectedKeys={[mucChon]}
          items={[
            { key: 'cong-trinh', icon: <HomeOutlined />, label: <Link to="/">Công trình</Link> },
            { key: 'du-lieu-nen', icon: <DatabaseOutlined />, label: <Link to="/du-lieu-nen">Dữ liệu nền</Link> },
          ]}
        />
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'ten', label: <><b>{nguoiDung.ho_ten}</b>{nguoiDung.vai_tro === 'admin' ? ' (quản trị viên)' : ''}<br />{nguoiDung.email}</>, disabled: true },
              { type: 'divider' },
              { key: 'thoat', icon: <LogoutOutlined />, label: 'Đăng xuất', onClick: dangXuat },
            ],
          }}
        >
          <Avatar style={{ background: 'var(--mau-chinh)', cursor: 'pointer', flex: 'none' }}>
            {chuCaiDau(nguoiDung.ho_ten)}
          </Avatar>
        </Dropdown>
      </header>
      <main className="trang">{children}</main>
    </>
  );
}

export default function App() {
  const { nguoiDung, dangTai } = useAuth();

  if (dangTai) return <Spin fullscreen />;
  if (!nguoiDung) {
    return (
      <Routes>
        <Route path="/dang-nhap" element={<DangNhap />} />
        <Route path="/dang-ky" element={<DangKy />} />
        <Route path="*" element={<Navigate to="/dang-nhap" replace />} />
      </Routes>
    );
  }

  return (
    <KhungApp>
      <Routes>
        <Route path="/" element={<DanhSachCongTrinh />} />
        <Route path="/cong-trinh/:id" element={<ChiTietCongTrinh />} />
        <Route path="/cong-trinh/:id/bao-gia" element={<BaoGia />} />
        <Route path="/du-lieu-nen" element={<DuLieuNen />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </KhungApp>
  );
}
