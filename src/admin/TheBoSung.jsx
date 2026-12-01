import { useMemo, useState } from 'react'
import { CheckCircle2, Clock, Copy, Edit3 } from 'lucide-react'
import { rpc } from '../lib/api'
import { BO_SUNG, cauTruc, coGiaTri, layGT, raGoi, vaoForm } from '../lib/bieuMau'
import { fmtNgayGio } from '../lib/format'
import { TruongBieuMau, nhomDong } from '../components/TruongBieuMau'
import { Btn, IconBtn, Modal, useToast } from '../components/ui'
import { APP_URL } from '../config'
import { useStaff } from './context'

const hienGT = (v) => (Array.isArray(v) ? v.join(', ') : v == null || v === '' ? '' : String(v))

// Thẻ "Thông tin bổ sung" trong hồ sơ: các câu chuyển sang "bổ sung sau khi trúng tuyển"
export default function TheBoSung({ h, coSua, onDoi }) {
  const s = useStaff()
  const bao = useToast()
  const ds = useMemo(() => cauTruc(s.dm.caiDat.form || {}).truong.filter((t) => t.phan === BO_SUNG), [s.dm.caiDat.form])
  const [mo, setMo] = useState(false)
  if (!ds.length || !['dat', 'nhan_viec'].includes(h.trang_thai)) return null
  const f = vaoForm(h, ds)
  const soCo = ds.filter((t) => coGiaTri(layGT(t, h))).length
  const link = (APP_URL || window.location.origin).replace(/\/$/, '') + '/bo-sung?ma=' + h.ma
  return (
    <section className="card the-bs">
      <div className="dau-the">
        <h2>Thông tin bổ sung</h2>
        <div className="hang" style={{ gap: 4 }}>
          <IconBtn icon={Copy} nhan="Chép link bổ sung cho ứng viên" co="sm" size={15} onClick={() => { navigator.clipboard?.writeText(link); bao('Đã chép link bổ sung') }} />
          {coSua && <Btn kieu="trong" co="sm" icon={Edit3} onClick={() => setMo(true)}>Sửa</Btn>}
        </div>
      </div>
      <div className={'tbs-tt' + (h.bo_sung_luc ? ' xong' : '')}>
        {h.bo_sung_luc ? <CheckCircle2 size={16} /> : <Clock size={16} />}
        <span>{h.bo_sung_luc ? 'Đã bổ sung · ' + fmtNgayGio(h.bo_sung_luc) : 'Ứng viên chưa bổ sung'}</span>
        <b>{soCo}/{ds.length}</b>
      </div>
      <dl className="cap-tl gon" style={{ marginTop: 10 }}>
        {ds.map((t) => {
          const v = t.ma === 'vi_tri_id' ? (h.vi_tri || '') : hienGT(layGT(t, h))
          return [<dt key={t.ma + 'k'}>{t.nhan}{t.bat_buoc && <i style={{ color: 'var(--pink)' }}> *</i>}</dt>, <dd key={t.ma + 'v'} className={v ? '' : 'muted'}>{v || '—'}</dd>]
        })}
      </dl>
      {mo && <SuaBoSung h={h} ds={ds} f0={f} dong={() => setMo(false)} xong={() => { setMo(false); onDoi?.() }} />}
    </section>
  )
}

function SuaBoSung({ h, ds, f0, dong, xong }) {
  const s = useStaff()
  const bao = useToast()
  const [f, setF] = useState(f0)
  const [dang, setDang] = useState(false)
  async function luu() {
    setDang(true)
    try { await rpc('td_bo_sung_ghi', { p_id: h.id, p: raGoi(ds, f) }); bao('Đã lưu thông tin bổ sung'); xong() } catch (e) { bao(e.message, 'loi') }
    setDang(false)
  }
  return (
    <Modal mo dong={dong} tieuDe="Sửa thông tin bổ sung" moTa={h.ho_ten + ' · ' + h.ma} chan={<><Btn kieu="trong" onClick={dong}>Hủy</Btn><Btn kieu="den" loading={dang} onClick={luu}>Lưu</Btn></>}>
      <div className="cot" style={{ gap: 12 }}>
        {nhomDong(ds).map((x) => Array.isArray(x)
          ? <div key={x[0].ma} className="luoi-2">{x.map((t) => <TruongBieuMau key={t.ma} gon t={{ ...t, bat_buoc: false }} f={f} setF={setF} viTri={s.dm.viTri} />)}</div>
          : <TruongBieuMau key={x.ma} gon t={{ ...x, bat_buoc: false }} f={f} setF={setF} viTri={s.dm.viTri} />)}
      </div>
    </Modal>
  )
}
