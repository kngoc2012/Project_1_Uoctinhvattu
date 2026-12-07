// Tab "Vật tư & giá": giá công bố (Sở Xây dựng) và giá thực tế theo khu vực; nhập cả bảng giá từ file
import { DollarOutlined, DownloadOutlined, UploadOutlined } from '@ant-design/icons';
import { Alert, Button, DatePicker, Form, Input, InputNumber, Modal, Radio, Space, Table, Tag, Tooltip, Typography, Upload } from 'antd';
import dayjs from 'dayjs';
import { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useLaAdmin } from '../auth.jsx';
import { dinhDangTien, hienLoi, thongBao } from '../dinhDang.js';
import { TEN_NGUON_GIA, duongDanKhuVuc, hienGoiY, useKhuVuc } from '../khuVuc.js';
import ChonKhuVuc from './ChonKhuVuc.jsx';
import OSo from './OSo.jsx';

const KHOA_KHU_VUC = 'uoc-tinh-khu-vuc-gia';
const TEN_LOAI_GIA = { cong_bo: 'Công bố', thuc_te: 'Thực tế' };
const dinhDangNhap = (v) => (v ? Number(v).toLocaleString('vi-VN') : '');
const docSoNhap = (v) => v.replace(/\D/g, '');

function nhoKhuVuc(id) {
  try {
    if (id) localStorage.setItem(KHOA_KHU_VUC, String(id));
    return Number(localStorage.getItem(KHOA_KHU_VUC)) || null;
  } catch {
    return null;
  }
}

// Đọc CSV (Excel lưu dạng CSV UTF-8): cột ma_vat_tu, gia; phân tách bằng dấu phẩy hoặc chấm phẩy
export function docFileGia(text) {
  const dong = text.replace(/^﻿/, '').split(/\r?\n/).filter((l) => l.trim());
  if (!dong.length) return [];
  const tach = dong[0].includes(';') ? ';' : ',';
  const cot = dong[0].split(tach).map((c) => c.trim().toLowerCase());
  const iMa = cot.indexOf('ma_vat_tu');
  const iGia = cot.indexOf('gia');
  if (iMa < 0 || iGia < 0) throw new Error('File phải có cột "ma_vat_tu" và "gia" ở dòng đầu');
  return dong.slice(1)
    .map((l) => l.split(tach))
    .filter((o) => o[iMa]?.trim() && o[iGia]?.trim())
    .map((o) => ({ ma_vat_tu: o[iMa].trim(), gia: Number(o[iGia].replace(/\D/g, '')) }));
}

