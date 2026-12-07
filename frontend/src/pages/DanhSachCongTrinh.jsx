// M2 – Danh sách công trình (US02)
import { CopyOutlined, DeleteOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Col, Empty, Form, Modal, Popconfirm, Row, Segmented, Space, Spin, Tag, Typography } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import FormCongTrinh, { duLieuGui } from '../components/FormCongTrinh.jsx';
import { LOAI_MAI, LOAI_MONG, TRANG_THAI, dinhDangSo, hienLoi } from '../dinhDang.js';
import { hienGoiY } from '../khuVuc.js';

const BO_LOC = [{ value: '', label: 'Tất cả' }, ...Object.entries(TRANG_THAI).map(([value, { ten }]) => ({ value, label: ten }))];

function moTa(ct) {
  const phan = [];
  if (ct.dien_tich_san) phan.push(`${dinhDangSo(ct.dien_tich_san)} m²`);
  if (ct.so_tang) phan.push(`${ct.so_tang} tầng`);
  if (ct.loai_mong) phan.push(LOAI_MONG[ct.loai_mong]);
  if (ct.loai_mai) phan.push(LOAI_MAI[ct.loai_mai]);
  return phan.join(' · ') || 'Chưa nhập thông số';
}

export default function DanhSachCongTrinh() {
  const [ds, setDs] = useState(null);
  const [loc, setLoc] = useState('');
  const [moForm, setMoForm] = useState(false);
  const [form] = Form.useForm();
  const dieuHuong = useNavigate();

  const tai = useCallback(() => {
    api(`/cong-trinh${loc ? `?trang_thai=${loc}` : ''}`).then(setDs).catch(hienLoi);
  }, [loc]);
  useEffect(tai, [tai]);

  const tao = async (giaTri) => {
    try {
      const ct = await api('/cong-trinh', { method: 'POST', body: duLieuGui(giaTri) });
      setMoForm(false);
      form.resetFields();
      dieuHuong(`/cong-trinh/${ct.id}`);
    } catch (e) {
      hienLoi(e);
    }
  };

  const hanhDong = (fn) => async (e) => {
    e?.stopPropagation();
    try {
      await fn();
      tai();
    } catch (err) {
      hienLoi(err);
    }
  };

  return (
    <>
      <Space style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }} wrap>
        <Typography.Title level={3} style={{ margin: 0 }}>Công trình</Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => setMoForm(true)}>Công trình mới</Button>
      </Space>
      <div style={{ overflowX: 'auto', marginBottom: 16 }}>
        <Segmented options={BO_LOC} value={loc} onChange={setLoc} />
      </div>

      {ds === null ? <Spin /> : ds.length === 0 ? (
        <Empty description="Chưa có công trình nào" />
      ) : (
        <Row gutter={[12, 12]}>
          {ds.map((ct) => (
            <Col xs={24} md={12} key={ct.id}>
              <Card
                hoverable
                onClick={() => dieuHuong(`/cong-trinh/${ct.id}`)}
                title={ct.ten}
                extra={<Tag color={TRANG_THAI[ct.trang_thai].mau}>{TRANG_THAI[ct.trang_thai].ten}</Tag>}
                actions={[
                  <Button key="nb" type="text" icon={<CopyOutlined />}
                    onClick={hanhDong(() => api(`/cong-trinh/${ct.id}/nhan-ban`, { method: 'POST' }))}>Nhân bản</Button>,
                  <Popconfirm key="xoa" title="Xóa công trình này?" okText="Xóa" cancelText="Hủy"
                    onPopupClick={(e) => e.stopPropagation()}
                    onConfirm={hanhDong(() => api(`/cong-trinh/${ct.id}`, { method: 'DELETE' }))}>
                    <Button type="text" danger icon={<DeleteOutlined />} onClick={(e) => e.stopPropagation()}>Xóa</Button>
                  </Popconfirm>,
                ]}
              >
                <div>{moTa(ct)}</div>
                {ct.ten_khu_vuc && <Typography.Text type="secondary">{ct.ten_tinh} – {ct.ten_khu_vuc}{ct.goi_y_khu_vuc ? ` (${hienGoiY(ct.goi_y_khu_vuc)})` : ''}</Typography.Text>}{ct.ten_khu_vuc && ct.chu_nha && <br />}
                {ct.chu_nha && <Typography.Text type="secondary">Chủ nhà: {ct.chu_nha}</Typography.Text>}
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <Modal title="Công trình mới" open={moForm} okText="Tạo" cancelText="Hủy" forceRender
        onOk={() => form.submit()} onCancel={() => setMoForm(false)}>
        <FormCongTrinh form={form} giaTriDau={{ co_tang_ham: false }} onFinish={tao} />
      </Modal>
    </>
  );
}
