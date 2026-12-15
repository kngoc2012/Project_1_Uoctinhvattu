// US12 – Đọc số tiền thành chữ cho báo giá: 553942510 → "Năm trăm năm mươi ba triệu … năm trăm mười đồng"
// Cách làm: tách số thành từng nhóm 3 chữ số (đơn vị, nghìn, triệu, tỷ…), đọc từng nhóm rồi ghép tên nhóm.

const CHU_SO = ['không', 'một', 'hai', 'ba', 'bốn', 'năm', 'sáu', 'bảy', 'tám', 'chín'];
const TEN_NHOM = ['', 'nghìn', 'triệu', 'tỷ', 'nghìn tỷ', 'triệu tỷ'];

// Đọc một nhóm 3 chữ số. "dayDu" = nhóm không đứng đầu, nên phải đọc cả "không trăm", "linh"
// VD: 1.005.000 → nhóm 005 không đứng đầu → "không trăm linh năm nghìn"
function docNhom(so, dayDu) {
  const tram = Math.floor(so / 100);
  const chuc = Math.floor((so % 100) / 10);
  const donVi = so % 10;
  const chu = [];

  if (tram > 0 || dayDu) chu.push(CHU_SO[tram], 'trăm');

  if (chuc === 0) {
    if (donVi > 0 && (tram > 0 || dayDu)) chu.push('linh'); // 105: một trăm linh năm
  } else if (chuc === 1) {
    chu.push('mười'); // 15: mười lăm (không nói "một mươi")
  } else {
    chu.push(CHU_SO[chuc], 'mươi');
  }

  if (donVi === 1 && chuc >= 2) chu.push('mốt'); // 21: hai mươi mốt
  else if (donVi === 5 && chuc >= 1) chu.push('lăm'); // 15, 25: mười lăm, hai mươi lăm
  else if (donVi > 0) chu.push(CHU_SO[donVi]);

  return chu.join(' ');
}

export function docSoTien(soTien) {
  let so = Math.round(Math.abs(soTien ?? 0));
  if (so === 0) return 'Không đồng';

  // Tách nhóm từ phải sang trái: 553942510 → [510, 942, 553]
  const nhom = [];
  while (so > 0) {
    nhom.push(so % 1000);
    so = Math.floor(so / 1000);
  }

  const phan = [];
  for (let i = nhom.length - 1; i >= 0; i--) {
    if (nhom[i] === 0) continue; // nhóm toàn số 0 thì bỏ: 1.000.000 → "một triệu"
    const dungDau = i === nhom.length - 1;
    phan.push(docNhom(nhom[i], !dungDau), TEN_NHOM[i]);
  }

  const cau = `${phan.filter(Boolean).join(' ')} đồng`;
  return cau[0].toUpperCase() + cau.slice(1);
}
