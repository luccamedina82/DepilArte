import { useState } from 'react'
import Modal from './Modal'
import { nuevoCliente, upsert, useDB } from '../store'
import { norm } from '../utils'

/** Alta de un cliente. Muestra los parecidos para no cargarlo dos veces. */
export default function ClienteForm({ onClose, onAbrir }: {
  onClose: () => void
  onAbrir: (id: string) => void
}) {
  const db = useDB()
  const [c, setC] = useState(() => nuevoCliente(''))
  const [error, setError] = useState('')
  const set = (patch: Partial<typeof c>) => { setC((x) => ({ ...x, ...patch })); setError('') }

  const n = norm(c.nombre)
  const parecidos = n.length < 3 ? [] : db.clientes.filter((x) => ` ${norm(x.nombre)}`.includes(` ${n}`) || ` ${n} `.includes(` ${norm(x.nombre)} `)).slice(0, 4)

  const guardar = () => {
    if (!c.nombre.trim()) return setError('Escribí el nombre.')
    upsert('clientes', { ...c, nombre: c.nombre.trim(), telefono: c.telefono.trim() })
    onAbrir(c.id)
  }

  return (
    <Modal
      title="Nuevo cliente"
      onClose={onClose}
      onGuardar={guardar}
      cambios={!!(c.nombre || c.telefono || c.notas)}
      error={error}
      footer={<><span className="grow" /><button type="button" className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn">Guardar cliente</button></>}
    >
      <label className="field"><span>Nombre y apellido</span><input autoFocus value={c.nombre} onChange={(e) => set({ nombre: e.target.value })} autoComplete="off" /></label>
      {parecidos.length > 0 && (
        <div className="parecidos">
          <span>¿Ya está cargado?</span>
          {parecidos.map((x) => (
            <button type="button" key={x.id} onClick={() => onAbrir(x.id)}>{x.nombre}{x.telefono && <small>{x.telefono}</small>}</button>
          ))}
        </div>
      )}
      <label className="field"><span>Teléfono / WhatsApp</span><input inputMode="tel" value={c.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="351 555-1234" autoComplete="off" /></label>
      <label className="field"><span>Notas (contraindicaciones, fototipo, preferencias…)</span><textarea rows={3} value={c.notas ?? ''} onChange={(e) => set({ notas: e.target.value })} /></label>
    </Modal>
  )
}
