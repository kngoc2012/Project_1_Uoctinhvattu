import { DatabaseOutlined, HomeOutlined, LogoutOutlined, TeamOutlined, UserOutlined } from '@ant-design/icons';
import { Avatar, Dropdown, Menu, Spin } from 'antd';
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth, useLaAdmin } from './auth.jsx';
import BaoGia from './pages/BaoGia.jsx';
import ChiTietCongTrinh from './pages/ChiTietCongTrinh.jsx';
import DangKy from './pages/DangKy.jsx';
import DangNhap from './pages/DangNhap.jsx';
import DanhSachCongTrinh from './pages/DanhSachCongTrinh.jsx';
import DoiMatKhauTam from './pages/DoiMatKhauTam.jsx';
import DuLieuNen from './pages/DuLieuNen.jsx';
import QuanLyTaiKhoan from './pages/QuanLyTaiKhoan.jsx';
import TaiKhoanCuaToi from './pages/TaiKhoanCuaToi.jsx';

const chuCaiDau = (ten) => ten.trim().split(/\s+/).at(-1)?.[0]?.toUpperCase() ?? '?';

function KhungApp({ children }) {
  const { nguoiDung, dangXuat } = useAuth();
  const laAdmin = useLaAdmin();
  const { pathname } = useLocation();
  // Trang "Tài khoản của tôi" mở từ ảnh đại diện nên không thuộc mục nào trên thanh menu
  const mucChon = { '/du-lieu-nen': 'du-lieu-nen', '/tai-khoan': 'tai-khoan', '/tai-khoan-cua-toi': '' }[pathname] ?? 'cong-trinh';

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
            ...(laAdmin ? [{ key: 'tai-khoan', icon: <TeamOutlined />, label: <Link to="/tai-khoan">Tài khoản</Link> }] : []),
          ]}
        />
        <Dropdown
          trigger={['click']}
          menu={{
            items: [
              { key: 'ten', label: <><b>{nguoiDung.ho_ten}</b>{nguoiDung.vai_tro === 'admin' ? ' (quản trị viên)' : ''}<br />{nguoiDung.email}</>, disabled: true },
              { type: 'divider' },
              { key: 'tai-khoan', icon: <UserOutlined />, label: <Link to="/tai-khoan-cua-toi">Tài khoản của tôi</Link> },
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
  const laAdmin = useLaAdmin();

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

  // US16: đang dùng mật khẩu tạm thì mở trang nào cũng về trang đổi mật khẩu
  if (nguoiDung.phai_doi_mat_khau) return <DoiMatKhauTam />;

  return (
    <KhungApp>
      <Routes>
        <Route path="/" element={<DanhSachCongTrinh />} />
        <Route path="/cong-trinh/:id" element={<ChiTietCongTrinh />} />
        <Route path="/cong-trinh/:id/bao-gia" element={<BaoGia />} />
        <Route path="/du-lieu-nen" element={<DuLieuNen />} />
        {laAdmin && <Route path="/tai-khoan" element={<QuanLyTaiKhoan />} />}
        <Route path="/tai-khoan-cua-toi" element={<TaiKhoanCuaToi />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </KhungApp>
  );
}
