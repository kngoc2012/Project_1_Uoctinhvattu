// M1 – Đăng nhập bằng email hoặc số điện thoại (US01)
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, Checkbox, Form, Input } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import KhungXacThuc from '../components/KhungXacThuc.jsx';
import { hienLoi } from '../dinhDang.js';

export const hienMatKhau = (dangHien) => (
  <span style={{ color: 'var(--mau-chinh)', fontWeight: 600, cursor: 'pointer' }}>{dangHien ? 'Ẩn' : 'Hiện'}</span>
);

export default function DangNhap() {
  const { dangNhap } = useAuth();
  const { modal } = App.useApp();
  const [dangGui, setDangGui] = useState(false);

  const gui = async (giaTri) => {
    setDangGui(true);
    try {
      await dangNhap(giaTri);
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangGui(false);
    }
  };

  return (
    <KhungXacThuc cheDo="dang-nhap">
      <h1>Chào mừng trở lại</h1>
      <p className="xt-phu">Chưa có tài khoản? <Link to="/dang-ky"><b>Tạo tài khoản</b></Link></p>

      <Form layout="vertical" requiredMark={false} onFinish={gui} initialValues={{ ghi_nho: true }}>
        <Form.Item name="tai_khoan" label="Email hoặc số điện thoại"
          rules={[{ required: true, whitespace: true, message: 'Nhập email hoặc số điện thoại' }]}>
          <Input prefix={<UserOutlined />} placeholder="ten@gmail.com hoặc 0912345678" autoComplete="username" />
        </Form.Item>
        <Form.Item name="mat_khau" label="Mật khẩu" rules={[{ required: true, message: 'Nhập mật khẩu' }]}>
          <Input.Password prefix={<LockOutlined />} autoComplete="current-password" iconRender={hienMatKhau} />
        </Form.Item>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '-8px 0 20px' }}>
          <Form.Item name="ghi_nho" valuePropName="checked" noStyle>
            <Checkbox>Ghi nhớ đăng nhập</Checkbox>
          </Form.Item>
          <a onClick={() => modal.info({
            title: 'Quên mật khẩu',
            content: 'Chức năng đặt lại mật khẩu qua email sẽ có ở bản sau. Hiện tại hãy liên hệ người quản trị (tài khoản đăng ký đầu tiên) để được hỗ trợ.',
            okText: 'Đã hiểu',
          })}>Quên mật khẩu?</a>
        </div>
        <Button type="primary" htmlType="submit" size="large" block loading={dangGui}>Đăng nhập</Button>
      </Form>
    </KhungXacThuc>
  );
}
