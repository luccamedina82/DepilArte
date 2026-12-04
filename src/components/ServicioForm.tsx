import { useState } from 'react'
import { confirmar, notificar } from './Dialogos'
import Modal from './Modal'
import { remove, upsert, useDB } from '../store'
import type { Servicio } from '../types'
import { norm, uid } from '../utils'

const NUEVA = '__nueva'

export default function ServicioForm({ inicial, onClose, onGuardado }: {
  inicial: Partial<Servicio>
  onClose: () => void
  onGuardado?: (id: string) => void
}) {
  const db = useDB()
  const esNuevo = !inicial.id
  const categorias = [...new Set(db.servicios.map((s) => s.categoria))].sort((a, b) => a.localeCompare(b))
  const [s, setS] = useState<Servicio>(() => ({ id: uid(), nombre: '', categoria: '', duracion: 30, precio: 0, activo: true, ...inicial }))
  const [original] = useState(s)
  const [otra, setOtra] = useState(categorias.length === 0)
  const [error, setError] = useState('')
  const set = (patch: Partial<Servicio>) => { setS((x) => ({ ...x, ...patch })); setError('') }

  const guardar = () => {
    const nombre = s.nombre.trim()
    const categoria = s.categoria.trim()
    if (!nombre) return setError('Escribí el nombre del servicio.')
    if (!categoria) return setError('Elegí la categoría.')
    if (!(s.duracion > 0)) return setError('Escribí cuántos minutos dura.')
    const igual = db.servicios.find((x) => x.id !== s.id && norm(x.nombre) === norm(nombre))
    if (igual) return setError(`Ya hay un servicio que se llama así${igual.activo ? '' : ' (está archivado)'}.`)
    upsert('servicios', { ...s, nombre, categoria })
    notificar(esNuevo ? `${nombre} agregado` : 'Cambios guardados')
    onGuardado?.(s.id)
    onClose()
  }

  const eliminar = async () => {
    const usado = db.turnos.some((t) => t.servicioId === s.id) || db.paquetes.some((p) => p.items.some((i) => i.servicioId === s.id))
    const ok = await confirmar(`¿Eliminar ${original.nombre}?`, {
      texto: usado
        ? 'Ya se usó en turnos o paquetes, así que se archiva: no aparece más para dar turnos, pero el historial queda igual.'
        : 'Todavía no se usó en ningún turno.',
      si: usado ? 'Archivar' : 'Eliminar',
      peligro: !usado,
    })
    if (!ok) return
    if (usado) upsert('servicios', { ...original, activo: false })
    else remove('servicios', s.id)
    notificar(`${original.nombre} ${usado ? 'archivado' : 'eliminado'}`, () => upsert('servicios', original))
    onClose()
  }

  return (
    <Modal
      title={esNuevo ? 'Nuevo servicio' : 'Editar servicio'}
      onClose={onClose}
      onGuardar={guardar}
      cambios={s !== original}
      error={error}
      footer={<>
        {!esNuevo && <button type="button" className="btn ghost danger" onClick={eliminar}>Eliminar</button>}
        <span className="grow" />
        <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn">Guardar</button>
      </>}
    >
      <label className="field"><span>Nombre</span><input autoFocus={esNuevo} value={s.nombre} onChange={(e) => set({ nombre: e.target.value })} placeholder="Ej: Limpieza facial" autoComplete="off" /></label>
      <label className="field">
        <span>Categoría</span>
        <select value={otra ? NUEVA : s.categoria} onChange={(e) => { setOtra(e.target.value === NUEVA); set({ categoria: e.target.value === NUEVA ? '' : e.target.value }) }}>
          <option value="" disabled>Elegí la categoría</option>
          {categorias.map((c) => <option key={c} value={c}>{c}</option>)}
          <option value={NUEVA}>Otra categoría…</option>
        </select>
      </label>
      {otra && <label className="field"><span>Nombre de la categoría nueva</span><input value={s.categoria} onChange={(e) => set({ categoria: e.target.value })} /></label>}
      <div className="row">
        <label className="field"><span>Minutos</span><input type="number" min={5} step={5} value={s.duracion || ''} onChange={(e) => set({ duracion: Number(e.target.value) })} /></label>
        <label className="field"><span>Precio</span><input type="number" min={0} step={100} value={s.precio || ''} placeholder="Sin precio" onChange={(e) => set({ precio: Number(e.target.value) })} /></label>
      </div>
      {!esNuevo && <p className="muted">Los paquetes ya vendidos mantienen su precio.</p>}
    </Modal>
  )
}
