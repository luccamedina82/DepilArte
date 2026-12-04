import { useState } from 'react'
import { paquetesDisponibles, resumenPaquete, useDB } from '../store'
import type { Servicio } from '../types'
import { norm } from '../utils'

/** Servicios en botones: primero los que el cliente ya tiene en un paquete. */
export default function ServicioPicker({ clienteId, value, prefijo = '', onChange }: {
  clienteId: string
  value: string
  prefijo?: string // categoría que va primero
  onChange: (id: string) => void
}) {
  const db = useDB()
  const [abierto, setAbierto] = useState(false)
  const actual = db.servicios.find((s) => s.id === value)

  if (actual && !abierto) {
    return (
      <div className="picked">
        <strong>{actual.nombre}</strong>
        <button type="button" className="link" aria-label="Cambiar el servicio" onClick={() => setAbierto(true)}>cambiar</button>
      </div>
    )
  }

  const elegir = (id: string) => { onChange(id); setAbierto(false) }

  const dePaquete = db.servicios.flatMap((s) => {
    const p = clienteId ? paquetesDisponibles(db, clienteId, s.id)[0] : undefined
    const it = p && resumenPaquete(db, p).items.find((i) => i.servicioId === s.id)
    return it ? [{ s, quedan: it.sesiones - it.usadas - it.reservadas }] : []
  })
  const otros = db.servicios.filter((s) => s.activo && !dePaquete.some((x) => x.s === s))
  const primero = (c: string) => Number(!!prefijo && norm(c).startsWith(prefijo))
  const categorias = [...new Set(otros.map((s) => s.categoria))].sort((a, b) => primero(b) - primero(a) || a.localeCompare(b))
  // "Depilación – Promo 3" dentro de Depilación se lee mejor como "Promo 3"
  const corto = (s: Servicio) => (s.nombre.startsWith(`${s.categoria} – `) ? s.nombre.slice(s.categoria.length + 3) : s.nombre)

  return (
    <div className="servicios">
      {dePaquete.length + otros.length === 0 && <p>Todavía no hay servicios. Primero cargalos en la sección <a href="#servicios">Servicios</a>.</p>}
      {dePaquete.length > 0 && (
        <div>
          <p>De su paquete</p>
          <div>
            {dePaquete.map(({ s, quedan }) => (
              <button type="button" key={s.id} className="paq" onClick={() => elegir(s.id)}>
                {s.nombre}<small>{quedan === 1 ? 'queda 1' : `quedan ${quedan}`}</small>
              </button>
            ))}
          </div>
        </div>
      )}
      {categorias.map((c) => (
        <div key={c}>
          <p>{c}</p>
          <div>
            {otros.filter((s) => s.categoria === c).map((s) => (
              <button type="button" key={s.id} onClick={() => elegir(s.id)}>{corto(s)}</button>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
