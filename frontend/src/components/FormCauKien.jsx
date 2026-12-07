// Form nhập cấu kiện từ bản vẽ (US06). Nhãn và đơn vị đổi theo loại cấu kiện;
// tiết diện nhập bằng cm cho quen tay, lưu xuống máy chủ bằng mét.
import { Col, Form, Input, InputNumber, Row, Segmented, Select } from 'antd';
import { useEffect } from 'react';

export const CAU_HINH = {
  mong: {
    ten: 'Móng', nhom: 'be_tong', macDinh: 'BT_M250', thep: true, goiY: 'Móng M1',
    truong: [{ k: 'dai', nhan: 'Dài', dv: 'm' }, { k: 'rong', nhan: 'Rộng', dv: 'm' }, { k: 'cao', nhan: 'Cao', dv: 'm' }],
  },
  cot: {
    ten: 'Cột', nhom: 'be_tong', macDinh: 'BT_M250', thep: true, goiY: 'Cột C1',
    truong: [{ k: 'dai', nhan: 'Cạnh a', dv: 'cm', heSo: 100 }, { k: 'rong', nhan: 'Cạnh b', dv: 'cm', heSo: 100 }, { k: 'cao', nhan: 'Chiều cao', dv: 'm' }],
  },
  dam: {
    ten: 'Dầm', nhom: 'be_tong', macDinh: 'BT_M250', thep: true, goiY: 'Dầm D1',
    truong: [{ k: 'rong', nhan: 'Rộng b', dv: 'cm', heSo: 100 }, { k: 'cao', nhan: 'Cao h', dv: 'cm', heSo: 100 }, { k: 'dai', nhan: 'Chiều dài', dv: 'm' }],
  },
  san: {
    ten: 'Sàn', nhom: 'be_tong', macDinh: 'BT_M250', thep: true, goiY: 'Sàn tầng 1',
    truong: [{ k: 'dai', nhan: 'Dài', dv: 'm' }, { k: 'rong', nhan: 'Rộng', dv: 'm' }, { k: 'cao', nhan: 'Độ dày', dv: 'cm', heSo: 100 }],
  },
  tuong: {
    ten: 'Tường', nhom: 'xay', macDinh: 'XAY_GACH_DAC', tru: true, goiY: 'Tường trục A',
    truong: [{ k: 'dai', nhan: 'Chiều dài', dv: 'm' }, { k: 'cao', nhan: 'Chiều cao', dv: 'm' }, { k: 'rong', nhan: 'Độ dày', dv: 'cm', heSo: 100 }],
  },
  hoan_thien: {
    ten: 'Hoàn thiện', nhom: 'hoan_thien', macDinh: 'TRAT_TUONG', tru: true, goiY: 'Trát tường trong',
    truong: [{ k: 'dai', nhan: 'Dài', dv: 'm' }, { k: 'rong', nhan: 'Rộng / cao', dv: 'm' }],
  },
};

const lamTron = (x) => Math.round(x * 1e6) / 1e6;

// "22 × 22 cm, cao 3,6 m"
export function moTaKichThuoc(ck) {
  const ch = CAU_HINH[ck.loai];
  if (!ch) return '';
  const so = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 2 });
  return ch.truong.map((t) => `${t.nhan.toLowerCase()} ${so.format(lamTron(ck[t.k] * (t.heSo ?? 1)))} ${t.dv}`).join(' · ');
}

// Giá trị lưu (mét) -> giá trị hiển thị trên form
export function sangForm(ck) {
  const ch = CAU_HINH[ck.loai];
  const gt = { ...ck };
  for (const t of ch.truong) if (ck[t.k] != null) gt[t.k] = lamTron(ck[t.k] * (t.heSo ?? 1));
  return gt;
}

// Giá trị form -> dữ liệu gửi API (mét)
export function tuForm(gt) {
  const ch = CAU_HINH[gt.loai];
  const d = {
    loai: gt.loai, ten: gt.ten, so_luong: gt.so_luong, cong_tac_id: gt.cong_tac_id,
    ham_luong_thep: ch.thep ? gt.ham_luong_thep ?? null : null,
    dien_tich_tru: ch.tru ? gt.dien_tich_tru ?? 0 : 0,
    dai: null, rong: null, cao: null,
  };
  for (const t of ch.truong) d[t.k] = gt[t.k] == null ? null : lamTron(gt[t.k] / (t.heSo ?? 1));
  return d;
}

export default function FormCauKien({ form, congTac, onFinish }) {
  const loai = Form.useWatch('loai', form) ?? 'cot';
  const ch = CAU_HINH[loai];
  const hopLoai = congTac.filter((c) => c.nhom === ch.nhom);
  const luaChonCongTac = hopLoai.map((c) => ({ value: c.id, label: c.ten }));
  const idMacDinh = (hopLoai.find((c) => c.ma === ch.macDinh) ?? hopLoai[0])?.id;

  // Mở form mới hoặc đổi loại cấu kiện: chọn sẵn công tác phù hợp đầu tiên
  const congTacHienTai = Form.useWatch('cong_tac_id', form);
  useEffect(() => {
    if (!luaChonCongTac.some((c) => c.value === congTacHienTai) && luaChonCongTac.length) {
      form.setFieldValue('cong_tac_id', idMacDinh);
    }
  }, [loai, congTacHienTai, congTac.length]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Form form={form} layout="vertical" requiredMark={false} onFinish={(gt) => onFinish(tuForm(gt))}>
      <Form.Item name="loai" label="Loại cấu kiện">
        <Segmented block options={Object.entries(CAU_HINH).map(([value, c]) => ({ value, label: c.ten }))} />
      </Form.Item>
      <Row gutter={12}>
        <Col xs={24} sm={16}>
          <Form.Item name="ten" label="Tên" rules={[{ required: true, whitespace: true, message: 'Nhập tên cấu kiện' }]}>
            <Input placeholder={ch.goiY} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item name="so_luong" label="Số lượng" rules={[{ required: true, type: 'integer', min: 1, message: 'Số nguyên ≥ 1' }]}>
            <InputNumber style={{ width: '100%' }} min={1} precision={0} />
          </Form.Item>
        </Col>
        {ch.truong.map((t) => (
          <Col xs={8} key={`${loai}-${t.k}`}>
            {/* R3: kích thước phải lớn hơn 0 */}
            <Form.Item name={t.k} label={`${t.nhan} (${t.dv})`}
              rules={[{ required: true, message: 'Nhập số' }, { type: 'number', min: 0.0001, message: 'Phải > 0' }]}>
              <InputNumber style={{ width: '100%' }} min={0} decimalSeparator="," />
            </Form.Item>
          </Col>
        ))}
      </Row>
      <Form.Item name="cong_tac_id" label="Công tác (vật liệu)" rules={[{ required: true, message: 'Chọn công tác' }]}>
        <Select options={luaChonCongTac} />
      </Form.Item>
      <Row gutter={12}>
        {ch.thep && (
          <Col xs={24} sm={12}>
            <Form.Item name="ham_luong_thep" label="Hàm lượng thép (kg/m³)" extra="Theo bản vẽ kết cấu; để trống nếu chưa có">
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        )}
        {ch.tru && (
          <Col xs={24} sm={12}>
            {/* R4: phần trừ phải nhỏ hơn diện tích mặt (máy chủ kiểm tra) */}
            <Form.Item name="dien_tich_tru" label="Diện tích cửa, lỗ mở trừ đi (m²)">
              <InputNumber style={{ width: '100%' }} min={0} decimalSeparator="," />
            </Form.Item>
          </Col>
        )}
      </Row>
    </Form>
  );
}
