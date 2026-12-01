// Cấu trúc biểu mẫu ứng tuyển — trường có sẵn + câu hỏi tự thêm, chia phần, "bổ sung sau khi trúng tuyển"
// Lưu trong cai_dat 'form' → cau_truc: { phan: [{ma, ten, mo_ta}], truong: [{ma, phan, bat_buoc, nhan?, kieu?, lua_chon?, goi_y?}] }
// phan của trường: mã một phần | 'bo_sung' (bổ sung sau trúng tuyển) | 'an' (không dùng)

export const BO_SUNG = 'bo_sung'
export const AN = 'an'

export const KIEU = [
  { v: 'chu', t: 'Trả lời ngắn' },
  { v: 'doan', t: 'Đoạn văn' },
  { v: 'chon', t: 'Chọn 1' },
  { v: 'chon_nhieu', t: 'Chọn nhiều' },
  { v: 'so', t: 'Số' },
  { v: 'ngay', t: 'Ngày' }
]
export const tenKieu = (k) => ({ sdt: 'Số điện thoại', email: 'Email', vi_tri: 'Vị trí' })[k] || KIEU.find((x) => x.v === k)?.t || k

export const PHAN_MAC_DINH = [
  { ma: 'p1', ten: 'Bạn là ai?', mo_ta: 'Thông tin cơ bản để Nón Sơn liên hệ với bạn.' },
  { ma: 'p2', ten: 'Kể thêm về bạn', mo_ta: 'Giúp chúng tôi sắp xếp vị trí và khu vực phù hợp.' },
  { ma: 'p3', ten: 'Kinh nghiệm & mong muốn', mo_ta: 'Không có kinh nghiệm cũng không sao — hãy chia sẻ thật lòng.' }
]

// Trường có sẵn: cot = cột trong hồ sơ (hoặc tl:<khóa> lưu trong tra_loi_them); khoa = luôn ở trang ứng tuyển, luôn bắt buộc
export const TRUONG_GOC = [
  { ma: 'ho_ten', nhan: 'Họ và tên', kieu: 'chu', phan: 'p1', bat_buoc: true, khoa: true, mo_duoc: true, placeholder: 'Nguyễn Thị Lan', cot: 'ho_ten' },
  { ma: 'sdt', nhan: 'Điện thoại', kieu: 'sdt', phan: 'p1', bat_buoc: true, khoa: true, mo_duoc: true, placeholder: '09xx xxx xxx', cot: 'sdt', nua: true },
  { ma: 'ngay_sinh', nhan: 'Ngày sinh', kieu: 'ngay', phan: 'p1', bat_buoc: true, khoa: true, mo_duoc: true, cot: 'ngay_sinh', nua: true },
  { ma: 'gioi_tinh', nhan: 'Giới tính', kieu: 'chon', phan: 'p1', bat_buoc: true, khoa: true, mo_duoc: true, lua_chon: ['Nữ', 'Nam'], cot: 'tl:Giới tính' },
  { ma: 'vi_tri_id', nhan: 'Bạn muốn làm', kieu: 'vi_tri', phan: 'p1', bat_buoc: true, khoa: true, mo_duoc: true, cot: 'vi_tri_id' },
  { ma: 'email', nhan: 'Email', kieu: 'email', phan: 'p2', bat_buoc: true, khoa: true, mo_duoc: true, placeholder: 'ban@gmail.com', goi_y: 'Nón Sơn gửi kết quả tuyển dụng qua email này', cot: 'email' },
  { ma: 'chieu_cao', nhan: 'Chiều cao (cm)', kieu: 'so', phan: 'p2', bat_buoc: true, placeholder: '160', min: 100, max: 230, cot: 'chieu_cao', nua: true },
  { ma: 'can_nang', nhan: 'Cân nặng (kg)', kieu: 'so', phan: 'p2', bat_buoc: true, placeholder: '50', min: 30, max: 200, cot: 'can_nang', nua: true },
  { ma: 'cho_o', nhan: 'Chỗ ở hiện tại', kieu: 'chu', phan: 'p2', bat_buoc: true, placeholder: 'Phường/xã, quận/huyện, tỉnh/thành', cot: 'cho_o' },
  { ma: 'khu_vuc_mong_muon', nhan: 'Khu vực mong muốn làm việc', kieu: 'chu', phan: 'p2', bat_buoc: true, placeholder: 'VD: Gò Vấp, Quận 1, Thủ Đức…', cot: 'khu_vuc_mong_muon' },
  { ma: 'hoc_van', nhan: 'Trình độ học vấn', kieu: 'chon', phan: 'p2', bat_buoc: true, nguon_ds: 'hoc_van', khac: true, cot: 'hoc_van' },
  { ma: 'dinh_huong', nhan: 'Bạn muốn', kieu: 'chon', phan: 'p2', bat_buoc: true, nguon_ds: 'dinh_huong', cot: 'dinh_huong' },
  { ma: 'kinh_nghiem', nhan: 'Kinh nghiệm làm việc', kieu: 'doan', phan: 'p3', bat_buoc: false, goi_y: 'Nơi làm, công việc, thời gian — chưa có cũng không sao.', placeholder: 'VD: 1 năm bán hàng thời trang tại…', cot: 'kinh_nghiem' },
  { ma: 'an_tuong', nhan: 'Ấn tượng của bạn về Nón Sơn', kieu: 'doan', phan: 'p3', bat_buoc: false, placeholder: 'Điều bạn thích ở Nón Sơn…', cot: 'an_tuong' },
  { ma: 'thu_nhap_mong_muon', nhan: 'Thu nhập mong muốn', kieu: 'chon', phan: 'p3', bat_buoc: false, lua_chon: ['7–8 triệu', '8–10 triệu', '10–12 triệu', 'Trên 12 triệu', 'Theo năng lực'], cot: 'thu_nhap_mong_muon' },
  { ma: 'nguon', nhan: 'Bạn biết tin tuyển dụng qua', kieu: 'chon_nhieu', phan: 'p3', bat_buoc: true, nguon_ds: 'nguon_lua_chon', khac: true, cot: 'nguon' }
]
export const GOC = Object.fromEntries(TRUONG_GOC.map((t) => [t.ma, t]))

