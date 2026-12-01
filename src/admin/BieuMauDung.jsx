import { useState } from 'react'
import { ArrowDown, ArrowUp, EyeOff, Lock, LockOpen, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { AN, BO_SUNG, KIEU, tenKieu } from '../lib/bieuMau'
import { Btn, Chips, Field, IconBtn, Modal, Switch, useToast } from '../components/ui'
import { useStaff } from './context'

const dsDong = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean)
const maMoi = (tien) => tien + Math.random().toString(36).slice(2, 7)

// Trình dựng cấu trúc biểu mẫu: chia phần, thêm/bớt câu hỏi, chuyển sang "bổ sung sau khi trúng tuyển"
export default function BieuMauDung({ ct, setCt }) {
  const [sua, setSua] = useState(null) // { moi?, t }
  const s = useStaff()
  const bao = useToast()
  const laQT = !!s.laQT
  const { phan, truong } = ct
  const nhom = [
    ...phan.map((p, i) => ({ ma: p.ma, p, so: i + 1 })),
    { ma: BO_SUNG, ten: 'Bổ sung sau khi trúng tuyển', mo_ta: 'Ứng viên điền qua link trong email trúng tuyển hoặc mục Tra cứu.', kieu: 'bs' },
    { ma: AN, ten: 'Không dùng', mo_ta: 'Ẩn khỏi biểu mẫu — dữ liệu cũ vẫn giữ trong hồ sơ.', kieu: 'an' }
  ]
  const datTruong = (ma, o) => setCt((c) => ({ ...c, truong: c.truong.map((t) => (t.ma === ma ? { ...t, ...o } : t)) }))
  const chuyen = (ma, den) => setCt((c) => {
    const t = c.truong.find((x) => x.ma === ma)
    return { ...c, truong: [...c.truong.filter((x) => x.ma !== ma), { ...t, phan: den, bat_buoc: den === AN ? false : t.bat_buoc }] }
  })
  const doi = (ma, huong) => setCt((c) => {
    const ds = [...c.truong]
    const i = ds.findIndex((x) => x.ma === ma)
    let j = i + huong
    while (j >= 0 && j < ds.length && ds[j].phan !== ds[i].phan) j += huong
    if (j < 0 || j >= ds.length) return c
    ;[ds[i], ds[j]] = [ds[j], ds[i]]
    return { ...c, truong: ds }
  })
  const datPhan = (ma, o) => setCt((c) => ({ ...c, phan: c.phan.map((p) => (p.ma === ma ? { ...p, ...o } : p)) }))
  const doiPhan = (ma, huong) => setCt((c) => {
    const ds = [...c.phan]; const i = ds.findIndex((p) => p.ma === ma); const j = i + huong
    if (j < 0 || j >= ds.length) return c
    ;[ds[i], ds[j]] = [ds[j], ds[i]]
    return { ...c, phan: ds }
  })
  const xoaPhan = (ma) => setCt((c) => ({ ...c, phan: c.phan.filter((p) => p.ma !== ma) }))
  const themPhan = () => setCt((c) => ({ ...c, phan: [...c.phan, { ma: maMoi('p'), ten: 'Phần mới', mo_ta: '' }] }))
  // Quản trị mở/khóa lại ngày sinh, giới tính, email
  const moKhoa = (t) => { datTruong(t.ma, { khoa: false, mo_khoa: true }); bao('Đã mở khóa “' + t.nhan + '” — nhớ bấm Lưu biểu mẫu') }
  const khoaLai = (t) => setCt((c) => ({ ...c, truong: c.truong.map((x) => (x.ma === t.ma ? { ...x, khoa: true, mo_khoa: false, bat_buoc: true, phan: c.phan.some((p) => p.ma === x.phan) ? x.phan : c.phan[0].ma } : x)) }))
  const xoaTruong = (ma) => setCt((c) => ({ ...c, truong: c.truong.filter((t) => t.ma !== ma) }))
  const luuSua = (t) => {
    setCt((c) => (c.truong.some((x) => x.ma === t.ma)
      ? { ...c, truong: c.truong.map((x) => (x.ma === t.ma ? t : x)) }
      : { ...c, truong: [...c.truong, t] }))
    setSua(null)
  }
  const soTren = truong.filter((t) => t.phan !== BO_SUNG && t.phan !== AN).length
  const soBS = truong.filter((t) => t.phan === BO_SUNG).length

  return (
    <section className="card bmd" style={{ flexBasis: '100%' }}>
      <div className="dau-the">
        <div className="gian">
          <h2>Cấu trúc biểu mẫu</h2>
          <p className="nho muted" style={{ marginTop: 2 }}>Một trang duy nhất · {soTren} câu trên trang ứng tuyển · {soBS} câu bổ sung sau khi trúng tuyển · ảnh & video luôn ở cuối trang</p>
        </div>
        <div className="hang" style={{ gap: 8 }}>
          <Btn kieu="trong" co="sm" icon={Plus} onClick={themPhan}>Thêm phần</Btn>
          <Btn kieu="den" co="sm" icon={Plus} onClick={() => setSua({ moi: true, t: { ma: maMoi('c_'), nhan: '', kieu: 'chu', lua_chon: [], bat_buoc: false, phan: phan[phan.length - 1]?.ma, tu_them: true } })}>Thêm câu hỏi</Btn>
        </div>
      </div>
      <div className="bmd-luoi">
        {nhom.map((g) => {
          const ds = truong.filter((t) => t.phan === g.ma)
          const laPhan = !!g.p
          return (
            <div key={g.ma} className={'bmd-nhom' + (g.kieu ? ' ' + g.kieu : '')}>
              <div className="bmd-dau">
                {laPhan ? <span className="bmd-so">{g.so}</span> : <span className="bmd-so">{g.kieu === 'bs' ? <Sparkles size={14} /> : <EyeOff size={14} />}</span>}
                {laPhan ? (
                  <div className="gian cot" style={{ gap: 4 }}>
                    <input className="bmd-ten" value={g.p.ten} onChange={(e) => datPhan(g.ma, { ten: e.target.value })} placeholder="Tên phần" aria-label="Tên phần" maxLength={60} />
                    <input className="bmd-mota" value={g.p.mo_ta || ''} onChange={(e) => datPhan(g.ma, { mo_ta: e.target.value })} placeholder="Mô tả ngắn (không bắt buộc)" aria-label="Mô tả phần" maxLength={160} />
                  </div>
                ) : (
                  <div className="gian"><b className="bmd-ten tinh">{g.ten}</b><p className="nho muted">{g.mo_ta}</p></div>
                )}
                {laPhan && (
                  <div className="hang" style={{ gap: 2 }}>
                    <IconBtn icon={ArrowUp} nhan="Đưa phần lên" co="sm" size={15} onClick={() => doiPhan(g.ma, -1)} disabled={g.so === 1} />
                    <IconBtn icon={ArrowDown} nhan="Đưa phần xuống" co="sm" size={15} onClick={() => doiPhan(g.ma, 1)} disabled={g.so === phan.length} />
                    <IconBtn icon={Trash2} nhan={ds.length ? 'Chuyển hết câu hỏi đi mới xóa được phần' : 'Xóa phần'} co="sm" size={15} onClick={() => xoaPhan(g.ma)} disabled={ds.length > 0 || phan.length <= 1} />
                  </div>
                )}
              </div>
              {ds.length === 0 && <div className="bmd-trong">{laPhan ? 'Chưa có câu hỏi — chuyển câu hỏi vào bằng ô “Đặt ở”.' : 'Chưa có câu nào.'}</div>}
              {ds.map((t, i) => {
                const khoa = t.khoa || (t.mo_khoa && !laQT)
                const thieuEmail = t.ma === 'email' && t.mo_khoa && (!t.bat_buoc || t.phan === BO_SUNG || t.phan === AN)
                return (
                <div key={t.ma} className={'bmd-dong' + (khoa ? ' khoa' : '')}>
                  <div className="gian bmd-nd">
                    <div className="bmd-nhan">
                      {t.khoa && (laQT && t.mo_duoc
                        ? <button type="button" className="bmd-khoa" title="Mở khóa (chỉ quản trị)" onClick={() => moKhoa(t)}><Lock size={12} /></button>
                        : <span className="bmd-khoa tinh" title={t.mo_duoc ? 'Chỉ quản trị mở khóa được' : 'Trường hệ thống — dùng để tra cứu, liên hệ và phân loại hồ sơ'}><Lock size={12} /></span>)}
                      {t.mo_khoa && (laQT
                        ? <button type="button" className="bmd-khoa mo" title="Khóa lại" onClick={() => khoaLai(t)}><LockOpen size={12} /></button>
                        : <span className="bmd-khoa mo tinh" title="Quản trị đã mở khóa"><LockOpen size={12} /></span>)}
                      {t.nhan || <i className="muted">(chưa đặt tên)</i>}
                    </div>
                    <div className="bmd-meta">
                      <span className="the">{tenKieu(t.kieu)}</span>
                      {t.tu_them ? <span className="the hong">Câu tự thêm</span> : <span className="the">Có sẵn</span>}
                      {t.mo_khoa && <span className="the vang">Đã mở khóa</span>}
                      {t.lua_chon?.length > 0 && (t.kieu === 'chon' || t.kieu === 'chon_nhieu') && <span className="nho muted">{t.lua_chon.slice(0, 3).join(' · ')}{t.lua_chon.length > 3 ? ' …' : ''}</span>}
                    </div>
                    {thieuEmail && <div className="bmd-canh">Ứng viên không để lại email sẽ không nhận được thư hẹn phỏng vấn / kết quả — chỉ xem được ở mục Tra cứu.</div>}
                  </div>
                  <label className="bmd-bb" title={khoa ? 'Trường cố định luôn bắt buộc' : ''}>
                    <Switch on={!!t.bat_buoc} onDoi={(v) => !khoa && datTruong(t.ma, { bat_buoc: v })} nhan="Bắt buộc" />
                    <span>Bắt buộc</span>
                  </label>
                  <select className="chon-nho bmd-chon" value={t.phan} onChange={(e) => chuyen(t.ma, e.target.value)} aria-label="Đặt ở" disabled={t.mo_khoa && !laQT}>
                    {phan.map((p, k) => <option key={p.ma} value={p.ma}>Phần {k + 1} · {p.ten}</option>)}
                    {!khoa && <option value={BO_SUNG}>Bổ sung sau khi trúng tuyển</option>}
                    {!khoa && <option value={AN}>Không dùng</option>}
                  </select>
                  <div className="hang bmd-nut">
                    <IconBtn icon={ArrowUp} nhan="Lên" co="sm" size={15} onClick={() => doi(t.ma, -1)} disabled={i === 0} />
                    <IconBtn icon={ArrowDown} nhan="Xuống" co="sm" size={15} onClick={() => doi(t.ma, 1)} disabled={i === ds.length - 1} />
                    <IconBtn icon={Pencil} nhan="Sửa" co="sm" size={15} onClick={() => setSua({ t })} />
                    {t.tu_them && <IconBtn icon={Trash2} nhan="Xóa câu hỏi" co="sm" size={15} onClick={() => xoaTruong(t.ma)} />}
                  </div>
                </div>
                )
              })}
            </div>
          )
        })}
      </div>
      <p className="nho muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
        <Lock size={11} style={{ verticalAlign: -1 }} /> Trường có khóa luôn nằm trên trang ứng tuyển và luôn bắt buộc. Họ tên, điện thoại, vị trí là trường hệ thống, không mở được. Ngày sinh, giới tính, email: {laQT ? <>bấm vào ổ khóa để mở (chỉ tài khoản quản trị)</> : <>chỉ tài khoản quản trị mở khóa được</>}. Câu hỏi riêng theo từng vị trí (Cài đặt → Vị trí) hiện ở cuối phần cuối cùng. Thay đổi chỉ có hiệu lực sau khi bấm <b>Lưu biểu mẫu</b>.
      </p>
      <SuaCauHoi mo={!!sua} sua={sua} ct={ct} dong={() => setSua(null)} luu={luuSua} />
    </section>
  )
}

