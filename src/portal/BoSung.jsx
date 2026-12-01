import { useEffect, useMemo, useState } from 'react'
import { Link, useLocation, useSearchParams } from 'react-router-dom'
import { ArrowRight, Check, ClipboardCheck, Lock, Search } from 'lucide-react'
import { rpc } from '../lib/api'
import { BO_SUNG, cauTruc, kiemDs, raGoi, vaoForm } from '../lib/bieuMau'
import { fmtNgayGio, tenGoi } from '../lib/format'
import { TruongBieuMau, nhomDong } from '../components/TruongBieuMau'
import { Bao, Btn, Field, Spinner } from '../components/ui'
import { PortalShell } from './Shell'

const HERO = ['Bổ sung', 'thông tin', 'nhận việc']
const KHOA_SDT = 'ns-td-bs-sdt'

export default function BoSung() {
  const [qs] = useSearchParams()
  const loc = useLocation()
  const [ma, setMa] = useState(() => (qs.get('ma') || '').toUpperCase())
  const [sdt, setSdt] = useState(() => loc.state?.sdt || sessionStorage.getItem(KHOA_SDT) || '')
  const [cfg, setCfg] = useState(null)
  const [hs, setHs] = useState(null)
  const [f, setF] = useState({})
  const [loi, setLoi] = useState({})
  const [loiChung, setLoiChung] = useState(null)
  const [dang, setDang] = useState(false)
  const [daLuu, setDaLuu] = useState(null)

  useEffect(() => { rpc('td_cau_hinh_cong').then(setCfg).catch((e) => setLoiChung(e.message)) }, [])
  const ds = useMemo(() => (cfg ? cauTruc(cfg.form || {}).truong.filter((t) => t.phan === BO_SUNG) : []), [cfg])

  async function mo(e) {
    e?.preventDefault()
    setLoiChung(null)
    const so = sdt.replace(/\D/g, '')
    if (ma.trim().length < 4) return setLoiChung('Nhập mã hồ sơ (có trong email trúng tuyển).')
    if (!/^0\d{9}$/.test(so)) return setLoiChung('Nhập số điện thoại đã dùng khi ứng tuyển (10 số).')
    setDang(true)
    try {
      const r = await rpc('td_bo_sung_lay', { p_ma: ma.trim(), p_sdt: so })
      sessionStorage.setItem(KHOA_SDT, so)
      setHs(r); setF(vaoForm(r.gia_tri, ds)); setDaLuu(null)
    } catch (x) { setLoiChung(x.message) }
    setDang(false)
  }
  // Có mã + SĐT sẵn → mở luôn
  useEffect(() => { if (cfg && ma && /^0\d{9}$/.test(sdt.replace(/\D/g, '')) && !hs) mo() }, [cfg]) // eslint-disable-line react-hooks/exhaustive-deps

  async function luu() {
    setLoiChung(null)
    const l = kiemDs(ds, f)
    setLoi(l)
    if (Object.keys(l).length) { setLoiChung('Còn mục chưa điền — xem các ô báo đỏ.'); setTimeout(() => document.querySelector('.field.loi, .loi-chu')?.scrollIntoView({ block: 'center', behavior: 'smooth' }), 40); return }
    setDang(true)
    try {
      await rpc('td_bo_sung_luu', { p_ma: hs.ma, p_sdt: sdt.replace(/\D/g, ''), p: raGoi(ds, f) })
      const luc = new Date().toISOString()
      setHs((h) => ({ ...h, luc })); setDaLuu(luc)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (x) { setLoiChung(x.message) }
    setDang(false)
  }

  if (!cfg && !loiChung) return <PortalShell hero={HERO}><div className="dang-tai-trang"><Spinner size={28} /></div></PortalShell>

  if (!hs) {
    return (
      <PortalShell hero={HERO} loiChao="Hoàn thiện vài thông tin còn lại để Nón Sơn chuẩn bị đón bạn ngày đầu đi làm.">
        <form className="form-cot" onSubmit={mo}>
          <div><h2 className="buoc-ten">Mở biểu mẫu bổ sung</h2><p className="buoc-mo-ta" style={{ marginTop: 6 }}>Nhập mã hồ sơ và số điện thoại bạn đã dùng khi ứng tuyển.</p></div>
          <Field nhan="Mã hồ sơ" value={ma} onChange={(e) => setMa(e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20))} placeholder="VD: NS24A7K" autoCapitalize="characters" />
          <Field nhan="Số điện thoại" value={sdt} onChange={(e) => setSdt(e.target.value.replace(/[^\d ]/g, '').slice(0, 14))} inputMode="tel" placeholder="09xx xxx xxx" />
          {loiChung && <Bao kieu="loi">{loiChung}</Bao>}
          <div className="chan-form"><span className="ghi"><Lock size={13} style={{ verticalAlign: -2, marginRight: 5 }} />Chỉ bạn mở được hồ sơ của mình</span><Btn kieu="den" co="lg" orb loading={dang} icon={ArrowRight} type="submit">Mở biểu mẫu</Btn></div>
        </form>
      </PortalShell>
    )
  }

  return (
    <PortalShell hero={HERO} phai={<span className="buoc" style={{ letterSpacing: '.14em', fontWeight: 700 }}>{hs.ma}</span>}>
      <div className="ut-dau">
        <div className="gian">
          <p className="eyebrow">Xin chào {tenGoi(hs.ten) || "bạn"}</p>
          <h2 className="buoc-ten" style={{ marginTop: 4 }}>Thông tin nhận việc</h2>
          <p className="buoc-mo-ta" style={{ marginTop: 2 }}>{hs.vi_tri}{hs.luc ? ' · đã bổ sung ' + fmtNgayGio(hs.luc) : ''}</p>
        </div>
        <span className="ut-so-lon"><ClipboardCheck size={22} /></span>
      </div>
      {daLuu && <Bao kieu="ok">Đã lưu thông tin — cảm ơn bạn! Bạn có thể sửa lại bất cứ lúc nào trước ngày nhận việc.</Bao>}
      {ds.length === 0 ? (
        <Bao>Hiện không có thông tin nào cần bổ sung. Hẹn gặp bạn vào ngày nhận việc!</Bao>
      ) : (
        <section className="ut-phan">
          <div className="form-cot">
            {nhomDong(ds).map((x) => Array.isArray(x)
              ? <div key={x[0].ma} className="luoi-2">{x.map((t) => <TruongBieuMau key={t.ma} t={t} f={f} setF={(fn) => { setF(fn); setLoi({}) }} loi={loi[t.ma]} viTri={cfg?.vi_tri || []} />)}</div>
              : <TruongBieuMau key={x.ma} t={x} f={f} setF={(fn) => { setF(fn); setLoi({}) }} loi={loi[x.ma]} viTri={cfg?.vi_tri || []} />)}
          </div>
        </section>
      )}
      {loiChung && <Bao kieu="loi">{loiChung}</Bao>}
      {ds.length > 0 && (
        <div className="chan-form ut-chan">
          <span className="ghi">{ds.filter((t) => t.bat_buoc).length} mục bắt buộc</span>
          <Btn kieu="den" co="lg" orb loading={dang} icon={Check} onClick={luu}>{hs.luc ? 'Lưu thay đổi' : 'Gửi thông tin'}</Btn>
        </div>
      )}
      <Link to={'/tra-cuu?ma=' + hs.ma} className="the-tra-cuu-nho">
        <span className="ttc-ic"><Search size={18} strokeWidth={2.6} /></span>
        <span className="gian"><b>Xem thông tin nhận việc</b><small>Ngày, ca làm, cửa hàng và hồ sơ cần mang</small></span>
        <ArrowRight size={18} />
      </Link>
    </PortalShell>
  )
}
