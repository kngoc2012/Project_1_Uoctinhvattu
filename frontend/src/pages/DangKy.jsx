// M1b – Đăng ký tài khoản (US01)
import { Button, Col, Form, Input, Row } from 'antd';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import KhungXacThuc from '../components/KhungXacThuc.jsx';
import { hienLoi } from '../dinhDang.js';
import { hienMatKhau } from './DangNhap.jsx';

// Khớp với kiểm tra ở backend (authService)
export const SO_DIEN_THOAI = /^(0|\+84)\d{9}$/;
export const MAT_KHAU = /^(?=.*[A-Za-z])(?=.*\d).{8,}$/;

export default function DangKy() {
  const { dangKy } = useAuth();
  const [dangGui, setDangGui] = useState(false);

  const gui = async ({ nhap_lai, ...giaTri }) => {
    setDangGui(true);
    try {
      await dangKy(giaTri);
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangGui(false);
    }
  };

  const nhan = (chu, phu) => <span>{chu}{phu && <span style={{ fontWeight: 400, color: 'var(--mau-chu-phu)' }}> ({phu})</span>}</span>;

  return (
    <KhungXacThuc cheDo="dang-ky">
      <h1>Tạo tài khoản</h1>
      <p className="xt-phu">Đã có tài khoản? <Link to="/dang-nhap"><b>Đăng nhập</b></Link></p>

      <Form layout="vertical" requiredMark={false} onFinish={gui}>
        <Form.Item name="ho_ten" label="Họ và tên" rules={[{ required: true, whitespace: true, message: 'Nhập họ và tên' }]}>
          <Input placeholder="Nguyễn Văn An" autoComplete="name" />
        </Form.Item>
        <Row gutter={12}>
          <Col xs={24} sm={12}>
            <Form.Item name="so_dien_thoai" label="Số điện thoại" normalize={(v) => v.replace(/[\s.-]/g, '')}
              rules={[{ required: true, message: 'Nhập số điện thoại' }, { pattern: SO_DIEN_THOAI, message: 'Gồm 10 chữ số, bắt đầu bằng 0' }]}>
              <Input placeholder="0912345678" inputMode="tel" autoComplete="tel" />
            </Form.Item>
          </Col>
          <Col xs={24} sm={12}>
            <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email', message: 'Nhập email hợp lệ' }]}>
              <Input placeholder="ten@gmail.com" inputMode="email" autoComplete="email" />
            </Form.Item>
          </Col>
        </Row>
        <Form.Item name="tinh_thanh" label={nhan('Tỉnh / thành phố', 'không bắt buộc')}>
          <Input placeholder="Hà Nội" autoComplete="address-level1" />
        </Form.Item>
        <Form.Item name="mat_khau" label="Mật khẩu" extra="Ít nhất 8 ký tự, có cả chữ và số"
          rules={[{ required: true, message: 'Nhập mật khẩu' }, { pattern: MAT_KHAU, message: 'Ít nhất 8 ký tự, có cả chữ và số' }]}>
          <Input.Password autoComplete="new-password" iconRender={hienMatKhau} />
        </Form.Item>
        <Form.Item name="nhap_lai" label="Nhập lại mật khẩu" dependencies={['mat_khau']}
          rules={[
            { required: true, message: 'Nhập lại mật khẩu' },
            ({ getFieldValue }) => ({
              validator: (_, v) => (!v || v === getFieldValue('mat_khau') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp'))),
            }),
          ]}>
          <Input.Password autoComplete="new-password" iconRender={hienMatKhau} />
        </Form.Item>
        <Button type="primary" htmlType="submit" size="large" block loading={dangGui}>Tạo tài khoản</Button>
      </Form>
    </KhungXacThuc>
  );
}
