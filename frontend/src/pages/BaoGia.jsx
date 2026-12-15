// US12 – Trang báo giá để in hoặc "Lưu dưới dạng PDF" bằng chức năng In của trình duyệt.
// Không tính gì ở đây: gọi lại API bóc tách (máy chủ tính lại theo cấu kiện, đơn giá mới nhất) rồi trình bày.
import { ArrowLeftOutlined, PrinterOutlined } from '@ant-design/icons';
import { Alert, Button, Result, Space, Spin } from 'antd';
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { dinhDangSo } from '../dinhDang.js';
import { docSoTien } from '../docSoTien.js';

const TEN_DON_VI = { vien: 'viên', lit: 'lít', m3: 'm³', m2: 'm²' };
const donVi = (dv) => TEN_DON_VI[dv] ?? dv;
const tien = (v) => (v == null ? '' : dinhDangSo(Math.round(v)));

export default function BaoGia() {
  const { id } = useParams();
  const { nguoiDung } = useAuth();
  const [ct, setCt] = useState(null);
  const [chiPhi, setChiPhi] = useState(null);
  const [loi, setLoi] = useState(null);

  useEffect(() => {
    // Gửi 2 request cùng lúc, chờ cả hai xong mới vẽ
    Promise.all([api(`/cong-trinh/${id}`), api(`/cong-trinh/${id}/boc-tach`)])
      .then(([congTrinh, bocTach]) => { setCt(congTrinh); setChiPhi(bocTach.chiPhi); })
      .catch((e) => setLoi(e.message));
  }, [id]);

  // Tên tab = tên file PDF gợi ý khi "Lưu dưới dạng PDF". Rời trang thì trả lại tên cũ
  useEffect(() => {
    if (!ct) return undefined;
    const tenCu = document.title;
    document.title = `Bao gia - ${ct.ten}`;
    return () => { document.title = tenCu; };
  }, [ct]);

  if (loi) return <Result status="404" title="Không mở được báo giá" subTitle={loi} extra={<Link to="/">Về danh sách công trình</Link>} />;
  if (!ct) return <Spin style={{ display: 'block', margin: 48 }} />;

  const { vatTu, tienVatTu, nhanCong, duPhong, tongCong, thieuGia } = chiPhi;
  const ngayLap = new Date().toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

  return (
    <>
      {/* Thanh công cụ: chỉ hiện trên màn hình, không in (class khong-in) */}
      <div className="khong-in thanh-bao-gia">
        <Link to={`/cong-trinh/${id}`}><ArrowLeftOutlined /> Quay lại công trình</Link>
        <Space>
          <span>Bấm In rồi chọn máy in <b>"Lưu dưới dạng PDF"</b> để tạo file PDF</span>
          <Button type="primary" icon={<PrinterOutlined />} onClick={() => window.print()}>In / Lưu PDF</Button>
        </Space>
      </div>
      {(chiPhi.chuaChonKhuVuc || thieuGia.length > 0 || !nhanCong) && (
        <Alert className="khong-in" type="warning" showIcon style={{ maxWidth: '210mm', margin: '0 auto 12px' }}
          title="Báo giá chưa đủ số liệu"
          description={[
            chiPhi.chuaChonKhuVuc && 'Chưa chọn khu vực nên chưa có đơn giá.',
            !chiPhi.chuaChonKhuVuc && thieuGia.length > 0 && `Chưa có giá: ${thieuGia.join(', ')}.`,
            !nhanCong && 'Chưa nhập diện tích sàn, số tầng nên chưa tính nhân công.',
          ].filter(Boolean).join(' ')} />
      )}

      {/* Tờ báo giá khổ A4 */}
      <article className="to-bao-gia">
        <header className="bg-dau">
          <div>
            <b>{nguoiDung.ho_ten}</b>
            <div>Điện thoại: {nguoiDung.so_dien_thoai}</div>
            <div>Email: {nguoiDung.email}</div>
          </div>
          <div className="bg-ngay">Ngày {ngayLap}</div>
        </header>

        <h1>BÁO GIÁ VẬT TƯ VÀ CHI PHÍ XÂY DỰNG</h1>

        <table className="bg-thong-tin">
          <tbody>
            <tr><td>Công trình:</td><td><b>{ct.ten}</b></td></tr>
            <tr><td>Chủ nhà:</td><td>{ct.chu_nha || '……………………………'}</td></tr>
            <tr><td>Địa chỉ:</td><td>{ct.dia_chi || '……………………………'}</td></tr>
            <tr><td>Khu vực áp giá:</td><td>{ct.ten_khu_vuc ? `${ct.ten_tinh} – ${ct.ten_khu_vuc}` : 'Chưa chọn'}</td></tr>
            {ct.dien_tich_san && <tr><td>Quy mô:</td><td>{dinhDangSo(ct.dien_tich_san)} m² sàn × {ct.so_tang} tầng</td></tr>}
          </tbody>
        </table>

        <h2>I. Vật tư</h2>
        <table className="bg-bang">
          <thead>
            <tr><th>STT</th><th>Vật tư</th><th>Quy cách</th><th>ĐVT</th><th>Số lượng</th><th>Đơn giá (đ)</th><th>Thành tiền (đ)</th></tr>
          </thead>
          <tbody>
            {vatTu.map((vt, i) => (
              <tr key={vt.vat_tu_id}>
                <td className="giua">{i + 1}</td>
                <td>{vt.ten}</td>
                <td className="nho">{vt.quy_cach}</td>
                <td className="giua">{donVi(vt.don_vi_mua)}</td>
                <td className="so">{dinhDangSo(vt.so_luong_mua)}</td>
                {/* Đơn giá theo đơn vị mua (đ/bao) để số lượng × đơn giá = thành tiền, giống file Excel */}
                <td className="so">{vt.don_gia == null ? <i>Chưa có giá</i> : tien(vt.don_gia * (vt.he_so_mua ?? 1))}</td>
                <td className="so">{tien(vt.thanh_tien)}</td>
              </tr>
            ))}
            <tr className="dam"><td colSpan={6}>Cộng tiền vật tư</td><td className="so">{tien(tienVatTu)}</td></tr>
          </tbody>
        </table>

        <h2>II. Tổng hợp chi phí</h2>
        <table className="bg-bang">
          <tbody>
            <tr><td className="giua">1</td><td>Vật tư (mục I)</td><td className="so">{tien(tienVatTu)}</td></tr>
            <tr>
              <td className="giua">2</td>
              <td>Nhân công{nhanCong && ` (${dinhDangSo(nhanCong.dienTich)} m² × ${tien(nhanCong.donGia)} đ/m²)`}</td>
              <td className="so">{nhanCong ? tien(nhanCong.soTien) : <i>Chưa tính</i>}</td>
            </tr>
            <tr><td className="giua">3</td><td>Dự phòng {dinhDangSo(duPhong.tyLe * 100)}% (của 1 + 2)</td><td className="so">{tien(duPhong.soTien)}</td></tr>
            <tr className="dam tong"><td colSpan={2}>TỔNG CỘNG</td><td className="so">{tien(tongCong)}</td></tr>
          </tbody>
        </table>
        <p className="bg-chu"><b>Bằng chữ:</b> <i>{docSoTien(tongCong)}.</i></p>

        <h2>Ghi chú</h2>
        <ul className="bg-ghi-chu">
          <li>Đơn giá {chiPhi.nguonGia === 'thuc_te' ? 'theo giá thực tế (vật tư chưa có thì theo giá công bố của Sở Xây dựng)' : 'theo công bố giá của Sở Xây dựng'}, chưa gồm thuế VAT.</li>
          <li>Khối lượng vật tư tính theo định mức của Bộ Xây dựng, đã cộng hao hụt.</li>
          {thieuGia.length > 0 && <li>Chưa có giá, chưa cộng vào tổng: {thieuGia.join(', ')}.</li>}
          <li>Báo giá có giá trị tham khảo, khối lượng thực tế có thể thay đổi theo thi công.</li>
        </ul>

        <div className="bg-ky">
          <div><b>CHỦ NHÀ</b><br /><i>(Ký, ghi rõ họ tên)</i></div>
          <div><b>NGƯỜI LẬP BÁO GIÁ</b><br /><i>(Ký, ghi rõ họ tên)</i><div className="bg-ten-ky">{nguoiDung.ho_ten}</div></div>
        </div>
      </article>
    </>
  );
}
