import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

// Pila de modales abiertos: Escape cierra solo el de arriba.
const pila: object[] = []

export default function Modal({ title, onClose, children, footer }: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
}) {
  const yo = useRef({})
  const cerrar = useRef(onClose)
  cerrar.current = onClose

  useEffect(() => {
    const token = yo.current
    pila.push(token)
    const on = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && pila[pila.length - 1] === token) cerrar.current()
    }
    window.addEventListener('keydown', on)
    return () => {
      window.removeEventListener('keydown', on)
      pila.splice(pila.indexOf(token), 1)
    }
  }, [])

  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon" onClick={onClose} aria-label="Cerrar"><X size={18} aria-hidden /></button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}
