// M3 – Chi tiết công trình: ước tính nhanh, thông tin, chuyển trạng thái (US02, US04)
import { ArrowLeftOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Popconfirm, Result, Space, Spin, Tabs, Tag, Typography } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../api.js';
import FormCongTrinh, { duLieuGui } from '../components/FormCongTrinh.jsx';
import BocTach from '../components/BocTach.jsx';
import UocTinhNhanh from '../components/UocTinhNhanh.jsx';
import VatTuDaMua from '../components/VatTuDaMua.jsx';
import { hienGoiY } from '../khuVuc.js';
import { NUT_CHUYEN, TRANG_THAI, chiDuocXem, hienLoi, thongBao } from '../dinhDang.js';

export default function ChiTietCongTrinh() {
  const { id } = useParams();
  const [ct, setCt] = useState(null);
  const [khongCo, setKhongCo] = useState(false);
  const [form] = Form.useForm();

  const tai = useCallback(() => {
    api(`/cong-trinh/${id}`).then(setCt).catch(() => setKhongCo(true));
  }, [id]);
  useEffect(tai, [tai]);

  if (khongCo) return <Result status="404" title="Không tìm thấy công trình" extra={<Link to="/">Về danh sách</Link>} />;
  if (!ct) return <Spin />;

  const xemThoi = chiDuocXem(ct.trang_thai);

  const luu = async (giaTri) => {
    try {
      const moi = await api(`/cong-trinh/${id}`, { method: 'PUT', body: duLieuGui(giaTri) });
      setCt(moi);
      form.setFieldsValue({ ...moi, co_tang_ham: Boolean(moi.co_tang_ham) });
      thongBao.success('Đã lưu');
      return true;
    } catch (e) {
      hienLoi(e);
      return false;
    }
  };

  const chuyen = async (den) => {
    try {
      setCt(await api(`/cong-trinh/${id}/trang-thai`, { method: 'PUT', body: { trang_thai: den } }));
    } catch (e) {
      hienLoi(e);
    }
  };

  return (
    <>
      <div><Link to="/"><ArrowLeftOutlined /> Công trình</Link></div>
      <Space align="center" wrap style={{ margin: '8px 0 12px' }}>
        <Typography.Title level={3} style={{ margin: 0 }}>{ct.ten}</Typography.Title>
        <Tag color={TRANG_THAI[ct.trang_thai].mau}>{TRANG_THAI[ct.trang_thai].ten}</Tag>
        {ct.ten_khu_vuc ? <Tag>{ct.ten_tinh} – {ct.ten_khu_vuc}{ct.goi_y_khu_vuc ? ` (${hienGoiY(ct.goi_y_khu_vuc)})` : ''}</Tag> : <Tag color="warning">Chưa chọn khu vực</Tag>}
      </Space>

      {NUT_CHUYEN[ct.trang_thai].length > 0 && (
        <Space wrap style={{ display: 'flex', marginBottom: 12 }}>
          {NUT_CHUYEN[ct.trang_thai].map((n) => (
            <Popconfirm key={n.den} title={`${n.ten}?`} okText="Đồng ý" cancelText="Hủy" onConfirm={() => chuyen(n.den)}>
              <Button>{n.ten}</Button>
            </Popconfirm>
          ))}
        </Space>
      )}
      {xemThoi && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          title="Công trình đã hoàn thành hoặc lưu trữ: chỉ được xem. Muốn làm công trình tương tự, hãy nhân bản ở trang danh sách." />
      )}

      <Tabs
        items={[
          {
            key: 'uoc-tinh',
            label: 'Ước tính nhanh',
            children: <UocTinhNhanh congTrinh={ct} chiXem={xemThoi} onLuuThongSo={luu} />,
          },
          {
            key: 'thong-tin',
            label: 'Thông tin',
            forceRender: true,
            children: (
              <Card>
                <FormCongTrinh key={ct.id} form={form} chiXem={xemThoi} onFinish={luu}
                  giaTriDau={{ ...ct, co_tang_ham: Boolean(ct.co_tang_ham) }} />
                {!xemThoi && <Button type="primary" onClick={() => form.submit()}>Lưu thông tin</Button>}
              </Card>
            ),
          },
          { key: 'chi-tiet', label: 'Chi tiết theo cấu kiện', children: <BocTach congTrinh={ct} chiXem={xemThoi} /> },
          // destroyOnHidden: mỗi lần mở tab là tải lại, vì dự trù thay đổi khi sửa cấu kiện ở tab bên cạnh
          { key: 'da-mua', label: 'Vật tư đã mua', destroyOnHidden: true, children: <VatTuDaMua congTrinh={ct} /> },
        ]}
      />
    </>
  );
}
