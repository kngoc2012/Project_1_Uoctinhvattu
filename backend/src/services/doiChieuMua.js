// US15 – So vật tư đã mua với dự trù. Hàm thuần (không đụng CSDL) để unit test dễ dàng.
//   Còn lại = dự trù − đã mua;  vượt = đã mua − dự trù (khi mua nhiều hơn)
//   Số lượng tính theo đơn vị mua (bao, viên, m³...), cùng đơn vị với cột "Cần mua" của bóc tách.

const lamTron = (v) => Number(v.toFixed(3)); // cộng số lẻ như 0,1 + 0,2 không bị ra 0,30000000000000004

/**
 * @param duTru  vật tư đã gắn giá của tinhChiPhi: [{ vat_tu_id, ten, don_vi_mua, so_luong_mua, thanh_tien }]
 * @param lanMua các lần mua: [{ vat_tu_id, ten, don_vi_mua, so_luong, don_gia }]
 */
export function doiChieuMua(duTru, lanMua) {
  const dong = new Map(duTru.map((vt) => [vt.vat_tu_id, {
    vat_tu_id: vt.vat_tu_id, ten: vt.ten, don_vi_mua: vt.don_vi_mua,
    du_tru: vt.so_luong_mua, tien_du_tru: vt.thanh_tien, da_mua: 0, tien_da_mua: 0,
  }]));

  for (const m of lanMua) {
    // Mua thứ không có trong dự trù: vẫn hiện, coi như dự trù 0 nên toàn bộ là vượt
    if (!dong.has(m.vat_tu_id)) {
      dong.set(m.vat_tu_id, {
        vat_tu_id: m.vat_tu_id, ten: m.ten, don_vi_mua: m.don_vi_mua, du_tru: 0, tien_du_tru: 0, da_mua: 0, tien_da_mua: 0,
      });
    }
    const d = dong.get(m.vat_tu_id);
    d.da_mua += m.so_luong;
    d.tien_da_mua += Math.round(m.so_luong * m.don_gia);
  }

  const vatTu = [...dong.values()].map((d) => {
    const da_mua = lamTron(d.da_mua);
    return {
      ...d,
      da_mua,
      con_lai: lamTron(Math.max(d.du_tru - da_mua, 0)),
      vuot: lamTron(Math.max(da_mua - d.du_tru, 0)),
      ty_le: d.du_tru > 0 ? da_mua / d.du_tru : null, // null: không có trong dự trù
    };
  });

  return {
    vatTu,
    soVatTuVuot: vatTu.filter((d) => d.vuot > 0).length,
    tienDuTru: vatTu.reduce((s, d) => s + (d.tien_du_tru ?? 0), 0),
    tienDaMua: vatTu.reduce((s, d) => s + d.tien_da_mua, 0),
    thieuGia: vatTu.filter((d) => d.tien_du_tru == null).map((d) => d.ten), // chưa cộng vào tienDuTru
  };
}
