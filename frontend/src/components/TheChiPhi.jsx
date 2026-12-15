// US10 – Thẻ tổng chi phí theo bóc tách cấu kiện: vật tư + nhân công + dự phòng.
// Chỉ hiển thị: mọi con số đã được máy chủ tính sẵn trong trường "chiPhi" của API bóc tách.
import { DollarOutlined } from '@ant-design/icons';
import { Alert, Card, Descriptions, Typography } from 'antd';
import { dinhDangSo, dinhDangTien, tienRutGon } from '../dinhDang.js';

const TEN_NGUON_GIA = {
  cong_bo: 'Giá công bố của Sở Xây dựng',
  thuc_te: 'Giá thực tế của bạn (vật tư chưa nhập thì dùng giá công bố)',
};

export default function TheChiPhi({ chiPhi }) {
  const { tienVatTu, nhanCong, duPhong, tongCong, thieuGia, chuaChonKhuVuc, nguonGia } = chiPhi;

  return (
    <Card className="the-cam" size="small" title={<><DollarOutlined />Tổng chi phí</>}
      extra={<Typography.Text type="secondary">chưa gồm VAT</Typography.Text>}>
      {/* Báo rõ phần chưa tính được, không để người dùng tưởng tổng tiền đã đủ */}
      {chuaChonKhuVuc ? (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }}
          title="Chưa chọn khu vực nên chưa có giá vật tư"
          description="Chọn khu vực ở tab Thông tin để lấy giá theo công bố của Sở Xây dựng." />
      ) : thieuGia.length > 0 && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          title={`Chưa có giá: ${thieuGia.join(', ')}`}
          description="Tiền các vật tư này chưa được cộng. Nhập giá ở Dữ liệu nền → Vật tư & giá." />
      )}

      <Descriptions column={1} size="small" bordered>
        <Descriptions.Item label="Vật tư">{dinhDangTien(tienVatTu)}</Descriptions.Item>
        <Descriptions.Item label="Nhân công">
          {nhanCong ? (
            <>
              {dinhDangTien(nhanCong.soTien)}
              <div><Typography.Text type="secondary">
                {dinhDangSo(nhanCong.dienTich)} m² sàn × {dinhDangTien(nhanCong.donGia)}/m²
              </Typography.Text></div>
            </>
          ) : <Typography.Text type="warning">Nhập diện tích sàn và số tầng ở tab Thông tin</Typography.Text>}
        </Descriptions.Item>
        <Descriptions.Item label={`Dự phòng ${dinhDangSo(duPhong.tyLe * 100)}%`}>{dinhDangTien(duPhong.soTien)}</Descriptions.Item>
        <Descriptions.Item label={<b>Tổng cộng</b>}>
          <Typography.Title level={4} style={{ margin: 0, color: 'var(--mau-chinh)' }}>{dinhDangTien(tongCong)}</Typography.Title>
          <Typography.Text type="secondary">≈ {tienRutGon(tongCong)}</Typography.Text>
        </Descriptions.Item>
      </Descriptions>

      {!chuaChonKhuVuc && (
        <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>Đơn giá: {TEN_NGUON_GIA[nguonGia]}</Typography.Paragraph>
      )}
    </Card>
  );
}
