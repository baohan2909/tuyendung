import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertOctagon, ArrowRight, Camera, Check, Clock, Copy, Film, Inbox, Mail, Plus, RotateCcw, Search, ShieldCheck, Smartphone, Tag, X } from 'lucide-react'
import { rpc } from '../lib/api'
import { taiLen } from '../lib/upload'
import { duoiTep, mimeVideo, thongTinVideo, xuLyAnh } from '../lib/media'
import { cauTruc, coGiaTri, kiemTruong, layGT } from '../lib/bieuMau'
import { TruongBieuMau, nhomDong } from '../components/TruongBieuMau'
import { fmtGiay, fmtMB, fmtSdt, tenGoi } from '../lib/format'
import { Bao, Btn, Field, Spinner } from '../components/ui'
import { PortalShell } from './Shell'

const KHOA = 'ns-td-ho-so-v2'
const TRONG = {
  ho_ten: '', sdt: '', ngay_sinh: '', vi_tri_id: null, email: '', chieu_cao: '', can_nang: '', cho_o: '',
  khu_vuc_mong_muon: '', hoc_van: '', hoc_van_khac: '', dinh_huong: '', kinh_nghiem: '', an_tuong: '',
  thu_nhap_mong_muon: '', nguon: [], nguon_khac: '', sdt_gioi_thieu: '', tra_loi_them: {}
}
const HERO = ['Bắt đầu', 'hành trình mới', 'cùng Nón Sơn']
const laSdt = (s) => /^0\d{9}$/.test(String(s || '').replace(/\D/g, '').replace(/^84(\d{9})$/, '0$1'))
const chuanSdt = (s) => String(s || '').replace(/\D/g, '').replace(/^84(\d{9})$/, '0$1')
const dongVN = (s) => String(s || '').replace(/\s+/g, ' ').trim()

function docLuu() { try { return JSON.parse(localStorage.getItem(KHOA)) || null } catch (e) { return null } }
function maNguon() {
  const q = new URLSearchParams(window.location.search)
  const h = new URLSearchParams((window.location.hash.split('?')[1]) || '')
  const v = (q.get('src') || h.get('src') || sessionStorage.getItem('ns-td-src') || '').toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 40)
  if (v) sessionStorage.setItem('ns-td-src', v)
  return v || null
}
function thietBi() {
  const u = navigator.userAgent || ''
  const hdh = /iPhone|iPad|iPod/.test(u) ? 'iOS' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac OS/.test(u) ? 'macOS' : 'Khác'
  const tb = /CriOS|Chrome/.test(u) ? 'Chrome' : /FxiOS|Firefox/.test(u) ? 'Firefox' : /Zalo/i.test(u) ? 'Zalo' : /FBAN|FBAV/.test(u) ? 'Facebook' : /Safari/.test(u) ? 'Safari' : 'Trình duyệt'
  return (hdh + ' · ' + tb + ' · ' + window.innerWidth + 'px').slice(0, 200)
}

