// Nhân sự TUYỂN NGOÀI APP (không phỏng vấn qua app) — thêm, nhập ảnh hàng loạt, sửa thông tin
import { useMemo, useRef, useState } from 'react'
import { AlertTriangle, Check, ImagePlus, Store, Trash2, UserPlus, X } from 'lucide-react'
import { docBang, rpc, taiGiayTo } from '../lib/api'
import { useAsync } from '../lib/hooks'
import { anhChanDung } from '../lib/media'
import { khongDau } from '../lib/format'
import { Btn, Field, Modal, Spinner, useToast } from '../components/ui'
import { ChonCuaHang } from './stageActions'

// ---------- Tách tên file "HỌ TÊN - CỬA HÀNG.jpg" ----------
export function vietHoaTen(s) {
  return String(s || '').trim().replace(/\s+/g, ' ').toLocaleLowerCase('vi')
    .split(' ').map((w) => w.charAt(0).toLocaleUpperCase('vi') + w.slice(1)).join(' ')
}
export function tachTenFile(ten) {
  const goc = String(ten || '').normalize('NFC').replace(/\.[a-z0-9]{2,5}$/i, '').trim()
  const m = goc.match(/^(.+?)\s*[-–—_]\s+(.+)$/) || goc.match(/^(.+?)\s+[-–—_]\s*(.+)$/)
  return m ? { hoTen: vietHoaTen(m[1]), cuaHang: m[2].trim() } : { hoTen: vietHoaTen(goc), cuaHang: '' }
}

// ---------- Đối chiếu tên cửa hàng ----------
const VIET_TAT = { bmt: 'buon ma thuot', hcm: 'ho chi minh', tphcm: 'ho chi minh', sg: 'sai gon', bh: 'bien hoa', nt: 'nha trang', tdm: 'thu dau mot', vt: 'vung tau', ct: 'can tho' }
const chuan = (s) => khongDau(s).replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, ' ')
  .replace(/([a-z])(\d)/g, '$1 $2').replace(/(\d)([a-z])/g, '$1 $2')
  .split(' ').filter(Boolean).map((w) => VIET_TAT[w] || w.replace(/^0+(\d)/, '$1')).join(' ').trim()
// "ĐNI Biên Hòa 7" → ["bien hoa 7"]; "DB Đồng Nai 03 - Nhơn Trạch" → ["dong nai 3 nhon trach", "nhon trach"]
function loi(ten) {
  const ds = []
  const bo = String(ten || '').replace(/^\s*[A-ZĐ]{2,4}\s+/, '')
  ds.push(chuan(bo))
  if (bo.includes(' - ')) ds.push(chuan(bo.split(' - ').pop()))
  return ds
}
export function ghepCuaHang(q, dsCh) {
  const c = chuan(q)
  if (!c) return { ma: '', goiY: [] }
  const diem = (dsCh || []).filter((x) => x.hoat_dong !== false).map((x) => {
    let d = 0
    for (const l of loi(x.ten)) {
      if (l === c) d = Math.max(d, 100)
      else if (l.startsWith(c + ' ') && /^\d+$/.test(l.slice(c.length + 1))) d = Math.max(d, l.slice(c.length + 1) === '1' ? 70 : 50)
      else if (c.split(' ').every((w) => (' ' + l + ' ').includes(' ' + w + ' '))) d = Math.max(d, 30)
    }
    if (chuan(x.ma) === c) d = 100
    return { x, d }
  }).filter((o) => o.d > 0).sort((a, b) => b.d - a.d || a.x.ten.localeCompare(b.x.ten))
  const dau = diem[0]
  const chac = dau && dau.d >= 70 && !(diem[1] && diem[1].d === dau.d)
  return { ma: chac ? dau.x.ma : '', goiY: diem.slice(0, 5).map((o) => o.x) }
}

const DU_PHONG_VT = [{ ma: 'ctv', ten: 'Cộng tác viên bán hàng' }, { ma: 'ban_hang', ten: 'Nhân viên bán hàng' }]

async function ganAnh(id, file) {
  const { lon, nho } = await anhChanDung(file)
  const goc = id + '/chinh-' + Date.now()
  const pLon = await taiGiayTo(goc + '.jpg', new File([lon], 'chinh.jpg', { type: 'image/jpeg' }))
  const pNho = await taiGiayTo(goc + '-nho.jpg', new File([nho], 'chinh-nho.jpg', { type: 'image/jpeg' }))
  return rpc('td_anh_chinh', { p_id: id, p_lon: pLon, p_nho: pNho })
}

