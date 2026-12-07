import { cloneElement, useEffect, useId, useRef } from 'react'
import type { ReactElement, ReactNode } from 'react'
import { X, Plus } from 'lucide-react'
import type { Belt, Session } from '../data/model'

export function Brand() {
  return <div className="brand">
    <img src={`${import.meta.env.BASE_URL}icons/icon-192.png`} alt="" />
    <span>BJJ <strong>Rollbook</strong></span>
  </div>
}

export function PageHeading({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return <div className="page-heading">
    <div><h1>{title}</h1><p>{description}</p></div>
    {action}
  </div>
}

export function AddButton({ children, onClick }: { children: ReactNode; onClick: () => void }) {
  return <button type="button" className="button primary" onClick={onClick}><Plus size={17} />{children}</button>
}

export function Empty({ icon, title, children, action }: { icon: ReactNode; title: string; children: ReactNode; action?: ReactNode }) {
  return <div className="empty"><div className="empty-icon">{icon}</div><h3>{title}</h3><p>{children}</p>{action}</div>
}

export function Modal({ title, children, onClose, wide = false }: { title: string; children: ReactNode; onClose: () => void; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])
  return <dialog ref={ref} className={wide ? 'modal wide' : 'modal'} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); onClose() }}>
    <div className="modal-header"><h2 id={titleId}>{title}</h2>
      <button className="icon-button" type="button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
    </div>
    {children}
  </dialog>
}

export function Field({ label, children, hint }: {
  label: string; children: ReactElement<{ id?: string; 'aria-describedby'?: string }>; hint?: string
}) {
  const id = useId()
  return <div className="field">
    <label htmlFor={id}>{label}</label>
    {cloneElement(children, { id, 'aria-describedby': hint ? `${id}-hint` : undefined })}
    {hint && <small id={`${id}-hint`}>{hint}</small>}
  </div>
}

export function ErrorMessage({ message }: { message: string }) {
  return message ? <p className="error-message" role="alert">{message}</p> : null
}

export function Confirm({ title, children, action, onConfirm, onClose }: {
  title: string; children: ReactNode; action: string; onConfirm: () => void; onClose: () => void
}) {
  return <Modal title={title} onClose={onClose}>
    <div className="modal-body"><p className="muted">{children}</p></div>
    <div className="modal-footer">
      <button className="button secondary" onClick={onClose}>Cancel</button>
      <button className="button danger" onClick={onConfirm}>{action}</button>
    </div>
  </Modal>
}

export function BeltTag({ belt }: { belt: Belt | null }) {
  return <span className={`belt-tag belt-${belt?.toLowerCase() ?? 'unknown'}`}><i />{belt ? `${belt} belt` : 'Unspecified belt'}</span>
}

export function FormatTag({ format }: { format: Session['format'] }) {
  return <span className={`format-tag ${format === 'Gi' ? 'gi' : 'nogi'}`}>{format}</span>
}

export function splitLabels(value: string) {
  return value.split(',').map(label => label.trim()).filter(Boolean)
}

export function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map(part => part[0]?.toUpperCase()).join('')
}
