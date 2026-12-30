// US16 – Vừa đăng nhập bằng mật khẩu tạm do admin cấp: phải đặt mật khẩu mới rồi mới vào được app
import { useAuth } from '../auth.jsx';
import FormDoiMatKhau from '../components/FormDoiMatKhau.jsx';
import KhungXacThuc from '../components/KhungXacThuc.jsx';

export default function DoiMatKhauTam() {
  const { nguoiDung, dangXuat } = useAuth();
  return (
    <KhungXacThuc cheDo="doi-mat-khau">
      <h1>Đặt mật khẩu mới</h1>
      <p className="xt-phu">
        Chào {nguoiDung.ho_ten}, bạn đang dùng mật khẩu tạm. Hãy đặt mật khẩu mới để tiếp tục.
      </p>
      <FormDoiMatKhau tam />
      <p style={{ marginTop: 20, textAlign: 'center' }}><a onClick={dangXuat}>Đăng xuất</a></p>
    </KhungXacThuc>
  );
}
