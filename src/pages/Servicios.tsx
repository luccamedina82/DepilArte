import { upsert, useDB } from '../store'
import type { Servicio } from '../types'
import { uid } from '../utils'

export default function Servicios() {
  const db = useDB()
  const set = (s: Servicio, patch: Partial<Servicio>) => upsert('servicios', { ...s, ...patch })
  const categorias = [...new Set(db.servicios.map((s) => s.categoria))]

  const agregar = () =>
    upsert('servicios', { id: uid(), nombre: 'Nuevo servicio', categoria: categorias[0] ?? 'General', duracion: 30, precio: 0, activo: true })

  return (
    <section className="angosta">
      <div className="dayhead">
        <h1>Servicios y precios</h1>
        <span className="grow" />
        <button className="btn" onClick={agregar}>+ Servicio</button>
      </div>
      <p className="muted">Los cambios se guardan solos. Los paquetes ya vendidos mantienen su precio.</p>
      <datalist id="categorias">{categorias.map((c) => <option key={c} value={c} />)}</datalist>
      <table className="table edit">
        <thead><tr><th>Servicio</th><th>Categoría</th><th>Minutos</th><th>Precio</th><th>Activo</th></tr></thead>
        <tbody>
          {[...db.servicios].sort((a, b) => a.categoria.localeCompare(b.categoria) || a.nombre.localeCompare(b.nombre)).map((s) => (
            <tr key={s.id} className={s.activo ? '' : 'off'}>
              <td><input value={s.nombre} onChange={(e) => set(s, { nombre: e.target.value })} aria-label="Nombre" /></td>
              <td><input value={s.categoria} list="categorias" onChange={(e) => set(s, { categoria: e.target.value })} aria-label="Categoría" /></td>
              <td><input className="num" type="number" min={5} step={5} value={s.duracion} onChange={(e) => set(s, { duracion: Number(e.target.value) })} aria-label="Duración" /></td>
              <td><input className="num" type="number" min={0} step={100} value={s.precio || ''} placeholder="a definir" onChange={(e) => set(s, { precio: Number(e.target.value) })} aria-label="Precio" /></td>
              <td><input type="checkbox" checked={s.activo} onChange={(e) => set(s, { activo: e.target.checked })} aria-label="Activo" /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
