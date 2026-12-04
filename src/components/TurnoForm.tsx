import { useEffect, useMemo, useRef, useState } from 'react'
import { confirmar, notificar } from './Dialogos'
import Modal from './Modal'
import ClientePicker from './ClientePicker'
import PagoForm from './PagoForm'
import ServicioPicker from './ServicioPicker'
import { conflicto, paquetesDisponibles, proximoLibre, remove, resumenPaquete, upsert, useDB } from '../store'
import type { EstadoTurno, Turno } from '../types'
import { fmtFecha, fmtFechaLarga, money, uid, waLink } from '../utils'

export const ESTADOS: { id: EstadoTurno; label: string }[] = [
  { id: 'reservado', label: 'Reservado' },
  { id: 'confirmado', label: 'Confirmado' },
  { id: 'asistio', label: 'Asistió' },
  { id: 'ausente', label: 'No vino' },
  { id: 'cancelado', label: 'Cancelado' },
]

export default function TurnoForm({ inicial, prefijo, onClose }: {
  inicial: Partial<Turno> & { fecha: string }
  prefijo?: string // categoría que se muestra primero al elegir el servicio
  onClose: () => void
}) {
  const db = useDB()
  const esNuevo = !inicial.id
  const [t, setT] = useState<Turno>(() => {
    const s = db.servicios.find((x) => x.id === inicial.servicioId)
    return {
      id: uid(),
      clienteId: '',
      servicioId: s?.id ?? '',
      consultorio: 1,
      hora: '09:00',
      duracion: s?.duracion ?? 30,
      precio: esNuevo ? s?.precio || undefined : undefined,
      paqueteId: esNuevo && s && inicial.clienteId ? paquetesDisponibles(db, inicial.clienteId, s.id)[0]?.id : undefined,
      estado: 'reservado',
      ...inicial,
      ...(esNuevo && !inicial.hora ? proximoLibre(db, inicial.fecha) : {}),
    } as Turno
  })
  const [guardado, setGuardado] = useState(() => JSON.stringify(t))
  const cambios = JSON.stringify(t) !== guardado
  const [error, setError] = useState('')
  useEffect(() => setError(''), [t])
  const [pagando, setPagando] = useState(false)
  const [mas, setMas] = useState(false)

  // Con cliente y servicio elegidos, Enter ya guarda.
  const botonGuardar = useRef<HTMLButtonElement>(null)
  const elegidos = `${t.clienteId}/${t.servicioId}`
  const antes = useRef(elegidos)
  useEffect(() => {
    if (antes.current !== elegidos && t.clienteId && t.servicioId) botonGuardar.current?.focus()
    antes.current = elegidos
  }, [elegidos, t.clienteId, t.servicioId])

  const set = <K extends keyof Turno>(k: K, v: Turno[K]) => setT((x) => ({ ...x, [k]: v }))

  const cliente = db.clientes.find((c) => c.id === t.clienteId)
  const servicio = db.servicios.find((s) => s.id === t.servicioId)
  const paquetes = useMemo(
    () => (t.clienteId && t.servicioId ? paquetesDisponibles(db, t.clienteId, t.servicioId, t.id) : []),
    [db, t.clienteId, t.servicioId, t.id],
  )
  // Si el paquete elegido ya no aplica (cambió cliente/servicio), mantenerlo solo si es el original.
  const paqueteActual = t.paqueteId ? db.paquetes.find((p) => p.id === t.paqueteId) : undefined
  const opcionesPaquete = paqueteActual && !paquetes.includes(paqueteActual) &&
    paqueteActual.clienteId === t.clienteId ? [paqueteActual, ...paquetes] : paquetes

  const elegirServicio = (id: string) => {
    const s = db.servicios.find((x) => x.id === id)
    setT((x) => ({
      ...x,
      servicioId: id,
      duracion: s?.duracion ?? x.duracion,
      precio: s?.precio,
      paqueteId: paquetesDisponibles(db, x.clienteId, id, x.id)[0]?.id,
    }))
  }

  const elegirCliente = (id: string) => {
    setT((x) => {
      const disp = paquetesDisponibles(db, id, x.servicioId, x.id)
      return { ...x, clienteId: id, paqueteId: disp[0]?.id }
    })
  }

  /** Guarda el turno; devuelve false si falta algo o se arrepintió. */
  const guardar = async () => {
    const falta = !t.clienteId ? 'Elegí un cliente.' : !t.servicioId ? 'Elegí un servicio.'
      : !t.fecha || !t.hora ? 'Elegí la fecha y la hora.' : !(t.duracion > 0) ? 'Escribí cuántos minutos dura.' : ''
    if (falta) { setError(falta); if (!(t.duracion > 0)) setMas(true); return false }
    const choque = conflicto(db, t)
    if (choque) {
      const c = db.clientes.find((x) => x.id === choque.clienteId)
      const ok = await confirmar('Ese horario ya está ocupado', { texto: `Se superpone con ${c?.nombre ?? 'otro turno'} a las ${choque.hora}.`, si: 'Guardar igual', no: 'Cambiar' })
      if (!ok) return false
    }
    const limpio: Turno = { ...t, precio: t.paqueteId ? undefined : t.precio }
    upsert('turnos', limpio)
    setGuardado(JSON.stringify(t))
    if (esNuevo) notificar(`Turno de ${cliente?.nombre ?? ''}: ${fmtFechaLarga(t.fecha)} a las ${t.hora}`, () => remove('turnos', t.id))
    return true
  }

  const borrar = async () => {
    if (await confirmar('¿Borrar este turno?', { texto: 'Si la clienta canceló, mejor marcalo como Cancelado.', si: 'Borrar', peligro: true })) {
      remove('turnos', t.id)
      onClose()
    }
  }

  const msgWA = cliente && servicio
    ? `Hola ${cliente.nombre.split(' ')[0]}! Te recuerdo tu turno de ${servicio.nombre} el ${fmtFechaLarga(t.fecha)} a las ${t.hora} hs en ${db.config.negocio}. ¿Me confirmás? 😊`
    : ''

  const pagosTurno = db.pagos.filter((p) => p.turnoId === t.id)

  const paqueteItem = paqueteActual && resumenPaquete(db, paqueteActual).items.find((i) => i.servicioId === t.servicioId)
  const resumen = [
    db.config.consultorios[t.consultorio - 1],
    `${t.duracion || 0} min`,
    t.paqueteId ? (paqueteItem ? `Paquete (${paqueteItem.usadas} de ${paqueteItem.sesiones} hechas)` : 'Paquete') : t.precio ? money(t.precio) : '',
    t.profesional,
    t.notas,
  ].filter(Boolean).join(' · ')

  const precio = !t.paqueteId && (
    <label className="field">
      <span>Precio</span>
      <input type="number" min={0} step={100} value={t.precio || ''} onChange={(e) => set('precio', e.target.value === '' ? undefined : Number(e.target.value))} />
    </label>
  )
  // Si el servicio no tiene precio cargado, hay que escribirlo: queda a la vista.
  const precioALaVista = !!servicio && !servicio.precio

  const estado = (
    <div className="field">
      <span>Estado</span>
      <div className="seg">
        {ESTADOS.map((e) => (
          <button type="button" key={e.id} className={`seg-${e.id} ${t.estado === e.id ? 'on' : ''}`} aria-pressed={t.estado === e.id} onClick={() => set('estado', e.id)}>
            {e.label}
          </button>
        ))}
      </div>
    </div>
  )

  return (
    <>
      <Modal
        title={esNuevo ? 'Nuevo turno' : 'Turno'}
        onClose={onClose}
        onGuardar={async () => { if (await guardar()) onClose() }}
        cambios={cambios}
        error={error}
        footer={
          <>
            {!esNuevo && <button type="button" className="btn ghost danger" onClick={borrar}>Borrar</button>}
            <span className="grow" />
            <button type="button" className="btn ghost" onClick={onClose}>Cancelar</button>
            <button className="btn" ref={botonGuardar}>Guardar</button>
          </>
        }
      >
        <div className="field">
          <span>Cliente</span>
          <ClientePicker value={t.clienteId} onChange={elegirCliente} />
        </div>

        {(cliente || servicio) && (
          <div className="field">
            <span>Servicio</span>
            <ServicioPicker clienteId={t.clienteId} value={t.servicioId} prefijo={prefijo} onChange={elegirServicio} />
          </div>
        )}

        <div className="row">
          <label className="field">
            <span>Fecha</span>
            <input type="date" value={t.fecha} onChange={(e) => set('fecha', e.target.value)} />
          </label>
          <label className="field">
            <span>Hora</span>
            <input type="time" value={t.hora} step={300} onChange={(e) => set('hora', e.target.value)} />
          </label>
        </div>

        {precioALaVista && precio}
        {!esNuevo && estado}
        {(t.estado === 'cancelado' || t.estado === 'ausente') && (
          <label className="field">
            <span>Motivo</span>
            <input value={t.motivo ?? ''} onChange={(e) => set('motivo', e.target.value)} placeholder="Ej: se enfermó, reprograma la semana que viene" />
          </label>
        )}

        <details className="plegado mas" open={mas} onToggle={(e) => setMas(e.currentTarget.open)}>
          <summary>Más opciones{!mas && <small>{resumen}</small>}</summary>
          <div className="row">
            <label className="field">
              <span>Consultorio</span>
              <select value={t.consultorio} onChange={(e) => set('consultorio', Number(e.target.value))}>
                {db.config.consultorios.map((c, i) => <option key={i} value={i + 1}>{c}</option>)}
              </select>
            </label>
            <label className="field narrow">
              <span>Minutos</span>
              <input type="number" min={5} step={5} value={t.duracion || ''} onChange={(e) => set('duracion', Number(e.target.value))} />
            </label>
          </div>
          {opcionesPaquete.length > 0 && (
            <label className="field">
              <span>Paquete</span>
              <select value={t.paqueteId ?? ''} onChange={(e) => set('paqueteId', e.target.value || undefined)}>
                <option value="">Suelto (sin paquete)</option>
                {opcionesPaquete.map((p) => {
                  const it = resumenPaquete(db, p).items.find((i) => i.servicioId === t.servicioId)
                  return <option key={p.id} value={p.id}>Del {fmtFecha(p.fecha)}{it ? `, ${it.usadas} de ${it.sesiones} hechas` : ''}</option>
                })}
              </select>
            </label>
          )}
          {!precioALaVista && precio}
          <label className="field">
            <span>Profesional</span>
            <input placeholder="(opcional)" value={t.profesional ?? ''} onChange={(e) => set('profesional', e.target.value)} list="profesionales" />
            <datalist id="profesionales">
              {[...new Set(db.turnos.map((x) => x.profesional).filter(Boolean))].map((p) => <option key={p} value={p} />)}
            </datalist>
          </label>
          {esNuevo && estado}
          <label className="field">
            <span>Notas</span>
            <input value={t.notas ?? ''} onChange={(e) => set('notas', e.target.value)} />
          </label>
        </details>

        {!esNuevo && (
          <div className="actions">
            {cliente?.telefono && msgWA && (
              <a className="btn wa small" href={waLink(cliente.telefono, msgWA)} target="_blank" rel="noreferrer">
                Confirmar por WhatsApp
              </a>
            )}
            {cliente && (
              <button type="button" className="btn ghost small" onClick={async () => { if (!cambios || await guardar()) setPagando(true) }}>Registrar pago</button>
            )}
            {pagosTurno.length > 0 && (
              <small className="muted">Pagado en este turno: {money(pagosTurno.reduce((a, p) => a + p.monto, 0))}</small>
            )}
          </div>
        )}
      </Modal>

      {pagando && cliente && (
        <PagoForm
          clienteId={cliente.id}
          turnoId={t.id}
          onClose={() => setPagando(false)}
        />
      )}
    </>
  )
}
