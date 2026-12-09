import { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import { ArrowLeft, ArrowRight, CalendarDays, Camera, Check, ChevronDown, ExternalLink, Image as ImageIcon, LayoutGrid, MapPin, Maximize2, Minimize2, Phone, Plus, Search, Store, Trash2, UserPlus, Users, X, ZoomIn } from 'lucide-react'
import { rpc, taiGiayTo } from '../lib/api'
import { useAsync, useLS, usePhim } from '../lib/hooks'
import { anhChanDung } from '../lib/media'
import { chuCai, congNgay, fmtDiem, fmtSdt, khongDau, mauAv, ngayVN, phanTram, thu } from '../lib/format'
import { AnhKho, Btn, Empty, Lightbox, Segment, Skeleton, Spinner, useToast } from '../components/ui'
import { KhuAnhVideo } from './Profile'
import { NhapNgoaiModal, SuaNgoai } from './NhapNgoai'
import { useStaff } from './context'
import '../styles/doingu.css'

// ===== Khoảng thời gian =====
const KY = [
  { v: 'hom_nay', t: 'Hôm nay' }, { v: '7_ngay', t: '7 ngày' }, { v: 'thang_nay', t: 'Tháng này' },
  { v: 'thang_truoc', t: 'Tháng trước' }, { v: 'quy', t: 'Quý này' }, { v: 'tuy_chon', t: 'Tùy chọn' }
]
function tinhKy(ky, tuChon) {
  const hn = ngayVN()
  const [y, m] = hn.split('-').map(Number)
  const dau = (yy, mm) => yy + '-' + String(mm).padStart(2, '0') + '-01'
  if (ky === 'hom_nay') return [hn, hn]
  if (ky === '7_ngay') return [congNgay(hn, -6), hn]
  if (ky === 'thang_truoc') { const t = dau(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1); return [t, congNgay(dau(y, m), -1)] }
  if (ky === 'quy') return [dau(y, Math.floor((m - 1) / 3) * 3 + 1), hn]
  if (ky === 'tuy_chon' && tuChon?.tu && tuChon?.den) return tuChon.tu <= tuChon.den ? [tuChon.tu, tuChon.den] : [tuChon.den, tuChon.tu]
  return [dau(y, m), hn]
}
const dm = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) : '—')
const dmy = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '—')
const soNgay = (tu, den) => Math.round((new Date(den + 'T00:00:00Z') - new Date(tu + 'T00:00:00Z')) / 864e5) + 1
const tenKv = (k) => String(k || '').replace(/^Khu vực\s+/i, '')
const TT = {
  thu_viec: { t: 'Thử việc', c: 'tv' },
  chinh_thuc: { t: 'Chính thức', c: 'ct' },
  nghi_viec: { t: 'Đã nghỉ', c: 'ng' }
}
const anhCua = (r) => r.anh_chinh_nho || r.anh_ut
const anhLonCua = (r) => r.anh_chinh || r.anh_ut_lon || r.anh_ut

