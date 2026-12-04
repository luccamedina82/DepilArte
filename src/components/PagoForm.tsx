import { useState } from 'react'
import Modal from './Modal'
import { cuentaCliente, upsert, useDB } from '../store'
import type { MedioPago } from '../types'
import { fmtFecha, hoy, money, uid } from '../utils'

const A_CUENTA = 'cuenta'

export default function PagoForm({ clienteId, paqueteId, turnoId, onClose }: {
  clienteId: string
  paqueteId?: string
  turnoId?: string
  onClose: () => void
}) {
  const db = useDB()
  const cliente = db.clientes.find((c) => c.id === clienteId)
  const turno = db.turnos.find((t) => t.id === turnoId)
  const { deudas, saldo } = cuentaCliente(db, clienteId)

  // Lo que se puede pagar: cada deuda y, si se abrió desde un turno suelto, también ese turno (señas).
  const opciones = [...deudas]
  if (turno && !turno.paqueteId && !deudas.some((d) => d.turnoId === turno.id)) {
    const pagado = db.pagos.filter((p) => p.turnoId === turno.id && !p.paqueteId).reduce((a, p) => a + p.monto, 0)
    opciones.push({ turnoId: turno.id, fecha: turno.fecha, monto: Math.max(0, (turno.precio ?? 0) - pagado) })
  }
  const idDe = (d: (typeof opciones)[number]) => d.paqueteId ?? d.turnoId ?? ''
  const nombreDe = (d: (typeof opciones)[number]) => {
    const t = db.turnos.find((x) => x.id === d.turnoId)
    const que = d.paqueteId ? 'Paquete' : db.servicios.find((s) => s.id === t?.servicioId)?.nombre ?? 'Turno'
    return `${que} del ${fmtFecha(d.fecha)}${d.monto > 0 ? ` (falta ${money(d.monto)})` : ''}`
  }

  const [id] = useState(uid)
  const [p, setP] = useState(() => {
    const pedido = paqueteId ?? turno?.paqueteId ?? turnoId
    // Con varias deudas y sin saber cuál es, se elige a mano: así ninguna queda sin descontar.
    const d = opciones.find((x) => idDe(x) === pedido) ?? (opciones.length === 1 ? opciones[0] : undefined)
    return {
      destino: d ? idDe(d) : opciones.length ? '' : A_CUENTA,
      monto: d?.monto ?? 0,
      fecha: hoy(),
      medio: 'efectivo' as MedioPago,
      nota: '',
    }
  })
  const [inicial] = useState(p)
  const [montoTocado, setMontoTocado] = useState(false)
  const [error, setError] = useState('')
  const set = (patch: Partial<typeof p>) => { setP((x) => ({ ...x, ...patch })); setError('') }

  const guardar = () => {
    if (!p.destino) return setError('Elegí qué está pagando.')
    if (!(p.monto > 0)) return setError('Escribí el monto.')
    if (!p.fecha) return setError('Elegí la fecha.')
    const d = opciones.find((x) => idDe(x) === p.destino)
    upsert('pagos', {
      id, clienteId, fecha: p.fecha, monto: p.monto, medio: p.medio, nota: p.nota || undefined,
      paqueteId: d?.paqueteId,
      turnoId: d?.turnoId ?? (d?.paqueteId && d.paqueteId === turno?.paqueteId ? turnoId : undefined),
    })
    onClose()
  }

  return (
    <Modal
      title={`Pago — ${cliente?.nombre ?? ''}`}
      onClose={onClose}
      cambios={JSON.stringify(p) !== JSON.stringify(inicial)}
      error={error}
      footer={<><span className="grow" /><button className="btn ghost" onClick={onClose}>Volver</button><button className="btn" onClick={guardar}>Guardar pago</button></>}
    >
      <p className="muted">{saldo > 0 ? <>Debe en total <strong className="debe">{money(saldo)}</strong></> : saldo < 0 ? `Tiene ${money(-saldo)} a favor` : 'No debe nada'}</p>
      {opciones.length > 0 && (
        <label className="field">
          <span>Qué paga</span>
          <select value={p.destino} onChange={(e) => {
            const d = opciones.find((x) => idDe(x) === e.target.value)
            set({ destino: e.target.value, ...(montoTocado ? {} : { monto: d?.monto ?? 0 }) })
          }}>
            <option value="" disabled>Elegí qué paga</option>
            {opciones.map((d) => <option key={idDe(d)} value={idDe(d)}>{nombreDe(d)}</option>)}
            <option value={A_CUENTA}>A cuenta (se descuenta de lo más viejo)</option>
          </select>
        </label>
      )}
      <div className="row">
        <label className="field">
          <span>Monto</span>
          <input autoFocus type="number" min={0} step={100} value={p.monto || ''} onChange={(e) => { setMontoTocado(true); set({ monto: Number(e.target.value) }) }} />
        </label>
        <label className="field">
          <span>Fecha</span>
          <input type="date" value={p.fecha} onChange={(e) => set({ fecha: e.target.value })} />
        </label>
      </div>
      <div className="field">
        <span>Medio</span>
        <div className="seg">
          {(['efectivo', 'transferencia'] as MedioPago[]).map((m) => (
            <button type="button" key={m} className={p.medio === m ? 'on' : ''} onClick={() => set({ medio: m })}>
              {m === 'efectivo' ? 'Efectivo' : 'Transferencia'}
            </button>
          ))}
        </div>
      </div>
      <label className="field">
        <span>Nota</span>
        <input value={p.nota} onChange={(e) => set({ nota: e.target.value })} placeholder="Ej: seña, entrega" />
      </label>
    </Modal>
  )
}
