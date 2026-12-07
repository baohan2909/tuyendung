import { BadgeCheck, Handshake, Store } from 'lucide-react'

// Chức vụ duyệt sau phỏng vấn — chỉ 2 lựa chọn
const DS = [{ ma: 'ban_hang', t: 'Nhân viên bán hàng', ic: Store }, { ma: 'ctv', t: 'Cộng tác viên', ic: Handshake }]

export const dsChucVu = (viTri) => DS.map((c) => ({ ...c, id: (viTri || []).find((v) => v.ma === c.ma)?.id })).filter((c) => c.id)
// Mặc định: đã duyệt trước đó → giữ; chưa có → theo vị trí ứng tuyển nếu là 1 trong 2
export const chucVuMacDinh = (viTri, h) => {
  const ds = dsChucVu(viTri)
  if (h?.vi_tri_duyet_id) return String(h.vi_tri_duyet_id)
  return ds.some((c) => c.id === h?.vi_tri_id) ? String(h.vi_tri_id) : ''
}

export function ChonChucVu({ viTri, giaTri, onChon, viTriUngTuyen }) {
  const ds = dsChucVu(viTri)
  const ut = (viTri || []).find((v) => v.id === viTriUngTuyen)
  return (
    <div className="ccv">
      <span className="nhan-nhom" style={{ margin: 0 }}><BadgeCheck size={14} style={{ verticalAlign: -2, marginRight: 5 }} />Duyệt chức vụ <i>*</i></span>
      <div className="ccv-luoi" role="radiogroup" aria-label="Duyệt chức vụ">
        {ds.map((c) => (
          <button key={c.ma} type="button" role="radio" aria-checked={giaTri === String(c.id)} className={giaTri === String(c.id) ? 'on' : ''} onClick={() => onChon(String(c.id))}>
            <c.ic size={17} strokeWidth={2.2} /><span>{c.t}</span>
          </button>
        ))}
      </div>
      {ut && <small className="ccv-goi">Ứng tuyển: {ut.ten}{giaTri && Number(giaTri) !== ut.id ? ' → duyệt đổi chức vụ' : ''}</small>}
    </div>
  )
}