// ===== Trang chính =====
export default function DoiNgu() {
  const s = useStaff()
  const [ky, setKy] = useLS('ns-td-dn-ky', 'thang_nay')
  const [tuChon, setTuChon] = useLS('ns-td-dn-tc', { tu: '', den: '' })
  const [kv, setKv] = useState('')
  const [ch, setCh] = useState('')
  const [tt, setTt] = useLS('ns-td-dn-tt', 'tat_ca')
  const [kieu, setKieu] = useLS('ns-td-dn-kieu', 'luoi')
  const [nguon, setNguon] = useLS('ns-td-dn-ng', 'tat_ca') // tat_ca | app | ngoai
  const [moNhap, setMoNhap] = useState(false)
  const [tim, setTim] = useState('') // ô tìm: tên, cửa hàng, mã NV, SĐT, vị trí, khu vực
  const [xem, setXem] = useState(null) // id đang mở
  const [chieu, setChieu] = useState(false)
  const [tu, den] = tinhKy(ky, tuChon)
  const { data, loading, error, reload } = useAsync(() => rpc('td_doi_ngu', { p: { tu, den } }), [tu, den, s.nhip])
  const dsGoc = data?.ds || []
  const soNgoai = dsGoc.filter((r) => r.nguon === 'ngoai' && r.loai_ngoai !== 'cung_ung').length
  const soCu = dsGoc.filter((r) => r.loai_ngoai === 'cung_ung').length
  const theoCh = useMemo(() => { const m = new Map(); dsGoc.forEach((r) => { if (!m.has(r.cua_hang_ma)) m.set(r.cua_hang_ma, []); m.get(r.cua_hang_ma).push(r) }); return m }, [dsGoc])
  const ds = useMemo(() => {
    const q = khongDau(tim.trim()).replace(/đ/g, 'd').split(/\s+/).filter(Boolean)
    const qSo = tim.replace(/\D/g, '')
    return dsGoc.filter((r) => nguon === 'tat_ca' ? true
      : nguon === 'ngoai' ? r.nguon === 'ngoai' && r.loai_ngoai !== 'cung_ung'
      : nguon === 'cung_ung' ? r.loai_ngoai === 'cung_ung'
      : r.nguon !== 'ngoai').filter((r) => {
      if (!q.length) return true
      const chu = khongDau([r.ho_ten, r.cua_hang, r.cua_hang_ma, r.ma_nv, r.vi_tri, r.khu_vuc, r.ma_ho_so, r.dia_chi].filter(Boolean).join(' ')).replace(/đ/g, 'd')
      return q.every((w) => chu.includes(w)) || (qSo.length >= 4 && String(r.sdt || '').includes(qSo))
    })
  }, [dsGoc, nguon, tim])

  // Trình chiếu: ẩn khung quản trị + toàn màn hình
  useEffect(() => {
    document.body.classList.toggle('dn-chieu', chieu)
    if (chieu && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen().catch(() => {})
    if (!chieu && document.fullscreenElement) document.exitFullscreen().catch(() => {})
    return () => document.body.classList.remove('dn-chieu')
  }, [chieu])
  useEffect(() => {
    const f = () => { if (!document.fullscreenElement) setChieu(false) }
    document.addEventListener('fullscreenchange', f)
    return () => document.removeEventListener('fullscreenchange', f)
  }, [])
  usePhim(['Escape'], () => { if (!xem && chieu) setChieu(false) }, chieu)

  // Lọc: trạng thái → khu vực → cửa hàng (đếm theo từng tầng để chip luôn đúng số)
  const theoTT = useMemo(() => ds.filter((r) => (tt === 'tat_ca' ? true : tt === 'dang_lam' ? r.trang_thai !== 'nghi_viec' : r.trang_thai === 'nghi_viec')), [ds, tt])
  const dsKv = useMemo(() => {
    const m = new Map()
    theoTT.forEach((r) => m.set(r.khu_vuc, (m.get(r.khu_vuc) || 0) + 1))
    return [...m].sort((a, b) => b[1] - a[1])
  }, [theoTT])
  const theoKv = useMemo(() => theoTT.filter((r) => !kv || r.khu_vuc === kv), [theoTT, kv])
  const dsCh = useMemo(() => {
    const m = new Map()
    theoKv.forEach((r) => { const o = m.get(r.cua_hang_ma) || { ma: r.cua_hang_ma, ten: r.cua_hang || 'Chưa phân cửa hàng', kv: r.khu_vuc, dia_chi: r.dia_chi, n: 0 }; o.n++; m.set(r.cua_hang_ma, o) })
    return [...m.values()].sort((a, b) => b.n - a.n || a.ten.localeCompare(b.ten))
  }, [theoKv])
  useEffect(() => { if (kv && !dsKv.some(([k]) => k === kv)) setKv('') }, [dsKv]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (ch && !dsCh.some((c) => c.ma === ch)) setCh('') }, [dsCh]) // eslint-disable-line react-hooks/exhaustive-deps
  const hien = useMemo(() => theoKv.filter((r) => !ch || r.cua_hang_ma === ch), [theoKv, ch])

  // Số liệu tổng (theo khu vực / cửa hàng đang chọn, không theo trạng thái)
  const pham = useMemo(() => ds.filter((r) => (!kv || r.khu_vuc === kv) && (!ch || r.cua_hang_ma === ch)), [ds, kv, ch])
  const so = useMemo(() => {
    const dangLam = pham.filter((r) => r.trang_thai !== 'nghi_viec').length
    const nghi = pham.filter((r) => r.trang_thai === 'nghi_viec')
    const ngay = Math.max(1, soNgay(data?.tu || tu, data?.den || den))
    return {
      tong: pham.length, dangLam, chinhThuc: pham.filter((r) => r.trang_thai === 'chinh_thuc').length,
      nghi: nghi.length, nghiSom: nghi.filter((r) => (r.so_ngay_lam ?? 99) <= 3).length,
      tb: pham.length / ngay, ngay,
      soCh: new Set(pham.map((r) => r.cua_hang_ma)).size, soKv: new Set(pham.map((r) => r.khu_vuc)).size,
      coAnh: pham.filter((r) => r.anh_chinh).length,
      ngoai: pham.filter((r) => r.nguon === 'ngoai' && r.loai_ngoai !== 'cung_ung').length, cu: pham.filter((r) => r.loai_ngoai === 'cung_ung').length, chuaNgay: pham.filter((r) => !r.ngay_nhan_viec).length
    }
  }, [pham, data, tu, den])

  const iXem = hien.findIndex((r) => r.id === xem)
  const nhanKy = ky === 'hom_nay' ? 'Hôm nay · ' + dmy(tu) : tu === den ? dmy(tu) : dmy(tu) + ' – ' + dmy(den)
  const tieuDePham = ch ? (dsCh.find((c) => c.ma === ch)?.ten || '') : kv ? tenKv(kv) : 'Toàn hệ thống'

  return (
    <ChCtx.Provider value={theoCh}>
    <div className={'dn' + (chieu ? ' chieu' : '')}>
      <header className="trang-dau dn-dau">
        <div className="tieu">
          <span className="eyebrow">Hội nhập · {tieuDePham}</span>
          <h1><b>{data ? so.tong : '…'}</b> người nhận việc</h1>
          <p className="phu">{nhanKy}</p>
        </div>
        <div className="dn-cong-cu">
          <Segment ds={KY.map((k) => ({ v: k.v, t: k.t }))} giaTri={ky} onChon={setKy} />
          {ky === 'tuy_chon' && (
            <div className="dn-tuy-chon">
              <input type="date" value={tuChon.tu || tu} onChange={(e) => setTuChon((o) => ({ ...o, tu: e.target.value }))} aria-label="Từ ngày" />
              <span>→</span>
              <input type="date" value={tuChon.den || den} onChange={(e) => setTuChon((o) => ({ ...o, den: e.target.value }))} aria-label="Đến ngày" />
            </div>
          )}
          {s.coSua && !chieu && <Btn kieu="trong" icon={UserPlus} onClick={() => setMoNhap(true)}>Nhập ngoài app</Btn>}
          <Btn kieu="den" orb="trai" icon={chieu ? Minimize2 : Maximize2} onClick={() => setChieu((x) => !x)}>{chieu ? 'Thoát trình chiếu' : 'Trình chiếu'}</Btn>
        </div>
      </header>

      <section className="kpis" aria-label="Chỉ số">
        <KPI nhan="Nhận việc" so={so.tong} cham="#D6006C" nen="#FDEBF3" delta={'TB ' + so.tb.toFixed(1).replace('.', ',') + '/ngày'} ghi={so.ngoai || so.cu ? 'Gồm ' + [so.ngoai && so.ngoai + ' cửa hàng tuyển', so.cu && so.cu + ' cung ứng'].filter(Boolean).join(' · ') + (so.chuaNgay ? ' (' + so.chuaNgay + ' chưa có ngày)' : '') : so.ngay + ' ngày trong khoảng đã chọn'} />
        <KPI nhan="Đang làm việc" so={so.dangLam} cham="#12A37F" nen="#E6F6F0" delta={so.tong ? phanTram(so.dangLam, so.tong) + '%' : null} ghi={so.chinhThuc + ' chính thức · TB ' + (so.ngay ? (so.dangLam / so.ngay).toFixed(1).replace('.', ',') : '0') + '/ngày'} />
        <KPI nhan="Đã nghỉ" so={so.nghi} cham="#8C8494" nen="#F1EDF4" delta={so.nghiSom ? so.nghiSom + ' nghỉ sớm' : null} kieu="xuong" ghi={so.nghi ? 'Nghỉ sớm = trong 3 ngày đầu · TB ' + (so.nghi / Math.max(1, so.ngay)).toFixed(1).replace('.', ',') + '/ngày' : 'Chưa có ai nghỉ'} />
        <KPI nhan="Cửa hàng có người mới" so={so.soCh} cham="#3B6FE0" nen="#EAF0FD" delta={so.soKv + ' khu vực'} ghi={'TB ' + (so.soCh ? (so.tong / so.soCh).toFixed(1).replace('.', ',') : '0') + ' người / cửa hàng'} />
      </section>

      <div className="dn-loc">
        <div className="dn-kv" role="tablist" aria-label="Khu vực">
          <button type="button" className={!kv ? 'on' : ''} onClick={() => { setKv(''); setCh('') }}>Toàn quốc<b>{theoTT.length}</b></button>
          {dsKv.map(([k, n]) => <button key={k} type="button" className={kv === k ? 'on' : ''} onClick={() => { setKv(kv === k ? '' : k); setCh('') }}>{tenKv(k)}<b>{n}</b></button>)}
        </div>
        <div className="dn-loc-phai">
          <label className={'dn-tim' + (tim ? ' co' : '')}>
            <Search size={16} />
            <input value={tim} onChange={(e) => setTim(e.target.value)} placeholder="Tìm tên, cửa hàng, mã NV, SĐT…" aria-label="Tìm kiếm" />
            {tim && <button type="button" onClick={() => setTim('')} aria-label="Xóa tìm kiếm"><X size={14} /></button>}
          </label>
          <ChonCuaHang ds={dsCh} giaTri={ch} onChon={setCh} />
          {soNgoai + soCu > 0 && (
            <div className="dn-seg" aria-label="Nguồn tuyển">
              {[['tat_ca', 'Mọi nguồn'], ['app', 'Qua app'], ['ngoai', 'Cửa hàng tuyển', soNgoai], ['cung_ung', 'Cung ứng', soCu]].filter((x) => x[2] !== 0).map(([v, t, n]) => <button key={v} type="button" className={(nguon === v ? 'on ' : '') + v} onClick={() => setNguon(v)}>{t}{n != null && <b className="dn-seg-so">{n}</b>}</button>)}
            </div>
          )}
          <div className="dn-seg">
            {[['tat_ca', 'Tất cả'], ['dang_lam', 'Đang làm'], ['nghi', 'Đã nghỉ']].map(([v, t]) => <button key={v} type="button" className={tt === v ? 'on' : ''} onClick={() => setTt(v)}>{t}</button>)}
          </div>
          <div className="dn-seg icon" aria-label="Cách xem">
            <button type="button" className={kieu === 'luoi' ? 'on' : ''} onClick={() => setKieu('luoi')} title="Lưới chân dung"><LayoutGrid size={16} /></button>
            <button type="button" className={kieu === 'cua_hang' ? 'on' : ''} onClick={() => setKieu('cua_hang')} title="Theo cửa hàng"><Store size={16} /></button>
            <button type="button" className={kieu === 'ngay' ? 'on' : ''} onClick={() => setKieu('ngay')} title="Theo ngày nhận việc"><CalendarDays size={16} /></button>
          </div>
        </div>
      </div>

      {error ? <div className="card"><Empty tieuDe="Không tải được dữ liệu">{error.message}</Empty></div>
        : loading && !data ? <div className="dn-luoi">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} h={330} style={{ borderRadius: 26 }} />)}</div>
          : !hien.length ? <div className="card dn-trong"><Empty icon={Users} tieuDe={tim ? 'Không tìm thấy “' + tim.trim() + '”' : 'Chưa có nhân sự nhận việc trong khoảng này'}>{tim ? 'Thử gõ ngắn hơn, hoặc chọn khoảng thời gian dài hơn.' : 'Thử chọn khoảng thời gian dài hơn hoặc khu vực khác.'}</Empty></div>
            : kieu === 'cua_hang' ? <TheoCuaHang ds={hien} onMo={setXem} />
              : kieu === 'ngay' ? <TheoNgay ds={hien} hn={data?.hom_nay} onMo={setXem} />
                : <div className="dn-luoi">{hien.map((r, i) => <The key={r.id} r={r} hn={data?.hom_nay} onMo={() => setXem(r.id)} tre={i} />)}</div>}

      {xem && iXem >= 0 && (
        <ChiTiet r={hien[iXem]} vt={iXem} tong={hien.length} hn={data?.hom_nay} chieu={chieu}
          truoc={() => setXem(hien[(iXem - 1 + hien.length) % hien.length].id)} sau={() => setXem(hien[(iXem + 1) % hien.length].id)}
          dong={() => setXem(null)} coSua={s.coSua} daDoiAnh={() => reload(true)} viTri={s.dm.viTri}
          daGo={() => { setXem(null); reload(true) }} />
      )}
      <NhapNgoaiModal mo={moNhap} dong={() => setMoNhap(false)} dsNgoai={dsGoc.filter((r) => r.nguon === 'ngoai')} xong={() => reload(true)} />
    </div>
    </ChCtx.Provider>
  )
}

