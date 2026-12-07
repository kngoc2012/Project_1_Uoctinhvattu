// Form thông tin công trình, dùng cho tạo mới và sửa (US02)
import { Col, Form, Input, InputNumber, Radio, Row, Select, Switch } from 'antd';
import { useEffect } from 'react';
import { LOAI_MAI, LOAI_MONG, thanhLuaChon } from '../dinhDang.js';
import { TEN_NGUON_GIA, duongDanKhuVuc, useKhuVuc } from '../khuVuc.js';
import ChonKhuVuc from './ChonKhuVuc.jsx';

export default function FormCongTrinh({ form, giaTriDau, chiXem, onFinish }) {
  const dsKhuVuc = useKhuVuc();

  // Danh mục khu vực tải xong thì hiện đúng khu vực đã lưu của công trình
  useEffect(() => {
    if (dsKhuVuc && giaTriDau?.khu_vuc_id) form.setFieldValue('khu_vuc', duongDanKhuVuc(dsKhuVuc, giaTriDau.khu_vuc_id));
  }, [dsKhuVuc, giaTriDau?.khu_vuc_id, form]);

  return (
    <Form form={form} layout="vertical" initialValues={{ nguon_gia: 'cong_bo', ...giaTriDau }} disabled={chiXem} onFinish={onFinish}>
      <Form.Item name="ten" label="Tên công trình" rules={[{ required: true, whitespace: true, message: 'Nhập tên công trình' }]}>
        <Input placeholder="VD: Nhà anh Hùng" />
      </Form.Item>
      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item name="chu_nha" label="Chủ nhà"><Input /></Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="dia_chi" label="Địa chỉ"><Input /></Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="khu_vuc" label="Khu vực (tính giá vật liệu)"
            extra="Tỉnh, thành theo địa giới từ 01/7/2025; khu vực con theo bảng công bố giá của Sở Xây dựng">
            <ChonKhuVuc placeholder="Gõ tên tỉnh, huyện hoặc xã" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item name="nguon_gia" label="Dùng giá">
            <Radio.Group options={Object.entries(TEN_NGUON_GIA).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          {/* R1: 0 < diện tích <= 1000 m² */}
          <Form.Item name="dien_tich_san" label="Diện tích sàn (m²)"
            rules={[{ type: 'number', min: 0.01, max: 1000, message: 'Từ 0,01 đến 1000 m²' }]}>
            <InputNumber style={{ width: '100%' }} min={0} max={1000} decimalSeparator="," />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          <Form.Item name="so_tang" label="Số tầng" rules={[{ type: 'integer', min: 1, max: 5, message: 'Từ 1 đến 5 tầng' }]}>
            <InputNumber style={{ width: '100%' }} min={1} max={5} precision={0} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item name="co_tang_ham" label="Có tầng hầm" valuePropName="checked"><Switch /></Form.Item>
        </Col>
        <Col xs={12}>
          <Form.Item name="loai_mong" label="Loại móng"><Select allowClear options={thanhLuaChon(LOAI_MONG)} /></Form.Item>
        </Col>
        <Col xs={12}>
          <Form.Item name="loai_mai" label="Loại mái"><Select allowClear options={thanhLuaChon(LOAI_MAI)} /></Form.Item>
        </Col>
      </Row>
    </Form>
  );
}

// Chuyển giá trị form sang dữ liệu gửi API (bỏ trường trống); khu vực chọn dạng [tỉnh, id khu vực]
export function duLieuGui({ khu_vuc, ...giaTri }) {
  const d = Object.fromEntries(
    Object.entries(giaTri)
      .filter(([, v]) => v !== undefined && v !== '')
      .map(([k, v]) => [k, k === 'co_tang_ham' ? Boolean(v) : v ?? null])
  );
  if (khu_vuc !== undefined) d.khu_vuc_id = khu_vuc?.[1] ?? null;
  return d;
}
