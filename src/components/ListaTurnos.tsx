import { Check, MessageCircle } from 'lucide-react'
import { useState } from 'react'
import Cobro from './Cobro'
import { notificar } from './Dialogos'
import { ESTADOS } from './TurnoForm'
import { deudaTurno, upsert, useDB } from '../store'
import type { EstadoTurno, Turno } from '../types'
import { fmtFechaLarga, money, waLink } from '../utils'

/** Turnos de un día en formato lista: marcar la asistencia y cobrar sin abrir el turno. */
export default function ListaTurnos({ turnos, onEditar, vacio = 'No hay turnos este día.' }: {
  turnos: Turno[]
  onEditar: (t: Turno) => void
  vacio?: string
}) {
  const db = useDB()
  const [cobrando, setCobrando] = useState('')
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
              {falta > 0 && cobrando !== t.id && (
                <button className="btn small" onClick={() => setCobrando(t.id)}>Cobrar {money(falta)}</button>
              )}
              <select aria-label={`Estado del turno de ${c?.nombre ?? ''}`} value={t.estado} onChange={(e) => upsert('turnos', { ...t, estado: e.target.value as EstadoTurno })}>
                {ESTADOS.map((e) => <option key={e.id} value={e.id}>{e.label}</option>)}
              </select>
            </div>
            {falta > 0 && cobrando === t.id && (
              <Cobro clienteId={t.clienteId} paqueteId={t.paqueteId} turnoId={t.id} debe={falta} onClose={() => setCobrando('')} />
            )}
          </div>
        )
      })}
    </div>
  )
}
