import { iconViTri } from '../lib/icons'
import { khoaTL, layGT } from '../lib/bieuMau'
import { Chips, Field } from './ui'

// Ô "Khác" đi kèm lựa chọn có sẵn (học vấn, nguồn)
const KHAC = { hoc_van: 'hoc_van_khac', nguon: 'nguon_khac' }

export function datGT(f, t, v) {
  const k = khoaTL(t)
  return k ? { ...f, tra_loi_them: { ...(f.tra_loi_them || {}), [k]: v } } : { ...f, [t.cot]: v }
}

// Vẽ 1 trường theo kiểu — dùng cho trang ứng tuyển, trang bổ sung và hồ sơ nội bộ
export function TruongBieuMau({ t, f, setF, loi, viTri = [], gon }) {
  const v = layGT(t, f)
  const dat = (x) => setF((o) => datGT(o, t, x))
  const kieuField = gon ? 'gon' : undefined
  const nhanNhom = <span className="nhan-nhom">{t.nhan} {t.bat_buoc && <i>*</i>}</span>
  const khac = KHAC[t.ma]
  const loiChu = loi && <div className="loi-chu">{loi}</div>

  if (t.kieu === 'vi_tri') {
    const vt = viTri.find((x) => x.id === v)
    return (
      <div data-truong={t.ma}>
        {nhanNhom}
        <div className={'vi-tri' + (loi ? ' loi' : '')} role="radiogroup" aria-label="Vị trí ứng tuyển">
          {viTri.map((x) => {
            const Ic = iconViTri(x.icon)
            return (
              <button key={x.id} type="button" role="radio" aria-checked={v === x.id} className={v === x.id ? 'on' : ''} onClick={() => dat(x.id)}>
                <span className="ic"><Ic size={20} strokeWidth={2} /></span>
                <span className="ten">{x.ten}</span>
                {x.mo_ta && <span className="mo-ta">{x.mo_ta}</span>}
              </button>
            )
          })}
        </div>
        {loiChu}
        {vt?.chi_tiet && <p className="nho muted" style={{ marginTop: 10, lineHeight: 1.55, whiteSpace: 'pre-line' }}>{vt.chi_tiet}</p>}
      </div>
    )
  }
  if (t.kieu === 'chon' || t.kieu === 'chon_nhieu') {
    const nhieu = t.kieu === 'chon_nhieu'
    const ds = [...(t.lua_chon || []), ...(t.khac ? ['Khác'] : [])]
    const coKhac = nhieu ? (v || []).includes('Khác') : v === 'Khác'
    return (
      <div data-truong={t.ma}>
        {nhanNhom}
        {t.goi_y && <p className="nho muted" style={{ margin: '-4px 0 8px' }}>{t.goi_y}</p>}
        <Chips ds={ds} giaTri={nhieu ? v || [] : v || ''} onChon={dat} nhieu={nhieu} tick={nhieu} co={ds.length > 4 ? 'sm' : undefined} />
        {coKhac && khac && <div style={{ marginTop: 10 }}><Field kieu={kieuField} nhan="Ghi rõ" value={f[khac] || ''} onChange={(e) => setF((o) => ({ ...o, [khac]: e.target.value }))} placeholder="Ghi rõ lựa chọn khác" /></div>}
        {loiChu}
      </div>
    )
  }
  const chung = { kieu: kieuField, nhan: t.nhan, batBuoc: t.bat_buoc, loi, goiY: t.goi_y || undefined, placeholder: t.placeholder || '', 'data-truong': t.ma }
  if (t.kieu === 'doan') return <Field {...chung}><textarea value={v || ''} onChange={(e) => dat(e.target.value)} rows={3} maxLength={4000} placeholder={t.placeholder || ''} /></Field>
  if (t.kieu === 'so') return <Field {...chung} value={v ?? ''} onChange={(e) => dat(e.target.value.replace(/[^\d]/g, ''))} inputMode="numeric" maxLength={6} />
  if (t.kieu === 'ngay') return <Field {...chung} type="date" value={v || ''} onChange={(e) => dat(e.target.value)} min={t.ma === 'ngay_sinh' ? '1955-01-01' : undefined} max={t.ma === 'ngay_sinh' ? new Date().getFullYear() - 15 + '-12-31' : undefined} />
  if (t.kieu === 'sdt') return <Field {...chung} value={v || ''} onChange={(e) => dat(e.target.value)} inputMode="tel" autoComplete="tel" maxLength={14} />
  if (t.kieu === 'email') return <Field {...chung} type="email" inputMode="email" autoComplete="email" value={v || ''} onChange={(e) => dat(e.target.value)} />
  return <Field {...chung} value={v || ''} onChange={(e) => dat(e.target.value)} autoComplete={t.ma === 'ho_ten' ? 'name' : undefined} autoCapitalize={t.ma === 'ho_ten' ? 'words' : undefined} maxLength={500} />
}

// Ghép các trường nửa dòng liền nhau thành lưới 2 cột
export function nhomDong(ds) {
  const out = []
  for (const t of ds) {
    const cuoi = out[out.length - 1]
    if (t.nua && Array.isArray(cuoi) && cuoi.length < 2) cuoi.push(t)
    else out.push(t.nua ? [t] : t)
  }
  return out
}