function KPI({ nhan, so, cham, nen, delta, kieu = 'trung', ghi }) {
  return (
    <div className="kpi">
      <span className="blob" style={{ background: nen }} />
      <span className="nhan"><i style={{ background: cham }} />{nhan}</span>
      <span className="so-lon"><b>{so}</b>{delta && <span className={'delta ' + kieu}>{delta}</span>}</span>
      <span className="ghi">{ghi}</span>
    </div>
  )
}

// Chọn cửa hàng: danh sách có ô tìm, nhóm theo khu vực
function ChonCuaHang({ ds, giaTri, onChon }) {
  const [mo, setMo] = useState(false)
  const [q, setQ] = useState('')
  const ref = useRef(null)
  useEffect(() => {
    if (!mo) return
    const f = (e) => { if (ref.current && !ref.current.contains(e.target)) setMo(false) }
    document.addEventListener('mousedown', f)
    return () => document.removeEventListener('mousedown', f)
  }, [mo])
  const chon = ds.find((c) => c.ma === giaTri)
  const loc = ds.filter((c) => !q || khongDau(c.ten + ' ' + c.ma + ' ' + c.kv).includes(khongDau(q)))
  return (
    <div className="dn-ch" ref={ref}>
      <button type="button" className={'dn-ch-nut' + (chon ? ' on' : '')} onClick={() => setMo((x) => !x)}>
        <Store size={15} /><span className="cat">{chon ? chon.ten : 'Tất cả cửa hàng'}</span><b>{chon ? chon.n : ds.length}</b><ChevronDown size={15} />
      </button>
      {mo && (
        <div className="dn-ch-pop">
          <label className="dn-ch-tim"><Search size={15} /><input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm cửa hàng…" /></label>
          <div className="dn-ch-ds">
            <button type="button" className={!giaTri ? 'on' : ''} onClick={() => { onChon(''); setMo(false) }}><span className="gian">Tất cả cửa hàng</span><b>{ds.reduce((a, c) => a + c.n, 0)}</b></button>
            {loc.map((c) => (
              <button key={c.ma || 'x'} type="button" className={giaTri === c.ma ? 'on' : ''} onClick={() => { onChon(c.ma); setMo(false) }}>
                <span className="gian"><span className="cat">{c.ten}</span><small>{tenKv(c.kv)}</small></span><b>{c.n}</b>
              </button>
            ))}
            {!loc.length && <p className="nho muted" style={{ padding: 12 }}>Không thấy cửa hàng phù hợp.</p>}
          </div>
        </div>
      )}
    </div>
  )
}

