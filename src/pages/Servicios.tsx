import { Apple, ChevronRight, Clock, Flower2, Plus, Sparkles, Waves, Zap } from 'lucide-react'
import { useState } from 'react'
import { notificar } from '../components/Dialogos'
import ServicioForm from '../components/ServicioForm'
import { upsert, useDB } from '../store'
import type { Servicio } from '../types'
import { money, norm } from '../utils'

const ICONOS = [['depil', Zap], ['nutri', Apple], ['facial', Sparkles], ['corporal', Waves]] as const
const iconoDe = (categoria: string) => ICONOS.find(([p]) => norm(categoria).startsWith(p))?.[1] ?? Flower2

export default function Servicios() {
  const db = useDB()
  const [q, setQ] = useState('')
  const [editando, setEditando] = useState<Partial<Servicio> | null>(null)
  const [reciente, setReciente] = useState('')

  const activos = db.servicios.filter((s) => s.activo)
  const archivados = db.servicios.filter((s) => !s.activo).sort((a, b) => a.nombre.localeCompare(b.nombre))
  const sinPrecio = activos.filter((s) => !s.precio).length
  const visibles = activos.filter((s) => norm(`${s.nombre} ${s.categoria}`).includes(norm(q)))
  const categorias = [...new Set(visibles.map((s) => s.categoria))].sort((a, b) => a.localeCompare(b))

  return (
    <section className="angosta">
      <div className="dayhead">
        <h1>Servicios</h1>
        <div className="stats">
          <span>{activos.length} en total</span>
          {sinPrecio > 0 && <span className="debe">{sinPrecio} sin precio</span>}
        </div>
        <span className="grow" />
        <button className="btn" onClick={() => setEditando({})}><Plus size={18} aria-hidden /> Servicio</button>
      </div>
      <div className="toolbar"><input className="search" placeholder="Buscar servicio" aria-label="Buscar servicio" value={q} onChange={(e) => setQ(e.target.value)} /></div>

      {categorias.length === 0 && <p className="empty">{q ? 'No hay servicios con ese nombre.' : 'Todavía no hay servicios. Agregá el primero con el botón de arriba.'}</p>}

      {categorias.map((categoria) => {
        const Icono = iconoDe(categoria)
        const items = visibles.filter((s) => s.categoria === categoria).sort((a, b) => a.nombre.localeCompare(b.nombre))
        return (
          <div key={categoria} className="categoria">
            <div className="categoria-head">
              <Icono size={20} strokeWidth={1.75} aria-hidden />
              <h2>{categoria}</h2>
              <span className="muted">{items.length}</span>
              <span className="grow" />
              <button className="link" aria-label={`Agregar servicio en ${categoria}`} onClick={() => setEditando({ categoria })}>Agregar</button>
            </div>
            <ul>
              {items.map((s) => (
                <li key={s.id}>
                  <button className={s.id === reciente ? 'reciente' : ''} onClick={() => setEditando(s)}>
                    <strong>{s.nombre}</strong>
                    <span className="muted"><Clock size={15} aria-hidden /> {s.duracion} min</span>
                    {s.precio ? <span className="precio">{money(s.precio)}</span> : <span className="precio sin">Sin precio</span>}
                    <ChevronRight size={18} aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )
      })}

      {archivados.length > 0 && !q && (
        <details className="plegado">
          <summary>Archivados ({archivados.length})</summary>
          <ul className="hist">
            {archivados.map((s) => (
              <li key={s.id}>
                <span>{s.nombre}</span>
                <span className="grow" />
                <button className="link" onClick={() => { upsert('servicios', { ...s, activo: true }); notificar(`${s.nombre} vuelve a estar disponible`) }}>Volver a usar</button>
              </li>
            ))}
          </ul>
        </details>
      )}

      {editando && <ServicioForm inicial={editando} onClose={() => setEditando(null)} onGuardado={setReciente} />}
    </section>
  )
}
