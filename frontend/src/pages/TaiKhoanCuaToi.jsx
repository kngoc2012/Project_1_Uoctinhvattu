// US16 – Tài khoản của tôi: sửa thông tin cá nhân, đổi mật khẩu
import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { App, Button, Card, Col, Form, Input, Row, Typography } from 'antd';
import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import FormDoiMatKhau from '../components/FormDoiMatKhau.jsx';
import { hienLoi } from '../dinhDang.js';
import { SO_DIEN_THOAI } from './DangKy.jsx';

export default function TaiKhoanCuaToi() {
  const { nguoiDung, suaThongTin } = useAuth();
  const { message } = App.useApp();
  const [dangGui, setDangGui] = useState(false);

  const gui = async (giaTri) => {
    setDangGui(true);
    try {
      await suaThongTin(giaTri);
      message.success('Đã lưu thông tin');
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangGui(false);
    }
  };

  return (
    <>
      <Typography.Title level={3}>Tài khoản của tôi</Typography.Title>
      <Row gutter={[16, 16]}>
        <Col xs={24} md={12}>
          <Card className="the-cam" title={<><UserOutlined /> Thông tin cá nhân</>}>
            <Form name="thong-tin" layout="vertical" requiredMark={false} onFinish={gui} initialValues={nguoiDung}>
              <Form.Item name="ho_ten" label="Họ và tên" rules={[{ required: true, whitespace: true, message: 'Nhập họ và tên' }]}>
                <Input autoComplete="name" />
              </Form.Item>
              <Form.Item name="so_dien_thoai" label="Số điện thoại" normalize={(v) => v.replace(/[\s.-]/g, '')}
                extra="Dùng để đăng nhập, in trên báo giá và nhận mật khẩu tạm khi quên mật khẩu"
                rules={[{ required: true, message: 'Nhập số điện thoại' }, { pattern: SO_DIEN_THOAI, message: 'Gồm 10 chữ số, bắt đầu bằng 0' }]}>
                <Input inputMode="tel" autoComplete="tel" />
              </Form.Item>
              <Form.Item name="email" label="Email" extra="Dùng để đăng nhập và in trên báo giá"
                rules={[{ required: true, type: 'email', message: 'Nhập email hợp lệ' }]}>
                <Input inputMode="email" autoComplete="email" />
              </Form.Item>
              <Form.Item name="tinh_thanh" label="Tỉnh / thành phố">
                <Input autoComplete="address-level1" />
              </Form.Item>
              <Button type="primary" htmlType="submit" loading={dangGui}>Lưu thông tin</Button>
            </Form>
          </Card>
        </Col>
        <Col xs={24} md={12}>
          <Card className="the-cam" title={<><LockOutlined /> Đổi mật khẩu</>}>
            <FormDoiMatKhau />
          </Card>
        </Col>
      </Row>
    </>
  );
}
