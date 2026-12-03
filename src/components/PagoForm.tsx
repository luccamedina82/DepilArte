import { useState } from 'react'
import Modal from './Modal'
import { resumenPaquete, saldoCliente, upsert, useDB } from '../store'
import type { MedioPago, Pago } from '../types'
import { hoy, money, uid } from '../utils'

export default function PagoForm({ clienteId, paqueteId, turnoId, fecha, sugerido, onClose }: {
  clienteId: string
  paqueteId?: string
  turnoId?: string
  fecha?: string
  sugerido?: number
  onClose: () => void
}) {
  const db = useDB()
  const cliente = db.clientes.find((c) => c.id === clienteId)
  const paquetesCliente = db.paquetes.filter((p) => p.clienteId === clienteId)
  const [p, setP] = useState<Pago>({
    id: uid(),
    clienteId,
    fecha: fecha ?? hoy(),
    monto: sugerido ?? 0,
    medio: 'efectivo',
    paqueteId,
    turnoId,
  })
  const saldo = saldoCliente(db, clienteId)

  const guardar = () => {
    if (!p.monto || p.monto <= 0) return
    upsert('pagos', p)
    onClose()
  }

  return (
    <Modal
      title={`Pago — ${cliente?.nombre ?? ''}`}
      onClose={onClose}
      footer={<><span className="grow" /><button className="btn ghost" onClick={onClose}>Cancelar</button><button className="btn" onClick={guardar}>Guardar pago</button></>}
    >
      <p className="muted">Saldo actual del cliente: <strong className={saldo > 0 ? 'debe' : ''}>{money(saldo)}</strong></p>
      <div className="row">
        <label className="field">
          <span>Monto</span>
          <input autoFocus type="number" min={0} step={100} value={p.monto || ''} onChange={(e) => setP({ ...p, monto: Number(e.target.value) })} />
        </label>
        <label className="field">
          <span>Fecha</span>
          <input type="date" value={p.fecha} onChange={(e) => setP({ ...p, fecha: e.target.value })} />
        </label>
      </div>
      <div className="field">
        <span>Medio</span>
        <div className="seg">
          {(['efectivo', 'transferencia'] as MedioPago[]).map((m) => (
            <button type="button" key={m} className={p.medio === m ? 'on' : ''} onClick={() => setP({ ...p, medio: m })}>
              {m === 'efectivo' ? 'Efectivo' : 'Transferencia'}
            </button>
          ))}
        </div>
      </div>
      {paquetesCliente.length > 0 && (
        <label className="field">
          <span>Corresponde a</span>
          <select value={p.paqueteId ?? ''} onChange={(e) => setP({ ...p, paqueteId: e.target.value || undefined })}>
            <option value="">{turnoId ? 'Este turno' : 'General / a cuenta'}</option>
            {paquetesCliente.map((pq) => {
              const r = resumenPaquete(db, pq)
              return <option key={pq.id} value={pq.id}>Paquete del {pq.fecha.split('-').reverse().join('/')} (saldo {money(r.saldo)})</option>
            })}
          </select>
        </label>
      )}
      <label className="field">
        <span>Nota</span>
        <input value={p.nota ?? ''} onChange={(e) => setP({ ...p, nota: e.target.value })} placeholder="Ej: seña, entrega" />
      </label>
    </Modal>
  )
}
