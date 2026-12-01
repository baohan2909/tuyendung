import { useRef, useState } from 'react'
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Eye, EyeOff, GripVertical, Lock, LockOpen, Pencil, Plus, Sparkles, Trash2 } from 'lucide-react'
import { AN, BO_SUNG, KIEU, tenKieu } from '../lib/bieuMau'
import { Btn, Chips, Field, IconBtn, Modal, Switch, useToast } from '../components/ui'
import { useStaff } from './context'

const dsDong = (s) => String(s || '').split('\n').map((x) => x.trim()).filter(Boolean)
const CANH = {
  email: 'Ứng viên không để lại email sẽ không nhận được thư hẹn phỏng vấn / kết quả — chỉ xem được ở mục Tra cứu.',
  ho_ten: 'Hồ sơ không có họ tên sẽ hiện trống tên trong danh sách; phải có họ tên mới chuyển được sang Đang làm việc.',
  sdt: 'Không có số điện thoại thì không gọi, không tra cứu bằng SĐT được; trang bổ sung mở bằng mã hồ sơ. Phải có SĐT mới chuyển được sang Đang làm việc.',
  vi_tri_id: 'Không chọn vị trí thì không có câu hỏi riêng theo vị trí, báo cáo theo vị trí để trống.',
  ngay_sinh: 'Không có ngày sinh thì không tính được tuổi, bộ lọc tuổi bỏ qua hồ sơ này.'
}
const maMoi = (tien) => tien + Math.random().toString(36).slice(2, 7)