// Ảnh chân dung: ưu tiên ảnh chính thức, chưa có thì dùng ảnh ứng tuyển, không có ảnh thì chữ cái
function ChanDung({ r, lon, className = '' }) {
  const path = lon ? anhLonCua(r) : anhCua(r)
  const [bg, fg] = mauAv(r.ho_ten)
  return (
    <div className={'dn-anh ' + className} style={{ background: bg, color: fg }}>
      <span className="dn-anh-chu">{chuCai(r.ho_ten)}</span>
      {path && <AnhKho path={path} alt={r.ho_ten} />}
    </div>
  )
}

// Danh sách nhân sự theo cửa hàng (trong khoảng thời gian đang xem) — cho bảng nổi khi rê vào tên cửa hàng
const ChCtx = createContext(new Map())

// Rê chuột vào ảnh thẻ → hiện ảnh lớn bên cạnh (chỉ máy có chuột)
const CO_CHUOT = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches
function useNhinTo() {
  const [o, setO] = useState(null)
  const hen = useRef(0)
  useEffect(() => {
    if (!o) return
    const tat = () => setO(null)
    window.addEventListener('scroll', tat, true); window.addEventListener('blur', tat)
    return () => { window.removeEventListener('scroll', tat, true); window.removeEventListener('blur', tat) }
  }, [o])
  useEffect(() => () => clearTimeout(hen.current), [])
  if (!CO_CHUOT) return [null, {}]
  return [o, {
    onMouseEnter: (e) => { const el = e.currentTarget; clearTimeout(hen.current); hen.current = setTimeout(() => setO(el.getBoundingClientRect()), 280) },
    onMouseLeave: () => { clearTimeout(hen.current); setO(null) },
    onMouseDown: () => { clearTimeout(hen.current); setO(null) }
  }]
}
function NhinTo({ r, rect }) {
  const vw = window.innerWidth, vh = window.innerHeight
  const h = Math.min(600, vh - 40), w = Math.round(h * 3 / 4)
  const phai = rect.right + 16 + w <= vw - 12
  const left = phai ? rect.right + 16 : Math.max(12, rect.left - 16 - w)
  const top = Math.min(Math.max(20, rect.top + rect.height / 2 - h / 2), vh - h - 20)
  const t = TT[r.trang_thai] || TT.thu_viec
  return createPortal(
    <div className={'dn-nhin-to' + (phai ? '' : ' trai')} style={{ left, top, width: w, height: h }} aria-hidden="true">
      <ChanDung r={r} />
      <div className="dn-nhin-lon">{anhLonCua(r) && <AnhKho path={anhLonCua(r)} alt="" />}</div>
      <span className={'dn-tt ' + t.c}>{t.t}</span>
      {r.anh_chinh_2 && <span className="dn-nhin-2">2 ảnh</span>}
      <div className="dn-nhin-ten">
        <b>{r.ho_ten || 'Chưa có tên'}</b>
        <span>{[r.vi_tri, r.cua_hang].filter(Boolean).join(' · ') || '—'}</span>
      </div>
    </div>, document.body)
}

