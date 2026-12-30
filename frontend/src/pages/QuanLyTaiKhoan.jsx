// US16 – Admin xem danh sách tài khoản và đặt lại mật khẩu cho người quên.
// App không gửi email, tin nhắn: admin xem mật khẩu tạm ở đây rồi tự báo tới số điện thoại đã đăng ký
import { KeyOutlined } from '@ant-design/icons';
import { App, Button, Table, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../auth.jsx';
import { hienLoi } from '../dinhDang.js';

export default function QuanLyTaiKhoan() {
  const { nguoiDung: toi } = useAuth();
  const { modal } = App.useApp();
  const [ds, setDs] = useState(null);

  useEffect(() => {
    api('/tai-khoan').then(setDs).catch((e) => { hienLoi(e); setDs([]); });
  }, []);

  const datLai = async (nd) => {
    try {
      const kq = await api(`/tai-khoan/${nd.id}/dat-lai-mat-khau`, { method: 'POST' });
      setDs((cu) => cu.map((x) => (x.id === nd.id ? kq.nguoiDung : x)));
      modal.success({
        title: `Mật khẩu tạm của ${nd.ho_ten}`,
        content: (
          <>
            <Typography.Title level={3} copyable style={{ margin: '12px 0', fontFamily: 'monospace', letterSpacing: 1 }}>
              {kq.mat_khau_tam}
            </Typography.Title>
            <p>Gửi mật khẩu này tới số đã đăng ký <b>{nd.so_dien_thoai}</b> (Zalo, SMS hoặc gọi điện).</p>
            <p>Mật khẩu chỉ hiện một lần. Lỡ đóng thì bấm đặt lại lần nữa để có mật khẩu khác.</p>
          </>
        ),
        okText: 'Tôi đã lưu lại',
      });
    } catch (e) {
      hienLoi(e);
    }
  };

  const hoiDatLai = (nd) => modal.confirm({
    title: `Đặt lại mật khẩu của ${nd.ho_ten}?`,
    content: 'Mật khẩu đang dùng sẽ không đăng nhập được nữa và các thiết bị của người này bị đăng xuất. Dữ liệu công trình giữ nguyên.',
    okText: 'Đặt lại',
    cancelText: 'Hủy',
    onOk: () => datLai(nd),
  });

  const cot = [
    {
      title: 'Họ tên', dataIndex: 'ho_ten',
      render: (ten, nd) => (
        <>
          <b>{ten}</b>{' '}
          {nd.vai_tro === 'admin' && <Tag color="gold">Quản trị viên</Tag>}
          {nd.phai_doi_mat_khau ? <Tag>Chưa đổi mật khẩu tạm</Tag> : null}
        </>
      ),
    },
    { title: 'Số điện thoại', dataIndex: 'so_dien_thoai', render: (sdt) => <Typography.Text copyable>{sdt}</Typography.Text> },
    { title: 'Email', dataIndex: 'email' },
    { title: 'Tỉnh / thành', dataIndex: 'tinh_thanh', render: (t) => t ?? '—' },
    {
      key: 'nut', align: 'right',
      render: (_, nd) => (nd.id === toi.id
        ? <Typography.Text type="secondary">Tài khoản của bạn</Typography.Text>
        : <Button size="small" icon={<KeyOutlined />} onClick={() => hoiDatLai(nd)}>Đặt lại mật khẩu</Button>),
    },
  ];

  return (
    <>
      <Typography.Title level={3}>Tài khoản người dùng</Typography.Title>
      <Table rowKey="id" columns={cot} dataSource={ds ?? []} loading={ds === null} pagination={{ pageSize: 20, hideOnSinglePage: true }} />
    </>
  );
}
