// US15 – So vật tư đã mua với dự trù, cảnh báo khi vượt. Số liệu do backend tính sẵn (doiChieuMua.js)
import { BarChartOutlined } from '@ant-design/icons';
import { Alert, Card, Descriptions, Empty, Progress, Table, Tag, Typography } from 'antd';
import { dinhDangSo, dinhDangTien, soVaDonVi } from '../dinhDang.js';

const phanTram = (tyLe) => `${dinhDangSo(Math.round(tyLe * 1000) / 10)}%`;

const cot = [
  { title: 'Vật tư', dataIndex: 'ten', render: (t) => <b>{t}</b> },
  { title: 'Dự trù', key: 'dt', align: 'right', render: (_, v) => soVaDonVi(v.du_tru, v.don_vi_mua) },
  { title: 'Đã mua', key: 'dm', align: 'right', render: (_, v) => soVaDonVi(v.da_mua, v.don_vi_mua) },
  {
    title: 'Còn lại', key: 'cl', align: 'right',
    render: (_, v) => {
      if (v.vuot > 0) return <Tag color="error" style={{ marginInlineEnd: 0 }}>Vượt {soVaDonVi(v.vuot, v.don_vi_mua)}</Tag>;
      if (v.con_lai === 0) return <Tag color="success" style={{ marginInlineEnd: 0 }}>Đã đủ</Tag>;
      return soVaDonVi(v.con_lai, v.don_vi_mua);
    },
  },
  {
    title: 'Đã mua / dự trù', key: 'tl', width: 240,
    render: (_, v) => (v.ty_le == null
      ? <Typography.Text type="secondary">Không có trong dự trù</Typography.Text>
      : (
        <Progress size="small" percent={Math.min(v.ty_le * 100, 100)} status={v.vuot > 0 ? 'exception' : 'normal'}
          strokeColor={v.vuot > 0 ? undefined : 'var(--mau-chinh)'} format={() => phanTram(v.ty_le)} />
      )),
  },
];

export default function SoSanhDuTru({ doiChieu }) {
  const { vatTu, soVatTuVuot, tienDuTru, tienDaMua, thieuGia } = doiChieu;
  const dsVuot = vatTu.filter((v) => v.vuot > 0);

  return (
    <>
      {soVatTuVuot > 0 && (
        <Alert type="error" showIcon style={{ marginBottom: 12 }}
          title={`${soVatTuVuot} vật tư đã mua vượt dự trù`}
          description={dsVuot.map((v) => (
            <div key={v.vat_tu_id}>
              <b>{v.ten}</b>: đã mua {soVaDonVi(v.da_mua, v.don_vi_mua)}, dự trù {soVaDonVi(v.du_tru, v.don_vi_mua)},
              vượt <b>{soVaDonVi(v.vuot, v.don_vi_mua)}</b>{v.ty_le != null && ` (${phanTram(v.ty_le - 1)})`}
            </div>
          ))} />
      )}

      <Card className="the-cam" style={{ marginBottom: 16 }} title={<><BarChartOutlined /> So với dự trù</>}>
        {/* Vật tư vượt lên đầu để thấy ngay */}
        <Table rowKey="vat_tu_id" size="small" pagination={false} columns={cot}
          dataSource={[...dsVuot, ...vatTu.filter((v) => v.vuot === 0)]}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={'Chưa có dự trù. Nhập cấu kiện ở tab "Chi tiết theo cấu kiện" trước.'} /> }} />
        {vatTu.length > 0 && (
          <Descriptions bordered size="small" column={2} style={{ marginTop: 16 }}
            items={[
              { key: 'mua', label: 'Tiền đã mua', children: <b>{dinhDangTien(tienDaMua)}</b> },
              { key: 'dt', label: 'Tiền vật tư dự trù', children: dinhDangTien(tienDuTru) },
            ]} />
        )}
        {thieuGia.length > 0 && (
          <Typography.Paragraph type="secondary" style={{ margin: '8px 0 0' }}>
            Tiền dự trù chưa gồm vật tư chưa có giá: {thieuGia.join(', ')}.
          </Typography.Paragraph>
        )}
      </Card>
    </>
  );
}
