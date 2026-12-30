// Bố cục chung cho trang đăng nhập / đăng ký / đổi mật khẩu tạm:
// máy tính chia đôi (form + khung khẩu hiệu), điện thoại một cột (ẩn khung khẩu hiệu)
import { ArrowRightOutlined, CalculatorOutlined, FileExcelOutlined, ProfileOutlined } from '@ant-design/icons';
import { Button } from 'antd';
import { useNavigate } from 'react-router-dom';

const TINH_NANG = [
  { icon: <CalculatorOutlined />, ten: 'Ước tính nhanh theo m²' },
  { icon: <ProfileOutlined />, ten: 'Bóc tách vật tư theo bản vẽ' },
  { icon: <FileExcelOutlined />, ten: 'Xuất báo giá Excel, PDF' },
];

export default function KhungXacThuc({ cheDo, children }) {
  const dieuHuong = useNavigate();
  const laDangKy = cheDo === 'dang-ky';
  const laDoiMatKhau = cheDo === 'doi-mat-khau'; // đã đăng nhập rồi nên không có nút chuyển trang

  return (
    <div className="xt-nen">
      <div className={`xt-khung ${laDangKy ? 'dang-ky' : 'dang-nhap'}`}>
        <div className="xt-form" key={cheDo}>
          <div className="logo" style={{ marginBottom: 28 }}>
            <img src="/icon.svg" alt="" width={36} height={36} />
            <span>ƯỚC TÍNH VẬT TƯ</span>
          </div>
          {children}
        </div>

        <aside className="xt-panel" key={`panel-${cheDo}`}>
          <div className="xt-hinh" aria-hidden="true">
            {/* Nhà và tòa nhà: công trình dân dụng */}
            <svg viewBox="0 0 24 24" width="52" height="52" fill="none" stroke="currentColor"
              strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M11.5 21V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v17" />
              <path d="M3 21v-7l4.25-3.75L11.5 14v7z" />
              <path d="M6.25 21v-3.5h2v3.5" />
              <path d="M15 7h.01M17 7h.01M15 11h.01M17 11h.01M15 15h.01M17 15h.01" strokeWidth="2.6" />
            </svg>
          </div>
          <h2>Tính đúng vật tư, báo đúng giá</h2>
          <p>
            Trợ lý dự toán cho chủ thầu nhà dân: ước tính xi măng, cát, đá, gạch, thép và chi phí trong vài phút
          </p>
          <ul className="xt-tinh-nang">
            {TINH_NANG.map((t) => (
              <li key={t.ten}><span className="bieu-tuong">{t.icon}</span>{t.ten}</li>
            ))}
          </ul>
          {!laDoiMatKhau && (
            <Button size="large" className="xt-nut-vien" onClick={() => dieuHuong(laDangKy ? '/dang-nhap' : '/dang-ky')}>
              {laDangKy ? 'Đăng nhập' : 'Tạo tài khoản'} <ArrowRightOutlined />
            </Button>
          )}
        </aside>
      </div>
    </div>
  );
}
