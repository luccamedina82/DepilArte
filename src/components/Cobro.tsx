import { X } from 'lucide-react'
import { useState } from 'react'
import { notificar } from './Dialogos'
import { remove, upsert, useDB } from '../store'
import type { MedioPago } from '../types'
import { hoy, money, uid } from '../utils'

/** Cobro en el lugar: el monto ya viene puesto y se toca el medio de pago. */
export default function Cobro({ clienteId, paqueteId, turnoId, debe, onClose }: {
  clienteId: string
  paqueteId?: string
  turnoId?: string
  debe: number
  onClose: () => void
}) {
  const nombre = useDB().clientes.find((c) => c.id === clienteId)?.nombre ?? ''
  const [monto, setMonto] = useState(debe)

  const cobrar = (medio: MedioPago) => {
    const id = uid()
    upsert('pagos', { id, clienteId, fecha: hoy(), monto, medio, paqueteId, turnoId })
    notificar(`Cobrado ${money(monto)} a ${nombre}`, () => remove('pagos', id))
    onClose()
  }

  return (
    <div className="cobro">
      <label><span>{paqueteId ? 'Paga del paquete' : 'Paga'}</span>
        <input className="num" type="number" min={0} step={100} value={monto || ''} onChange={(e) => setMonto(Number(e.target.value))} />
      </label>
      <button className="btn" disabled={!(monto > 0)} onClick={() => cobrar('efectivo')}>Efectivo</button>
      <button className="btn" disabled={!(monto > 0)} onClick={() => cobrar('transferencia')}>Transferencia</button>
      <button className="icon" aria-label="Volver sin cobrar" title="Volver sin cobrar" onClick={onClose}><X size={20} aria-hidden /></button>
    </div>
  )
}
