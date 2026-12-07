// Ô chọn tỉnh, thành -> khu vực. Hiện tên địa phương cạnh "Khu vực N" vì người dùng không biết cách chia của Sở Xây dựng;
// tìm được theo tên tỉnh, khu vực, phường, xã, không cần gõ dấu.
import { Cascader } from 'antd';
import { hienGoiY, luaChonKhuVuc, timKhuVuc, useKhuVuc } from '../khuVuc.js';

export default function ChonKhuVuc(props) {
  const ds = useKhuVuc();
  return (
    <Cascader
      options={luaChonKhuVuc(ds)}
      loading={!ds}
      showSearch={{ filter: timKhuVuc }}
      optionRender={(o) => (
        <div className="kv-muc">
          {o.label}
          {o.goiY && <div className="kv-goi-y">{hienGoiY(o.goiY)}</div>}
        </div>
      )}
      displayRender={(nhan, chon) => {
        const goiY = chon?.at(-1)?.goiY;
        return nhan.join(' / ') + (goiY ? ` (${hienGoiY(goiY)})` : '');
      }}
      {...props}
    />
  );
}