export default function Apply() {
  const luu = useMemo(docLuu, [])
  const [cfg, setCfg] = useState(null)
  const [loiCfg, setLoiCfg] = useState(null)
  const [f, setF] = useState(() => ({ ...TRONG, ...(luu?.f || {}) }))
  const [nhap, setNhap] = useState(() => luu?.nhap || null)
  const [stt, setStt] = useState(() => luu?.stt || 1)
  const [loi, setLoi] = useState({})
  const [loiChung, setLoiChung] = useState(null)
  const [loiTep, setLoiTep] = useState(null)
  const [dangChuyen, setDangChuyen] = useState(false)
  const [dangNhap, setDangNhap] = useState(false)
  const [tep, setTep] = useState([])
  const [dongY, setDongY] = useState(false)
  const [ketQua, setKetQua] = useState(null)
  const src = useMemo(maNguon, [])
  const sheetRef = useRef(null)
  const cho = useRef(null) // tệp chọn trước khi có bản nháp

  useEffect(() => {
    rpc('td_cau_hinh_cong').then(setCfg).catch((e) => setLoiCfg(e.message))
  }, [])
  useEffect(() => {
    if (ketQua) return
    try { localStorage.setItem(KHOA, JSON.stringify({ f, nhap, stt })) } catch (e) { /* bỏ qua */ }
  }, [f, nhap, stt, ketQua])

  const form = cfg?.form || {}
  const ct = useMemo(() => cauTruc(form), [cfg]) // eslint-disable-line react-hooks/exhaustive-deps
  const minAnh = form.min_anh ?? 2
  const maxAnh = form.max_anh ?? 5
  const maxVideo = (form.max_video_mb ?? 500) * 1048576
  const maxAnhB = (form.max_anh_mb ?? 30) * 1048576
  const viTri = cfg?.vi_tri || []
  const coViTri = cauTruc(form).truong.some((t) => t.ma === 'vi_tri_id' && t.phan !== 'bo_sung' && t.phan !== 'an')
  const vt = coViTri ? viTri.find((v) => v.id === f.vi_tri_id) : null
  // Câu hỏi riêng theo vị trí: hiện ở cuối phần cuối cùng
  const cauHoiVT = (vt?.cau_hoi_them || []).filter((q) => q && q.cau_hoi)
    .map((q) => ({ ma: 'vt:' + q.cau_hoi, nhan: q.cau_hoi, kieu: q.lua_chon?.length ? 'chon' : 'chu', lua_chon: q.lua_chon, bat_buoc: !!q.bat_buoc, cot: 'tl:' + q.cau_hoi }))
  const phan = ct.phan.map((p, i) => ({
    ...p,
    truong: [...ct.truong.filter((t) => t.phan === p.ma), ...(i === ct.phan.length - 1 ? cauHoiVT : [])]
  })).filter((p) => p.truong.length)
  const dsHien = phan.flatMap((p) => p.truong)

  const payload = useCallback(() => {
    const hien = new Set(dsHien.map((t) => t.cot))
    const tl = { ...f.tra_loi_them }
    if (!hien.has('tl:Giới tính')) delete tl['Giới tính']
    const lay = (cot, v) => (hien.has(cot) ? v : '')
    return {
      ho_ten: lay('ho_ten', dongVN(f.ho_ten)), sdt: lay('sdt', chuanSdt(f.sdt)), email: lay('email', (f.email || '').trim()), ngay_sinh: lay('ngay_sinh', f.ngay_sinh), vi_tri_id: hien.has('vi_tri_id') ? f.vi_tri_id : null,
      chieu_cao: lay('chieu_cao', f.chieu_cao), can_nang: lay('can_nang', f.can_nang), cho_o: lay('cho_o', dongVN(f.cho_o)), khu_vuc_mong_muon: lay('khu_vuc_mong_muon', dongVN(f.khu_vuc_mong_muon)),
      hoc_van: lay('hoc_van', f.hoc_van === 'Khác' ? 'Khác: ' + dongVN(f.hoc_van_khac) : f.hoc_van), dinh_huong: lay('dinh_huong', f.dinh_huong),
      kinh_nghiem: lay('kinh_nghiem', (f.kinh_nghiem || '').trim()), an_tuong: lay('an_tuong', (f.an_tuong || '').trim()), thu_nhap_mong_muon: lay('thu_nhap_mong_muon', dongVN(f.thu_nhap_mong_muon)),
      nguon: hien.has('nguon') ? (f.nguon || []).map((n) => (n === 'Khác' ? 'Khác: ' + dongVN(f.nguon_khac) : n)) : [], ma_nguon: src,
      sdt_gioi_thieu: chuanSdt(f.sdt_gioi_thieu), tra_loi_them: tl, thiet_bi: thietBi()
    }
  }, [f, src, dsHien]) // eslint-disable-line react-hooks/exhaustive-deps

  function kiem() {
    const l = {}
    for (const t of dsHien) {
      const khac = t.ma === 'hoc_van' ? f.hoc_van_khac : t.ma === 'nguon' ? f.nguon_khac : ''
      const e = kiemTruong(t, layGT(t, f), { khac })
      if (e) l[t.ma] = e
    }
    if (!l.ngay_sinh && f.ngay_sinh && dsHien.some((t) => t.ma === 'ngay_sinh')) {
      const n = new Date().getFullYear() - Number(f.ngay_sinh.slice(0, 4))
      if (n < 15 || n > 70) l.ngay_sinh = 'Ngày sinh chưa hợp lệ'
    }
    if (f.sdt_gioi_thieu && !laSdt(f.sdt_gioi_thieu)) l.sdt_gioi_thieu = 'Số điện thoại chưa đúng'
    setLoi(l)
    return !Object.keys(l).length
  }
  const denLoi = () => setTimeout(() => document.querySelector('.field.loi, .loi-chu')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 40)
  const datF = (fn) => { setF(fn); if (Object.keys(loi).length) setLoi({}) }

  // Bản nháp để tải ảnh/video: tạo khi chọn tệp lần đầu (cần điền đủ thông tin phía trên)
  async function canNhap() {
    const conHan = nhap && Date.now() - nhap.luc < 20 * 3600 * 1000 && stt < 90
    if (conHan) return nhap
    if (!kiem()) { setLoiTep('Vui lòng điền đủ thông tin phía trên trước khi tải ảnh, video.'); denLoi(); return null }
    setDangNhap(true)
    try {
      const r = await rpc('td_tao_nhap', { p: payload() })
      const n = { id: r.id, ma: r.ma, luc: Date.now() }
      setNhap(n); setStt(1); setTep([])
      return n
    } catch (e) { setLoiTep(e.message); return null } finally { setDangNhap(false) }
  }

  // ---------- tải tệp ----------
  const capNhat = (k, o) => setTep((ds) => ds.map((t) => (t.k === k ? { ...t, ...o } : t)))
  const dangTai = tep.some((t) => t.trangThai === 'dang')
  useEffect(() => {
    if (dangTai || !nhap) return
    const t = tep.find((x) => x.trangThai === 'cho')
    if (!t) return
    xuLyTep(t)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tep, dangTai, nhap])

  async function xuLyTep(t) {
    capNhat(t.k, { trangThai: 'dang', tienDo: 0.03, loi: null })
    try {
      if (t.loai === 'anh') {
        const kq = await xuLyAnh(t.file)
        if (kq) capNhat(t.k, { xem: URL.createObjectURL(kq.nho) })
        const duoi = kq ? 'jpg' : duoiTep(t.file, 'jpg')
        const loai = kq ? 'image/jpeg' : (t.file.type || (duoi === 'heic' ? 'image/heic' : 'image/jpeg'))
        const path = nhap.id + '/anh-' + t.n + '.' + duoi
        await taiLen({ path, blob: kq ? kq.lon : t.file, loai, onTienDo: (p) => capNhat(t.k, { tienDo: 0.05 + p * 0.85 }) })
        if (kq) await taiLen({ path: nhap.id + '/nho-' + t.n + '.jpg', blob: kq.nho, loai: 'image/jpeg' }).catch(() => {})
        capNhat(t.k, { trangThai: 'xong', tienDo: 1, path })
      } else {
        const tt = await thongTinVideo(t.file)
        capNhat(t.k, { thoiLuong: tt.thoiLuong, xem: tt.bia ? URL.createObjectURL(tt.bia) : null })
        const path = nhap.id + '/video-' + t.n + '.' + duoiTep(t.file, 'mp4')
        await taiLen({ path, blob: t.file, loai: mimeVideo(t.file), onTienDo: (p) => capNhat(t.k, { tienDo: 0.02 + p * 0.96 }) })
        if (tt.bia) await taiLen({ path: nhap.id + '/poster-' + t.n + '.jpg', blob: tt.bia, loai: 'image/jpeg' }).catch(() => {})
        capNhat(t.k, { trangThai: 'xong', tienDo: 1, path, thoiLuong: tt.thoiLuong })
      }
    } catch (e) {
      capNhat(t.k, { trangThai: 'loi', loi: e.message || 'Tải thất bại' })
    }
  }

  async function themTep(files, loai) {
    setLoiTep(null); setLoiChung(null)
    const n0 = await canNhap()
    if (!n0) return
    const moi = []
    let n = n0 === nhap ? stt : 1
    const coAnh = n0 === nhap ? tep.filter((t) => t.loai === 'anh').length : 0
    for (const file of files) {
      if (loai === 'anh') {
        if (coAnh + moi.length >= maxAnh) { setLoiTep('Tối đa ' + maxAnh + ' ảnh.'); break }
        if (!/^image\//.test(file.type) && !/\.(heic|heif|jpe?g|png|webp)$/i.test(file.name)) { setLoiTep('Vui lòng chọn tệp ảnh.'); continue }
        if (file.size > maxAnhB) { setLoiTep('Ảnh "' + file.name + '" lớn hơn ' + form.max_anh_mb + ' MB.'); continue }
      } else {
        if (!/^video\//.test(file.type) && !/\.(mp4|mov|webm|3gp|m4v|mpe?g)$/i.test(file.name)) { setLoiTep('Vui lòng chọn tệp video.'); continue }
        if (file.size > maxVideo) { setLoiTep('Video lớn hơn ' + form.max_video_mb + ' MB. Hãy quay ngắn hơn (khoảng 1 phút).'); continue }
      }
      moi.push({ k: Math.random().toString(36).slice(2), n: n++, loai, file, ten: file.name, kich: file.size, trangThai: 'cho', tienDo: 0, xem: loai === 'anh' && /jpe?g|png|webp/i.test(file.type) ? URL.createObjectURL(file) : null })
    }
    if (!moi.length) return
    setStt(n)
    setTep((ds) => (loai === 'video' ? [...ds.filter((t) => t.loai !== 'video'), ...moi.slice(0, 1)] : [...ds, ...moi]))
  }
  const xoaTep = (k) => setTep((ds) => ds.filter((t) => t.k !== k))
  const thuLai = (k) => capNhat(k, { trangThai: 'cho', tienDo: 0, loi: null })

  const anh = tep.filter((t) => t.loai === 'anh')
  const video = tep.find((t) => t.loai === 'video')
  const tatCaXong = tep.length > 0 && tep.every((t) => t.trangThai === 'xong')
  const tienDoChung = tep.length ? tep.reduce((s, t) => s + (t.loai === 'video' ? 4 : 1) * (t.tienDo || 0), 0) / tep.reduce((s, t) => s + (t.loai === 'video' ? 4 : 1), 0) : 0

  // Tiến độ điền: số mục bắt buộc đã có + ảnh + video
  const batBuoc = dsHien.filter((t) => t.bat_buoc)
  const daDien = batBuoc.filter((t) => coGiaTri(layGT(t, f))).length + Math.min(1, anh.filter((t) => t.trangThai === 'xong').length >= minAnh ? 1 : 0) + (video?.trangThai === 'xong' ? 1 : 0)
  const tongMuc = batBuoc.length + 2
  const phanTramDien = Math.round((daDien / Math.max(1, tongMuc)) * 100)

  async function gui() {
    setLoiChung(null)
    if (!kiem()) { setLoiChung('Còn mục chưa điền — xem các ô báo đỏ phía trên.'); denLoi(); return }
    if (anh.length < minAnh) return setLoiChung('Cần ít nhất ' + minAnh + ' ảnh cá nhân.')
    if (!video) return setLoiChung('Vui lòng thêm video giới thiệu bản thân.')
    if (!tatCaXong) return setLoiChung(tep.some((t) => t.trangThai === 'loi') ? 'Có tệp tải lỗi — bấm "Thử lại" trên tệp đó.' : 'Đang tải tệp lên, vui lòng chờ trong giây lát…')
    if (!dongY) return setLoiChung('Vui lòng xác nhận đồng ý ở cuối trang.')
    setDangChuyen(true)
    try {
      const tl = {}
      tep.forEach((t) => { if (t.loai === 'video' && t.thoiLuong) tl[t.path] = Math.round(t.thoiLuong * 10) / 10 })
      const r = await rpc('td_nop_ho_so', { p_id: nhap.id, p: { ...payload(), tep: tep.map((t) => t.path), thoi_luong: tl } })
      { const g = payload(); setKetQua({ ma: r.ma, ten: g.ho_ten || '', sdt: g.sdt || '', email: g.email }) }
      try { localStorage.removeItem(KHOA) } catch (e) { /* bỏ qua */ }
      window.scrollTo({ top: 0 })
    } catch (e) {
      setLoiChung(e.message)
    }
    setDangChuyen(false)
  }

  // ---------- giao diện ----------
  if (ketQua) return <HoanTat kq={ketQua} />
  if (loiCfg) return <PortalShell hero={['Xin lỗi', 'có trục trặc', 'nhỏ']}><Bao kieu="loi">{loiCfg}</Bao><Btn kieu="den" onClick={() => window.location.reload()} icon={RotateCcw}>Tải lại trang</Btn></PortalShell>
  if (!cfg) return <PortalShell hero={HERO} dangTai><div className="dang-tai-trang"><Spinner size={28} /></div></PortalShell>
  if (form.dang_mo === false) return <PortalShell hero={['Tạm ngừng', 'nhận hồ sơ', 'trực tuyến']}><Bao kieu="vang">Hiện Nón Sơn tạm ngừng nhận hồ sơ trực tuyến. Bạn có thể ghé cửa hàng gần nhất hoặc quay lại sau nhé.</Bao></PortalShell>

  const coGioiThieu = (f.nguon || []).some((n) => /giới thiệu/i.test(n)) || f.sdt_gioi_thieu
  return (
    <PortalShell hero={HERO} loiChao={form.loi_chao || 'Việc làm ổn định, môi trường trẻ trung tại hơn 200 cửa hàng Nón Sơn trên toàn quốc.'} sheetRef={sheetRef}>
      <div className="ut-dau">
        <div className="gian"><h2 className="buoc-ten">Hồ sơ ứng tuyển</h2><p className="buoc-mo-ta" style={{ marginTop: 2 }}>Điền trên một trang · khoảng 3 phút</p></div>
        <span className="ut-pt" style={{ '--pt': phanTramDien + '%' }}><b>{phanTramDien}%</b></span>
      </div>

      {phan.map((p, i) => (
        <section key={p.ma} className="ut-phan">
          <div className="ut-phan-dau"><span className="ut-so">{i + 1}</span><div className="gian"><h3>{p.ten}</h3>{p.mo_ta && <p>{p.mo_ta}</p>}</div></div>
          <div className="form-cot">
            {nhomDong(p.truong).map((x) => Array.isArray(x)
              ? <div key={x[0].ma} className="luoi-2">{x.map((t) => <TruongBieuMau key={t.ma} t={t} f={f} setF={datF} loi={loi[t.ma]} viTri={viTri} />)}</div>
              : (
                <div key={x.ma} className="cot" style={{ gap: 12 }}>
                  <TruongBieuMau t={x} f={f} setF={datF} loi={loi[x.ma]} viTri={viTri} />
                  {x.ma === 'nguon' && coGioiThieu && (
                    <Field nhan="SĐT người giới thiệu" loi={loi.sdt_gioi_thieu} value={f.sdt_gioi_thieu} onChange={(e) => datF((o) => ({ ...o, sdt_gioi_thieu: e.target.value }))} inputMode="tel" placeholder="Nếu có" maxLength={14} />
                  )}
                </div>
              ))}
          </div>
        </section>
      ))}

      <section className="ut-phan">
        <div className="ut-phan-dau"><span className="ut-so">{phan.length + 1}</span><div className="gian"><h3>Ảnh & video giới thiệu</h3><p>Ảnh rõ mặt và một video ngắn giới thiệu bản thân.</p></div></div>
        <div className="form-cot">
          <div className="hang" style={{ justifyContent: 'space-between' }}>
            <span className="nhan-nhom" style={{ margin: 0 }}>Ảnh cá nhân · {anh.length}/{maxAnh} <i>*</i></span>
            <span className="nho muted">Tối thiểu {minAnh} ảnh · rõ mặt</span>
          </div>
          <div className="luoi-anh">
            {anh.map((t) => <OAnh key={t.k} t={t} xoa={() => xoaTep(t.k)} thuLai={() => thuLai(t.k)} />)}
            {anh.length < maxAnh && (
              <label className={'o-them' + (dangNhap ? ' cho' : '')}>
                <span className="orb">{dangNhap ? <Spinner size={16} /> : <Camera size={18} />}</span>
                {anh.length ? 'Thêm ảnh' : 'Chọn ảnh'}
                <input type="file" accept="image/*" multiple disabled={dangNhap} onChange={(e) => { themTep([...e.target.files], 'anh'); e.target.value = '' }} aria-label="Chọn ảnh cá nhân" />
              </label>
            )}
          </div>
          <span className="nhan-nhom" style={{ marginTop: 6, marginBottom: 0 }}>Video giới thiệu bản thân <i>*</i></span>
          {video ? <OVideo t={video} xoa={() => xoaTep(video.k)} thuLai={() => thuLai(video.k)} /> : (
            <label className="o-video trong">
              <span className="orb">{dangNhap ? <Spinner size={16} /> : <Film size={19} />}</span>
              <span className="thong-tin"><b>Quay hoặc chọn video</b><span>Khoảng 30–60 giây: giới thiệu tên, tuổi, kinh nghiệm và lý do muốn làm ở Nón Sơn.</span></span>
              <input type="file" accept="video/*" disabled={dangNhap} onChange={(e) => { themTep([...e.target.files], 'video'); e.target.value = '' }} aria-label="Chọn video giới thiệu" />
            </label>
          )}
          {loiTep && <Bao kieu="vang">{loiTep}</Bao>}
          {tep.length > 0 && !tatCaXong && (
            <div className="hang nho muted" style={{ gap: 8 }}>
              <Spinner size={14} /> Đang tải lên {Math.round(tienDoChung * 100)}% — bạn có thể đọc lại thông tin trong lúc chờ.
            </div>
          )}
          <label className="dong-y" onClick={(e) => { e.preventDefault(); setDongY((x) => !x) }}>
            <span className={'o-chon' + (dongY ? ' on' : '')} role="checkbox" aria-checked={dongY}>{dongY && <Check size={13} strokeWidth={3.2} />}</span>
            <span>Tôi xác nhận thông tin là đúng và đồng ý để Nón Sơn sử dụng hồ sơ, ảnh, video cho mục đích tuyển dụng.</span>
          </label>
        </div>
      </section>

      {loiChung && <Bao kieu="loi">{loiChung}</Bao>}

      <div className="chan-form ut-chan">
        <span className="ghi"><Clock size={13} style={{ verticalAlign: -2, marginRight: 5 }} />{daDien}/{tongMuc} mục bắt buộc{tep.length ? ' · ' + anh.filter((t) => t.trangThai === 'xong').length + ' ảnh, ' + (video?.trangThai === 'xong' ? '1' : '0') + ' video' : ''}</span>
        <Btn kieu="den" co="lg" orb loading={dangChuyen} icon={Check} onClick={gui}>Gửi hồ sơ</Btn>
      </div>
      <Link to="/tra-cuu" className="the-tra-cuu-nho">
        <span className="ttc-ic"><Search size={18} strokeWidth={2.6} /></span>
        <span className="gian"><b>Đã nộp hồ sơ?</b><small>Tra cứu kết quả bằng số điện thoại</small></span>
        <ArrowRight size={18} />
      </Link>
    </PortalShell>
  )
}

function OAnh({ t, xoa, thuLai }) {
  return (
    <div className="o-anh">
      {t.xem ? <img src={t.xem} alt={t.ten} /> : <div className="hang" style={{ height: '100%', justifyContent: 'center', color: 'var(--muted)' }}><Camera size={22} /></div>}
      {t.trangThai !== 'loi' && <button className="xoa" type="button" onClick={xoa} aria-label="Xóa ảnh"><X size={15} /></button>}
      {(t.trangThai === 'dang' || t.trangThai === 'cho') && <div className="tt"><i style={{ width: Math.round((t.tienDo || 0) * 100) + '%' }} /></div>}
      {t.trangThai === 'xong' && <span className="xong"><Check size={14} strokeWidth={3} /></span>}
      {t.trangThai === 'loi' && (
        <div className="hong">
          {t.loi}
          <span className="hang" style={{ gap: 6 }}><button type="button" onClick={thuLai}>Thử lại</button><button type="button" onClick={xoa}>Bỏ</button></span>
        </div>
      )}
    </div>
  )
}

function OVideo({ t, xoa, thuLai }) {
  return (
    <div className="o-video">
      {t.xem && <img className="bia" src={t.xem} alt="" />}
      <span className="orb">{t.trangThai === 'xong' ? <Check size={19} strokeWidth={3} /> : t.trangThai === 'loi' ? <RotateCcw size={18} /> : <Film size={19} />}</span>
      <span className="thong-tin">
        <b className="cat">{t.trangThai === 'xong' ? 'Đã tải video lên' : t.trangThai === 'loi' ? 'Tải video lỗi' : 'Đang tải video…'}</b>
        <span>{t.trangThai === 'loi' ? t.loi : [fmtMB(t.kich), t.thoiLuong ? fmtGiay(t.thoiLuong) : null, t.trangThai !== 'xong' ? Math.round((t.tienDo || 0) * 100) + '%' : null].filter(Boolean).join(' · ')}</span>
        {t.trangThai !== 'xong' && t.trangThai !== 'loi' && <div className="tt"><i style={{ width: Math.round((t.tienDo || 0) * 100) + '%' }} /></div>}
      </span>
      {t.trangThai === 'loi' && <Btn kieu="trang" co="sm" onClick={thuLai}>Thử lại</Btn>}
      <button type="button" className="icon-btn kinh sm" onClick={xoa} aria-label="Bỏ video"><X size={16} /></button>
    </div>
  )
}

function HoanTat({ kq }) {
  const [daChep, setDaChep] = useState(false)
  const chep = () => { navigator.clipboard?.writeText(kq.ma).then(() => { setDaChep(true); setTimeout(() => setDaChep(false), 1800) }) }
  return (
    <PortalShell hero={['Gửi hồ sơ', 'thành công!', 'Cảm ơn ' + (tenGoi(kq.ten) || 'bạn')]} xong>
      <div className="cot" style={{ alignItems: 'center', textAlign: 'center', gap: 12, paddingTop: 6 }}>
        <span className="dau-tich"><Check size={34} color="#fff" strokeWidth={3} /></span>
        <h2 style={{ fontSize: 22, fontWeight: 800 }}>Nón Sơn đã nhận hồ sơ</h2>
        <p className="muted" style={{ fontSize: 14, maxWidth: 360 }}>{kq.sdt ? <>Chúng tôi sẽ liên hệ qua số <b style={{ color: 'var(--ink)' }}>{fmtSdt(kq.sdt)}</b> trong thời gian sớm nhất. Hãy để ý điện thoại và Zalo nhé.</> : <>Nón Sơn sẽ xem hồ sơ và phản hồi sớm nhất. Hãy giữ lại mã hồ sơ để tra cứu.</>}</p>
      </div>
      <div className="xong-ma">
        <div className="glow hong" style={{ width: 160, height: 160, right: -50, top: -60, opacity: 0.6, filter: 'blur(50px)', zIndex: -1 }} />
        <span className="eyebrow sang">Mã hồ sơ của bạn</span>
        <div className="ma">{kq.ma}</div>
        <p style={{ fontSize: 12.5, color: 'rgba(255,255,255,.7)' }}>Dùng mã này cùng số điện thoại để tra cứu kết quả. Bạn nên chụp màn hình lại.</p>
        <div className="hang" style={{ marginTop: 14 }}>
          <Btn kieu="trang" co="sm" icon={daChep ? Check : Copy} onClick={chep}>{daChep ? 'Đã sao chép' : 'Sao chép mã'}</Btn>
        </div>
      </div>
      <div className="huong-dan-kq">
        <p className="hdk-tieu">{kq.email ? 'Nhận kết quả phỏng vấn bằng 1 trong 2 cách' : 'Cách nhận kết quả phỏng vấn'}</p>
        {kq.email && <div className="hdk-the">
          <span className="hdk-so">1</span>
          <div className="gian">
            <b><Mail size={16} /> Qua email</b>
            <p>Nón Sơn gửi kết quả đến <strong>{kq.email}</strong>. Không thấy trong Hộp thư đến? Hãy mở mục <strong>Thư rác (Spam)</strong> hoặc <strong>Quảng cáo</strong>, rồi bấm <strong>“Không phải thư rác”</strong>.</p>
            <div className="hdk-hop">
              <span><Inbox size={14} />Hộp thư đến</span>
              <span className="nhan"><AlertOctagon size={14} />Thư rác</span>
              <span><Tag size={14} />Quảng cáo</span>
            </div>
          </div>
        </div>}
        <div className="hdk-the">
          <span className="hdk-so">{kq.email ? 2 : 1}</span>
          <div className="gian">
            <b><Search size={16} /> Tra cứu ngay tại trang tuyển dụng</b>
            <p>Bấm <strong>Tra cứu</strong> ở đầu trang, nhập <strong>số điện thoại</strong> đã đăng ký là xem được kết quả, lịch phỏng vấn và thông tin nhận việc.</p>
            <div className="hdk-gia-lap" aria-hidden="true">
              <span className="o-nhap"><Smartphone size={15} />{kq.sdt ? fmtSdt(kq.sdt) : kq.ma}</span>
              <span className="nut-gl">Tra cứu</span>
            </div>
          </div>
        </div>
      </div>
      <div className="chan-form" style={{ flexDirection: 'column', alignItems: 'stretch' }}>
        <Link to={'/tra-cuu?ma=' + encodeURIComponent(kq.ma) + (kq.sdt ? '&sdt=' + kq.sdt : '')} className="btn den lg co-orb rong" style={{ textDecoration: 'none' }}>
          Tra cứu hồ sơ <span className="orb"><Search size={17} strokeWidth={2.6} /></span>
        </Link>
        <p className="nho muted hang" style={{ justifyContent: 'center', gap: 6 }}><ShieldCheck size={14} /> Thông tin của bạn được bảo mật, chỉ bộ phận tuyển dụng xem được.</p>
      </div>
    </PortalShell>
  )
}