// Trình dựng cấu trúc biểu mẫu: chia phần, thêm/bớt câu hỏi, chuyển sang "bổ sung sau khi trúng tuyển"
export default function BieuMauDung({ ct, setCt }) {
  const [sua, setSua] = useState(null) // { moi?, t }
  const [keo, setKeo] = useState(null) // mã câu đang kéo
  const keoRef = useRef(null)
  const [dich, setDich] = useState(null) // { nhom, truoc } vị trí sẽ thả
  const s = useStaff()
  const bao = useToast()
  const laQT = !!s.laToiCao // chỉ quản trị tối cao được mở/khóa trường cố định
  const { phan, truong } = ct
  const nhom = [
    ...phan.map((p, i) => ({ ma: p.ma, p, so: i + 1 })),
    { ma: BO_SUNG, ten: 'Bổ sung sau khi trúng tuyển', mo_ta: 'Ứng viên điền qua link trong email trúng tuyển hoặc mục Tra cứu.', kieu: 'bs' },
    { ma: AN, ten: 'Đang ẩn', mo_ta: 'Tạm chưa hỏi — bấm “Hiện lại” là câu hỏi về đúng chỗ cũ. Câu trả lời cũ vẫn giữ trong hồ sơ.', kieu: 'an' }
  ]
  const datTruong = (ma, o) => setCt((c) => ({ ...c, truong: c.truong.map((t) => (t.ma === ma ? { ...t, ...o } : t)) }))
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
  // Kéo thả / bấm chuyển: đặt câu vào nhóm, trước câu `truoc` (không có = cuối nhóm)
  const coTheVao = (t, nhom) => !((t.khoa || (t.mo_khoa && !laQT)) && (nhom === BO_SUNG || nhom === AN))
  const datVao = (ma, nhom, truoc) => {
    const t = truong.find((x) => x.ma === ma)
    if (!t || ma === truoc) return
    if (!coTheVao(t, nhom)) { bao(t.khoa ? '“' + t.nhan + '” đang khóa — chỉ đặt được trong các phần của trang ứng tuyển' : 'Chỉ quản trị tối cao chuyển được trường này', 'loi'); return }
    setCt((c) => {
      const con = c.truong.filter((x) => x.ma !== ma)
      const moi = { ...t, phan: nhom, bat_buoc: nhom === AN ? false : t.bat_buoc, tu_phan: nhom === BO_SUNG || nhom === AN ? (c.phan.some((p) => p.ma === t.phan) || (nhom === AN && t.phan === BO_SUNG) ? t.phan : t.tu_phan) : undefined }
      let i = truoc ? con.findIndex((x) => x.ma === truoc) : -1
      if (i < 0) { const cuoi = con.map((x) => x.phan).lastIndexOf(nhom); i = cuoi < 0 ? con.length : cuoi + 1 }
      con.splice(i, 0, moi)
      return { ...c, truong: con }
    })
  }
  // Tạm ẩn: quản trị tối cao ẩn được cả trường đang khóa (tự mở khóa)
  const an = (t) => {
    if (t.khoa) {
      if (!(laQT && t.mo_duoc)) return
      setCt((c) => {
        const con = c.truong.filter((x) => x.ma !== t.ma)
        const cuoi = con.map((x) => x.phan).lastIndexOf(AN)
        con.splice(cuoi < 0 ? con.length : cuoi + 1, 0, { ...t, khoa: false, mo_khoa: true, phan: AN, bat_buoc: false, tu_phan: t.phan })
        return { ...c, truong: con }
      })
    } else datVao(t.ma, AN)
    bao('Đã ẩn “' + t.nhan + '” — xem ở nhóm Đang ẩn cuối cột trái')
  }
  const choCu = (t) => (phan.some((p) => p.ma === t.tu_phan) || (t.phan === AN && t.tu_phan === BO_SUNG) ? t.tu_phan : phan[phan.length - 1].ma)
  const tenCho = (ma) => (ma === BO_SUNG ? 'Bổ sung sau' : 'Phần ' + (phan.findIndex((p) => p.ma === ma) + 1))
  const veLai = (t) => datVao(t.ma, choCu(t))
  const keoXong = () => { keoRef.current = null; setKeo(null); setDich(null) }
  const tha = (e, nhom, truoc) => { e.preventDefault(); e.stopPropagation(); const ma = keoRef.current || e.dataTransfer.getData('text/plain'); if (ma) datVao(ma, nhom, truoc); keoXong() }
  const xoaTruong = (ma) => setCt((c) => ({ ...c, truong: c.truong.filter((t) => t.ma !== ma) }))
  const luuSua = (t) => {
    setCt((c) => (c.truong.some((x) => x.ma === t.ma)
      ? { ...c, truong: c.truong.map((x) => (x.ma === t.ma ? t : x)) }
      : { ...c, truong: [...c.truong, t] }))
    setSua(null)
  }
  const soTren = truong.filter((t) => t.phan !== BO_SUNG && t.phan !== AN).length
  const soBS = truong.filter((t) => t.phan === BO_SUNG).length

  const veNhom = (g) => {
          const ds = truong.filter((t) => t.phan === g.ma)
          const laPhan = !!g.p
          return (
            <div key={g.ma} className={'bmd-nhom' + (g.kieu ? ' ' + g.kieu : '') + (keo && dich?.nhom === g.ma ? (coTheVao(truong.find((x) => x.ma === keo) || {}, g.ma) ? ' tha' : ' cam') : '')}
              onDragOver={(e) => { if (!keoRef.current) return; e.preventDefault(); if (dich?.nhom !== g.ma || dich?.truoc) setDich({ nhom: g.ma, truoc: null }) }}
              onDrop={(e) => tha(e, g.ma, null)}>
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
              {ds.length === 0 && <div className="bmd-trong">{laPhan ? 'Chưa có câu hỏi — kéo câu hỏi thả vào đây.' : g.kieu === 'bs' ? 'Kéo câu hỏi từ bên trái thả vào đây, hoặc bấm “Bổ sung sau →” trên câu hỏi.' : 'Chưa ẩn câu nào. Bấm biểu tượng con mắt gạch trên câu hỏi để tạm ẩn.'}</div>}
              {ds.map((t, i) => {
                const khoa = t.khoa || (t.mo_khoa && !laQT)
                const loiLong = t.mo_khoa && (!t.bat_buoc || t.phan === BO_SUNG || t.phan === AN) ? CANH[t.ma] : null
                return (
                <div key={t.ma} className={'bmd-dong' + (khoa ? ' khoa' : '') + (keo === t.ma ? ' dang-keo' : '') + (keo && keo !== t.ma && dich?.truoc === t.ma ? ' chen' : '')}
                  draggable={!(t.mo_khoa && !laQT)}
                  onDragStart={(e) => { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', t.ma); keoRef.current = t.ma; setKeo(t.ma) }}
                  onDragEnd={keoXong}
                  onDragOver={(e) => { if (!keoRef.current) return; e.preventDefault(); e.stopPropagation(); if (dich?.truoc !== t.ma) setDich({ nhom: t.phan, truoc: t.ma }) }}
                  onDrop={(e) => tha(e, t.phan, t.ma)}>
                  <span className="bmd-keo" title="Kéo để chuyển"><GripVertical size={15} /></span>
                  <div className="gian bmd-nd">
                    <div className="bmd-nhan">
                      {t.khoa && <span className="bmd-khoa tinh" title="Chỉ quản trị tối cao mở khóa được"><Lock size={12} /></span>}
                      {t.mo_khoa && <span className="bmd-khoa mo tinh" title="Quản trị đã mở khóa"><LockOpen size={12} /></span>}
                      {t.nhan || <i className="muted">(chưa đặt tên)</i>}
                      {laQT && t.mo_duoc && t.khoa && <button type="button" className="bmd-mo" onClick={() => moKhoa(t)}><LockOpen size={13} strokeWidth={2.4} />Mở khóa</button>}
                      {laQT && t.mo_khoa && <button type="button" className="bmd-mo lai" onClick={() => khoaLai(t)}><Lock size={13} strokeWidth={2.4} />Khóa lại</button>}
                    </div>
                    <div className="bmd-meta">
                      <span className="the">{tenKieu(t.kieu)}</span>
                      {t.tu_them ? <span className="the hong">Câu tự thêm</span> : <span className="the">Có sẵn</span>}
                      {t.mo_khoa && <span className="the vang">Đã mở khóa</span>}
                      {t.lua_chon?.length > 0 && (t.kieu === 'chon' || t.kieu === 'chon_nhieu') && <span className="nho muted">{t.lua_chon.slice(0, 3).join(' · ')}{t.lua_chon.length > 3 ? ' …' : ''}</span>}
                    </div>
                    {loiLong && <div className="bmd-canh">{loiLong}</div>}
                  </div>
                  <label className="bmd-bb" title={khoa ? 'Trường cố định luôn bắt buộc' : ''}>
                    <Switch on={!!t.bat_buoc} onDoi={(v) => !khoa && datTruong(t.ma, { bat_buoc: v })} nhan="Bắt buộc" />
                    <span>Bắt buộc</span>
                  </label>
                  <div className="bmd-chon hang">
                    {g.kieu !== 'an' && (!khoa || (laQT && t.mo_duoc)) && <button type="button" className="bmd-qua an" onClick={() => an(t)}><EyeOff size={13} strokeWidth={2.6} />Ẩn</button>}
                    {!khoa && laPhan && <button type="button" className="bmd-qua" onClick={() => datVao(t.ma, BO_SUNG)}>Bổ sung sau<ArrowRight size={13} strokeWidth={2.6} /></button>}
                    {!khoa && g.kieu === 'bs' && <button type="button" className="bmd-qua ve" onClick={() => veLai(t)}><ArrowLeft size={13} strokeWidth={2.6} />Về {tenCho(choCu(t))}</button>}
                    {!khoa && g.kieu === 'an' && <button type="button" className="bmd-qua hien" onClick={() => veLai(t)}><Eye size={13} strokeWidth={2.6} />Hiện lại · {tenCho(choCu(t))}</button>}
                    {g.kieu !== 'bs' && <select className="chon-nho" value={t.phan} onChange={(e) => datVao(t.ma, e.target.value)} aria-label="Đặt ở" disabled={t.mo_khoa && !laQT}>
                      {phan.map((p, k) => <option key={p.ma} value={p.ma}>Phần {k + 1} · {p.ten}</option>)}
                      {!khoa && <option value={BO_SUNG}>Bổ sung sau khi trúng tuyển</option>}
                      {!khoa && <option value={AN}>Đang ẩn</option>}
                    </select>}
                  </div>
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
        }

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
        <div className="bmd-trai">{nhom.filter((g) => g.ma !== BO_SUNG).map(veNhom)}</div>
        <div className="bmd-phai">{veNhom(nhom.find((g) => g.ma === BO_SUNG))}</div>
      </div>
      <p className="nho muted" style={{ marginTop: 12, lineHeight: 1.6 }}>
        <Lock size={11} style={{ verticalAlign: -1 }} /> Trường có khóa luôn nằm trên trang ứng tuyển và luôn bắt buộc. {laQT ? <>Bấm “Mở khóa” cạnh tên trường để chỉnh như câu thường.</> : <>Chỉ quản trị tối cao mở khóa được.</>} Câu hỏi riêng theo từng vị trí (Cài đặt → Vị trí) hiện ở cuối phần cuối cùng. Thay đổi chỉ có hiệu lực sau khi bấm <b>Lưu biểu mẫu</b>.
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
