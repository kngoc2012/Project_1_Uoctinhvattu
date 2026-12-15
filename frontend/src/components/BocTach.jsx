// M6 – Bóc tách theo cấu kiện (US05–US08): hạng mục, cấu kiện, khối lượng và vật tư
import { AppstoreOutlined, CopyOutlined, DeleteOutlined, EditOutlined, FileExcelOutlined, FilePdfOutlined, HomeOutlined, PlusOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Col, Empty, Form, Input, Modal, Popconfirm, Row, Space, Spin, Table, Tabs, Tag, Tooltip, Typography } from 'antd';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api, taiFile } from '../api.js';
import { dinhDangSo, dinhDangTien, hienLoi, thongBao } from '../dinhDang.js';
import FormCauKien, { CAU_HINH, moTaKichThuoc, sangForm } from './FormCauKien.jsx';
import BieuDoChiPhi from './BieuDoChiPhi.jsx';
import TheChiPhi from './TheChiPhi.jsx';

// Đơn vị lưu trong CSDL viết không dấu (vien, m3) -> hiển thị cho dễ đọc
const TEN_DON_VI = { vien: 'viên', lit: 'lít', m3: 'm³', m2: 'm²' };
const donVi = (dv) => TEN_DON_VI[dv] ?? dv;
const soVaDonVi = (so, dv) => `${dinhDangSo(so)} ${donVi(dv)}`;

// US09: số theo định mức, phần hao hụt và số lượng cần mua (đã quy ra bao, viên…)
const cotVatTu = [
  { title: 'Vật tư', dataIndex: 'ten' },
  { title: 'Theo định mức', key: 'dm', align: 'right', render: (_, v) => soVaDonVi(v.so_luong, v.don_vi) },
  {
    title: <Tooltip title="Hao hụt thi công theo Thông tư 38/2026; trát, láng, lát đã gồm sẵn trong định mức">Hao hụt</Tooltip>,
    key: 'hh', align: 'right',
    render: (_, v) => <Typography.Text type="secondary">{v.hao_hut ? `+${soVaDonVi(v.hao_hut, v.don_vi)}` : '—'}</Typography.Text>,
  },
  {
    title: 'Cần mua', key: 'mua', align: 'right',
    render: (_, v) => (
      <>
        <b>{soVaDonVi(v.so_luong_mua, v.don_vi_mua)}</b>
        {/* Đơn vị mua khác đơn vị tính (kg -> bao) thì ghi thêm số quy đổi để đối chiếu */}
        {v.don_vi_mua !== v.don_vi && <div><Typography.Text type="secondary">{soVaDonVi(v.can_mua, v.don_vi)}</Typography.Text></div>}
      </>
    ),
  },
];

// US10: đơn giá (theo đơn vị trong định mức) và thành tiền của vật tư cả công trình
const LOAI_GIA = { cong_bo: 'công bố', thuc_te: 'thực tế' };
const cotTien = [
  {
    title: 'Đơn giá', key: 'gia', align: 'right',
    render: (_, v) => (v.don_gia == null ? <Tag color="warning">Chưa có giá</Tag> : (
      <Tooltip title={`${v.nguon_don_gia.so_van_ban ?? v.nguon_don_gia.nha_cung_cap ?? ''} · áp dụng từ ${v.nguon_don_gia.ngay_ap_dung} · ${v.nguon_don_gia.ten_khu_vuc}`}>
        {dinhDangTien(v.don_gia)}/{donVi(v.don_vi)}
        <div><Typography.Text type="secondary">giá {LOAI_GIA[v.nguon_don_gia.loai_gia]}</Typography.Text></div>
      </Tooltip>
    )),
  },
  { title: 'Thành tiền', dataIndex: 'thanh_tien', align: 'right', render: (t) => <b>{dinhDangTien(t)}</b> },
];

// Vật tư của một cấu kiện: chưa làm tròn ra đơn vị mua (chỉ làm tròn khi đã cộng dồn)
const cotVatTuCauKien = cotVatTu.slice(0, 3);

