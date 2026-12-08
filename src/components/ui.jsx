import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { ArrowRight, Check, ChevronLeft, ChevronRight, Info, X, AlertCircle, Sparkles, Inbox } from 'lucide-react'
import { GD, KET_LUAN, LICH_TT } from '../lib/stages'
import { chuCai, fmtDiem, mauAv } from '../lib/format'
import { useSignedUrl } from '../lib/hooks'

// Biểu tượng chiếc nón
export function NonIcon({ size = 18, stroke = 1.9 }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round">
      <path d="M3 15c0-5 4-9 9-9s9 4 9 9" /><path d="M2 15h20" /><path d="M12 6V3.5" />
    </svg>
  )
}

export function Brand({ toi = true, nho }) {
  return (
    <div className="hang" style={{ gap: 9 }}>
      <span style={{ width: 34, height: 34, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: toi ? 'rgba(255,255,255,.12)' : 'var(--ink)', border: toi ? '1px solid rgba(255,255,255,.22)' : 'none', color: '#fff' }}>
        <NonIcon />
      </span>
      <span style={{ fontWeight: 800, fontSize: 12, letterSpacing: '.18em', color: toi ? '#fff' : 'var(--ink)' }}>{nho || 'NÓN SƠN'}</span>
    </div>
  )
}

export function Spinner({ size = 22 }) { return <span className="spin" style={{ width: size, height: size }} aria-label="Đang tải" /> }

export function Btn({ kieu, co, orb, loading, icon: Icon, children, className = '', ...p }) {
  const cls = ['btn', kieu, co, orb ? 'co-orb' : '', orb === 'trai' ? 'trai' : '', className].filter(Boolean).join(' ')
  const qua = (
    <span className={'orb' + (co === 'lg' ? '' : ' sm')}>
      {loading ? <Spinner size={16} /> : Icon ? <Icon size={16} strokeWidth={2.6} /> : <ArrowRight size={17} strokeWidth={2.6} />}
    </span>
  )
  return (
    <button type="button" className={cls} disabled={loading || p.disabled} {...p}>
      {orb === 'trai' && qua}
      {!orb && loading && <Spinner size={16} />}
      {!orb && !loading && Icon && <Icon size={17} strokeWidth={2.2} />}
      {children}
      {orb && orb !== 'trai' && qua}
    </button>
  )
}

export function IconBtn({ icon: Icon, nhan, kieu = '', co = '', size = 18, className = '', children, ...p }) {
  return (
    <button type="button" className={['icon-btn', kieu, co, className].join(' ')} aria-label={nhan} title={nhan} {...p}>
      <Icon size={size} strokeWidth={2} />
      {children}
    </button>
  )
}

export function Field({ nhan, batBuoc, loi, goiY, kieu, className = '', children, ...p }) {
  return (
    <div>
      <label className={['field', kieu, loi ? 'loi' : '', className].join(' ')}>
        <span className="nhan">{nhan}{batBuoc && <i>*</i>}</span>
        {children || <input {...p} className={[p.className, p.type === 'date' && !p.value ? 'trong' : ''].filter(Boolean).join(' ') || undefined} />}
        {!children && p.type === 'date' && !p.value && <span className="date-goi">dd/mm/yyyy</span>}
        {goiY && <div className="goi-y">{goiY}</div>}
      </label>
      {loi && typeof loi === 'string' && <div className="loi-chu">{loi}</div>}
    </div>
  )
}

