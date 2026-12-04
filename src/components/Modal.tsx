import { X } from 'lucide-react'
import { useEffect, useRef, type ReactNode } from 'react'
import { confirmar } from './Dialogos'

// Pila de modales abiertos: Escape cierra solo el de arriba.
const pila: object[] = []

export default function Modal({ title, onClose, children, footer, cambios, error, onGuardar }: {
  title: string
  onClose: () => void
  children: ReactNode
  footer?: ReactNode
  cambios?: boolean // hay datos sin guardar: pregunta antes de cerrar
  error?: string
  onGuardar?: () => void // con Enter o con el botón principal
}) {
  const yo = useRef({})
  const cerrar = useRef(onClose)
  cerrar.current = async () => {
    if (!cambios || await confirmar('¿Cerrar sin guardar?', { texto: 'Se pierde lo que escribiste.', si: 'Cerrar sin guardar', no: 'Seguir editando' })) onClose()
  }

  useEffect(() => {
    const token = yo.current
    pila.push(token)
    const on = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || pila[pila.length - 1] !== token) return
      e.preventDefault() // si no, la misma tecla cierra la pregunta que se acaba de abrir
      cerrar.current()
    }
    window.addEventListener('keydown', on)
    return () => {
      window.removeEventListener('keydown', on)
      pila.splice(pila.indexOf(token), 1)
    }
  }, [])

  const cuerpo = (
    <>
      <div className="modal-body">{children}</div>
      {error && <p className="error modal-error" role="alert">{error}</p>}
      {footer && <div className="modal-foot">{footer}</div>}
    </>
  )

  return (
    <div className="overlay">
      <div className="modal" role="dialog" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon" onClick={() => cerrar.current()} aria-label="Cerrar"><X size={18} aria-hidden /></button>
        </div>
        {onGuardar ? <form noValidate onSubmit={(e) => { e.preventDefault(); onGuardar() }}>{cuerpo}</form> : cuerpo}
      </div>
    </div>
  )
}