const MD_DS = { hoc_van: ['THPT', 'Trung cấp', 'Cao đẳng', 'Đại học'], dinh_huong: ['Làm việc ổn định', 'Di chuyển linh hoạt'], nguon_lua_chon: [] }

// Gộp cấu hình đã lưu với trường có sẵn → { phan, truong (đủ thuộc tính, đúng thứ tự) }
export function cauTruc(form = {}) {
  const ct = form.cau_truc || {}
  const phan = (ct.phan?.length ? ct.phan : PHAN_MAC_DINH).map((p) => ({ ...p }))
  const maPhan = new Set(phan.map((p) => p.ma))
  const luu = Array.isArray(ct.truong) ? ct.truong : []
  const da = new Set()
  const truong = []
  const chuan = (t) => {
    const g = GOC[t.ma]
    const moKhoa = !!(g?.mo_duoc && t.mo_khoa)
    const x = g ? { ...g, ...t, kieu: g.kieu, cot: g.cot, khoa: g.khoa && !moKhoa, mo_khoa: moKhoa, goc: true } : { kieu: 'chu', ...t, cot: 'tl:' + (t.nhan || t.ma), tu_them: true }
    if (g?.nguon_ds && !t.lua_chon) x.lua_chon = form[g.nguon_ds]?.length ? form[g.nguon_ds] : MD_DS[g.nguon_ds]
    if (x.khoa) { x.bat_buoc = true; if (!maPhan.has(x.phan)) x.phan = phan[0].ma }
    else if (x.phan !== BO_SUNG && x.phan !== AN && !maPhan.has(x.phan)) x.phan = phan[phan.length - 1].ma
    return x
  }
  for (const t of luu) { if (!t?.ma || da.has(t.ma)) continue; da.add(t.ma); truong.push(chuan(t)) }
  for (const g of TRUONG_GOC) if (!da.has(g.ma)) truong.push(chuan({ ma: g.ma, phan: g.phan, bat_buoc: g.bat_buoc }))
  return { phan, truong }
}

// Gọn lại để lưu (chỉ giữ thuộc tính cần)
export function goiLuu({ phan, truong }) {
  return {
    phan: phan.map(({ ma, ten, mo_ta }) => ({ ma, ten, mo_ta: mo_ta || '' })),
    truong: truong.map((t) => {
      const o = { ma: t.ma, phan: t.phan, bat_buoc: !!t.bat_buoc }
      if (t.mo_khoa) o.mo_khoa = true
      if (t.tu_phan && (t.phan === BO_SUNG || t.phan === AN)) o.tu_phan = t.tu_phan
      if (t.tu_them) Object.assign(o, { nhan: t.nhan, kieu: t.kieu, lua_chon: t.lua_chon || [], goi_y: t.goi_y || '' })
      else {
        if (t.nhan !== GOC[t.ma]?.nhan) o.nhan = t.nhan
        if ((t.goi_y || '') !== (GOC[t.ma]?.goi_y || '')) o.goi_y = t.goi_y || ''
      }
      return o
    })
  }
}

