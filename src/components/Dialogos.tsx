import { useEffect, useRef, useState, useSyncExternalStore } from 'react'

interface Opciones {
  texto?: string
  si?: string
  no?: string // '' = sin botón para cancelar
  peligro?: boolean
  escribir?: string // palabra que hay que escribir para poder aceptar
}
interface Pedido extends Opciones { titulo: string; responder: (v: boolean) => void }
interface Aviso { id: number; texto: string; deshacer?: () => void }

let estado: { pedido?: Pedido; aviso?: Aviso } = {}
const oyentes = new Set<() => void>()
const poner = (patch: typeof estado) => { estado = { ...estado, ...patch }; oyentes.forEach((l) => l()) }

/** Pregunta dentro de la app (reemplaza los popups del navegador). */
export const confirmar = (titulo: string, opciones: Opciones = {}) =>
  new Promise<boolean>((ok) => {
    estado.pedido?.responder(false)
    poner({ pedido: { titulo, ...opciones, responder: (v) => { poner({ pedido: undefined }); ok(v) } } })
  })

export const informar = (titulo: string, texto?: string) => confirmar(titulo, { texto, si: 'Entendido', no: '' })

/** Mensaje corto abajo de la pantalla, con la opción de deshacer. */
export const notificar = (texto: string, deshacer?: () => void) => poner({ aviso: { id: Date.now(), texto, deshacer } })

export default function Dialogos() {
  const { pedido, aviso } = useSyncExternalStore((l) => { oyentes.add(l); return () => oyentes.delete(l) }, () => estado)

  useEffect(() => {
    if (!aviso) return
    const t = setTimeout(() => poner({ aviso: undefined }), 7000)
    return () => clearTimeout(t)
  }, [aviso])

  return (
    <>
      {pedido && <Pregunta key={pedido.titulo} {...pedido} />}
      <div className="notificacion" role="status">
        {aviso && (
          <div key={aviso.id}>
            <span>{aviso.texto}</span>
            {aviso.deshacer && <button onClick={() => { aviso.deshacer!(); poner({ aviso: undefined }) }}>Deshacer</button>}
          </div>
        )}
      </div>
    </>
  )
}

function Pregunta({ titulo, texto, si = 'Aceptar', no = 'Cancelar', peligro, escribir, responder }: Pedido) {
  const ref = useRef<HTMLDialogElement>(null)
  const [escrito, setEscrito] = useState('')
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="pregunta"
      aria-labelledby="pregunta-titulo"
      onCancel={(e) => { e.preventDefault(); responder(false) }}
      onKeyDown={(e) => e.stopPropagation()} // Escape cierra la pregunta, no el formulario de atrás
    >
      <h2 id="pregunta-titulo">{titulo}</h2>
      {texto && <p>{texto}</p>}
      {escribir && (
        <label className="field">
          <span>Escribí {escribir} para confirmar</span>
          <input value={escrito} onChange={(e) => setEscrito(e.target.value)} autoComplete="off" />
        </label>
      )}
      <div className="pregunta-pie">
        {no && <button className="btn ghost" onClick={() => responder(false)}>{no}</button>}
        <button className={`btn ${peligro ? 'peligro' : ''}`} disabled={!!escribir && escrito.trim().toUpperCase() !== escribir} onClick={() => responder(true)}>{si}</button>
      </div>
    </dialog>
  )
}
