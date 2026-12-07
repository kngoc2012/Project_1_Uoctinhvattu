// M4 – Ước tính nhanh theo m² (US04): tự tính lại mỗi khi đổi thông số
import { CalculatorOutlined, SlidersOutlined, UndoOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Col, Descriptions, Divider, Form, InputNumber, Radio, Row, Switch, Table, Tag, Typography } from 'antd';
import { useEffect, useRef, useState } from 'react';
import { api } from '../api.js';
import { GOI, LOAI_MAI, LOAI_MONG, MUC, dinhDangSo, dinhDangTien, hienLoi, thanhLuaChon, tienRutGon } from '../dinhDang.js';

const THONG_SO_CONG_TRINH = ['dien_tich_san', 'so_tang', 'loai_mong', 'loai_mai', 'co_tang_ham'];

const cotChiTiet = [
  { title: 'Hạng mục', dataIndex: 'hang_muc' },
  { title: 'Diện tích (m²)', dataIndex: 'dien_tich', align: 'right', render: dinhDangSo },
  { title: 'Hệ số', dataIndex: 'he_so', align: 'right', render: (v) => `${dinhDangSo(v * 100)}%` },
  { title: 'Quy đổi (m²)', dataIndex: 'quy_doi', align: 'right', render: dinhDangSo },
];

const dinhDangNhap = (v) => (v ? Number(v).toLocaleString('vi-VN') : '');
const docSoNhap = (v) => v.replace(/\D/g, '');

export default function UocTinhNhanh({ congTrinh, chiXem, onLuuThongSo }) {
  const [form] = Form.useForm();
  const [ketQua, setKetQua] = useState(null);
  const [loi, setLoi] = useState(null);
  const [bangGia, setBangGia] = useState(null); // { 'xay_tho.pho_thong': 4000000, ... }
  const henGio = useRef();

  const goi = Form.useWatch('goi', form);
  const muc = Form.useWatch('muc', form);
  const donGia = Form.useWatch('don_gia_m2', form);
  const giaMacDinh = bangGia?.[`${goi}.${muc}`];
  const laGiaRieng = donGia != null && giaMacDinh != null && donGia !== giaMacDinh;

  const tinh = (giaTri) => {
    clearTimeout(henGio.current);
    henGio.current = setTimeout(async () => {
      const macDinh = bangGia?.[`${giaTri.goi}.${giaTri.muc}`];
      const d = {
        ...giaTri,
        co_tang_ham: Boolean(giaTri.co_tang_ham),
        phu: giaTri.phu ?? {},
        // Chỉ gửi giá riêng khi người dùng đã sửa khác giá mặc định
        don_gia_m2: giaTri.don_gia_m2 && giaTri.don_gia_m2 !== macDinh ? giaTri.don_gia_m2 : undefined,
      };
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
    api('/du-lieu-nen/don-gia-m2')
      .then((ds) => setBangGia(Object.fromEntries(ds.map((d) => [`${d.goi}.${d.muc}`, d.don_gia]))))
      .catch(hienLoi);
  }, []);

  useEffect(() => {
    if (!bangGia) return undefined;
    form.setFieldsValue({
      dien_tich_san: congTrinh.dien_tich_san ?? undefined,
      so_tang: congTrinh.so_tang ?? undefined,
      loai_mong: congTrinh.loai_mong ?? undefined,
      loai_mai: congTrinh.loai_mai ?? undefined,
      co_tang_ham: Boolean(congTrinh.co_tang_ham),
      goi: 'xay_tho',
      muc: 'pho_thong',
      don_gia_m2: bangGia['xay_tho.pho_thong'],
    });
    tinh(form.getFieldsValue(true));
    return () => clearTimeout(henGio.current);
    // Chỉ khởi tạo khi mở công trình khác hoặc vừa tải xong bảng giá
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [congTrinh.id, bangGia]);

  const khiDoi = (thayDoi, tatCa) => {
    // Đổi gói hoặc mức thì điền lại giá mặc định của lựa chọn mới
    if ('goi' in thayDoi || 'muc' in thayDoi) {
      const macDinh = bangGia?.[`${tatCa.goi}.${tatCa.muc}`];
      form.setFieldValue('don_gia_m2', macDinh);
      tatCa = { ...tatCa, don_gia_m2: macDinh };
    }
    tinh(tatCa);
  };

  const veGiaMacDinh = () => {
    form.setFieldValue('don_gia_m2', giaMacDinh);
    tinh(form.getFieldsValue(true));
  };

  const luuThongSo = async () => {
    const gt = form.getFieldsValue(true);
    if (await onLuuThongSo(Object.fromEntries(THONG_SO_CONG_TRINH.map((k) => [k, gt[k]])))) {
      setLoi(null);
    }
  };

  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} lg={10}>
        <Card className="the-cam" title={<><SlidersOutlined />Thông số</>}>
          <Form form={form} layout="vertical" onValuesChange={khiDoi}>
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

            <Form.Item name="goi" label="Gói thi công">
              <Radio.Group optionType="button" options={thanhLuaChon(GOI)} />
            </Form.Item>
            <Form.Item name="muc" label="Mức vật liệu">
              <Radio.Group optionType="button" options={thanhLuaChon(MUC)} />
            </Form.Item>
            <Form.Item
              name="don_gia_m2"
              label={<>Đơn giá / m²{laGiaRieng && <Tag color="gold" style={{ marginLeft: 8 }}>Giá riêng</Tag>}</>}
              extra={giaMacDinh != null && (laGiaRieng
                ? <Button type="link" size="small" icon={<UndoOutlined />} style={{ padding: 0 }} onClick={veGiaMacDinh}>
                    Về giá mặc định ({dinhDangTien(giaMacDinh)})
                  </Button>
                : `Giá mặc định của ${GOI[goi]?.toLowerCase()} – ${MUC[muc]?.toLowerCase()}; sửa nếu khách muốn giá khác`)}
              rules={[{ type: 'number', min: 1, message: 'Đơn giá phải lớn hơn 0' }]}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={100000} suffix="đ/m²"
                formatter={dinhDangNhap} parser={docSoNhap} />
            </Form.Item>
            {!chiXem && <Button onClick={luuThongSo}>Lưu thông số vào công trình</Button>}
          </Form>
        </Card>
      </Col>

      <Col xs={24} lg={14}>
        <Card className="the-cam" title={<><CalculatorOutlined />Kết quả ước tính</>}>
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
                <Descriptions.Item label="Đơn giá">
                  {dinhDangTien(ketQua.donGiaM2)} / m²
                  {ketQua.laGiaRieng && <Tag color="gold" style={{ marginLeft: 8 }}>Giá riêng</Tag>}
                </Descriptions.Item>
                <Descriptions.Item label="Chi phí">{dinhDangTien(ketQua.chiPhi)}</Descriptions.Item>
                <Descriptions.Item label={`Dự phòng ${dinhDangSo(ketQua.duPhong.tyLe * 100)}%`}>
                  {dinhDangTien(ketQua.duPhong.soTien)}
                </Descriptions.Item>
              </Descriptions>
              <div className="o-tong">
                <div className="nhan">Tổng chi phí dự kiến</div>
                <div className="so-lon">{tienRutGon(ketQua.tongCong)}</div>
                <Typography.Text type="secondary">{dinhDangTien(ketQua.tongCong)} (đã gồm dự phòng)</Typography.Text>
              </div>
            </>
          )}
        </Card>
      </Col>
    </Row>
  );
}
