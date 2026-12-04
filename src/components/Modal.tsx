import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'

// Pila de modales abiertos: Escape cierra solo el de arriba.
const pila: object[] = []

export default function Modal({ title, onClose, children, footer, cambios, error }: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  cambios?: boolean // hay datos sin guardar: pregunta antes de cerrar
  error?: string
}) {
  const yo = useRef({})
  const cerrar = useRef(onClose)
  cerrar.current = () => {
    if (!cambios || confirm('Hay cambios sin guardar. ¿Cerrar igual?')) onClose()
  }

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
    <div className="overlay">
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon" onClick={() => cerrar.current()} aria-label="Cerrar"><X size={18} aria-hidden /></button>
        </div>
        <div className="modal-body">{children}</div>
        {error && <p className="error modal-error" role="alert">{error}</p>}
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  )
}