function BangVatTu({ ds, cot = cotVatTu }) {
  return <Table size="small" rowKey="vat_tu_id" pagination={false} columns={cot} dataSource={ds} />;
}

export default function BocTach({ congTrinh, chiXem }) {
  const { modal } = App.useApp();
  const [duLieu, setDuLieu] = useState(null);
  const [congTac, setCongTac] = useState([]);
  const [hmChon, setHmChon] = useState(null);
  const [hopTen, setHopTen] = useState(null); // { kieu: 'them' | 'doiTen' | 'saoChep', hm }
  const [hopCauKien, setHopCauKien] = useState(null); // { hangMucId, cauKien? }
  const [dangXuat, setDangXuat] = useState(false); // nút Xuất Excel quay vòng trong lúc chờ file
  const diToi = useNavigate(); // chuyển sang trang báo giá (US12)
  const [formTen] = Form.useForm();
  const [formCk] = Form.useForm();
  const oTen = useRef(null);

  const tai = useCallback(async () => {
    try {
      const d = await api(`/cong-trinh/${congTrinh.id}/boc-tach`);
      setDuLieu(d);
      setHmChon((cu) => (d.hangMuc.some((h) => String(h.id) === cu) ? cu : d.hangMuc[0] && String(d.hangMuc[0].id)));
    } catch (e) {
      hienLoi(e);
    }
  }, [congTrinh.id]);

  useEffect(() => {
    tai();
    api('/du-lieu-nen/cong-tac').then(setCongTac).catch(hienLoi);
  }, [tai]);

  // US11 – máy chủ tạo file .xlsx, trình duyệt lưu về thư mục Tải xuống
  const xuatExcel = async () => {
    setDangXuat(true);
    try {
      thongBao.success(`Đã tải ${await taiFile(`/cong-trinh/${congTrinh.id}/xuat-excel`)}`);
    } catch (e) {
      hienLoi(e);
    } finally {
      setDangXuat(false);
    }
  };

  const chay = async (fn, thongBaoXong) => {
    try {
      const kq = await fn();
      if (thongBaoXong) thongBao.success(thongBaoXong);
      await tai();
      return kq;
    } catch (e) {
      hienLoi(e);
      return null;
    }
  };

  // ===== Hạng mục =====
  const moHopTen = (kieu, hm) => {
    formTen.setFieldsValue({ ten: kieu === 'them' ? '' : kieu === 'saoChep' ? `${hm.ten} (bản sao)` : hm.ten });
    setHopTen({ kieu, hm });
  };

  const luuTen = async ({ ten }) => {
    const { kieu, hm } = hopTen;
    const kq = await chay(() =>
      kieu === 'them' ? api(`/cong-trinh/${congTrinh.id}/hang-muc`, { method: 'POST', body: { ten } })
        : kieu === 'saoChep' ? api(`/hang-muc/${hm.id}/sao-chep`, { method: 'POST', body: { ten } })
          : api(`/hang-muc/${hm.id}`, { method: 'PUT', body: { ten } }));
    if (kq) {
      if (kieu !== 'doiTen') setHmChon(String(kq.id));
      setHopTen(null);
    }
  };

  const xoaHangMuc = (hm) =>
    modal.confirm({
      title: `Xóa hạng mục "${hm.ten}"?`,
      content: `Toàn bộ ${hm.cauKien.length} cấu kiện trong hạng mục cũng bị xóa.`,
      okText: 'Xóa', okButtonProps: { danger: true }, cancelText: 'Hủy',
      onOk: () => chay(() => api(`/hang-muc/${hm.id}`, { method: 'DELETE' }), 'Đã xóa hạng mục'),
    });

  // ===== Cấu kiện =====
  const moHopCauKien = (hangMucId, ck) => {
    formCk.resetFields();
    formCk.setFieldsValue(ck ? sangForm(ck) : { loai: 'cot', so_luong: 1 });
    setHopCauKien({ hangMucId, cauKien: ck });
  };

  const luuCauKien = async (d) => {
    const { hangMucId, cauKien } = hopCauKien;
    const kq = await chay(() =>
      cauKien ? api(`/cau-kien/${cauKien.id}`, { method: 'PUT', body: d })
        : api(`/hang-muc/${hangMucId}/cau-kien`, { method: 'POST', body: d }), cauKien ? 'Đã cập nhật' : 'Đã thêm cấu kiện');
    if (kq) setHopCauKien(null);
  };

  if (!duLieu) return <Spin />;

  const cotCauKien = [
    {
      title: 'Cấu kiện', dataIndex: 'ten',
      render: (ten, ck) => <><Tag>{CAU_HINH[ck.loai]?.ten}</Tag><b>{ten}</b><br /><Typography.Text type="secondary">{moTaKichThuoc(ck)}</Typography.Text></>,
    },
    { title: 'SL', dataIndex: 'so_luong', align: 'right', width: 56 },
    {
      title: 'Khối lượng', key: 'kl',
      render: (_, ck) => ck.khoiLuong.map((k) => (
        <div key={k.cong_tac_id}>{soVaDonVi(k.khoi_luong, k.don_vi)} <Typography.Text type="secondary">{k.ten}</Typography.Text></div>
      )),
    },
    ...(chiXem ? [] : [{
      title: '', key: 'tt', width: 120,
      render: (_, ck) => (
        <Space size={0}>
          <Button type="text" icon={<EditOutlined />} title="Sửa" onClick={() => moHopCauKien(ck.hang_muc_id, ck)} />
          <Button type="text" icon={<CopyOutlined />} title="Nhân bản"
            onClick={() => chay(() => api(`/cau-kien/${ck.id}/nhan-ban`, { method: 'POST' }), 'Đã nhân bản')} />
          <Popconfirm title="Xóa cấu kiện này?" okText="Xóa" cancelText="Hủy"
            onConfirm={() => chay(() => api(`/cau-kien/${ck.id}`, { method: 'DELETE' }), 'Đã xóa')}>
            <Button type="text" danger icon={<DeleteOutlined />} title="Xóa" />
          </Popconfirm>
        </Space>
      ),
    }]),
  ];

  const hmDangChon = duLieu.hangMuc.find((h) => String(h.id) === hmChon);

  return (
    <>
      {duLieu.dinhMucRieng?.length > 0 && (
        <Alert type="warning" showIcon style={{ marginBottom: 12 }}
          title={`Đang tính theo định mức riêng của bạn cho: ${duLieu.dinhMucRieng.join('; ')}`}
          description="Các công tác còn lại theo định mức của Bộ Xây dựng. Đổi ở Dữ liệu nền → Định mức." />
      )}
      {duLieu.hangMuc.length === 0 ? (
        <Card>
          <Empty description="Chia công trình thành các hạng mục (Móng, Tầng 1, Tầng 2, Mái…) rồi nhập cấu kiện theo bản vẽ">
            {!chiXem && <Button type="primary" icon={<PlusOutlined />} onClick={() => moHopTen('them')}>Thêm hạng mục</Button>}
          </Empty>
        </Card>
      ) : (
        <Tabs
          type="editable-card"
          hideAdd={chiXem}
          activeKey={hmChon}
          onChange={setHmChon}
          onEdit={(key, hanhDong) => (hanhDong === 'add' ? moHopTen('them')
            : xoaHangMuc(duLieu.hangMuc.find((h) => String(h.id) === key)))}
          items={duLieu.hangMuc.map((hm) => ({
            key: String(hm.id),
            label: hm.ten,
            closable: !chiXem,
            children: (
              <Card>
                {!chiXem && (
                  <Space wrap style={{ marginBottom: 12 }}>
                    <Button type="primary" icon={<PlusOutlined />} onClick={() => moHopCauKien(hm.id)}>Cấu kiện</Button>
                    <Button icon={<CopyOutlined />} onClick={() => moHopTen('saoChep', hm)}>Sao chép hạng mục</Button>
                    <Button icon={<EditOutlined />} onClick={() => moHopTen('doiTen', hm)}>Đổi tên</Button>
                  </Space>
                )}
                <Table size="small" rowKey="id" pagination={false} scroll={{ x: 620 }} columns={cotCauKien} dataSource={hm.cauKien}
                  locale={{ emptyText: 'Chưa có cấu kiện. Nhập kích thước từ bản vẽ.' }}
                  expandable={{ expandedRowRender: (ck) => <BangVatTu ds={ck.vatTu} cot={cotVatTuCauKien} />, rowExpandable: (ck) => ck.vatTu.length > 0 }} />
              </Card>
            ),
          }))}
        />
      )}

      {duLieu.hangMuc.length > 0 && (
        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          {hmDangChon && (
            <Col xs={24} lg={12}>
              <Card className="the-cam" title={<><AppstoreOutlined />Vật tư: {hmDangChon.ten}</>} size="small"><BangVatTu ds={hmDangChon.tongVatTu} /></Card>
            </Col>
          )}
          <Col xs={24} lg={12}>
            <Space orientation="vertical" size={16} style={{ width: '100%' }}>
              <TheChiPhi chiPhi={duLieu.chiPhi} />
              <BieuDoChiPhi chiPhi={duLieu.chiPhi} />
            </Space>
          </Col>
          <Col xs={24}>
            <Card className="the-cam" title={<><HomeOutlined />Vật tư cả công trình</>} size="small"
              extra={(
                <Space>
                  <Typography.Text type="secondary">đã cộng hao hụt</Typography.Text>
                  <Button size="small" icon={<FileExcelOutlined />} loading={dangXuat} onClick={xuatExcel}>Xuất Excel</Button>
                  <Button size="small" icon={<FilePdfOutlined />} onClick={() => diToi(`/cong-trinh/${congTrinh.id}/bao-gia`)}>Báo giá PDF</Button>
                </Space>
              )}>
              {/* chiPhi.vatTu = tongVatTu kèm đơn giá, thành tiền */}
              <BangVatTu ds={duLieu.chiPhi.vatTu} cot={[...cotVatTu, ...cotTien]} />
            </Card>
          </Col>
        </Row>
      )}

      <Modal open={!!hopTen} forceRender cancelText="Hủy" onCancel={() => setHopTen(null)} onOk={() => formTen.submit()}
        afterOpenChange={(mo) => mo && setTimeout(() => oTen.current?.focus({ cursor: 'all' }), 0)}
        title={{ them: 'Thêm hạng mục', doiTen: 'Đổi tên hạng mục', saoChep: 'Sao chép hạng mục' }[hopTen?.kieu]}
        okText={hopTen?.kieu === 'saoChep' ? 'Sao chép' : 'Lưu'}>
        {hopTen?.kieu === 'saoChep' && (
          <Typography.Paragraph type="secondary">Tạo hạng mục mới có toàn bộ cấu kiện của "{hopTen.hm.ten}" (VD: tầng 2 giống tầng 1).</Typography.Paragraph>
        )}
        <Form form={formTen} layout="vertical" onFinish={luuTen}>
          <Form.Item name="ten" label="Tên hạng mục" rules={[{ required: true, whitespace: true, message: 'Nhập tên hạng mục' }]}>
            <Input ref={oTen} placeholder="VD: Móng, Tầng 1, Mái" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal open={!!hopCauKien} forceRender width={640} cancelText="Hủy" okText="Lưu"
        title={hopCauKien?.cauKien ? 'Sửa cấu kiện' : 'Thêm cấu kiện'}
        onCancel={() => setHopCauKien(null)} onOk={() => formCk.submit()}>
        <FormCauKien form={formCk} congTac={congTac} onFinish={luuCauKien} />
      </Modal>
    </>
  );
}