export const khoaTL = (t) => (t.cot?.startsWith('tl:') ? t.cot.slice(3) : null)
// Đọc giá trị một trường từ dữ liệu hồ sơ / biểu mẫu
export function layGT(t, f) {
  const k = khoaTL(t)
  return k ? f.tra_loi_them?.[k] : f[t.cot]
}
export const coGiaTri = (v) => (Array.isArray(v) ? v.length > 0 : v != null && String(v).trim() !== '')

export function kiemTruong(t, v, phu = {}) {
  if (t.kieu === 'chon' && t.khac && v === 'Khác' && String(phu.khac || '').trim().length < 2) return 'Ghi rõ lựa chọn khác'
  if (t.kieu === 'chon_nhieu' && t.khac && Array.isArray(v) && v.includes('Khác') && String(phu.khac || '').trim().length < 2) return 'Ghi rõ lựa chọn khác'
  if (!coGiaTri(v)) return t.bat_buoc ? (t.kieu === 'chon' || t.kieu === 'chon_nhieu' || t.kieu === 'vi_tri' ? 'Vui lòng chọn' : 'Vui lòng trả lời câu hỏi này') : null
  if (t.kieu === 'so') { const n = Number(v); if (!Number.isFinite(n) || (t.min != null && n < t.min) || (t.max != null && n > t.max)) return 'Số chưa hợp lệ' }
  if (t.kieu === 'sdt' && !/^0\d{9}$/.test(String(v).replace(/\D/g, '').replace(/^84(\d{9})$/, '0$1'))) return 'Số điện thoại gồm 10 số, bắt đầu bằng 0'
  if (t.kieu === 'email' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(String(v).trim())) return 'Email chưa đúng định dạng — ví dụ: ten@gmail.com'
  return null
}

// Giá trị hồ sơ → dữ liệu biểu mẫu (tách "Khác: …" ra ô ghi rõ)
export function vaoForm(gt = {}, ds = []) {
  const f = { ...gt, tra_loi_them: { ...(gt.tra_loi_them || {}) }, nguon: gt.nguon || [] }
  for (const k of ['chieu_cao', 'can_nang']) f[k] = gt[k] == null ? '' : String(gt[k])
  const hv = ds.find((t) => t.ma === 'hoc_van')
  if (hv && f.hoc_van && /^Khác/.test(f.hoc_van) && !(hv.lua_chon || []).includes(f.hoc_van)) { f.hoc_van_khac = f.hoc_van.replace(/^Khác:?\s*/, ''); f.hoc_van = 'Khác' }
  const ng = ds.find((t) => t.ma === 'nguon')
  if (ng) {
    const khac = f.nguon.find((x) => /^Khác:/.test(x))
    if (khac) { f.nguon_khac = khac.replace(/^Khác:\s*/, ''); f.nguon = f.nguon.map((x) => (x === khac ? 'Khác' : x)) }
  }
  return f
}
// Dữ liệu biểu mẫu → gói gửi lên (chỉ các trường trong ds)
export function raGoi(ds, f) {
  const p = { tra_loi_them: {} }
  for (const t of ds) {
    let v = layGT(t, f)
    if (t.ma === 'hoc_van' && v === 'Khác') v = 'Khác: ' + String(f.hoc_van_khac || '').trim()
    if (t.ma === 'nguon') v = (v || []).map((x) => (x === 'Khác' ? 'Khác: ' + String(f.nguon_khac || '').trim() : x))
    if (typeof v === 'string') v = v.trim()
    const k = khoaTL(t)
    if (k) p.tra_loi_them[k] = v ?? ''
    else p[t.cot] = v ?? ''
  }
  return p
}
export const kiemDs = (ds, f) => {
  const l = {}
  for (const t of ds) {
    const e = kiemTruong(t, layGT(t, f), { khac: t.ma === 'hoc_van' ? f.hoc_van_khac : t.ma === 'nguon' ? f.nguon_khac : '' })
    if (e) l[t.ma] = e
  }
  return l
}
