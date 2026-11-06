// M4 – Ước tính nhanh theo m² (US04): tự tính lại mỗi khi đổi thông số
import { Alert, Button, Card, Col, Descriptions, Divider, Form, InputNumber, Radio, Row, Select, Switch, Table, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { GOI, LOAI_MAI, LOAI_MONG, MUC, dinhDangSo, dinhDangTien, thanhLuaChon, tienRutGon } from '../dinhDang.js';

const THONG_SO_CONG_TRINH = ['dien_tich_san', 'so_tang', 'loai_mong', 'loai_mai', 'co_tang_ham'];

const cotChiTiet = [
  { title: 'Hạng mục', dataIndex: 'hang_muc' },
  { title: 'Diện tích (m²)', dataIndex: 'dien_tich', align: 'right', render: dinhDangSo },
  { title: 'Hệ số', dataIndex: 'he_so', align: 'right', render: (v) => `${dinhDangSo(v * 100)}%` },
  { title: 'Quy đổi (m²)', dataIndex: 'quy_doi', align: 'right', render: dinhDangSo },
];

export default function UocTinhNhanh({ congTrinh, chiXem, onLuuThongSo }) {
  const [form] = Form.useForm();
  const [ketQua, setKetQua] = useState(null);
  const [loi, setLoi] = useState(null);
  const henGio = useRef();

  const tinh = (giaTri) => {
    clearTimeout(henGio.current);
    henGio.current = setTimeout(async () => {
      const d = { ...giaTri, co_tang_ham: Boolean(giaTri.co_tang_ham), phu: giaTri.phu ?? {} };
      if (!d.dien_tich_san || !d.so_tang || !d.loai_mong || !d.loai_mai) {
        setKetQua(null);
        setLoi('Nhập diện tích, số tầng, loại móng và loại mái để xem ước tính.');
        return;
      }
      try {
        setKetQua(await api('/uoc-tinh-nhanh', { method: 'POST', body: d }));
        setLoi(null);
      } catch (e) {
        setKetQua(null);
        setLoi(e.chiTiet?.join('; ') ?? e.message);
      }
    }, 250);
  };

  useEffect(() => {
    const dau = {
      dien_tich_san: congTrinh.dien_tich_san ?? undefined,
      so_tang: congTrinh.so_tang ?? undefined,
      loai_mong: congTrinh.loai_mong ?? undefined,
      loai_mai: congTrinh.loai_mai ?? undefined,
      co_tang_ham: Boolean(congTrinh.co_tang_ham),
      goi: 'xay_tho',
      muc: 'pho_thong',
    };
    form.setFieldsValue(dau);
    tinh(form.getFieldsValue(true));
    return () => clearTimeout(henGio.current);
    // Chỉ khởi tạo khi mở công trình khác
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [congTrinh.id]);

  const luuThongSo = async () => {
    const gt = form.getFieldsValue(true);
    if (await onLuuThongSo(Object.fromEntries(THONG_SO_CONG_TRINH.map((k) => [k, gt[k]])))) {
      setLoi(null);
    }
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card title="Thông số">
          <Form form={form} layout="vertical" onValuesChange={(_, tatCa) => tinh(tatCa)}>
            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="dien_tich_san" label="Diện tích sàn (m²)">
                  <InputNumber style={{ width: '100%' }} min={0} max={1000} decimalSeparator="," />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="so_tang" label="Số tầng">
                  <InputNumber style={{ width: '100%' }} min={1} max={5} precision={0} />
                </Form.Item>
              </Col>
            </Row>
            <Form.Item name="loai_mong" label="Móng">
              <Radio.Group optionType="button" options={thanhLuaChon(LOAI_MONG)} />
            </Form.Item>
            <Form.Item name="loai_mai" label="Mái">
              <Radio.Group optionType="button" options={thanhLuaChon(LOAI_MAI)} />
            </Form.Item>
            <Form.Item name="co_tang_ham" label="Có tầng hầm" valuePropName="checked"><Switch /></Form.Item>

            <Typography.Text type="secondary">Phần phụ (m², nếu có)</Typography.Text>
            <Row gutter={8} style={{ marginTop: 4 }}>
              <Col span={8}><Form.Item name={['phu', 'san']} label="Sân"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
              <Col span={8}><Form.Item name={['phu', 'ban_cong']} label="Ban công"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
              <Col span={8}><Form.Item name={['phu', 'tum']} label="Tum"><InputNumber style={{ width: '100%' }} min={0} /></Form.Item></Col>
            </Row>

            <Row gutter={12}>
              <Col span={12}>
                <Form.Item name="goi" label="Gói thi công"><Select options={thanhLuaChon(GOI)} /></Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item name="muc" label="Mức vật liệu"><Select options={thanhLuaChon(MUC)} /></Form.Item>
              </Col>
            </Row>
            {!chiXem && <Button onClick={luuThongSo}>Lưu thông số vào công trình</Button>}
          </Form>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card title="Kết quả ước tính">
          {loi && <Alert type="warning" showIcon title={loi} />}
          {ketQua && (
            <>
              <Table size="small" rowKey="hang_muc" pagination={false} columns={cotChiTiet} dataSource={ketQua.chiTiet}
                scroll={{ x: true }}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3}><b>Tổng diện tích quy đổi</b></Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right"><b>{dinhDangSo(ketQua.tongQuyDoi)}</b></Table.Summary.Cell>
                  </Table.Summary.Row>
                )}
              />
              <Divider />
              <Descriptions column={1} size="small">
                <Descriptions.Item label="Đơn giá">{dinhDangTien(ketQua.donGiaM2)} / m²</Descriptions.Item>
                <Descriptions.Item label="Chi phí">{dinhDangTien(ketQua.chiPhi)}</Descriptions.Item>
                <Descriptions.Item label={`Dự phòng ${dinhDangSo(ketQua.duPhong.tyLe * 100)}%`}>
                  {dinhDangTien(ketQua.duPhong.soTien)}
                </Descriptions.Item>
              </Descriptions>
              <Typography.Text type="secondary">Tổng chi phí dự kiến</Typography.Text>
              <div className="so-lon">{tienRutGon(ketQua.tongCong)}</div>
              <Typography.Text type="secondary">{dinhDangTien(ketQua.tongCong)}</Typography.Text>
            </>
          )}
        </Card>
      </Col>
    </Row>
  );
}
