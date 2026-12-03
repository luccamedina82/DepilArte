import { X } from 'lucide-react'
import { useState } from 'react'
import Modal from './Modal'
import { remove, upsert, useDB } from '../store'
import type { Paquete, PaqueteItem } from '../types'
import { hoy, money, uid } from '../utils'

export default function PaqueteForm({ clienteId, inicial, onClose }: {
  clienteId: string
  inicial?: Paquete
  onClose: () => void
}) {
  const db = useDB()
  const servicios = db.servicios.filter((s) => s.activo)
  const [p, setP] = useState<Paquete>(inicial ?? {
    id: uid(), clienteId, fecha: hoy(), items: [{ servicioId: servicios[0]?.id ?? '', sesiones: 4 }], precio: 0,
  })
  const [precioTocado, setPrecioTocado] = useState(!!inicial)

  const sugerido = p.items.reduce((a, it) => a + (db.servicios.find((s) => s.id === it.servicioId)?.precio ?? 0) * it.sesiones, 0)

  const setItems = (items: PaqueteItem[]) =>
    setP((x) => ({ ...x, items, precio: precioTocado ? x.precio : 0 }))

  const setItem = (i: number, patch: Partial<PaqueteItem>) =>
    setItems(p.items.map((it, j) => (j === i ? { ...it, ...patch } : it)))

  const guardar = () => {
    const items = p.items.filter((it) => it.servicioId && it.sesiones > 0)
    if (items.length === 0) return
    upsert('paquetes', { ...p, items, precio: precioTocado ? p.precio : sugerido })
    onClose()
  }

  const borrar = () => {
    const usados = db.turnos.some((t) => t.paqueteId === p.id)
    if (usados) return alert('Este paquete tiene turnos asociados. Marcalo como finalizado en vez de borrarlo.')
    if (confirm('¿Borrar este paquete?')) { remove('paquetes', p.id); onClose() }
  }

  return (
    <Modal
      title={inicial ? 'Editar paquete' : 'Nuevo paquete'}
      onClose={onClose}
      footer={<>
        {inicial && <button className="btn ghost danger" onClick={borrar}>Borrar</button>}
        <span className="grow" />
        <button className="btn ghost" onClick={onClose}>Cancelar</button>
        <button className="btn" onClick={guardar}>Guardar</button>
      </>}
    >
      <div className="field">
        <span>Sesiones incluidas</span>
        {p.items.map((it, i) => (
          <div className="row tight" key={i}>
            <select value={it.servicioId} onChange={(e) => setItem(i, { servicioId: e.target.value })}>
              {servicios.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
            </select>
            <input className="num" type="number" min={1} value={it.sesiones} onChange={(e) => setItem(i, { sesiones: Number(e.target.value) })} aria-label="Cantidad de sesiones" />
            <button type="button" className="icon" onClick={() => setItems(p.items.filter((_, j) => j !== i))} aria-label="Quitar"><X size={18} aria-hidden /></button>
          </div>
        ))}
        <button type="button" className="link" onClick={() => setItems([...p.items, { servicioId: servicios[0]?.id ?? '', sesiones: 1 }])}>+ agregar servicio</button>
      </div>

      <div className="row">
        <label className="field">
          <span>Fecha de venta</span>
          <input type="date" value={p.fecha} onChange={(e) => setP({ ...p, fecha: e.target.value })} />
        </label>
        <label className="field">
          <span>Precio total</span>
          <input
            type="number" min={0} step={100}
            value={precioTocado ? p.precio || '' : sugerido || ''}
            placeholder={sugerido ? String(sugerido) : '0'}
            onChange={(e) => { setPrecioTocado(true); setP({ ...p, precio: Number(e.target.value) }) }}
          />
          {!precioTocado && sugerido > 0 && <small className="muted">Sugerido por lista: {money(sugerido)}</small>}
        </label>
      </div>

      <label className="field">
        <span>Notas</span>
        <input value={p.notas ?? ''} onChange={(e) => setP({ ...p, notas: e.target.value })} placeholder="Ej: precio actualizado, promo amiga" />
      </label>

      {inicial && (
        <label className="check">
          <input type="checkbox" checked={!!p.cerrado} onChange={(e) => setP({ ...p, cerrado: e.target.checked })} />
          Marcar como finalizado (aunque queden sesiones)
        </label>
      )}
    </Modal>
  )
}
