// Gọi REST API của backend; tự gắn token đăng nhập
const KHOA_TOKEN = 'uoc-tinh-token';

// "Ghi nhớ đăng nhập": lưu token lâu dài (localStorage); không ghi nhớ thì chỉ giữ tới khi đóng trình duyệt
export function layToken() {
  try {
    return localStorage.getItem(KHOA_TOKEN) ?? sessionStorage.getItem(KHOA_TOKEN);
  } catch {
    return null;
  }
}

// Token đang được ghi nhớ lâu dài hay chỉ tới khi đóng trình duyệt
export function dangGhiNho() {
  try {
    return localStorage.getItem(KHOA_TOKEN) !== null;
  } catch {
    return false;
  }
}

export function luuToken(token, ghiNho = true) {
  try {
    localStorage.removeItem(KHOA_TOKEN);
    sessionStorage.removeItem(KHOA_TOKEN);
    if (token) (ghiNho ? localStorage : sessionStorage).setItem(KHOA_TOKEN, token);
  } catch {
    // trình duyệt chặn lưu trữ: phải đăng nhập lại mỗi lần mở
  }
}

export async function api(duongDan, { method = 'GET', body } = {}) {
  const token = layToken();
  const res = await fetch(`/api${duongDan}`, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    if (res.status === 401 && token) {
      luuToken(null);
      window.dispatchEvent(new Event('het-phien'));
    }
    const loi = new Error(data?.loi ?? 'Không kết nối được máy chủ');
    loi.chiTiet = data?.chiTiet;
    throw loi;
  }
  return data;
}

// US11 – Tải file từ API (VD: Excel). Không dùng được link <a href="/api/..."> vì link không gửi kèm token,
// nên phải fetch (có token) → nhận nội dung file (blob) → tạo link tạm trỏ tới blob → bấm hộ để trình duyệt lưu file.
export async function taiFile(duongDan) {
  const token = layToken();
  const res = await fetch(`/api${duongDan}`, { headers: token ? { Authorization: `Bearer ${token}` } : {} });
  if (!res.ok) {
    const data = await res.json().catch(() => null); // lỗi thì máy chủ vẫn trả JSON {loi}
    throw new Error(data?.loi ?? 'Không tải được file');
  }
  // Tên file nằm trong header Content-Disposition, dạng filename*=UTF-8''<tên đã mã hóa>
  const tenMaHoa = res.headers.get('Content-Disposition')?.split("filename*=UTF-8''")[1];
  const tenFile = tenMaHoa ? decodeURIComponent(tenMaHoa) : 'tai-ve';
  const a = document.createElement('a');
  a.href = URL.createObjectURL(await res.blob());
  a.download = tenFile;
  a.click();
  URL.revokeObjectURL(a.href); // trả lại bộ nhớ
  return tenFile;
}