function taiFileMau(vatTu, tenKhuVuc) {
  const dong = ['ma_vat_tu,ten_vat_tu,don_vi,gia', ...vatTu.map((v) => `${v.ma},${v.ten.replace(/,/g, ' ')},${v.don_vi},`)];
  const blob = new Blob(['﻿' + dong.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `mau-bang-gia-${tenKhuVuc}.csv`;
  a.click();
  URL.revokeObjectURL(a.href);
}

function LichSuGia({ vatTuId, khuVucId }) {
  const [ds, setDs] = useState(null);
  useEffect(() => {
    api(`/du-lieu-nen/don-gia/${vatTuId}?khu_vuc_id=${khuVucId}`).then(setDs).catch(hienLoi);
  }, [vatTuId, khuVucId]);
  return (
    <Table size="small" rowKey="id" loading={!ds} dataSource={ds ?? []} pagination={false}
      locale={{ emptyText: 'Chưa có giá cho khu vực này' }}
      columns={[
        { title: 'Ngày áp dụng', dataIndex: 'ngay_ap_dung' },
        { title: 'Loại', dataIndex: 'loai_gia', render: (v) => <Tag color={v === 'cong_bo' ? 'blue' : 'gold'}>{TEN_LOAI_GIA[v]}</Tag> },
        { title: 'Giá', dataIndex: 'gia', align: 'right', render: dinhDangTien },
        { title: 'Số văn bản', dataIndex: 'so_van_ban' },
        { title: 'Nguồn', dataIndex: 'nguon', render: (v, g) => [g.nha_cung_cap, v].filter(Boolean).join(' – ') },
      ]}
    />
  );
}

function OGia({ gia, donVi, khuVucId }) {
  if (!gia) return <Typography.Text type="secondary">Chưa có</Typography.Text>;
  return (
    <Tooltip title={gia.nguon}>
      <div style={{ textAlign: 'right' }}>
        {dinhDangTien(gia.gia)} / {donVi}
        <br />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {gia.so_van_ban ? `${gia.so_van_ban} · ` : ''}từ {dayjs(gia.ngay_ap_dung).format('DD/MM/YYYY')}
          {gia.khu_vuc_id !== khuVucId ? ' · giá toàn tỉnh' : ''}
        </Typography.Text>
      </div>
    </Tooltip>
  );
}

export default function BangGiaVatTu() {
  const dsKhuVuc = useKhuVuc();
  const laAdmin = useLaAdmin();
  const [khuVucId, setKhuVucId] = useState(() => nhoKhuVuc());
  const [ds, setDs] = useState(null);
  const [vatTuGia, setVatTuGia] = useState(null);
  const [moNhap, setMoNhap] = useState(false);
  const [dongNhap, setDongNhap] = useState([]);
  const [loiFile, setLoiFile] = useState(null);
  const [formGia] = Form.useForm();
  const [formNhap] = Form.useForm();

  // Mặc định khu vực đầu tiên có dữ liệu mẫu (Ninh Bình – Khu vực 5) nếu chưa chọn lần nào
  useEffect(() => {
    if (!dsKhuVuc || khuVucId) return;
    const nb = dsKhuVuc.find((t) => t.ma === 'ninh-binh');
    setKhuVucId(nb?.khuVuc.find((k) => k.ten === 'Khu vực 5')?.id ?? dsKhuVuc[0].khuVuc[0].id);
  }, [dsKhuVuc, khuVucId]);

  const tai = useCallback(() => {
    if (!khuVucId) return;
    api(`/du-lieu-nen/vat-tu?khu_vuc_id=${khuVucId}`).then(setDs).catch(hienLoi);
  }, [khuVucId]);
  useEffect(tai, [tai]);

  const duongDan = duongDanKhuVuc(dsKhuVuc, khuVucId);
  const tinh = dsKhuVuc?.find((t) => t.ma === duongDan?.[0]);
  const khuVuc = tinh?.khuVuc.find((k) => k.id === khuVucId);
  const tenKhuVuc = tinh ? `${tinh.ten} – ${khuVuc.ten}${khuVuc.goi_y ? ` (${hienGoiY(khuVuc.goi_y)})` : ''}` : '';
  const chuaCoGiaCongBo = ds && ds.every((v) => !v.gia_cong_bo);

  const chonKhuVuc = (gt) => {
    if (!gt) return;
    nhoKhuVuc(gt[1]);
    setKhuVucId(gt[1]);
  };

  const moCapNhatGia = (v) => {
    formGia.setFieldsValue({
      loai_gia: 'thuc_te', gia: v.gia_thuc_te?.gia ?? v.gia_cong_bo?.gia, ngay_ap_dung: dayjs(),
      so_van_ban: undefined, nha_cung_cap: undefined, nguon: undefined,
    });
    setVatTuGia(v);
  };

  const luuGia = async (gt) => {
    try {
      await api('/du-lieu-nen/don-gia', {
        method: 'POST',
        body: { ...gt, vat_tu_id: vatTuGia.id, khu_vuc_id: khuVucId, ngay_ap_dung: gt.ngay_ap_dung.format('YYYY-MM-DD') },
      });
      thongBao.success('Đã thêm giá mới');
      setVatTuGia(null);
      tai();
    } catch (e) {
      hienLoi(e);
    }
  };

  const moNhapFile = () => {
    formNhap.setFieldsValue({ loai_gia: laAdmin ? 'cong_bo' : 'thuc_te', ngay_ap_dung: dayjs().startOf('month'), so_van_ban: undefined, nguon: undefined });
    setDongNhap([]);
    setLoiFile(null);
    setMoNhap(true);
  };

  const docFile = async (file) => {
    try {
      const dong = docFileGia(await file.text());
      setDongNhap(dong);
      setLoiFile(dong.length ? null : 'File không có dòng giá nào (cột "gia" để trống?)');
    } catch (e) {
      setDongNhap([]);
      setLoiFile(e.message);
    }
    return false; // không tải lên máy chủ, chỉ đọc nội dung
  };

  const nhap = async (gt) => {
    if (!dongNhap.length) return setLoiFile('Chọn file bảng giá trước');
    try {
      const kq = await api('/du-lieu-nen/don-gia/nhap', {
        method: 'POST',
        body: { ...gt, khu_vuc_id: khuVucId, ngay_ap_dung: gt.ngay_ap_dung.format('YYYY-MM-DD'), dong: dongNhap },
      });
      thongBao.success(`Đã nhập ${kq.soDong} dòng giá cho ${tenKhuVuc}`);
      setMoNhap(false);
      tai();
    } catch (e) {
      hienLoi(e);
    }
  };

  const loaiGiaDangChon = Form.useWatch('loai_gia', formGia);
  const coSoVanBan = (loai) => [{ required: loai === 'cong_bo', whitespace: true, message: 'Giá công bố phải ghi số văn bản' }];

  return (
    <>
      <Space wrap style={{ width: '100%', justifyContent: 'space-between', marginBottom: 12 }}>
        <Space wrap>
          <Typography.Text strong>Khu vực:</Typography.Text>
          <ChonKhuVuc style={{ minWidth: 340 }} allowClear={false} value={duongDan} onChange={chonKhuVuc} />
        </Space>
        <Space wrap>
          <Button icon={<DownloadOutlined />} disabled={!ds} onClick={() => taiFileMau(ds, tenKhuVuc)}>Tải file mẫu</Button>
          <Button type="primary" icon={<UploadOutlined />} disabled={!khuVucId} onClick={moNhapFile}>Nhập bảng giá</Button>
        </Space>
      </Space>
      {khuVuc?.mo_ta && khuVuc.ten !== 'Toàn tỉnh' && (
        <Typography.Paragraph type="secondary" style={{ marginTop: -4 }}>{khuVuc.ten} gồm: {hienGoiY(khuVuc.mo_ta)}</Typography.Paragraph>
      )}
      {chuaCoGiaCongBo && (
        <Alert type="info" showIcon style={{ marginBottom: 12 }}
          title={`Chưa có giá công bố cho ${tenKhuVuc}`}
          description={laAdmin
            ? 'Tải bảng công bố giá vật liệu mới nhất trên trang của Sở Xây dựng tỉnh, điền giá vào file mẫu rồi bấm "Nhập bảng giá". Giá công bố bắt buộc ghi số văn bản.'
            : 'Quản trị viên sẽ cập nhật giá công bố của khu vực này. Trong lúc đó bạn có thể nhập giá thực tế của mình bằng nút "Cập nhật giá" hoặc "Nhập bảng giá".'} />
      )}
      <Table size="small" rowKey="id" loading={!ds} dataSource={ds ?? []} pagination={false} scroll={{ x: 900 }}
        expandable={{ expandedRowRender: (v) => <LichSuGia vatTuId={v.id} khuVucId={khuVucId} /> }}
        columns={[
          { title: 'Vật tư', dataIndex: 'ten', render: (t, v) => <><b>{t}</b><br /><Typography.Text type="secondary">{v.ma}</Typography.Text></> },
          { title: 'Đơn vị', dataIndex: 'don_vi', width: 70 },
          {
            title: <Tooltip title="Định mức hao hụt vật liệu trong thi công – Thông tư 38/2026/TT-BXD">Hao hụt (%)</Tooltip>,
            dataIndex: 'ty_le_hao_hut', width: 120,
            render: (v, r) => (
              <Tooltip title={r.nguon_hao_hut}>
                <span><OSo value={v} heSoHienThi={100} min={0} max={10} style={{ width: 80 }} disabled={!laAdmin}
                  onLuu={(x) => api(`/du-lieu-nen/vat-tu/${r.id}`, { method: 'PUT', body: { ty_le_hao_hut: x } }).then(tai)} /></span>
              </Tooltip>
            ),
          },
          { title: 'Giá công bố (Sở XD)', key: 'cb', align: 'right', render: (_, v) => <OGia gia={v.gia_cong_bo} donVi={v.don_vi} khuVucId={khuVucId} /> },
          { title: 'Giá thực tế (của bạn)', key: 'tt', align: 'right', render: (_, v) => <OGia gia={v.gia_thuc_te} donVi={v.don_vi} khuVucId={khuVucId} /> },
          {
            title: '', key: 'nut', width: 130,
            render: (_, v) => <Button size="small" icon={<DollarOutlined />} onClick={() => moCapNhatGia(v)}>Cập nhật giá</Button>,
          },
        ]}
      />
      <Typography.Paragraph type="secondary" style={{ marginTop: 12 }}>
        Giá chưa gồm VAT. Giá thực tế chỉ mình bạn thấy. Giá mới được thêm thành dòng riêng để giữ lịch sử; khi tính dùng giá có ngày áp dụng gần nhất (luật R6).
        Khu vực chưa có giá riêng thì dùng giá &quot;Toàn tỉnh&quot; của cùng tỉnh. Bấm dấu + đầu dòng để xem lịch sử giá.
      </Typography.Paragraph>

      <Modal title={`Giá mới: ${vatTuGia?.ten ?? ''}`} open={!!vatTuGia} okText="Lưu" cancelText="Hủy" forceRender
        onOk={() => formGia.submit()} onCancel={() => setVatTuGia(null)}>
        <Typography.Paragraph type="secondary">Khu vực: {tenKhuVuc}</Typography.Paragraph>
        <Form form={formGia} layout="vertical" onFinish={luuGia}>
          <Form.Item name="loai_gia" label="Loại giá" hidden={!laAdmin}>
            <Radio.Group options={Object.entries(TEN_NGUON_GIA).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Form.Item name="gia" label={`Giá chưa VAT (đồng / ${vatTuGia?.don_vi ?? ''})`} rules={[{ required: true, message: 'Nhập giá' }]}>
            <InputNumber style={{ width: '100%' }} min={0} formatter={dinhDangNhap} parser={docSoNhap} />
          </Form.Item>
          <Form.Item name="ngay_ap_dung" label="Ngày áp dụng" rules={[{ required: true }]}>
            <DatePicker format="DD/MM/YYYY" style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="so_van_ban" label="Số văn bản công bố" hidden={!laAdmin} rules={coSoVanBan(loaiGiaDangChon)}>
            <Input placeholder="VD: 11452/CB-SXD" />
          </Form.Item>
          <Form.Item name="nha_cung_cap" label="Nhà cung cấp"><Input placeholder="VD: Cửa hàng VLXD Minh Anh" /></Form.Item>
          <Form.Item name="nguon" label="Ghi chú nguồn"><Input placeholder="VD: trang 7 bảng công bố tháng 9/2026" /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Nhập bảng giá: ${tenKhuVuc}`} open={moNhap} okText={`Nhập ${dongNhap.length || ''} dòng`} cancelText="Hủy"
        forceRender width={640} onOk={() => formNhap.submit()} onCancel={() => setMoNhap(false)}>
        <Typography.Paragraph type="secondary">
          Bấm &quot;Tải file mẫu&quot;, mở bằng Excel, điền cột <b>gia</b> (đồng, chưa VAT){laAdmin ? ' theo bảng công bố của Sở Xây dựng' : ''},
          lưu dạng CSV UTF-8 rồi chọn file ở đây. Dòng để trống giá sẽ được bỏ qua. Một dòng sai thì không lưu dòng nào.
        </Typography.Paragraph>
        <Form form={formNhap} layout="vertical" onFinish={nhap}>
          <Form.Item name="loai_gia" label="Loại giá" hidden={!laAdmin}>
            <Radio.Group options={Object.entries(TEN_NGUON_GIA).map(([value, label]) => ({ value, label }))} />
          </Form.Item>
          <Space wrap align="start">
            <Form.Item name="ngay_ap_dung" label="Ngày áp dụng" rules={[{ required: true }]}>
              <DatePicker format="DD/MM/YYYY" />
            </Form.Item>
            <Form.Item noStyle shouldUpdate={(a, b) => a.loai_gia !== b.loai_gia}>
              {({ getFieldValue }) => (
                <Form.Item name="so_van_ban" label="Số văn bản" hidden={!laAdmin} rules={coSoVanBan(getFieldValue('loai_gia'))}>
                  <Input placeholder="VD: 11452/CB-SXD" />
                </Form.Item>
              )}
            </Form.Item>
          </Space>
          <Form.Item name="nguon" label="Ghi chú nguồn"><Input placeholder="VD: Công bố giá VLXD tháng 9/2026 – Sở XD Ninh Bình" /></Form.Item>
          <Upload accept=".csv,text/csv" maxCount={1} beforeUpload={docFile} onRemove={() => setDongNhap([])}>
            <Button icon={<UploadOutlined />}>Chọn file CSV</Button>
          </Upload>
          {loiFile && <Alert type="error" showIcon title={loiFile} style={{ marginTop: 12 }} />}
          {dongNhap.length > 0 && (
            <Table size="small" rowKey="ma_vat_tu" pagination={false} style={{ marginTop: 12 }} dataSource={dongNhap}
              columns={[{ title: 'Mã vật tư', dataIndex: 'ma_vat_tu' }, { title: 'Giá', dataIndex: 'gia', align: 'right', render: dinhDangTien }]} />
          )}
        </Form>
      </Modal>
    </>
  );
}