export function Chips({ ds, giaTri, onChon, nhieu, tick, co = '', trang, luoi }) {
  const on = (v) => (nhieu ? (giaTri || []).includes(v) : giaTri === v)
  return (
    <div className={'chips' + (luoi ? ' o-luoi' + (nhieu ? ' nhieu' : '') : '')} role={nhieu ? 'group' : 'radiogroup'}>
      {ds.map((x) => {
        const v = typeof x === 'string' ? x : x.v
        const t = typeof x === 'string' ? x : x.t
        return (
          <button key={v} type="button" role={nhieu ? 'checkbox' : 'radio'} aria-checked={on(v)}
            className={['chip', co, tick ? 'tick' : '', trang ? 'trang' : '', on(v) ? 'on' : '', luoi && String(t).length > 22 ? 'dai' : ''].join(' ')}
            onClick={() => onChon(nhieu ? (on(v) ? giaTri.filter((y) => y !== v) : [...(giaTri || []), v]) : v)}>
            {luoi ? <span className="o-chu">{t}</span> : t}{x.dem != null && <span className="dem">{x.dem}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Segment({ ds, giaTri, onChon, trang }) {
  return (
    <div className={'phan-doan' + (trang ? ' trang' : '')} role="tablist">
      {ds.map((x) => (
        <button key={x.v} type="button" role="tab" aria-selected={giaTri === x.v} className={giaTri === x.v ? 'on' : ''} onClick={() => onChon(x.v)}>
          {x.icon && <x.icon size={15} strokeWidth={2.2} />}{x.t}
        </button>
      ))}
    </div>
  )
}

export function Switch({ on, onDoi, nhan }) {
  return <button type="button" role="switch" aria-checked={!!on} aria-label={nhan} className={'cong-tac' + (on ? ' on' : '')} onClick={() => onDoi(!on)} />
}

export function StageTag({ ma, lg }) {
  const g = GD[ma]
  if (!g) return null
  return <span className={'tag' + (lg ? ' lg' : '')} style={{ background: g.bg, color: g.fg }}>{g.ten}</span>
}
export function LichTag({ ma }) {
  const g = LICH_TT[ma]
  if (!g) return null
  return <span className="tag" style={{ background: g.bg, color: g.fg }}>{g.ten}</span>
}
export function KetLuanTag({ ma }) {
  const g = KET_LUAN[ma]
  if (!g) return null
  return <span className="tag" style={{ background: g.bg, color: g.fg }}>{g.ten}</span>
}
export function Diem({ v }) {
  if (v == null) return <span className="diem chua">—</span>
  const n = Number(v)
  return <span className={'diem ' + (n >= 8.5 ? 'cao' : n >= 7 ? 'kha' : 'thap')}>{fmtDiem(n)}</span>
}

export function Avatar({ ten, path, co = '', className = '', phong }) {
  const url = useSignedUrl(path)
  const [bg, fg] = mauAv(ten)
  const [vt, setVt] = useState(null)
  const vao = phong && url ? (e) => setVt(e.currentTarget.getBoundingClientRect()) : undefined
  return (
    <span className={['av', co, className, vao ? 'co-phong' : ''].join(' ')} style={{ background: bg, color: fg }} onMouseEnter={vao} onMouseLeave={vao && (() => setVt(null))}>
      {url ? <img src={url} alt="" loading="lazy" /> : chuCai(ten)}
      {vt && createPortal(
        <div className="anh-phong" style={{ left: Math.min(vt.right + 14, window.innerWidth - 254), top: Math.max(12, Math.min(vt.top + vt.height / 2 - 150, window.innerHeight - 312)) }}>
          <img src={url} alt={ten} />
        </div>, document.body)}
    </span>
  )
}

// Ảnh nhỏ — rê chuột để phóng to ngay cạnh (không cần bấm)
export function AnhNho({ path, alt = '', className = '', onClick }) {
  const url = useSignedUrl(path)
  const [vt, setVt] = useState(null)
  return (
    <span className={'anh-nho ' + className} onMouseEnter={url ? (e) => setVt(e.currentTarget.getBoundingClientRect()) : undefined} onMouseLeave={() => setVt(null)} onClick={onClick}>
      {url ? <img src={url} alt={alt} loading="lazy" /> : null}
      {vt && createPortal(
        <div className="anh-phong" style={{ left: vt.right + 254 + 14 > window.innerWidth ? Math.max(8, vt.left - 254) : vt.right + 14, top: Math.max(12, Math.min(vt.top + vt.height / 2 - 150, window.innerHeight - 312)) }}>
          <img src={url} alt={alt} />
        </div>, document.body)}
    </span>
  )
}

export function Ring({ pct, size = 92, day = 8, mau = 'var(--pink-3)', nen = 'rgba(255,255,255,.14)', trong = '#241520', children }) {
  const p = Math.max(0, Math.min(100, pct || 0))
  return (
    <div className="vong" style={{ width: size, height: size, background: `conic-gradient(${mau} 0 ${p}%, ${nen} ${p}% 100%)` }}>
      <div className="trong" style={{ inset: day, background: trong }}>{children}</div>
    </div>
  )
}

export function Glows({ ds }) {
  return ds.map((g, i) => (
    <div key={i} aria-hidden="true" className={'glow ' + (g.mau || 'hong')} style={{ width: g.s, height: g.s, opacity: g.o ?? 0.6, filter: `blur(${g.b ?? 70}px)`, left: g.l, right: g.r, top: g.t, bottom: g.bt }} />
  ))
}

export function Empty({ icon: Icon = Inbox, tieuDe, children }) {
  return (
    <div className="rong-trong">
      <span className="ic"><Icon size={28} /></span>
      {tieuDe && <b>{tieuDe}</b>}
      {children && <div className="nho">{children}</div>}
    </div>
  )
}

export function Bao({ kieu = 'xanh', children }) {
  const Ic = kieu === 'loi' ? AlertCircle : kieu === 'ok' ? Check : Info
  return <div className={'bao ' + kieu}><Ic size={17} /><div>{children}</div></div>
}

// ---------- Hộp thoại ----------
export function Modal({ mo, dong, tieuDe, moTa, rong, children, chan }) {
  useEffect(() => {
    if (!mo) return
    const f = (e) => { if (e.key === 'Escape') dong() }
    window.addEventListener('keydown', f)
    const cu = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { window.removeEventListener('keydown', f); document.body.style.overflow = cu }
  }, [mo, dong])
  if (!mo) return null
  return createPortal(
    <div className="man-che" onMouseDown={(e) => { if (e.target === e.currentTarget) dong() }}>
      <div className={'hop' + (rong ? ' rong' : '')} role="dialog" aria-modal="true" aria-label={tieuDe}>
        <div className="hop-dau">
          <div className="gian"><h2>{tieuDe}</h2>{moTa && <p>{moTa}</p>}</div>
          <IconBtn icon={X} nhan="Đóng" kieu="mem" co="sm" onClick={dong} />
        </div>
        {children}
        {chan && <div className="hop-chan">{chan}</div>}
      </div>
    </div>,
    document.body
  )
}

// ---------- Menu nổi ----------
export function Menu({ nut, children, canh = 'phai', rong }) {
  const [mo, setMo] = useState(false)
  const [vt, setVt] = useState(null)
  const goc = useRef(null)
  const hop = useRef(null)
  useLayoutEffect(() => {
    if (!mo || !goc.current) return
    const r = goc.current.getBoundingClientRect()
    const w = rong || 240
    let left = canh === 'phai' ? r.right - w : r.left
    left = Math.max(8, Math.min(left, window.innerWidth - w - 8))
    let top = r.bottom + 6 + window.scrollY
    const h = hop.current ? hop.current.offsetHeight : 240
    if (r.bottom + h + 12 > window.innerHeight && r.top - h - 6 > 0) top = r.top - h - 6 + window.scrollY
    setVt({ left: left + window.scrollX, top, width: w })
  }, [mo, canh, rong])
  useEffect(() => {
    if (!mo) return
    const f = (e) => { if (!hop.current?.contains(e.target) && !goc.current?.contains(e.target)) setMo(false) }
    const k = (e) => { if (e.key === 'Escape') setMo(false) }
    document.addEventListener('mousedown', f)
    document.addEventListener('touchstart', f)
    window.addEventListener('keydown', k)
    return () => { document.removeEventListener('mousedown', f); document.removeEventListener('touchstart', f); window.removeEventListener('keydown', k) }
  }, [mo])
  return (
    <>
      <span ref={goc} style={{ display: 'inline-flex' }} onClick={(e) => { e.stopPropagation(); setMo((x) => !x) }}>{nut}</span>
      {mo && createPortal(
        <div ref={hop} className="menu" style={{ position: 'absolute', ...(vt || { visibility: 'hidden' }) }} onClick={(e) => e.stopPropagation()}>
          {typeof children === 'function' ? children(() => setMo(false)) : children}
        </div>, document.body)}
    </>
  )
}

// ---------- Thông báo nhanh ----------
const ToastCtx = createContext(() => {})
export const useToast = () => useContext(ToastCtx)
export function ToastProvider({ children }) {
  const [ds, setDs] = useState([])
  const bao = useCallback((noiDung, kieu = 'ok', opt = {}) => {
    const id = Math.random().toString(36).slice(2)
    setDs((x) => [...x.slice(-2), { id, noiDung, kieu, ...opt }])
    setTimeout(() => setDs((x) => x.filter((t) => t.id !== id)), opt.ms || (kieu === 'loi' ? 5200 : 3200))
  }, [])
  return (
    <ToastCtx.Provider value={bao}>
      {children}
      {createPortal(
        <div className="toasts" aria-live="polite">
          {ds.map((t) => (
            <div key={t.id} className={'toast ' + t.kieu}>
              <span className="ic">{t.kieu === 'loi' ? <AlertCircle size={16} /> : t.kieu === 'hong' ? <Sparkles size={15} /> : <Check size={16} strokeWidth={3} />}</span>
              <span>{t.noiDung}</span>
              {t.hanhDong && <button onClick={() => { t.hanhDong.lam(); setDs((x) => x.filter((y) => y.id !== t.id)) }}>{t.hanhDong.ten}</button>}
            </div>
          ))}
        </div>, document.body)}
    </ToastCtx.Provider>
  )
}

// ---------- Xác nhận ----------
const XacNhanCtx = createContext(null)
export const useXacNhan = () => useContext(XacNhanCtx)
export function XacNhanProvider({ children }) {
  const [hoi, setHoi] = useState(null)
  const xacNhan = useCallback((o) => new Promise((ok) => setHoi({ ...o, ok })), [])
  const xong = (v) => { hoi?.ok(v); setHoi(null) }
  return (
    <XacNhanCtx.Provider value={xacNhan}>
      {children}
      <Modal mo={!!hoi} dong={() => xong(false)} tieuDe={hoi?.tieuDe} moTa={hoi?.moTa}
        chan={<>
          <Btn kieu="trong" onClick={() => xong(false)}>Hủy</Btn>
          <Btn kieu={hoi?.nguyHiem ? 'do' : 'den'} onClick={() => xong(true)}>{hoi?.nut || 'Đồng ý'}</Btn>
        </>}>
        {hoi?.noiDung}
      </Modal>
    </XacNhanCtx.Provider>
  )
}

// ---------- Xem ảnh lớn ----------
export function Lightbox({ ds, chiSo, dong, nhan }) {
  const [i, setI] = useState(chiSo || 0)
  const url = useSignedUrl(ds[i])
  const [z, setZ] = useState({ s: 1, x: 0, y: 0 })
  const khung = useRef(null)
  const hinh = useRef(null)
  // Giữ ảnh không trôi ra ngoài khi kéo
  const kep = (o) => { const w = hinh.current?.offsetWidth || 0, h = hinh.current?.offsetHeight || 0, mx = (o.s - 1) * w / 2, my = (o.s - 1) * h / 2; return { s: o.s, x: Math.max(-mx, Math.min(mx, o.x)), y: Math.max(-my, Math.min(my, o.y)) } }
  const tro = useRef(new Map()) // các ngón tay / chuột đang giữ
  const keo = useRef({ da: false, d0: 0, s0: 1 })
  useEffect(() => { setZ({ s: 1, x: 0, y: 0 }) }, [i])
  // Phóng quanh điểm (cx, cy) tính từ tâm khung
  const phong = (heSo, cx = 0, cy = 0) => setZ((o) => {
    const s2 = Math.min(8, Math.max(1, typeof heSo === 'function' ? heSo(o.s) : o.s * heSo))
    if (s2 <= 1.001) return { s: 1, x: 0, y: 0 }
    const k = s2 / o.s
    return kep({ s: s2, x: cx - (cx - o.x) * k, y: cy - (cy - o.y) * k })
  })
  const tam = (e) => { const r = khung.current.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2] }
  useEffect(() => {
    const el = khung.current
    if (!el) return
    const lan = (e) => { e.preventDefault(); const [cx, cy] = tam(e); phong(Math.exp(-Math.max(-120, Math.min(120, e.deltaY)) * 0.0022), cx, cy) }
    el.addEventListener('wheel', lan, { passive: false })
    return () => el.removeEventListener('wheel', lan)
  }, [])
  useEffect(() => {
    const f = (e) => {
      if (e.key === 'Escape') dong()
      if (e.key === 'ArrowRight' && ds.length > 1) setI((x) => (x + 1) % ds.length)
      if (e.key === 'ArrowLeft' && ds.length > 1) setI((x) => (x - 1 + ds.length) % ds.length)
      if (e.key === '+' || e.key === '=') phong(1.4)
      if (e.key === '-') phong(1 / 1.4)
      if (e.key === '0') setZ({ s: 1, x: 0, y: 0 })
    }
    window.addEventListener('keydown', f)
    return () => window.removeEventListener('keydown', f)
  }, [ds.length, dong])
  const xuong = (e) => {
    tro.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    keo.current.da = false
    if (tro.current.size === 2) { const [p, q] = [...tro.current.values()]; keo.current.d0 = Math.hypot(p.x - q.x, p.y - q.y); keo.current.s0 = z.s }
    e.currentTarget.setPointerCapture?.(e.pointerId)
  }
  const di = (e) => {
    const cu = tro.current.get(e.pointerId)
    if (!cu) return
    const moi = { x: e.clientX, y: e.clientY }
    tro.current.set(e.pointerId, moi)
    if (tro.current.size === 2) { // véo 2 ngón
      const [p, q] = [...tro.current.values()]
      const d = Math.hypot(p.x - q.x, p.y - q.y)
      const r = khung.current.getBoundingClientRect()
      const cx = (p.x + q.x) / 2 - r.left - r.width / 2, cy = (p.y + q.y) / 2 - r.top - r.height / 2
      if (keo.current.d0) { const muc = keo.current.s0 * d / keo.current.d0; phong(() => muc, cx, cy) }
      keo.current.da = true
      return
    }
    const dx = moi.x - cu.x, dy = moi.y - cu.y
    if (Math.abs(dx) + Math.abs(dy) > 2) keo.current.da = true
    if (z.s > 1) setZ((o) => kep({ ...o, x: o.x + dx, y: o.y + dy }))
  }
  const len = (e) => { tro.current.delete(e.pointerId); if (tro.current.size < 2) keo.current.d0 = 0 }
  const bamNen = (e) => { if (keo.current.da) { keo.current.da = false; return } if (e.target === e.currentTarget) dong() }
  const nhapDoi = (e) => { e.stopPropagation(); const [cx, cy] = tam(e); if (z.s > 1) setZ({ s: 1, x: 0, y: 0 }); else phong(2.5, cx, cy) }
  return createPortal(
    <div className="lightbox" onClick={(e) => e.stopPropagation()}>
      <div ref={khung} className={'lb-khung' + (z.s > 1 ? ' dang-phong' : '')} onClick={bamNen} onPointerDown={xuong} onPointerMove={di} onPointerUp={len} onPointerCancel={len}>
        {url ? <img ref={hinh} src={url} alt={nhan?.[i] || 'Ảnh ' + (i + 1)} draggable={false} onClick={(e) => e.stopPropagation()} onDoubleClick={nhapDoi}
          style={{ transform: `translate(${z.x}px, ${z.y}px) scale(${z.s})`, transition: tro.current.size ? 'none' : 'transform .12s ease-out' }} /> : <Spinner size={30} />}
      </div>
      <IconBtn className="dong" icon={X} nhan="Đóng" kieu="kinh" onClick={dong} />
      {ds.length > 1 && <>
        <span className="truoc"><IconBtn icon={ChevronLeft} nhan="Ảnh trước" kieu="kinh" onClick={() => setI((x) => (x - 1 + ds.length) % ds.length)} /></span>
        <span className="sau"><IconBtn icon={ChevronRight} nhan="Ảnh sau" kieu="kinh" onClick={() => setI((x) => (x + 1) % ds.length)} /></span>
      </>}
      <div className="lb-thanh">
        {(ds.length > 1 || nhan?.[i]) && <span className="lb-dem">{nhan?.[i] || 'Ảnh'}{ds.length > 1 ? ' · ' + (i + 1) + '/' + ds.length : ''}</span>}
        <span className="lb-zoom">
          <button type="button" onClick={() => phong(1 / 1.4)} disabled={z.s <= 1} aria-label="Thu nhỏ">−</button>
          <button type="button" className="tile" onClick={() => setZ({ s: 1, x: 0, y: 0 })} title="Về kích thước vừa màn hình">{Math.round(z.s * 100)}%</button>
          <button type="button" onClick={() => phong(1.4)} disabled={z.s >= 8} aria-label="Phóng to">+</button>
        </span>
        <span className="lb-goi-y">Lăn chuột để phóng to · kéo để di chuyển · nhấp đúp để phóng nhanh</span>
      </div>
    </div>, document.body)
}

// Ảnh trong kho riêng tư
export function AnhKho({ path, alt = '', className, style, onClick }) {
  const url = useSignedUrl(path)
  if (!url) return <div className={'khung ' + (className || '')} style={style} />
  return <img src={url} alt={alt} className={className} style={style} onClick={onClick} loading="lazy" />
}

// ---------- Biểu đồ cột đơn (1 chuỗi) ----------
export function BieuDoCot({ ds, cao = 120, nhanMoi = 1, mau = 'var(--pink)', donVi = 'hồ sơ', onChon, chon }) {
  const [hover, setHover] = useState(null)
  const max = Math.max(1, ...ds.map((x) => x.n))
  return (
    <div className="bieu-do">
      <div className="bd-cot" style={{ height: cao }} onMouseLeave={() => setHover(null)}>
        {ds.map((x, i) => (
          <div key={i} className={'c' + (onChon ? ' bam' : '') + (chon === i ? ' chon' : '')} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} tabIndex={0} aria-label={x.nhan + ': ' + x.n + ' ' + donVi}
            role={onChon ? 'button' : undefined} aria-pressed={onChon ? chon === i : undefined} onClick={onChon ? () => onChon(chon === i ? null : i) : undefined} onKeyDown={onChon ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChon(chon === i ? null : i) } } : undefined}>
            {hover === i && <span className="goi-y-bd" style={{ left: '50%', top: `calc(${100 - (x.n / max) * 100}% - 4px)` }}>{x.nhanDai || x.nhan}: <b>{x.n}</b> {donVi}</span>}
            <span className="t" style={{ height: (x.n / max) * 100 + '%', background: x.mau || mau, opacity: hover === i || chon === i || (hover == null && chon == null) ? 1 : 0.5 }} />
          </div>
        ))}
      </div>
      <div className="bd-day" />
      <div className="hang" style={{ gap: 6, marginTop: 6 }}>
        {ds.map((x, i) => <span key={i} className="nho muted" style={{ flex: 1, minWidth: 0, textAlign: 'center', fontSize: 10.5, whiteSpace: 'nowrap', visibility: (ds.length - 1 - i) % nhanMoi === 0 ? 'visible' : 'hidden' }}>{x.nhan}</span>)}
      </div>
    </div>
  )
}

export function Skeleton({ h = 16, w = '100%', tron, style }) {
  return <div className={'khung' + (tron ? ' tron' : '')} style={{ height: h, width: w, ...style }} />
}
