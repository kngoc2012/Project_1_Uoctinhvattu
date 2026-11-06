// M5 – Dữ liệu nền: vật tư & giá, định mức, hệ số quy đổi, đơn giá/m², tham số (US03)
import { DollarOutlined } from '@ant-design/icons';
import { Button, Collapse, DatePicker, Form, Input, InputNumber, Modal, Space, Switch, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import dayjs from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import OSo from '../components/OSo.jsx';
import { GOI, LOAI_HE_SO, MUC, NHOM_HE_SO, dinhDangSo, dinhDangTien, hienLoi, thongBao } from '../dinhDang.js';

const goiPut = (duongDan, body) => api(duongDan, { method: 'PUT', body });

function LichSuGia({ vatTuId }) {
  const [ds, setDs] = useState(null);
  useEffect(() => {
    api(`/du-lieu-nen/don-gia/${vatTuId}`).then(setDs).catch(hienLoi);
  }, [vatTuId]);
  return (
    <Table size="small" rowKey="id" loading={!ds} dataSource={ds ?? []} pagination={false}
      columns={[
        { title: 'Ngày áp dụng', dataIndex: 'ngay_ap_dung' },
        { title: 'Giá', dataIndex: 'gia', align: 'right', render: dinhDangTien },
        { title: 'Nhà cung cấp', dataIndex: 'nha_cung_cap' },
        { title: 'Nguồn', dataIndex: 'nguon' },
      ]}
    />
  );
}

function TabVatTu() {
  const [ds, setDs] = useState(null);
  const [vatTuGia, setVatTuGia] = useState(null);
  const [form] = Form.useForm();
  const tai = useCallback(() => api('/du-lieu-nen/vat-tu').then(setDs).catch(hienLoi), []);
  useEffect(() => { tai(); }, [tai]);

  const themGia = async (gt) => {
    try {
      await api('/du-lieu-nen/don-gia', {
        method: 'POST',
        body: { ...gt, vat_tu_id: vatTuGia.id, ngay_ap_dung: gt.ngay_ap_dung.format('YYYY-MM-DD') },
      });
      thongBao.success('Đã thêm giá mới');
      setVatTuGia(null);
      tai();
    } catch (e) {
      hienLoi(e);
    }
  };

  return (
    <>
      <Typography.Paragraph type="secondary">
        Giá mới được thêm thành một dòng riêng để giữ lịch sử; khi tính, hệ thống dùng giá có ngày áp dụng gần nhất (luật R6).
        Bấm dấu + đầu dòng để xem lịch sử giá.
      </Typography.Paragraph>
      <Table size="small" rowKey="id" loading={!ds} dataSource={ds ?? []} pagination={false} scroll={{ x: 800 }}
        expandable={{ expandedRowRender: (v) => <LichSuGia vatTuId={v.id} /> }}
        columns={[
          { title: 'Vật tư', dataIndex: 'ten', render: (t, v) => <><b>{t}</b><br /><Typography.Text type="secondary">{v.quy_cach}</Typography.Text></> },
          { title: 'Đơn vị', dataIndex: 'don_vi' },
          {
            title: 'Hao hụt (%)', dataIndex: 'ty_le_hao_hut',
            render: (v, r) => <OSo value={v} heSoHienThi={100} min={0} max={10} style={{ width: 80 }}
              onLuu={(x) => goiPut(`/du-lieu-nen/vat-tu/${r.id}`, { ty_le_hao_hut: x }).then(tai)} />,
          },
          {
            title: 'Giá hiện hành', dataIndex: 'gia_hien_hanh', align: 'right',
            render: (g, v) => <>{dinhDangTien(g)} / {v.don_vi}<br /><Typography.Text type="secondary">từ {v.ngay_gia ?? '—'}</Typography.Text></>,
          },
          {
            title: '', key: 'gia',
            render: (_, v) => <Button size="small" icon={<DollarOutlined />} onClick={() => {
              form.setFieldsValue({ gia: v.gia_hien_hanh, ngay_ap_dung: dayjs(), nha_cung_cap: undefined, nguon: undefined });
              setVatTuGia(v);
            }}>Cập nhật giá</Button>,
          },
        ]}
      />
      <Modal title={`Giá mới: ${vatTuGia?.ten ?? ''}`} open={!!vatTuGia} okText="Lưu" cancelText="Hủy" forceRender
        onOk={() => form.submit()} onCancel={() => setVatTuGia(null)}>
        <Form form={form} layout="vertical" onFinish={themGia}>
          <Form.Item name="gia" label={`Giá (đồng / ${vatTuGia?.don_vi ?? ''})`} rules={[{ required: true, message: 'Nhập giá' }]}>
            <InputNumber style={{ width: '100%' }} min={0} formatter={(v) => (v ? Number(v).toLocaleString('vi-VN') : '')}
              parser={(v) => v.replace(/\D/g, '')} />
          </Form.Item>
          <Form.Item name="ngay_ap_dung" label="Ngày áp dụng" rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="nha_cung_cap" label="Nhà cung cấp"><Input placeholder="VD: Cửa hàng VLXD Minh Anh" /></Form.Item>
          <Form.Item name="nguon" label="Nguồn"><Input placeholder="VD: Công bố giá Sở XD Hà Nội Quý 4/2026" /></Form.Item>
        </Form>
      </Modal>
    </>
  );
}

function TabDinhMuc() {
  const [ds, setDs] = useState(null);
  const tai = useCallback(() => api('/du-lieu-nen/cong-tac').then(setDs).catch(hienLoi), []);
  useEffect(() => { tai(); }, [tai]);
  if (!ds) return null;

  const sua = (dm, body) => goiPut(`/du-lieu-nen/dinh-muc/${dm.cong_tac_id}/${dm.vat_tu_id}`, body).then(tai);

  return (
    <>
      <Typography.Paragraph type="secondary">
        Lượng vật tư cho 1 đơn vị công tác. Nguồn tham khảo: Định mức vật tư 1784/BXD-VP; cột "Xác nhận" là chủ thầu đã kiểm tra.
      </Typography.Paragraph>
      <Collapse
        items={ds.map((ct) => {
          const daXn = ct.dinh_muc.filter((d) => d.da_xac_nhan).length;
          return {
            key: ct.id,
            label: <Space wrap>{ct.ten}<Typography.Text type="secondary">/ {ct.don_vi}</Typography.Text></Space>,
            extra: <Tag color={daXn === ct.dinh_muc.length ? 'green' : 'gold'}>Xác nhận {daXn}/{ct.dinh_muc.length}</Tag>,
            children: (
              <Table size="small" rowKey="vat_tu_id" pagination={false} dataSource={ct.dinh_muc} scroll={{ x: 560 }}
                columns={[
                  { title: 'Vật tư', dataIndex: 'ten_vat_tu' },
                  {
                    title: 'Số lượng', dataIndex: 'so_luong',
                    render: (v, dm) => <Space><OSo value={v} min={0} onLuu={(x) => sua(dm, { so_luong: x })} />{dm.don_vi}</Space>,
                  },
                  {
                    title: 'Xác nhận', dataIndex: 'da_xac_nhan',
                    render: (v, dm) => <Switch size="small" checked={!!v}
                      onChange={(c) => sua(dm, { da_xac_nhan: c ? 1 : 0 }).catch(hienLoi)} />,
                  },
                  { title: 'Ghi chú', dataIndex: 'ghi_chu', render: (g) => g && <Tooltip title={g}><Typography.Text type="secondary" ellipsis style={{ maxWidth: 220 }}>{g}</Typography.Text></Tooltip> },
                ]}
              />
            ),
          };
        })}
      />
    </>
  );
}

function TabHeSo() {
  const [heSo, setHeSo] = useState(null);
  const [donGiaM2, setDonGiaM2] = useState(null);
  const [thamSo, setThamSo] = useState(null);
  const tai = useCallback(() => {
    api('/du-lieu-nen/he-so').then(setHeSo).catch(hienLoi);
    api('/du-lieu-nen/don-gia-m2').then(setDonGiaM2).catch(hienLoi);
    api('/du-lieu-nen/tham-so').then(setThamSo).catch(hienLoi);
  }, []);
  useEffect(() => { tai(); }, [tai]);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <div>
        <Typography.Title level={5}>Hệ số quy đổi diện tích</Typography.Title>
        <Table size="small" rowKey={(r) => `${r.nhom}.${r.loai}`} loading={!heSo} dataSource={heSo ?? []} pagination={false}
          columns={[
            { title: 'Nhóm', dataIndex: 'nhom', render: (v) => NHOM_HE_SO[v] ?? v },
            { title: 'Loại', dataIndex: 'loai', render: (v) => LOAI_HE_SO[v] ?? v },
            {
              title: 'Hệ số (%)', dataIndex: 'he_so',
              render: (v, r) => <OSo value={v} heSoHienThi={100} min={0} style={{ width: 90 }}
                onLuu={(x) => goiPut(`/du-lieu-nen/he-so/${r.nhom}/${r.loai}`, { he_so: x }).then(tai)} />,
            },
            { title: 'Ghi chú', dataIndex: 'ghi_chu', responsive: ['md'] },
          ]}
        />
      </div>
      <div>
        <Typography.Title level={5}>Đơn giá theo m² quy đổi</Typography.Title>
        <Table size="small" rowKey={(r) => `${r.goi}.${r.muc}`} loading={!donGiaM2} dataSource={donGiaM2 ?? []} pagination={false}
          columns={[
            { title: 'Gói', dataIndex: 'goi', render: (v) => GOI[v] },
            { title: 'Mức', dataIndex: 'muc', render: (v) => MUC[v] },
            {
              title: 'Đơn giá (đ/m²)', dataIndex: 'don_gia',
              render: (v, r) => <OSo value={v} min={0} step={100000} style={{ width: 140 }}
                formatter={(x) => (x ? Number(x).toLocaleString('vi-VN') : '')} parser={(x) => x.replace(/\D/g, '')}
                onLuu={(x) => goiPut(`/du-lieu-nen/don-gia-m2/${r.goi}/${r.muc}`, { don_gia: x }).then(tai)} />,
            },
          ]}
        />
      </div>
      <div>
        <Typography.Title level={5}>Tham số chung</Typography.Title>
        <Table size="small" rowKey="ma" loading={!thamSo} dataSource={thamSo ?? []} pagination={false}
          columns={[
            { title: 'Tham số', dataIndex: 'mo_ta' },
            {
              title: 'Giá trị', dataIndex: 'gia_tri',
              render: (v, r) => <Space><OSo value={v} min={0} style={{ width: 140 }}
                onLuu={(x) => goiPut(`/du-lieu-nen/tham-so/${r.ma}`, { gia_tri: x }).then(tai)} />{r.don_vi}</Space>,
            },
          ]}
        />
        <Typography.Text type="secondary">Dự phòng nhập dạng tỷ lệ: 0,1 = 10%. Hiện có {dinhDangSo((thamSo ?? []).length)} tham số.</Typography.Text>
      </div>
    </Space>
  );
}

export default function DuLieuNen() {
  return (
    <>
      <Typography.Title level={3}>Dữ liệu nền</Typography.Title>
      <Tabs
        items={[
          { key: 'vat-tu', label: 'Vật tư & giá', children: <TabVatTu /> },
          { key: 'dinh-muc', label: 'Định mức', children: <TabDinhMuc /> },
          { key: 'he-so', label: 'Hệ số & đơn giá/m²', children: <TabHeSo /> },
        ]}
      />
    </>
  );
}
