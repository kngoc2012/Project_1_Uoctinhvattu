// US16 – Quên mật khẩu, đổi mật khẩu (chạy trên CSDL tạm, không đụng tới db/app.db)
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, it } from 'node:test';
import { taoCsdl } from '../db/init-db.mjs';
import { taoApp } from '../src/app.js';
import { moCsdl } from '../src/db.js';
import { nguoiDungRepo } from '../src/repositories/nguoiDungRepo.js';
import { bamMatKhau } from '../src/services/authService.js';

const thuMuc = mkdtempSync(join(tmpdir(), 'uoc-tinh-tk-'));
let server, db, base;

async function goi(phuongThuc, duongDan, body, token) {
  const res = await fetch(base + duongDan, {
    method: phuongThuc,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  return { status: res.status, data: await res.json() };
}
const dangNhap = (mat_khau) => goi('POST', '/auth/dang-nhap', { tai_khoan: 'thau@test.vn', mat_khau });

before(async () => {
  const duongDan = join(thuMuc, 'test.db');
  taoCsdl(duongDan);
  db = moCsdl(duongDan);
  server = taoApp(db).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://localhost:${server.address().port}/api`;
  await goi('POST', '/auth/dang-ky', { ho_ten: 'Chủ thầu', email: 'thau@test.vn', so_dien_thoai: '0912345678', mat_khau: 'matkhau1' });
});

after(() => {
  server.close();
  db.close();
  rmSync(thuMuc, { recursive: true, force: true });
});

describe('US16 – Tự đổi mật khẩu', () => {
  it('Chưa đăng nhập thì không đổi được', async () => {
    assert.equal((await goi('PUT', '/auth/mat-khau', { mat_khau_cu: 'matkhau1', mat_khau_moi: 'matkhau2' })).status, 401);
  });

  it('Sai mật khẩu cũ, mật khẩu mới yếu hoặc trùng mật khẩu cũ đều bị chặn (400), mật khẩu giữ nguyên', async () => {
    const { token } = (await dangNhap('matkhau1')).data;
    for (const [cu, moi] of [['saimatkhau1', 'matkhau2'], [undefined, 'matkhau2'], ['matkhau1', 'abc12'], ['matkhau1', undefined], ['matkhau1', 'matkhau1']]) {
      assert.equal((await goi('PUT', '/auth/mat-khau', { mat_khau_cu: cu, mat_khau_moi: moi }, token)).status, 400);
    }
    assert.equal((await dangNhap('matkhau1')).status, 200);
  });

  it('Đổi xong: mọi token cũ bị từ chối, token mới dùng được, chỉ mật khẩu mới đăng nhập được', async () => {
    const mayTinh = (await dangNhap('matkhau1')).data.token;
    const mayKhac = (await dangNhap('matkhau1')).data.token;
    assert.equal((await goi('GET', '/cong-trinh', undefined, mayKhac)).status, 200);

    const kq = await goi('PUT', '/auth/mat-khau', { mat_khau_cu: 'matkhau1', mat_khau_moi: 'matkhau2' }, mayTinh);
    assert.equal(kq.status, 200);
    assert.ok(!('mat_khau_hash' in kq.data.nguoiDung));

    assert.equal((await goi('GET', '/cong-trinh', undefined, mayTinh)).status, 401);
    assert.equal((await goi('GET', '/cong-trinh', undefined, mayKhac)).status, 401);
    assert.equal((await goi('GET', '/cong-trinh', undefined, kq.data.token)).status, 200);
    assert.equal((await dangNhap('matkhau1')).status, 401);
    assert.equal((await dangNhap('matkhau2')).status, 200);
  });
});

describe('US16 – Đang dùng mật khẩu tạm', () => {
  it('Chỉ xem thông tin và đổi mật khẩu được; đổi xong thì dùng bình thường', async () => {
    const id = nguoiDungRepo(db).timTheoEmail('thau@test.vn').id;
    nguoiDungRepo(db).datMatKhau(id, bamMatKhau('tamthoi123'), true);

    const { nguoiDung, token } = (await dangNhap('tamthoi123')).data;
    assert.equal(nguoiDung.phai_doi_mat_khau, 1);
    assert.equal((await goi('GET', '/cong-trinh', undefined, token)).status, 403);
    assert.equal((await goi('GET', '/auth/toi', undefined, token)).status, 200);

    // Không phải nhập lại mật khẩu tạm, nhưng không được giữ nguyên nó
    assert.equal((await goi('PUT', '/auth/mat-khau', { mat_khau_moi: 'tamthoi123' }, token)).status, 400);
    const kq = await goi('PUT', '/auth/mat-khau', { mat_khau_moi: 'matkhau3' }, token);
    assert.equal(kq.data.nguoiDung.phai_doi_mat_khau, 0);
    assert.equal((await goi('GET', '/cong-trinh', undefined, kq.data.token)).status, 200);
  });
});

describe('US16 – Sửa thông tin cá nhân', () => {
  it('Sửa được họ tên, email, số điện thoại, tỉnh thành; không sửa được vai trò; dữ liệu sai hoặc trùng bị chặn', async () => {
    const { nguoiDung, token } = (await goi('POST', '/auth/dang-ky', { ho_ten: 'Bình', email: 'binh@test.vn', so_dien_thoai: '0922222222', mat_khau: 'matkhau1' })).data;
    const sua = (body) => goi('PUT', '/auth/toi', { so_dien_thoai: '0922222222', ...body }, token);

    const kq = await sua({ ho_ten: ' Trần Bình ', email: 'Binh.Moi@Test.vn', tinh_thanh: 'Ninh Bình', so_dien_thoai: '0999 999 999', vai_tro: 'admin' });
    assert.equal(kq.status, 200);
    assert.deepEqual(kq.data, { ...nguoiDung, ho_ten: 'Trần Bình', email: 'binh.moi@test.vn', so_dien_thoai: '0999999999', tinh_thanh: 'Ninh Bình' });

    assert.equal((await sua({ ho_ten: '', email: 'binh@test.vn' })).status, 400);
    assert.equal((await sua({ ho_ten: 'Bình', email: 'khong-phai-email' })).status, 400);
    assert.equal((await sua({ ho_ten: 'Bình', email: 'thau@test.vn' })).status, 409);
    assert.equal((await sua({ ho_ten: 'Bình', email: 'binh@test.vn', so_dien_thoai: '123' })).status, 400);
    assert.equal((await sua({ ho_ten: 'Bình', email: 'binh@test.vn', so_dien_thoai: '0912345678' })).status, 409);
    // Giữ nguyên email của chính mình thì không tính là trùng
    assert.equal((await sua({ ho_ten: 'Bình', email: 'binh.moi@test.vn' })).status, 200);
  });
});

describe('US16 – Admin đặt lại mật khẩu', () => {
  let admin, idAdmin, chuThau, idChuThau;
  before(async () => {
    const a = (await dangNhap('matkhau3')).data; // tài khoản đầu tiên là admin
    [admin, idAdmin] = [a.token, a.nguoiDung.id];
    const c = (await goi('POST', '/auth/dang-ky', { ho_ten: 'Cường', email: 'cuong@test.vn', so_dien_thoai: '0933333333', mat_khau: 'matkhau1' })).data;
    [chuThau, idChuThau] = [c.token, c.nguoiDung.id];
  });

  it('Chủ thầu không xem được danh sách, không đặt lại được mật khẩu của ai (403)', async () => {
    assert.equal((await goi('GET', '/tai-khoan', undefined, chuThau)).status, 403);
    assert.equal((await goi('POST', `/tai-khoan/${idAdmin}/dat-lai-mat-khau`, {}, chuThau)).status, 403);
  });

  it('Admin xem được danh sách, trong đó không có mật khẩu', async () => {
    const { status, data } = await goi('GET', '/tai-khoan', undefined, admin);
    assert.equal(status, 200);
    assert.ok(data.some((nd) => nd.id === idChuThau && nd.so_dien_thoai === '0933333333'));
    assert.ok(data.every((nd) => !('mat_khau_hash' in nd)));
  });

  it('Tài khoản không tồn tại 404; admin tự đặt lại cho mình 400', async () => {
    assert.equal((await goi('POST', '/tai-khoan/9999/dat-lai-mat-khau', {}, admin)).status, 404);
    assert.equal((await goi('POST', `/tai-khoan/${idAdmin}/dat-lai-mat-khau`, {}, admin)).status, 400);
  });

  it('Đặt lại xong: mật khẩu và token cũ hết hiệu lực, đăng nhập bằng mật khẩu tạm thì phải đổi', async () => {
    const vao = (mat_khau) => goi('POST', '/auth/dang-nhap', { tai_khoan: '0933333333', mat_khau });
    const kq = await goi('POST', `/tai-khoan/${idChuThau}/dat-lai-mat-khau`, {}, admin);
    assert.equal(kq.status, 200);
    assert.match(kq.data.mat_khau_tam, /^[a-z2-9]{10}$/);

    assert.equal((await goi('GET', '/cong-trinh', undefined, chuThau)).status, 401);
    assert.equal((await vao('matkhau1')).status, 401);
    const moi = await vao(kq.data.mat_khau_tam);
    assert.equal(moi.status, 200);
    assert.equal(moi.data.nguoiDung.phai_doi_mat_khau, 1);
    assert.equal((await goi('GET', '/cong-trinh', undefined, moi.data.token)).status, 403);
    // Admin không bị ảnh hưởng
    assert.equal((await goi('GET', '/tai-khoan', undefined, admin)).status, 200);
  });
});

describe('US16 – Nâng cấp CSDL đang dùng', () => {
  it('CSDL cũ thiếu cột thì được thêm cột, tài khoản cũ còn nguyên; mở lại lần nữa không lỗi', () => {
    const duongDan = join(thuMuc, 'cu.db');
    taoCsdl(duongDan);
    const cu = new DatabaseSync(duongDan);
    cu.exec('ALTER TABLE nguoi_dung DROP COLUMN phien_ban_token; ALTER TABLE nguoi_dung DROP COLUMN phai_doi_mat_khau;');
    cu.exec("INSERT INTO nguoi_dung (ho_ten, email, so_dien_thoai, mat_khau_hash) VALUES ('Người cũ', 'cu@test.vn', '0900000001', 'x:y')");
    cu.close();

    moCsdl(duongDan).close();
    const moi = moCsdl(duongDan);
    const nd = moi.prepare('SELECT * FROM nguoi_dung').get();
    moi.close();
    assert.equal(nd.ho_ten, 'Người cũ');
    assert.equal(nd.phien_ban_token, 0);
    assert.equal(nd.phai_doi_mat_khau, 0);
  });
});