function SuaCauHoi({ mo, sua, ct, dong, luu }) {
  const [t, setT] = useState(null)
  const [txt, setTxt] = useState('')
  const [loi, setLoi] = useState(null)
  const [cu, setCu] = useState(null)
  if (mo && sua && cu !== sua) {
    setCu(sua); setT({ ...sua.t }); setTxt((sua.t.lua_chon || []).join('\n')); setLoi(null)
  }
  if (!mo || !t) return null
  const tuThem = !!t.tu_them
  const coChon = t.kieu === 'chon' || t.kieu === 'chon_nhieu'
  function xong() {
    const nhan = t.nhan.trim()
    if (nhan.length < 2) return setLoi('Nhập nội dung câu hỏi')
    if (ct.truong.some((x) => x.ma !== t.ma && x.nhan.trim().toLowerCase() === nhan.toLowerCase())) return setLoi('Đã có câu hỏi trùng tên')
    if (tuThem && /^giới tính$/i.test(nhan)) return setLoi('Tên này đã dùng cho trường có sẵn')
    const ds = dsDong(txt)
    if (tuThem && coChon && ds.length < 2) return setLoi('Cần ít nhất 2 lựa chọn (mỗi dòng 1 lựa chọn)')
    const o = { ...t, nhan }
    if (tuThem) Object.assign(o, { lua_chon: coChon ? ds : [], cot: 'tl:' + nhan })
    luu(o)
  }
  return (
    <Modal mo={mo} dong={dong} tieuDe={sua.moi ? 'Thêm câu hỏi' : 'Sửa câu hỏi'} moTa={tuThem ? 'Câu trả lời lưu trong hồ sơ, mục “Câu hỏi thêm”.' : 'Trường có sẵn — chỉ đổi được cách hiển thị.'}
      chan={<><Btn kieu="trong" onClick={dong}>Hủy</Btn><Btn kieu="den" onClick={xong}>{sua.moi ? 'Thêm' : 'Xong'}</Btn></>}>
      <div className="cot" style={{ gap: 12 }}>
        <Field kieu="gon" nhan="Nội dung câu hỏi" batBuoc value={t.nhan} onChange={(e) => setT({ ...t, nhan: e.target.value })} maxLength={120} placeholder="VD: Bạn có xe máy riêng không?" goiY={tuThem && !sua.moi ? 'Đổi tên: câu trả lời cũ vẫn giữ theo tên cũ.' : undefined} />
        {tuThem && (
          <div>
            <span className="nhan-nhom">Kiểu trả lời</span>
            <Chips ds={KIEU.map((k) => k.t)} giaTri={KIEU.find((k) => k.v === t.kieu)?.t} onChon={(x) => setT({ ...t, kieu: KIEU.find((k) => k.t === x).v })} co="sm" />
          </div>
        )}
        {tuThem && coChon && <Field kieu="gon" nhan="Các lựa chọn (mỗi dòng 1 lựa chọn)"><textarea rows={5} value={txt} onChange={(e) => setTxt(e.target.value)} placeholder={'Có\nKhông'} /></Field>}
        <Field kieu="gon" nhan="Gợi ý dưới câu hỏi" value={t.goi_y || ''} onChange={(e) => setT({ ...t, goi_y: e.target.value })} maxLength={160} placeholder="Không bắt buộc" />
        {sua.moi && (
          <div>
            <span className="nhan-nhom">Đặt ở</span>
            <Chips ds={[...ct.phan.map((p, k) => 'Phần ' + (k + 1)), 'Bổ sung sau trúng tuyển']}
              giaTri={t.phan === BO_SUNG ? 'Bổ sung sau trúng tuyển' : 'Phần ' + (ct.phan.findIndex((p) => p.ma === t.phan) + 1)}
              onChon={(x) => setT({ ...t, phan: x.startsWith('Bổ sung') ? BO_SUNG : ct.phan[Number(x.slice(5)) - 1].ma })} co="sm" />
          </div>
        )}
        {!t.khoa && <label className="hang" style={{ gap: 10, fontWeight: 700 }}><Switch on={!!t.bat_buoc} onDoi={(v) => setT({ ...t, bat_buoc: v })} nhan="Bắt buộc" />Bắt buộc trả lời</label>}
        {loi && <div className="loi-chu">{loi}</div>}
      </div>
    </Modal>
  )
}
