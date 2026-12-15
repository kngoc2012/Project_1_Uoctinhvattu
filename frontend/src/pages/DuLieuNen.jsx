// M5 – Dữ liệu nền: vật tư & giá, định mức, hệ số quy đổi, đơn giá/m², tham số (US03)
import { UndoOutlined } from '@ant-design/icons';
import { Button, Collapse, Space, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLaAdmin } from '../auth.jsx';
import BangGiaVatTu from '../components/BangGiaVatTu.jsx';
import OSo from '../components/OSo.jsx';
import { GOI, LOAI_HE_SO, MUC, NHOM_HE_SO, dinhDangSo, hienLoi } from '../dinhDang.js';

const goiPut = (duongDan, body) => api(duongDan, { method: 'PUT', body });

function TabDinhMuc() {
  const laAdmin = useLaAdmin();
  const [ds, setDs] = useState(null);
  const tai = useCallback(() => api('/du-lieu-nen/cong-tac').then(setDs).catch(hienLoi), []);
  useEffect(() => { tai(); }, [tai]);
  if (!ds) return null;

  const duongDan = (dm, loai) => `/du-lieu-nen/${loai}/${dm.cong_tac_id}/${dm.vat_tu_id}`;
  const suaCuaBo = (dm, x) => goiPut(duongDan(dm, 'dinh-muc'), { so_luong: x }).then(tai);
  const suaRieng = (dm, x) => goiPut(duongDan(dm, 'dinh-muc-rieng'), { so_luong: x }).then(tai);
  const veCuaBo = (dm) => api(duongDan(dm, 'dinh-muc-rieng'), { method: 'DELETE' }).then(tai).catch(hienLoi);

  return (
    <>
      <Typography.Paragraph type="secondary">
        Lượng vật tư cho 1 đơn vị công tác theo Định mức sử dụng vật liệu xây dựng – Phụ lục VII Thông tư 38/2026/TT-BXD
        (số lượng chưa gồm hao hụt, trừ vữa và xi măng của công tác trát, láng, lát).
        Nếu bạn có kinh nghiệm riêng, nhập vào cột &quot;Định mức riêng&quot;: chỉ công trình của bạn tính theo số đó, số của Bộ giữ nguyên.
      </Typography.Paragraph>
      <Collapse
        items={ds.map((ct) => {
          const coRieng = ct.dinh_muc.some((d) => d.so_luong_rieng != null);
          return {
            key: ct.id,
            label: (
              <Space wrap>{ct.ten}<Typography.Text type="secondary">/ {ct.don_vi}</Typography.Text>
                {ct.nguon && <Typography.Text type="secondary" style={{ fontSize: 12 }}>· {ct.nguon}</Typography.Text>}
              </Space>
            ),
            extra: coRieng ? <Tag color="gold">Có định mức riêng</Tag> : null,
            children: (
              <Table size="small" rowKey="vat_tu_id" pagination={false} dataSource={ct.dinh_muc} scroll={{ x: 720 }}
                columns={[
                  {
                    title: 'Vật tư', dataIndex: 'ten_vat_tu',
                    render: (t, dm) => <>{t}{dm.da_gom_hao_hut ? <Tag style={{ marginLeft: 6 }}>đã gồm hao hụt</Tag> : null}</>,
                  },
                  {
                    title: 'Định mức của Bộ', dataIndex: 'so_luong',
                    render: (v, dm) => <Space><OSo value={v} min={0} disabled={!laAdmin} onLuu={(x) => suaCuaBo(dm, x)} />{dm.don_vi}</Space>,
                  },
                  {
                    title: 'Định mức riêng của bạn', dataIndex: 'so_luong_rieng',
                    render: (v, dm) => (
                      <Space>
                        <OSo value={v} min={0} placeholder="Theo Bộ" onLuu={(x) => suaRieng(dm, x)} />
                        {v != null && <Button type="link" size="small" icon={<UndoOutlined />} onClick={() => veCuaBo(dm)}>Về định mức của Bộ</Button>}
                      </Space>
                    ),
                  },
                  {
                    title: 'Nguồn', dataIndex: 'nguon',
                    render: (g, dm) => <Tooltip title={dm.ghi_chu}><Typography.Text type="secondary" style={{ fontSize: 12 }}>{g}</Typography.Text></Tooltip>,
                  },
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
  const laAdmin = useLaAdmin();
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
    <Space orientation="vertical" size="large" style={{ width: '100%' }}>
      {!laAdmin && <Typography.Text type="secondary">Số liệu dùng chung, chỉ quản trị viên được sửa. Đơn giá/m² cho từng công trình có thể đổi ngay trong form ước tính nhanh.</Typography.Text>}
      <div>
        <Typography.Title level={5}>Hệ số quy đổi diện tích</Typography.Title>
        <Table size="small" rowKey={(r) => `${r.nhom}.${r.loai}`} loading={!heSo} dataSource={heSo ?? []} pagination={false}
          columns={[
            { title: 'Nhóm', dataIndex: 'nhom', render: (v) => NHOM_HE_SO[v] ?? v },
            { title: 'Loại', dataIndex: 'loai', render: (v) => LOAI_HE_SO[v] ?? v },
            {
              title: 'Hệ số (%)', dataIndex: 'he_so',
              render: (v, r) => <OSo disabled={!laAdmin} value={v} heSoHienThi={100} min={0} style={{ width: 90 }}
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
              render: (v, r) => <OSo disabled={!laAdmin} value={v} min={0} step={100000} style={{ width: 140 }}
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
              render: (v, r) => <Space><OSo disabled={!laAdmin} value={v} min={0} style={{ width: 140 }}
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
          { key: 'vat-tu', label: 'Vật tư & giá', children: <BangGiaVatTu /> },
          { key: 'dinh-muc', label: 'Định mức', children: <TabDinhMuc /> },
          { key: 'he-so', label: 'Hệ số & đơn giá/m²', children: <TabHeSo /> },
        ]}
      />
    </>
  );
}