// ---------- Hộp nhập: chọn nhiều ảnh (tên file = HỌ TÊN - CỬA HÀNG) hoặc thêm tay ----------
export function NhapNgoaiModal({ mo, dong, dsNgoai = [], xong }) {
  const bao = useToast()
  const { data: dsCh } = useAsync(() => docBang('cua_hang', [['ten', true]]), [])
  const [hang, setHang] = useState([]) // {k, file, url, hoTen, chTho, ma, goiY, coSan, tt, loi}
  const [chay, setChay] = useState(false)
  const [loai, setLoai] = useState('tuyen_ngoai')
  const nhapRef = useRef(null)
  const tenCh = (ma) => (dsCh || []).find((c) => c.ma === ma)?.ten
  const timCoSan = (h) => dsNgoai.find((r) => (r.anh_goc && h.file && r.anh_goc.normalize('NFC') === h.file.name.normalize('NFC'))
    || (chuan(r.ho_ten) === chuan(h.hoTen) && (!h.ma || r.cua_hang_ma === h.ma)))

  function themFile(files) {
    const moi = [...files].filter((f) => /^image\//.test(f.type) || /\.(jpe?g|png|heic|webp)$/i.test(f.name)).map((f, i) => {
      const { hoTen, cuaHang } = tachTenFile(f.name)
      const g = ghepCuaHang(cuaHang, dsCh)
      const h = { k: Date.now() + '-' + i + '-' + f.name, file: f, url: URL.createObjectURL(f), hoTen, chTho: cuaHang, ma: g.ma, goiY: g.goiY, tt: 'cho' }
      const cs = timCoSan({ ...h })
      if (cs) { h.coSan = cs; h.ma = h.ma || cs.cua_hang_ma }
      return h
    })
    setHang((o) => [...o, ...moi])
  }
  const sua = (k, o) => setHang((ds) => ds.map((h) => (h.k === k ? { ...h, ...o } : h)))
  const bo = (k) => setHang((ds) => ds.filter((h) => h.k !== k))
  const thieu = hang.filter((h) => h.tt !== 'xong' && (!h.hoTen.trim() || !h.ma))

  async function luu() {
    setChay(true)
    let ok = 0
    for (const h of hang) {
      if (h.tt === 'xong') continue
      if (!h.hoTen.trim() || !h.ma) { sua(h.k, { tt: 'loi', loi: 'Thiếu họ tên hoặc cửa hàng' }); continue }
      sua(h.k, { tt: 'dang', loi: '' })
      try {
        let id = h.coSan?.id
        if (id) await rpc('td_ngoai_luu', { p: { id, ho_ten: h.hoTen, cua_hang_ma: h.ma, ...(h.file ? { anh_goc: h.file.name } : {}) } })
        else id = (await rpc('td_ngoai_luu', { p: { ho_ten: h.hoTen, cua_hang_ma: h.ma, loai, ...(h.file ? { anh_goc: h.file.name } : {}) } })).id
        if (h.file) await ganAnh(id, h.file)
        sua(h.k, { tt: 'xong' }); ok++
      } catch (e) { sua(h.k, { tt: 'loi', loi: e.message || 'Lỗi' }) }
    }
    setChay(false)
    if (ok) { bao('Đã nhập ' + ok + ' nhân sự ngoài app'); xong?.() }
  }
  function dongHop() { if (chay) return; hang.forEach((h) => h.url && URL.revokeObjectURL(h.url)); setHang([]); dong() }
  const conLai = hang.filter((h) => h.tt !== 'xong').length

  return (
    <Modal mo={mo} dong={dongHop} rong tieuDe="Nhập nhân sự ngoài app"
      moTa="Chọn ảnh chụp tại cửa hàng, đặt tên file: HỌ TÊN - CỬA HÀNG (vd: Nguyễn Văn A - Biên Hòa 7). App tự tách tên và dò cửa hàng."
      chan={<>
        <Btn kieu="trong" onClick={dongHop} disabled={chay}>{conLai ? 'Hủy' : 'Đóng'}</Btn>
        <Btn kieu="den" icon={Check} loading={chay} disabled={!conLai || thieu.length > 0} onClick={luu}>{conLai ? 'Nhập ' + conLai + ' người' : 'Đã nhập xong'}</Btn>
      </>}>
      <div className="nn">
        <div className="nn-loai">
          <span>Nguồn nhân sự</span>
          <div className="sn-nut">
            <button type="button" className={loai === 'tuyen_ngoai' ? 'on ngoai' : ''} disabled={chay} onClick={() => setLoai('tuyen_ngoai')}>Cửa hàng tuyển</button>
            <button type="button" className={loai === 'cung_ung' ? 'on cu' : ''} disabled={chay} onClick={() => setLoai('cung_ung')}>Cung ứng</button>
          </div>
        </div>
        <div className="nn-chon">
          <label className="nn-tha">
            <ImagePlus size={22} />
            <span><b>Chọn ảnh</b> (chọn nhiều ảnh một lúc)</span>
            <input ref={nhapRef} type="file" accept="image/*" multiple onChange={(e) => { themFile(e.target.files); e.target.value = '' }} />
          </label>
          <button type="button" className="nn-tay" onClick={() => setHang((o) => [...o, { k: 'tay-' + Date.now(), hoTen: '', chTho: '', ma: '', goiY: [], tt: 'cho' }])}><UserPlus size={17} />Thêm 1 người không có ảnh</button>
        </div>
        {!dsCh && <div className="nn-cho"><Spinner size={18} />Đang tải danh sách cửa hàng…</div>}
        {hang.length > 0 && (
          <>
            <div className="nn-tom">
              <span><b>{hang.length}</b> người</span>
              <span className="ok"><Check size={13} />{hang.filter((h) => h.ma).length} đã khớp cửa hàng</span>
              {thieu.length > 0 && <span className="canh"><AlertTriangle size={13} />{thieu.length} cần chọn cửa hàng / nhập tên</span>}
              {hang.some((h) => h.coSan) && <span>{hang.filter((h) => h.coSan).length} đã có sẵn — chỉ gắn ảnh</span>}
            </div>
            <div className="nn-ds">
              {hang.map((h) => (
                <div key={h.k} className={'nn-hang ' + h.tt}>
                  <div className="nn-anh">{h.url ? <img src={h.url} alt="" /> : <UserPlus size={20} />}</div>
                  <div className="nn-giua">
                    <input className="nn-ten" value={h.hoTen} placeholder="Họ và tên" disabled={chay || h.tt === 'xong'} onChange={(e) => sua(h.k, { hoTen: e.target.value })} />
                    {h.file && <span className="nn-file" title={h.file.name}>{h.file.name}</span>}
                    {h.tt === 'xong' ? <span className="nn-kq ok"><Check size={13} />Đã nhập · {tenCh(h.ma)}</span>
                      : h.ma ? (
                        <button type="button" className="nn-ch ok" disabled={chay} onClick={() => sua(h.k, { ma: '' })} title="Đổi cửa hàng">
                          <Store size={13} /><b>{tenCh(h.ma) || h.ma}</b>{h.chTho && <small>từ “{h.chTho}”</small>}<span className="doi">Đổi</span>
                        </button>
                      ) : (
                        <div className="nn-chon-ch">
                          <span className="nn-canh"><AlertTriangle size={13} />{h.chTho ? 'Chưa chắc cửa hàng “' + h.chTho + '” — chọn đúng:' : 'Chọn cửa hàng:'}</span>
                          {h.goiY.length > 0 && <div className="nn-goi-y">{h.goiY.map((c) => <button key={c.ma} type="button" onClick={() => sua(h.k, { ma: c.ma })}>{c.ten}</button>)}</div>}
                          <ChonCuaHang giaTri="" onChon={(ma) => sua(h.k, { ma })} />
                        </div>
                      )}
                    {h.coSan && h.tt !== 'xong' && <span className="nn-co-san">Đã có trong Hội nhập — sẽ gắn ảnh vào người này</span>}
                    {h.tt === 'loi' && <span className="nn-kq loi"><AlertTriangle size={13} />{h.loi}</span>}
                  </div>
                  <div className="nn-phai">
                    {h.tt === 'dang' ? <Spinner size={18} /> : h.tt !== 'xong' && !chay && <button type="button" className="nn-bo" onClick={() => bo(h.k)} aria-label="Bỏ dòng này"><X size={16} /></button>}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  )
}

// ---------- Sửa thông tin 1 nhân sự tuyển ngoài (hiện trong khung chi tiết) ----------
export function SuaNgoai({ r, viTri = [], huy, xong, goNguoi }) {
  const bao = useToast()
  const vts = useMemo(() => {
    const ds = DU_PHONG_VT.map((d) => viTri.find((v) => v.ma === d.ma) || null).filter(Boolean)
    return ds.length ? ds : viTri.filter((v) => v.ma !== 'xuong')
  }, [viTri])
  const [f, setF] = useState({
    ho_ten: r.ho_ten || '', cua_hang_ma: r.cua_hang_ma || '', vi_tri_id: r.vi_tri_id || '', sdt: r.sdt || '',
    ngay_nhan_viec: r.ngay_nhan_viec || '', loai: r.loai_ngoai || 'tuyen_ngoai', trang_thai: r.trang_thai || 'thu_viec', ngay_nghi: r.ngay_nghi || '', ghi_chu: r.ghi_chu || ''
  })
  const [dang, setDang] = useState(false)
  const [hoiGo, setHoiGo] = useState(false)
  const dat = (k) => (v) => setF((o) => ({ ...o, [k]: v && v.target ? v.target.value : v }))
  const ngayAnh = r.anh_chup_luc ? new Date(r.anh_chup_luc).toLocaleDateString('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }) : ''
  async function luu() {
    if (!f.ho_ten.trim()) return bao('Cần nhập họ tên', 'loi')
    if (!f.cua_hang_ma) return bao('Cần chọn cửa hàng', 'loi')
    setDang(true)
    try {
      await rpc('td_ngoai_luu', { p: { id: r.id, ...f, vi_tri_id: f.vi_tri_id || null, ngay_nghi: f.trang_thai === 'nghi_viec' ? f.ngay_nghi : '' } })
      bao('Đã lưu thông tin ' + f.ho_ten); xong()
    } catch (e) { bao(e.message, 'loi') }
    setDang(false)
  }
  async function go() {
    setDang(true)
    try { await rpc('td_ngoai_an', { p_id: r.id }); bao('Đã gỡ ' + r.ho_ten + ' khỏi Hội nhập'); goNguoi() } catch (e) { bao(e.message, 'loi') }
    setDang(false)
  }
  return (
    <div className="sn">
      <Field nhan="Họ và tên" batBuoc value={f.ho_ten} onChange={dat('ho_ten')} />
      <div>
        <span className="sn-nhan">Cửa hàng <i>*</i></span>
        <ChonCuaHang giaTri={f.cua_hang_ma} onChon={dat('cua_hang_ma')} />
      </div>
      <div>
        <span className="sn-nhan">Nguồn nhân sự</span>
        <div className="sn-nut">
          {[['tuyen_ngoai', 'Cửa hàng tuyển', 'ngoai'], ['cung_ung', 'Cung ứng', 'cu']].map(([v, t, c]) => <button key={v} type="button" className={f.loai === v ? 'on ' + c : ''} onClick={() => dat('loai')(v)}>{t}</button>)}
        </div>
      </div>
      <div>
        <span className="sn-nhan">Vị trí</span>
        <div className="sn-nut">
          {vts.map((v) => <button key={v.id} type="button" className={String(f.vi_tri_id) === String(v.id) ? 'on' : ''} onClick={() => dat('vi_tri_id')(String(f.vi_tri_id) === String(v.id) ? '' : v.id)}>{v.ten}</button>)}
        </div>
      </div>
      <div className="sn-2">
        <div>
          <Field nhan="Ngày nhận việc" type="date" value={f.ngay_nhan_viec} onChange={dat('ngay_nhan_viec')} />
          {ngayAnh && ngayAnh !== f.ngay_nhan_viec && (
            <button type="button" className="sn-goi-y" onClick={() => dat('ngay_nhan_viec')(ngayAnh)}>Lấy ngày chụp ảnh: {ngayAnh.split('-').reverse().join('/')}</button>
          )}
        </div>
        <Field nhan="Số điện thoại" inputMode="tel" value={f.sdt} onChange={dat('sdt')} placeholder="Chưa có" />
      </div>
      <div>
        <span className="sn-nhan">Trạng thái</span>
        <div className="sn-nut">
          {[['thu_viec', 'Thử việc'], ['chinh_thuc', 'Chính thức'], ['nghi_viec', 'Đã nghỉ']].map(([v, t]) => <button key={v} type="button" className={(f.trang_thai === v ? 'on ' : '') + v} onClick={() => dat('trang_thai')(v)}>{t}</button>)}
        </div>
      </div>
      {f.trang_thai === 'nghi_viec' && <Field nhan="Ngày nghỉ" type="date" value={f.ngay_nghi} onChange={dat('ngay_nghi')} goiY="Để trống = hôm nay" />}
      <Field nhan="Ghi chú" value={f.ghi_chu} onChange={dat('ghi_chu')} placeholder="Vd: tuyển qua giới thiệu của cửa hàng trưởng" />
      <div className="sn-chan">
        {!hoiGo ? <button type="button" className="sn-go" onClick={() => setHoiGo(true)} disabled={dang}><Trash2 size={14} />Gỡ khỏi Hội nhập</button>
          : <span className="sn-hoi">Gỡ {r.ho_ten}? <button type="button" className="co" onClick={go} disabled={dang}>Gỡ</button><button type="button" onClick={() => setHoiGo(false)}>Thôi</button></span>}
        <span className="gian" />
        <Btn kieu="trong" onClick={huy} disabled={dang}>Hủy</Btn>
        <Btn kieu="den" icon={Check} loading={dang} onClick={luu}>Lưu</Btn>
      </div>
    </div>
  )
}