// Rê vào tên cửa hàng → bảng NGANG hiện toàn bộ nhân sự của cửa hàng đó
function BangCuaHang({ ma, rect }) {
  const ds = useContext(ChCtx).get(ma) || []
  if (!ds.length) return null
  const vw = window.innerWidth, vh = window.innerHeight
  const o = 128, gap = 12, pad = 20
  const toiDa = Math.min(940, vw - 32)
  const moiHang = Math.max(1, Math.floor((toiDa - pad * 2 + gap) / (o + gap)))
  const cot = Math.min(ds.length, moiHang)
  const w = pad * 2 + cot * o + (cot - 1) * gap
  const hang = Math.min(2, Math.ceil(ds.length / moiHang))
  const h = 76 + hang * (o * 4 / 3 + 52) + (hang - 1) * gap + pad
  const duoi = rect.bottom + 10 + h <= vh - 12 || rect.top < vh / 2
  const top = duoi ? Math.min(rect.bottom + 10, vh - h - 12) : Math.max(12, rect.top - 10 - h)
  const left = Math.min(Math.max(16, rect.left + rect.width / 2 - w / 2), vw - w - 16)
  const hien = ds.slice(0, moiHang * 2), con = ds.length - hien.length
  const r0 = ds[0]
  return createPortal(
    <div className="dn-bang-ch" style={{ left, top, width: w }} aria-hidden="true">
      <div className="dn-bang-dau">
        <span className="dn-ch-ic"><Store size={17} /></span>
        <div className="gian"><b>{r0.cua_hang || 'Chưa phân cửa hàng'}</b><span>{tenKv(r0.khu_vuc)}{r0.dia_chi ? ' · ' + r0.dia_chi : ''}</span></div>
        <span className="dn-ch-so"><b>{ds.length}</b>người</span>
      </div>
      <div className="dn-bang-luoi" style={{ gridTemplateColumns: `repeat(${cot}, ${o}px)` }}>
        {hien.map((x, i) => {
          const t = TT[x.trang_thai] || TT.thu_viec
          return (
            <div key={x.id} className="dn-bang-o">
              <div className="dn-bang-anh"><ChanDung r={x} /><span className={'dn-tt ' + t.c}>{t.t}</span>{i === hien.length - 1 && con > 0 && <span className="dn-bang-con">+{con}</span>}</div>
              <b>{x.ho_ten || 'Chưa có tên'}</b>
              <span>{x.ngay_nhan_viec ? dm(x.ngay_nhan_viec) : 'Chưa có ngày'}{x.loai_ngoai === 'cung_ung' ? ' · Cung ứng' : x.nguon === 'ngoai' ? ' · CH tuyển' : ''}</span>
            </div>
          )
        })}
      </div>
    </div>, document.body)
}

function The({ r, hn, onMo, nho, tre = 0 }) {
  const t = TT[r.trang_thai] || TT.thu_viec
  const moi = r.ngay_nhan_viec === hn
  const [to, suKien] = useNhinTo()
  const [bang, suKienCh] = useNhinTo()
  return (
    <button type="button" className={'dn-the' + (nho ? ' nho' : '') + (r.trang_thai === 'nghi_viec' ? ' da-nghi' : '') + (r.nguon === 'ngoai' ? ' ngoai' : '') + (r.loai_ngoai === 'cung_ung' ? ' cu' : '')} onClick={onMo} style={{ '--tre': Math.min(tre, 24) * 25 + 'ms' }}>
      {to && <NhinTo r={r} rect={to} />}
      {bang && <BangCuaHang ma={r.cua_hang_ma} rect={bang} />}
      <div className="dn-the-anh" {...suKien}>
        <ChanDung r={r} />
        <span className={'dn-tt ' + t.c}>{t.t}</span>
        {moi && <span className="dn-moi">Hôm nay</span>}
        {r.nguon === 'ngoai' ? (r.loai_ngoai === 'cung_ung' ? <span className="dn-ngoai cu" title="Nhân sự từ đơn vị cung ứng"><Users size={11} />Cung ứng</span>
          : <span className="dn-ngoai" title="Cửa hàng tự tuyển, không qua phỏng vấn trên app"><Store size={11} /><i className="dai">Cửa hàng tuyển</i><i className="ngan">CH tuyển</i></span>)
          : !r.anh_chinh && !nho && <span className="dn-anh-ut" title="Đang dùng ảnh lúc ứng tuyển"><ImageIcon size={11} />Ảnh ứng tuyển</span>}
        <div className="dn-the-ten">
          <b>{r.ho_ten || 'Chưa có tên'}</b>
          <span>{r.vi_tri || '—'}</span>
        </div>
      </div>
      {!nho && (
        <div className="dn-the-duoi">
          <span className="dn-the-ch" {...suKienCh}><Store size={13} /><span className="cat">{r.cua_hang || 'Chưa phân cửa hàng'}</span></span>
          {r.ngay_nhan_viec ? <span className="dn-the-ngay">{dm(r.ngay_nhan_viec)}<i>·</i>{r.trang_thai === 'nghi_viec' ? 'làm ' + r.so_ngay_lam + ' ngày' : 'ngày thứ ' + r.so_ngay_lam}</span>
            : <span className="dn-the-ngay chua">Chưa có ngày nhận việc</span>}
        </div>
      )}
    </button>
  )
}

