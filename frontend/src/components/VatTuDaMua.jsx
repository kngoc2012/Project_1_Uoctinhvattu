// US15 – Tab "Vật tư đã mua": so với dự trù; ghi, sửa, xóa từng lần mua khi công trình đang thi công
import { DeleteOutlined, EditOutlined, PlusOutlined, ShoppingCartOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, DatePicker, Empty, Form, Input, InputNumber, Modal, Popconfirm, Row, Select, Space, Spin, Table, Typography } from 'antd';
import dayjs from 'dayjs';
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { dinhDangNhap, dinhDangTien, docSoNhap, donVi, hienLoi, soVaDonVi, thongBao } from '../dinhDang.js';
import SoSanhDuTru from './SoSanhDuTru.jsx';

const MUA_NGUYEN = ['bao', 'vien']; // khớp với backend (muaVatTuService)

export default function VatTuDaMua({ congTrinh }) {
  const [duLieu, setDuLieu] = useState(null); // { lanMua, doiChieu }
  const [dsVatTu, setDsVatTu] = useState([]);
  const [dangSua, setDangSua] = useState(null); // null: đóng form; {}: thêm mới; { id, ... }: sửa
  const [dangGui, setDangGui] = useState(false);
  const [form] = Form.useForm();
  const vatTuId = Form.useWatch('vat_tu_id', form);
  const soLuong = Form.useWatch('so_luong', form);
  const donGia = Form.useWatch('don_gia', form);

  const ghiDuoc = congTrinh.trang_thai === 'dang_thi_cong';

  useEffect(() => {
    Promise.all([api(`/cong-trinh/${congTrinh.id}/lan-mua`), api('/du-lieu-nen/vat-tu')])
      .then(([mua, vatTu]) => { setDuLieu(mua); setDsVatTu(vatTu); })
      .catch(hienLoi);
  }, [congTrinh.id]);

  if (!duLieu) return <Spin />;
  const { lanMua, doiChieu } = duLieu;

  const vatTuChon = dsVatTu.find((v) => v.id === vatTuId);
  const dv = donVi(vatTuChon?.don_vi_mua ?? 'đơn vị');
  // Giá dự trù của 1 đơn vị mua, để người nhập so với giá mua thật
  const duTru = doiChieu.vatTu.find((v) => v.vat_tu_id === vatTuId);
  const giaDuTru = duTru?.du_tru > 0 && duTru.tien_du_tru != null ? duTru.tien_du_tru / duTru.du_tru : null;

  const moForm = (m) => {
    form.resetFields();
    form.setFieldsValue(m.id
      ? { vat_tu_id: m.vat_tu_id, so_luong: m.so_luong, don_gia: m.don_gia, ngay_mua: dayjs(m.ngay_mua), ghi_chu: m.ghi_chu }
      : { ngay_mua: dayjs() });
    setDangSua(m);
  };

  // API trả về luôn danh sách và bảng so sánh mới nên không phải tải lại
  const goi = async (duongDan, tuyChon, thongDiep) => {
    setDangGui(true);
    try {
      setDuLieu(await api(duongDan, tuyChon));
      setDangSua(null);
      thongBao.success(thongDiep);
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangGui(false);
    }
  };

  const luu = (gt) => {
    const body = { ...gt, ngay_mua: gt.ngay_mua.format('YYYY-MM-DD') };
    return dangSua.id
      ? goi(`/lan-mua/${dangSua.id}`, { method: 'PUT', body }, 'Đã sửa lần mua')
      : goi(`/cong-trinh/${congTrinh.id}/lan-mua`, { method: 'POST', body }, 'Đã ghi lần mua');
  };

  const cot = [
    { title: 'Ngày mua', dataIndex: 'ngay_mua', render: (n) => dayjs(n).format('DD/MM/YYYY') },
    { title: 'Vật tư', dataIndex: 'ten', render: (t) => <b>{t}</b> },
    { title: 'Số lượng', key: 'sl', align: 'right', render: (_, m) => soVaDonVi(m.so_luong, m.don_vi_mua) },
    { title: 'Đơn giá', key: 'gia', align: 'right', render: (_, m) => `${dinhDangTien(m.don_gia)}/${donVi(m.don_vi_mua)}` },
    { title: 'Thành tiền', key: 'tien', align: 'right', render: (_, m) => <b>{dinhDangTien(m.so_luong * m.don_gia)}</b> },
    { title: 'Ghi chú', dataIndex: 'ghi_chu', render: (g) => g ?? <Typography.Text type="secondary">—</Typography.Text> },
    ...(ghiDuoc ? [{
      key: 'nut', align: 'right', width: 100,
      render: (_, m) => (
        <Space size={0}>
          <Button type="text" size="small" aria-label="Sửa lần mua" icon={<EditOutlined />} onClick={() => moForm(m)} />
          <Popconfirm title="Xóa lần mua này?" okText="Xóa" cancelText="Hủy" okButtonProps={{ danger: true }}
            onConfirm={() => goi(`/lan-mua/${m.id}`, { method: 'DELETE' }, 'Đã xóa lần mua')}>
            <Button type="text" size="small" danger aria-label="Xóa lần mua" icon={<DeleteOutlined />} />
          </Popconfirm>
        </Space>
      ),
    }] : []),
  ];

  return (
    <>
      {(congTrinh.trang_thai === 'nhap' || congTrinh.trang_thai === 'dang_bao_gia') && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          title={'Chỉ ghi được vật tư đã mua khi công trình ở trạng thái "Đang thi công".'} />
      )}

      <SoSanhDuTru doiChieu={doiChieu} />

      <Card className="the-cam" title={<><ShoppingCartOutlined /> Các lần mua</>}
        extra={ghiDuoc && <Button size="small" icon={<PlusOutlined />} onClick={() => moForm({})}>Ghi lần mua</Button>}>
        <Table rowKey="id" size="small" columns={cot} dataSource={lanMua} pagination={{ pageSize: 20, hideOnSinglePage: true }}
          locale={{ emptyText: <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Chưa ghi lần mua nào" /> }}
          summary={() => lanMua.length > 0 && (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={4}><b>Tổng tiền đã mua</b></Table.Summary.Cell>
              <Table.Summary.Cell index={4} align="right"><b>{dinhDangTien(doiChieu.tienDaMua)}</b></Table.Summary.Cell>
              <Table.Summary.Cell index={5} colSpan={ghiDuoc ? 2 : 1} />
            </Table.Summary.Row>
          )} />
      </Card>

      <Modal open={dangSua !== null} title={dangSua?.id ? 'Sửa lần mua' : 'Ghi lần mua'} okText="Lưu" cancelText="Hủy"
        confirmLoading={dangGui} onOk={() => form.submit()} onCancel={() => setDangSua(null)} forceRender>
        <Form form={form} name="lan-mua" layout="vertical" requiredMark={false} onFinish={luu}>
          <Form.Item name="vat_tu_id" label="Vật tư" rules={[{ required: true, message: 'Chọn vật tư' }]}>
            <Select placeholder="Chọn vật tư" showSearch={{ optionFilterProp: 'label' }}
              options={dsVatTu.map((v) => ({ value: v.id, label: v.ten }))} />
          </Form.Item>
          <Row gutter={12}>
            <Col span={12}>
              <Form.Item name="so_luong" label={`Số lượng (${dv})`}
                rules={[
                  { required: true, message: 'Nhập số lượng' },
                  { type: 'number', min: 0.001, message: 'Phải lớn hơn 0' },
                  {
                    validator: (_, v) => (MUA_NGUYEN.includes(vatTuChon?.don_vi_mua) && v != null && !Number.isInteger(v)
                      ? Promise.reject(new Error(`Số ${dv} phải là số nguyên`)) : Promise.resolve()),
                  },
                ]}>
                <InputNumber style={{ width: '100%' }} min={0} decimalSeparator="," />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="don_gia" label={`Đơn giá (đ/${dv})`} rules={[{ required: true, message: 'Nhập đơn giá' }]}
                extra={giaDuTru != null && `Giá dự trù: ${dinhDangTien(giaDuTru)}/${dv}`}>
                <InputNumber style={{ width: '100%' }} min={0} formatter={dinhDangNhap} parser={docSoNhap} />
              </Form.Item>
            </Col>
          </Row>
          <Form.Item name="ngay_mua" label="Ngày mua" rules={[{ required: true, message: 'Chọn ngày mua' }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} disabledDate={(d) => d.isAfter(dayjs(), 'day')} />
          </Form.Item>
          <Form.Item name="ghi_chu" label="Ghi chú">
            <Input placeholder="VD: Đại lý Hùng, đã giao đủ" />
          </Form.Item>
          {soLuong > 0 && donGia != null && donGia !== '' && (
            <Typography.Text>Thành tiền: <b>{dinhDangTien(soLuong * donGia)}</b></Typography.Text>
          )}
        </Form>
      </Modal>
    </>
  );
}
