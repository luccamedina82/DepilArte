import { useState } from 'react'
import ListaTurnos from '../components/ListaTurnos'
import TurnoForm from '../components/TurnoForm'
import { useDB } from '../store'
import type { Turno } from '../types'
import { DIAS_CORTO, fmtFecha, fmtFechaLarga, fromMin, hoy, money, norm, parseISO, toMin } from '../utils'

/**
 * Turnos de una sola categoría de servicio, organizados por fecha.
 * `prefijo` es el comienzo de la categoría en minúsculas y sin acentos (ej.: "depil").
 */
export default function Jornadas({ titulo, prefijo, profesional }: {
  titulo: string
  prefijo: string
  profesional?: string
}) {
  const db = useDB()
  const servicios = db.servicios.filter((s) => norm(s.categoria).startsWith(prefijo))
  const ids = new Set(servicios.map((s) => s.id))
  const turnos = db.turnos.filter((t) => ids.has(t.servicioId))
  const conTurnos = [...new Set(turnos.map((t) => t.fecha))].sort()

  const [fecha, setFecha] = useState(() => conTurnos.find((f) => f >= hoy()) ?? hoy())
  const [anteriores, setAnteriores] = useState(false)
  const [editando, setEditando] = useState<(Partial<Turno> & { fecha: string }) | null>(null)

  const fechas = [...new Set([...conTurnos.filter((f) => anteriores || f >= hoy()), fecha])].sort()
  const delDia = turnos.filter((t) => t.fecha === fecha)
  const activos = delDia.filter((t) => t.estado !== 'cancelado')
  const asistieron = delDia.filter((t) => t.estado === 'asistio').length
  const idsDia = new Set(delDia.map((t) => t.id))
  const cobrado = db.pagos.filter((p) => p.turnoId && idsDia.has(p.turnoId)).reduce((a, p) => a + p.monto, 0)
  const activosCat = servicios.filter((s) => s.activo)

  const nuevo = () => {
    // Propone la hora en que termina el último turno de la jornada.
    const fin = Math.max(0, ...activos.map((t) => toMin(t.hora) + t.duracion))
    const ultimo = [...turnos].filter((t) => t.fecha <= fecha).sort((a, b) => `${b.fecha}${b.hora}`.localeCompare(`${a.fecha}${a.hora}`))[0]
    setEditando({
      fecha,
      consultorio: ultimo?.consultorio ?? 1, // el último que usó
      servicioId: activosCat.length === 1 ? activosCat[0].id : '', // con varios, se elige a mano
      hora: fin > 0 && fin < 24 * 60 ? fromMin(fin) : '09:00',
      ...(profesional ? { profesional } : {}),
    })
  }

  return (
    <section>
      <div className="dayhead">
        <h1>{titulo}</h1>
        <span className="grow" />
        <button className="btn" onClick={nuevo} disabled={activosCat.length === 0}>+ Turno</button>
      </div>

      <div className="toolbar">
        <div className="week">
          {fechas.map((f) => {
            const n = turnos.filter((t) => t.fecha === f && t.estado !== 'cancelado').length
            return (
              <button key={f} className={`day ${f === fecha ? 'on' : ''} ${f === hoy() ? 'today' : ''}`} onClick={() => setFecha(f)}>
                <span>{DIAS_CORTO[parseISO(f).getDay()]}</span>
                <strong>{fmtFecha(f).slice(0, 5)}</strong>
                {n > 0 && <em>{n}</em>}
              </button>
            )
          })}
        </div>
        <input type="date" aria-label="Elegir otra fecha" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        {conTurnos.some((f) => f < hoy()) && (
          <button className="link" onClick={() => setAnteriores(!anteriores)}>{anteriores ? 'ocultar anteriores' : 'ver anteriores'}</button>
        )}
      </div>

      {activosCat.length === 0 && <p className="error">No hay servicios activos de esta categoría. Revisalos en Servicios.</p>}

      <div className="dayhead">
        <h2>{fmtFechaLarga(fecha)}</h2>
        <div className="stats">
          <span>{activos.length} {activos.length === 1 ? 'turno' : 'turnos'}</span>
          <span>{asistieron} {asistieron === 1 ? 'asistió' : 'asistieron'}</span>
          {cobrado > 0 && <span>Cobrado {money(cobrado)}</span>}
        </div>
      </div>

      <ListaTurnos turnos={delDia} onEditar={setEditando} />
      {editando && <TurnoForm inicial={editando} prefijo={prefijo} onClose={() => setEditando(null)} />}
    </section>
  )
}
