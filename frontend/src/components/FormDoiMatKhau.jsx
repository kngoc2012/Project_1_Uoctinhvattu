// US16 – Form đổi mật khẩu, dùng ở 2 nơi:
// - trang Tài khoản của tôi: phải nhập mật khẩu hiện tại
// - trang bắt buộc đổi mật khẩu tạm (tam = true): vừa đăng nhập bằng mật khẩu tạm nên không hỏi lại
import { App, Button, Form, Input } from 'antd';
import { useState } from 'react';
import { useAuth } from '../auth.jsx';
import { hienLoi } from '../dinhDang.js';
import { MAT_KHAU } from '../pages/DangKy.jsx';
import { hienMatKhau } from '../pages/DangNhap.jsx';

export default function FormDoiMatKhau({ tam = false }) {
  const { doiMatKhau } = useAuth();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [dangGui, setDangGui] = useState(false);

  const gui = async ({ nhap_lai, ...giaTri }) => {
    setDangGui(true);
    try {
      await doiMatKhau(giaTri);
      form.resetFields();
      message.success('Đã đổi mật khẩu. Các thiết bị khác cần đăng nhập lại.');
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangGui(false);
    }
  };

  return (
    <Form form={form} name="doi-mat-khau" layout="vertical" requiredMark={false} onFinish={gui}>
      {!tam && (
        <Form.Item name="mat_khau_cu" label="Mật khẩu hiện tại" rules={[{ required: true, message: 'Nhập mật khẩu hiện tại' }]}>
          <Input.Password autoComplete="current-password" iconRender={hienMatKhau} />
        </Form.Item>
      )}
      <Form.Item name="mat_khau_moi" label="Mật khẩu mới" extra="Ít nhất 8 ký tự, có cả chữ và số"
        rules={[{ required: true, message: 'Nhập mật khẩu mới' }, { pattern: MAT_KHAU, message: 'Ít nhất 8 ký tự, có cả chữ và số' }]}>
        <Input.Password autoComplete="new-password" iconRender={hienMatKhau} />
      </Form.Item>
      <Form.Item name="nhap_lai" label="Nhập lại mật khẩu mới" dependencies={['mat_khau_moi']}
        rules={[
          { required: true, message: 'Nhập lại mật khẩu mới' },
          ({ getFieldValue }) => ({
            validator: (_, v) => (!v || v === getFieldValue('mat_khau_moi') ? Promise.resolve() : Promise.reject(new Error('Mật khẩu nhập lại không khớp'))),
          }),
        ]}>
        <Input.Password autoComplete="new-password" iconRender={hienMatKhau} />
      </Form.Item>
      <Button type="primary" htmlType="submit" size={tam ? 'large' : 'middle'} block={tam} loading={dangGui}>Đổi mật khẩu</Button>
    </Form>
  );
}
