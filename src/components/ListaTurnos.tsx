import { ESTADOS } from './TurnoForm'
import { upsert, useDB } from '../store'
import type { EstadoTurno, Turno } from '../types'
import { fmtFechaLarga, money, waLink } from '../utils'

/** Turnos de un día en formato lista, con cambio rápido de estado. */
export default function ListaTurnos({ turnos, onEditar }: {
  turnos: Turno[]
  onEditar: (t: Turno) => void
}) {
  const db = useDB()
  if (turnos.length === 0) return <p className="empty">No hay turnos este día.</p>

  return (
    <div className="lista">
      {[...turnos].sort((a, b) => a.hora.localeCompare(b.hora)).map((t) => {
        const c = db.clientes.find((x) => x.id === t.clienteId)
        const s = db.servicios.find((x) => x.id === t.servicioId)
        const pagado = db.pagos.filter((p) => p.turnoId === t.id).reduce((a, p) => a + p.monto, 0)
        const detalle = [
          s?.nombre,
          db.config.consultorios[t.consultorio - 1],
          t.paqueteId ? 'paquete' : t.precio ? money(t.precio) : '',
          pagado ? `pagó ${money(pagado)}` : '',
          t.motivo,
        ].filter(Boolean).join(' · ')
        return (
          <div key={t.id} className={`lrow st-${t.estado}`}>
            <button className="lmain" onClick={() => onEditar(t)}>
              <strong className="lh">{t.hora}</strong>
              <span>
                <span className="ln">{c?.nombre ?? '¿?'}</span>
                <small>{detalle}</small>
              </span>
            </button>
            <div className="lact">
              {c?.telefono && s && (
                <a className="btn wa small" target="_blank" rel="noreferrer"
                  href={waLink(c.telefono, `Hola ${c.nombre.split(' ')[0]}! Te recuerdo tu turno de ${s.nombre} el ${fmtFechaLarga(t.fecha)} a las ${t.hora} hs. ¿Me confirmás? 😊`)}>
                  WA
                </a>
              )}
              <select aria-label="Estado" value={t.estado} onChange={(e) => upsert('turnos', { ...t, estado: e.target.value as EstadoTurno })}>
                {ESTADOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
              </select>
            </div>
          </div>
        )
      })}
    </div>
  )
}