function TheoCuaHang({ ds, onMo }) {
  const nhom = useMemo(() => {
    const m = new Map()
    ds.forEach((r) => { const k = r.cua_hang_ma || 'x'; if (!m.has(k)) m.set(k, { ma: k, ten: r.cua_hang || 'Chưa phân cửa hàng', kv: r.khu_vuc, dia_chi: r.dia_chi, ds: [] }); m.get(k).ds.push(r) })
    return [...m.values()].sort((a, b) => b.ds.length - a.ds.length || a.ten.localeCompare(b.ten))
  }, [ds])
  return (
    <div className="dn-nhom-ch">
      {nhom.map((g) => (
        <section key={g.ma} className="dn-ch-the">
          <div className="dn-ch-dau">
            <span className="dn-ch-ic"><Store size={18} /></span>
            <div className="gian"><b>{g.ten}</b><span><MapPin size={12} />{tenKv(g.kv)}{g.dia_chi ? ' · ' + g.dia_chi : ''}</span></div>
            <span className="dn-ch-so"><b>{g.ds.length}</b>người</span>
          </div>
          <div className="dn-ch-hang">{g.ds.map((r) => <The key={r.id} r={r} onMo={() => onMo(r.id)} nho />)}</div>
        </section>
      ))}
    </div>
  )
}

function TheoNgay({ ds, hn, onMo }) {
  const nhom = useMemo(() => {
    const m = new Map()
    ds.forEach((r) => { const k = r.ngay_nhan_viec || ''; if (!m.has(k)) m.set(k, []); m.get(k).push(r) })
    return [...m].sort((a, b) => (!a[0] ? -1 : !b[0] ? 1 : a[0] < b[0] ? 1 : -1))
  }, [ds])
  return (
    <div className="dn-nhom-ngay">
      {nhom.map(([d, rs]) => (
        <section key={d || 'chua'}>
          <div className="dn-ngay-dau">
            {d ? <span className="dn-ngay-so"><b>{d.slice(8, 10)}</b>{'Th ' + Number(d.slice(5, 7))}</span> : <span className="dn-ngay-so chua"><b>?</b>Chưa có</span>}
            <div className="gian">{d ? <><b>{d === hn ? 'Hôm nay' : thu(d + 'T12:00:00+07:00')}</b><span>{dmy(d)}</span></> : <><b>Chưa có ngày nhận việc</b><span>Nhân sự ngoài app, cần bổ sung ngày</span></>}</div>
            <span className="dn-ch-so"><b>{rs.length}</b>người</span>
          </div>
          <div className="dn-luoi">{rs.map((r, i) => <The key={r.id} r={r} hn={hn} onMo={() => onMo(r.id)} tre={i} />)}</div>
        </section>
      ))}
    </div>
  )
}

