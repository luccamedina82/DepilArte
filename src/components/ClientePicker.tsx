import { useMemo, useState } from 'react'
import { nuevoCliente, upsert, useDB } from '../store'
import { norm } from '../utils'

/** Buscador de clientes con alta rápida (nombre + teléfono). */
export default function ClientePicker({ value, onChange }: {
  value?: string
  onChange: (id: string) => void
}) {
  const db = useDB()
  const actual = db.clientes.find((c) => c.id === value)
  const [q, setQ] = useState('')
  const [tel, setTel] = useState('')
  const [abierto, setAbierto] = useState(!actual)
  const [esNueva, setEsNueva] = useState(false)

  const resultados = useMemo(() => {
    const n = norm(q)
    if (!n) return db.clientes.slice(-8).reverse()
    return db.clientes
      .filter((c) => norm(c.nombre).includes(n) || c.telefono.replace(/\D/g, '').includes(n))
      .slice(0, 8)
  }, [q, db.clientes])

  if (actual && !abierto) {
    return (
      <div className="picked">
        <span><strong>{actual.nombre}</strong>{actual.telefono && <small> · {actual.telefono}</small>}</span>
        <button type="button" className="link" onClick={() => setAbierto(true)}>cambiar</button>
      </div>
    )
  }

  const crear = () => {
    const c = nuevoCliente(q, tel)
    upsert('clientes', c)
    onChange(c.id)
    setAbierto(false)
    setQ(''); setTel('')
  }

  const existeExacto = db.clientes.some((c) => norm(c.nombre) === norm(q))

  return (
    <div className="picker">
      <input autoFocus placeholder="Buscar por nombre o teléfono…" value={q} onChange={(e) => { setQ(e.target.value); setEsNueva(false) }} />
      <ul className={`picker-list ${q.trim() ? 'buscando' : ''}`}>
        {resultados.map((c) => (
          <li key={c.id}>
            <button type="button" onClick={() => { onChange(c.id); setAbierto(false); setQ('') }}>
              {c.nombre} {c.telefono && <small>{c.telefono}</small>}
            </button>
          </li>
        ))}
        {resultados.length === 0 && !q && <li className="muted">Todavía no hay clientes.</li>}
      </ul>
      {q.trim() && !existeExacto && resultados.length > 0 && !esNueva && (
        <button type="button" className="link" onClick={() => setEsNueva(true)}>No está en la lista: es nueva</button>
      )}
      {q.trim() && !existeExacto && (resultados.length === 0 || esNueva) && (
        <div className="picker-new">
          <input placeholder="Teléfono (opcional)" value={tel} onChange={(e) => setTel(e.target.value)} inputMode="tel" />
          <button type="button" className="btn small" onClick={crear}>+ Nuevo: {q.trim()}</button>
        </div>
      )}
    </div>
  )
}
