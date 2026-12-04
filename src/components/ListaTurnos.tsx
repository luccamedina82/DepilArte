import { Check, MessageCircle, X } from 'lucide-react'
import { useState } from 'react'
import { notificar } from './Dialogos'
import { ESTADOS } from './TurnoForm'
import { deudaTurno, remove, upsert, useDB } from '../store'
import type { EstadoTurno, MedioPago, Turno } from '../types'
import { fmtFechaLarga, hoy, money, uid, waLink } from '../utils'

/** Turnos de un día en formato lista: marcar la asistencia y cobrar sin abrir el turno. */
export default function ListaTurnos({ turnos, onEditar, vacio = 'No hay turnos este día.' }: {
  turnos: Turno[]
  onEditar: (t: Turno) => void
  vacio?: string
}) {
  const db = useDB()
  const [cobro, setCobro] = useState<{ turnoId: string; monto: number } | null>(null)
  if (turnos.length === 0) return <p className="empty">{vacio}</p>

  return (
    <div className="lista">
      {[...turnos].sort((a, b) => a.hora.localeCompare(b.hora)).map((t) => {
        const c = db.clientes.find((x) => x.id === t.clienteId)
        const s = db.servicios.find((x) => x.id === t.servicioId)
        const pendiente = t.estado === 'reservado' || t.estado === 'confirmado'
        const falta = deudaTurno(db, t)
        const pagado = db.pagos.filter((p) => p.turnoId === t.id).reduce((a, p) => a + p.monto, 0)
        const detalle = [
          s?.nombre,
          db.config.consultorios[t.consultorio - 1],
          t.paqueteId ? 'Paquete' : t.precio ? money(t.precio) : '',
          pagado ? `Pagó ${money(pagado)}` : '',
          t.motivo,
        ].filter(Boolean).join(' · ')

        const asistio = () => {
          upsert('turnos', { ...t, estado: 'asistio' })
          notificar(`${c?.nombre ?? 'Turno'}: asistió`, () => upsert('turnos', t))
        }
        const cobrar = (medio: MedioPago) => {
          if (!cobro || !(cobro.monto > 0)) return
          const id = uid()
          upsert('pagos', { id, clienteId: t.clienteId, fecha: hoy(), monto: cobro.monto, medio, paqueteId: t.paqueteId, turnoId: t.id })
          setCobro(null)
          notificar(`Cobrado ${money(cobro.monto)} a ${c?.nombre ?? ''}`, () => remove('pagos', id))
        }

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
              {pendiente && c?.telefono && s && (
                <a className="btn ghost small" target="_blank" rel="noreferrer" aria-label={`Recordar el turno a ${c.nombre} por WhatsApp`} title="Recordar por WhatsApp"
                  href={waLink(c.telefono, `Hola ${c.nombre.split(' ')[0]}! Te recuerdo tu turno de ${s.nombre} el ${fmtFechaLarga(t.fecha)} a las ${t.hora} hs. ¿Me confirmás? 😊`)}>
                  <MessageCircle size={18} aria-hidden />
                </a>
              )}
              {pendiente && <button className="btn ghost small" onClick={asistio}><Check size={18} aria-hidden /> Asistió</button>}
              {falta > 0 && cobro?.turnoId !== t.id && (
                <button className="btn small" onClick={() => setCobro({ turnoId: t.id, monto: falta })}>Cobrar {money(falta)}</button>
              )}
              <select aria-label={`Estado del turno de ${c?.nombre ?? ''}`} value={t.estado} onChange={(e) => upsert('turnos', { ...t, estado: e.target.value as EstadoTurno })}>
                {ESTADOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
              </select>
            </div>
            {falta > 0 && cobro?.turnoId === t.id && (
              <div className="cobro">
                <label><span>{t.paqueteId ? 'Paga del paquete' : 'Paga'}</span>
                  <input className="num" type="number" min={0} step={100} value={cobro.monto || ''} onChange={(e) => setCobro({ ...cobro, monto: Number(e.target.value) })} />
                </label>
                <button className="btn" disabled={!(cobro.monto > 0)} onClick={() => cobrar('efectivo')}>Efectivo</button>
                <button className="btn" disabled={!(cobro.monto > 0)} onClick={() => cobrar('transferencia')}>Transferencia</button>
                <button className="icon" aria-label="Volver sin cobrar" title="Volver sin cobrar" onClick={() => setCobro(null)}><X size={20} aria-hidden /></button>
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