// ===== Chi tiết 1 nhân sự =====
function ChiTiet({ r, vt, tong, hn, chieu, truoc, sau, dong, coSua, daDoiAnh, viTri, daGo }) {
  const bao = useToast()
  const [hs, setHs] = useState(null) // hồ sơ ứng tuyển (tải khi cần)
  const [moHs, setMoHs] = useState(false)
  const [anhMo, setAnhMo] = useState(null)
  const [dangTai, setDangTai] = useState(false)
  const [anhMoi, setAnhMoi] = useState({}) // xem trước ngay sau khi tải: { 1: blob, 2: blob }
  const [chon, setChon] = useState(1) // đang xem ảnh chính thức 1 hay 2
  const [phong, setPhong] = useState(null) // mở xem phóng to ảnh chính thức
  const [suaTT, setSuaTT] = useState(false) // đang sửa thông tin (nhân sự tuyển ngoài)
  const ngoai = r.nguon === 'ngoai'
  const cu = r.loai_ngoai === 'cung_ung'
  usePhim(['ArrowLeft', 'ArrowRight', 'Escape'], (e) => { if (anhMo != null || phong != null) return; if (suaTT) { if (e.key === 'Escape') setSuaTT(false); return } if (e.key === 'ArrowLeft') truoc(); else if (e.key === 'ArrowRight') sau(); else dong() })
  useEffect(() => { setHs(null); setMoHs(false); setAnhMoi({}); setChon(1); setPhong(null); setSuaTT(false) }, [r.id])
  useEffect(() => {
    if (!moHs || hs || !r.ho_so_id) return
    rpc('td_chi_tiet', { p_id: r.ho_so_id }).then(setHs).catch((e) => { bao(e.message, 'loi'); setMoHs(false) })
  }, [moHs]) // eslint-disable-line react-hooks/exhaustive-deps

  async function doiAnh(file, so) {
    if (!file) return
    setDangTai(true)
    try {
      const { lon, nho } = await anhChanDung(file)
      const goc = r.id + '/chinh-' + Date.now()
      const pLon = await taiGiayTo(goc + '.jpg', new File([lon], 'chinh.jpg', { type: 'image/jpeg' }))
      const pNho = await taiGiayTo(goc + '-nho.jpg', new File([nho], 'chinh-nho.jpg', { type: 'image/jpeg' }))
      const kq = await rpc('td_anh_chinh', { p_id: r.id, p_lon: pLon, p_nho: pNho, ...(so === 2 ? { p_so: 2 } : {}) })
      setAnhMoi((o) => ({ ...o, [so]: URL.createObjectURL(lon) }))
      setChon(so)
      bao('Đã cập nhật ảnh ' + so + ' cho ' + r.ho_ten)
      daDoiAnh(kq)
    } catch (e) { bao(e.message || 'Không tải được ảnh', 'loi') }
    setDangTai(false)
  }

  async function goAnh2() {
    setDangTai(true)
    try {
      await rpc('td_anh_chinh', { p_id: r.id, p_lon: null, p_nho: null, p_so: 2 })
      setAnhMoi((o) => ({ ...o, 2: undefined })); setChon(1)
      bao('Đã gỡ ảnh 2'); daDoiAnh()
    } catch (e) { bao(e.message, 'loi') }
    setDangTai(false)
  }

  const co1 = !!(r.anh_chinh || anhMoi[1]), co2 = !!(r.anh_chinh_2 || anhMoi[2])
  const soXem = chon === 2 && co2 ? 2 : 1
  const dsPhong = [r.anh_chinh || anhLonCua(r), r.anh_chinh_2].filter(Boolean)
  const nhanPhong = r.anh_chinh ? ['Ảnh chính thức 1', 'Ảnh chính thức 2'] : ['Ảnh lúc ứng tuyển', 'Ảnh chính thức 2']
  const t = TT[r.trang_thai] || TT.thu_viec
  const anhUT = (hs?.tep || []).filter((x) => x.loai === 'anh')
  const videoUT = (hs?.tep || []).filter((x) => x.loai === 'video')
  return (
    <div className="dn-ct-nen" onClick={dong}>
      <div className="dn-ct" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={'Thông tin ' + r.ho_ten}>
        <button type="button" className="dn-ct-dong" onClick={dong} aria-label="Đóng"><X size={20} /></button>
        <div className="dn-ct-trai">
          <button type="button" className="dn-ct-anh" onClick={() => dsPhong.length && setPhong(soXem === 2 && dsPhong.length > 1 ? 1 : 0)} aria-label="Phóng to ảnh">
            {anhMoi[soXem] ? <div className="dn-anh"><img src={anhMoi[soXem]} alt={r.ho_ten} /></div>
              : soXem === 2 ? <div className="dn-anh"><AnhKho path={r.anh_chinh_2} alt={r.ho_ten} /></div> : <ChanDung r={r} lon />}
            <span className={'dn-tt ' + t.c}>{t.t}</span>
            {ngoai ? <span className={'dn-ngoai lon' + (cu ? ' cu' : '')}>{cu ? <><Users size={12} />Cung ứng</> : <><Store size={12} />Cửa hàng tuyển</>}</span>
              : !co1 && <span className="dn-anh-ut lon"><ImageIcon size={12} />Đang dùng ảnh lúc ứng tuyển</span>}
            {dsPhong.length > 0 && <span className="dn-phong-nut"><ZoomIn size={15} />Phóng to</span>}
          </button>
          {(co2 || (coSua && !chieu && co1)) && (
            <div className="dn-ct-hai">
              {[1, 2].map((so) => {
                const co = so === 1 ? co1 : co2
                if (!co) return (
                  <label key={so} className={'dn-o-anh them' + (dangTai ? ' dang' : '')}>
                    <Plus size={18} /><span>Thêm ảnh 2</span>
                    <input type="file" accept="image/*" capture="environment" disabled={dangTai} onChange={(e) => { doiAnh(e.target.files[0], 2); e.target.value = '' }} />
                  </label>
                )
                return (
                  <button key={so} type="button" className={'dn-o-anh' + (soXem === so ? ' on' : '')} onClick={() => setChon(so)} aria-label={'Xem ảnh ' + so}>
                    {anhMoi[so] ? <img src={anhMoi[so]} alt="" /> : <AnhKho path={so === 1 ? r.anh_chinh_nho : r.anh_chinh_2_nho} alt="" />}
                    <b>{so}</b>
                  </button>
                )
              })}
            </div>
          )}
          {coSua && !chieu && (
            <div className="dn-ct-nut">
              <label className={'dn-nut-anh' + (dangTai ? ' dang' : '')}>
                {dangTai ? <Spinner size={16} /> : <Camera size={17} />}
                {!co1 ? 'Cập nhật ảnh chụp tại cửa hàng' : 'Đổi ảnh ' + soXem}
                <input type="file" accept="image/*" capture="environment" disabled={dangTai} onChange={(e) => { doiAnh(e.target.files[0], co1 ? soXem : 1); e.target.value = '' }} />
              </label>
              {soXem === 2 && <button type="button" className="dn-go-anh" disabled={dangTai} onClick={goAnh2}><Trash2 size={15} />Gỡ ảnh 2</button>}
            </div>
          )}
          {co1 && <p className="dn-ct-ghi"><Check size={12} />Ảnh chính thức{co2 ? ' · 2 ảnh' : ''}{r.anh_chinh_luc ? ' · cập nhật ' + dm(r.anh_chinh_luc.slice(0, 10)) : ''}</p>}
        </div>
        <div className="dn-ct-phai">
          <p className="dn-eyebrow toi">{ngoai ? <span className={'dn-ngoai-chu' + (cu ? ' cu' : '')}>{cu ? 'Cung ứng · nhân sự từ đơn vị cung ứng' : 'Cửa hàng tuyển · không qua phỏng vấn trên app'}</span> : (r.ma_nv || 'Chưa có mã nhân viên')}{r.ngay_nhan_viec === hn ? ' · nhận việc hôm nay' : ''}</p>
          <h2>{r.ho_ten || 'Chưa có tên'}</h2>
          {suaTT ? <SuaNgoai r={r} viTri={viTri} huy={() => setSuaTT(false)} xong={() => { setSuaTT(false); daDoiAnh() }} goNguoi={daGo} /> : (<>
            <div className="dn-ct-chip">
              <span>{r.vi_tri || '—'}</span>
              <span className={'dn-tt-chip ' + t.c}>{t.t}</span>
              {r.tuoi != null && <span>{r.tuoi} tuổi</span>}
            </div>
            <div className="dn-ct-luoi">
              <O nhan="Cửa hàng" lon>{r.cua_hang || 'Chưa phân cửa hàng'}{r.dia_chi && <small>{r.dia_chi}</small>}</O>
              <O nhan="Khu vực">{tenKv(r.khu_vuc)}</O>
              {(r.chieu_cao || r.can_nang) && <O nhan="Chiều cao · Cân nặng">{[r.chieu_cao && r.chieu_cao + ' cm', r.can_nang && r.can_nang + ' kg'].filter(Boolean).join(' · ')}</O>}
              {r.ngay_nhan_viec ? <O nhan="Ngày nhận việc">{dmy(r.ngay_nhan_viec)}<small>{thu(r.ngay_nhan_viec + 'T12:00:00+07:00')}</small></O>
                : <O nhan="Ngày nhận việc" canh>Chưa có{r.anh_chup_luc && <small>Ảnh chụp {new Date(r.anh_chup_luc).toLocaleString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh', hour: '2-digit', minute: '2-digit', day: '2-digit', month: '2-digit', year: 'numeric' })}</small>}</O>}
              {r.so_ngay_lam != null && <O nhan={r.trang_thai === 'nghi_viec' ? 'Thời gian làm' : 'Đang làm'}>{r.so_ngay_lam} ngày{r.trang_thai === 'nghi_viec' && r.ngay_nghi && <small>Nghỉ ngày {dmy(r.ngay_nghi)}</small>}</O>}
              {r.ngay_chinh_thuc && <O nhan="Chính thức từ">{dmy(r.ngay_chinh_thuc)}</O>}
              {r.diem_tb != null && <O nhan="Điểm phỏng vấn">{fmtDiem(r.diem_tb)}<small>/ 10</small></O>}
              {ngoai && r.ghi_chu && <O nhan="Ghi chú" lon>{r.ghi_chu}</O>}
              {!chieu && r.sdt && <O nhan="Điện thoại"><a href={'tel:' + r.sdt}><Phone size={13} />{fmtSdt(r.sdt)}</a></O>}
            </div>
            {ngoai ? (
              <div className={'dn-ct-ngoai' + (cu ? ' cu' : '')}>
                <span className="ic">{cu ? <Users size={18} /> : <Store size={18} />}</span>
                <div className="gian"><b>{cu ? 'Nhân sự cung ứng' : 'Nhân sự cửa hàng tuyển'}</b><span>{cu ? 'Do đơn vị cung ứng đưa sang, không có hồ sơ ứng tuyển trên app.' : 'Không có hồ sơ ứng tuyển, video phỏng vấn trên app.'}{r.anh_goc ? ' Ảnh gốc: ' + r.anh_goc : ''}</span></div>
                {coSua && !chieu && <Btn kieu="den" onClick={() => setSuaTT(true)}>{r.ngay_nhan_viec ? 'Sửa thông tin' : 'Bổ sung ngày nhận việc'}</Btn>}
              </div>
            ) : (
              <div className="dn-ct-hs">
                {!moHs ? (
                  <button type="button" className="dn-hs-nut" onClick={() => setMoHs(true)}><ImageIcon size={16} />Xem lại hồ sơ ứng tuyển<small>ảnh, video phỏng vấn</small><ArrowRight size={16} /></button>
                ) : !hs ? <div className="dn-hs-cho"><Spinner size={18} />Đang mở hồ sơ ứng tuyển…</div> : (
                  <>
                    <div className="hang" style={{ justifyContent: 'space-between', gap: 8, marginBottom: 8 }}>
                      <b className="dn-hs-tieu">Hồ sơ ứng tuyển · {r.ma_ho_so}</b>
                      {!chieu && <Link to={'/quantri/ung-vien/' + r.ho_so_id} className="dn-hs-link"><ExternalLink size={13} />Mở hồ sơ đầy đủ</Link>}
                    </div>
                    <KhuAnhVideo anh={anhUT} video={videoUT} moAnh={setAnhMo} />
                  </>
                )}
              </div>
            )}
          </>)}
        </div>
        <div className="dn-ct-dieu-huong">
          <button type="button" onClick={truoc} aria-label="Người trước"><ArrowLeft size={18} /></button>
          <span>{vt + 1} / {tong}</span>
          <button type="button" onClick={sau} aria-label="Người tiếp"><ArrowRight size={18} /></button>
        </div>
      </div>
      {phong != null && <Lightbox ds={dsPhong} chiSo={phong} nhan={nhanPhong} dong={() => setPhong(null)} />}
      {anhMo != null && <Lightbox ds={anhUT.map((a) => a.duong_dan)} chiSo={anhMo} dong={() => setAnhMo(null)} />}
    </div>
  )
}
const O = ({ nhan, children, lon, canh }) => <div className={'dn-o' + (lon ? ' lon' : '') + (canh ? ' canh' : '')}><span>{nhan}</span><b>{children}</b></div>
