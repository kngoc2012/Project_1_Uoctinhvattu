// US10 – Biểu đồ tỷ lệ chi phí: thanh ngang, mỗi dòng một khoản, dài theo số tiền.
// Không cần thư viện biểu đồ: mỗi thanh là một thẻ div có chiều rộng = phần trăm.
// Chỉ hiển thị: số tiền lấy từ trường "chiPhi" máy chủ đã tính.
import { PieChartOutlined } from '@ant-design/icons';
import { Card, Empty, Segmented, Tooltip, Typography } from 'antd';
import { useState } from 'react';
import { dinhDangTien, tienRutGon } from '../dinhDang.js';

const SO_DONG_TOI_DA = 6; // nhiều vật tư quá thì gộp phần còn lại thành "Khác"

// Mỗi cách xem trả về danh sách { ten, tien }
const CACH_XEM = {
  khoan: {
    ten: 'Theo khoản',
    lay: (cp) => [
      { ten: 'Vật tư', tien: cp.tienVatTu },
      { ten: 'Nhân công', tien: cp.nhanCong?.soTien ?? 0 },
      { ten: 'Dự phòng', tien: cp.duPhong.soTien },
    ],
  },
  vatTu: {
    ten: 'Theo vật tư',
    lay: (cp) => cp.vatTu.map((v) => ({ ten: v.ten, tien: v.thanh_tien ?? 0 })),
  },
  hangMuc: {
    ten: 'Theo hạng mục',
    lay: (cp) => cp.theoHangMuc.map((h) => ({ ten: h.ten, tien: h.tien })),
  },
};

// Bỏ dòng 0 đồng, xếp từ lớn đến nhỏ, gộp phần đuôi thành "Khác"
function chuanBi(ds) {
  const coTien = ds.filter((d) => d.tien > 0).sort((a, b) => b.tien - a.tien);
  if (coTien.length <= SO_DONG_TOI_DA) return coTien;
  const dau = coTien.slice(0, SO_DONG_TOI_DA - 1);
  const khac = coTien.slice(SO_DONG_TOI_DA - 1).reduce((s, d) => s + d.tien, 0);
  return [...dau, { ten: 'Khác', tien: khac }];
}

export default function BieuDoChiPhi({ chiPhi }) {
  const [cach, setCach] = useState('khoan');
  const ds = chuanBi(CACH_XEM[cach].lay(chiPhi));
  const tong = ds.reduce((s, d) => s + d.tien, 0);
  const lonNhat = ds[0]?.tien ?? 0;

  return (
    <Card className="the-cam" size="small" title={<><PieChartOutlined />Tỷ lệ chi phí</>}>
      <Segmented block value={cach} onChange={setCach} style={{ marginBottom: 16 }}
        options={Object.entries(CACH_XEM).map(([value, c]) => ({ value, label: c.ten }))} />

      {tong === 0 ? <Empty description="Chưa có số tiền để vẽ (kiểm tra khu vực và giá vật tư)" /> : (
        <div className="bieu-do">
          {ds.map((d) => {
            const phanTram = (d.tien / tong) * 100;
            return (
              <Tooltip key={d.ten} title={`${d.ten}: ${dinhDangTien(d.tien)} (${phanTram.toFixed(1)}%)`}>
                <div className="bd-dong">
                  <div className="bd-nhan">
                    <span>{d.ten}</span>
                    <span><b>{phanTram.toFixed(1)}%</b> <Typography.Text type="secondary">{tienRutGon(d.tien)}</Typography.Text></span>
                  </div>
                  {/* Thanh dài nhất = 100% chiều rộng; các thanh khác theo tỷ lệ với thanh dài nhất */}
                  <div className="bd-ray"><div className="bd-thanh" style={{ width: `${(d.tien / lonNhat) * 100}%` }} /></div>
                </div>
              </Tooltip>
            );
          })}
        </div>
      )}

      {cach === 'hangMuc' && (
        <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>
          Chỉ tính tiền vật tư của từng hạng mục (chưa gồm nhân công, dự phòng).
        </Typography.Paragraph>
      )}
    </Card>
  );
}
