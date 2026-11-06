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
