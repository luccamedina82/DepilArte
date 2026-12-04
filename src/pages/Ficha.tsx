import { ArrowLeft, X } from 'lucide-react'
import { useState } from 'react'
import { ir } from '../App'
import Cobro from '../components/Cobro'
import { confirmar, informar, notificar } from '../components/Dialogos'
import PaqueteForm from '../components/PaqueteForm'
import PagoForm from '../components/PagoForm'
import TurnoForm, { ESTADOS } from '../components/TurnoForm'
import { conceptoPago, cuentaCliente, remove, resumenPaquete, upsert, useDB } from '../store'
import type { Cliente, Paquete, Turno } from '../types'
import { fmtFecha, fmtFechaLarga, hoy, money, waLink } from '../utils'

const A_LA_VISTA = 8

/** Ficha de un cliente: primero lo que debe, después sesiones y turnos, y al final sus datos. */
export default function Ficha({ id }: { id: string }) {
  const db = useDB()
  const c = db.clientes.find((x) => x.id === id)
  const [paquete, setPaquete] = useState<Paquete | 'nuevo' | null>(null)
  const [turno, setTurno] = useState<(Partial<Turno> & { fecha: string }) | null>(null)
  const [pagando, setPagando] = useState(false)
  const [cobrando, setCobrando] = useState('')
  const [todosTurnos, setTodosTurnos] = useState(false)
  const [todosPagos, setTodosPagos] = useState(false)

  if (!c) return <section><p className="empty">Cliente no encontrado. <a href="#clientes">Volver</a></p></section>

  const set = (patch: Partial<Cliente>) => upsert('clientes', { ...c, ...patch })
  const { saldo, deudas } = cuentaCliente(db, id)
  const srv = (sid: string) => db.servicios.find((s) => s.id === sid)?.nombre ?? '¿?'

  const paquetes = db.paquetes.filter((p) => p.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))
    .map((p) => ({ p, r: resumenPaquete(db, p), falta: deudas.find((d) => d.paqueteId === p.id)?.monto ?? 0 }))
  const terminados = paquetes.filter((x) => x.r.finalizado)
  const turnos = db.turnos.filter((t) => t.clienteId === id).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))
  const proximos = turnos.filter((t) => t.fecha >= hoy() && (t.estado === 'reservado' || t.estado === 'confirmado')).reverse()
  const historial = turnos.filter((t) => !proximos.includes(t))
  const pagos = db.pagos.filter((p) => p.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))

  const borrar = async () => {
    if (turnos.length || pagos.length || paquetes.length) return void informar('No se puede borrar', 'Tiene turnos, paquetes o pagos cargados.')
    if (await confirmar(`¿Borrar a ${c.nombre}?`, { si: 'Borrar', peligro: true })) { remove('clientes', id); ir('clientes') }
  }

  const filaTurno = (t: Turno, titulo: string, detalle: string) => (
    <li key={t.id}>
      <button className="link-row" onClick={() => setTurno(t)}>
        <span className="dos">{titulo}<small className="muted">{detalle}{t.motivo && ` · ${t.motivo}`}</small></span>
        <span className={`pill st-${t.estado}`}>{ESTADOS.find((e) => e.id === t.estado)?.label}</span>
      </button>
    </li>
  )

  const filaPaquete = ({ p, r, falta }: (typeof paquetes)[number]) => (
    <div key={p.id} className={`paquete ${r.finalizado ? 'fin' : ''}`}>
      <div className="paq-head">
        <button className="link" onClick={() => setPaquete(p)}>Paquete del {fmtFecha(p.fecha)}</button>
        <span className="grow" />
        {p.precio > 0 && falta === 0 && <span className="tag">Pagado</span>}
      </div>
      {r.items.map((it) => (
        <div key={it.servicioId} className="sesiones">
          <span>{srv(it.servicioId)}</span>
          <span className="dots" aria-hidden>
            {Array.from({ length: it.sesiones }, (_, i) => (
              <i key={i} className={i < it.usadas ? 'hecha' : i < it.usadas + it.reservadas ? 'reservada' : ''} />
            ))}
          </span>
          <small>{it.usadas}/{it.sesiones}</small>
        </div>
      ))}
      {falta > 0 && <small className="debe">Falta {money(falta)} de {money(p.precio)}</small>}
      {p.notas && <small className="muted">{p.notas}</small>}
    </div>
  )

  return (
    <section>
      <a href="#clientes" className="back"><ArrowLeft size={16} aria-hidden /> Clientes</a>
      <div className="dayhead">
        <h1>{c.nombre}</h1>
        {saldo <= 0 && <div className="stats"><span>{saldo < 0 ? `A favor ${money(-saldo)}` : 'No debe nada'}</span></div>}
        <span className="grow" />
        {c.telefono && <a className="btn wa" href={waLink(c.telefono, `Hola ${c.nombre.split(' ')[0]}!`)} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button className="btn ghost" onClick={() => setPagando(true)}>Registrar pago</button>
        <button className="btn" onClick={() => setTurno({ fecha: hoy(), clienteId: id })}>+ Turno</button>
      </div>

      <label className="field notas">
        <span>Notas y contraindicaciones</span>
        <textarea rows={1} value={c.notas ?? ''} placeholder="Alergias, fototipo, medicación, preferencias…" onChange={(e) => set({ notas: e.target.value })} />
      </label>

      {deudas.length > 0 && (
        <div className="card deudas">
          <h2 className="debe">Debe {money(saldo)}</h2>
          <ul className="hist">
            {deudas.map((d) => {
              const clave = d.paqueteId ?? d.turnoId ?? ''
              return (
                <li key={clave}>
                  <span>{conceptoPago(db, d)}</span>
                  <strong>{money(d.monto)}</strong>
                  {cobrando === clave
                    ? <Cobro clienteId={id} paqueteId={d.paqueteId} turnoId={d.turnoId} debe={d.monto} onClose={() => setCobrando('')} />
                    : <button className="btn small" aria-label={`Cobrar ${conceptoPago(db, d)}`} onClick={() => setCobrando(clave)}>Cobrar</button>}
                </li>
              )
            })}
          </ul>
        </div>
      )}

      <div className="ficha">
        <div className="card">
          <div className="card-head"><h2>Paquetes</h2><button className="btn ghost small" onClick={() => setPaquete('nuevo')}>+ Paquete</button></div>
          {paquetes.length === terminados.length && <p className="muted">No tiene paquetes en curso.</p>}
          {paquetes.filter((x) => !x.r.finalizado).map(filaPaquete)}
          {terminados.length > 0 && (
            <details className="plegado"><summary>Terminados ({terminados.length})</summary>{terminados.map(filaPaquete)}</details>
          )}
        </div>

        <div className="card">
          <h2>Próximo turno</h2>
          {proximos.length === 0 ? <p className="muted">No tiene turno dado.</p> : (
            <ul className="hist">{proximos.map((t) => filaTurno(t, `${fmtFechaLarga(t.fecha)}, ${t.hora}`, srv(t.servicioId)))}</ul>
          )}
          {historial.length > 0 && (
            <>
              <h2>Historial</h2>
              <ul className="hist">{historial.slice(0, todosTurnos ? undefined : A_LA_VISTA).map((t) => filaTurno(t, srv(t.servicioId), fmtFecha(t.fecha)))}</ul>
              {historial.length > A_LA_VISTA && !todosTurnos && <button className="link" onClick={() => setTodosTurnos(true)}>Ver los {historial.length}</button>}
            </>
          )}
        </div>

        <div className="card">
          <h2>Pagos</h2>
          {pagos.length === 0 && <p className="muted">Todavía no pagó nada.</p>}
          <ul className="hist pagos">
            {pagos.slice(0, todosPagos ? undefined : A_LA_VISTA).map((p) => (
              <li key={p.id}>
                <span className="dos">
                  {conceptoPago(db, p)}
                  <small className="muted">{[fmtFecha(p.fecha), p.medio === 'efectivo' ? 'Efectivo' : 'Transferencia', p.nota].filter(Boolean).join(' · ')}</small>
                </span>
                <strong>{money(p.monto)}</strong>
                <button className="icon" aria-label={`Borrar el pago de ${money(p.monto)}`} onClick={() => { remove('pagos', p.id); notificar(`Pago de ${money(p.monto)} borrado`, () => upsert('pagos', p)) }}><X size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
          {pagos.length > A_LA_VISTA && !todosPagos && <button className="link" onClick={() => setTodosPagos(true)}>Ver los {pagos.length}</button>}
        </div>
      </div>

      <details className="plegado datos">
        <summary>Datos personales<small>{[c.telefono || 'Sin teléfono', c.dni && `DNI ${c.dni}`, c.nacimiento && fmtFecha(c.nacimiento)].filter(Boolean).join(' · ')}</small></summary>
        <div className="row">
          <label className="field"><span>Nombre y apellido</span><input value={c.nombre} onChange={(e) => set({ nombre: e.target.value })} /></label>
          <label className="field"><span>Teléfono / WhatsApp</span><input inputMode="tel" value={c.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="351 555-1234" /></label>
          <label className="field"><span>DNI</span><input inputMode="numeric" value={c.dni ?? ''} onChange={(e) => set({ dni: e.target.value })} /></label>
          <label className="field"><span>Fecha de nacimiento</span><input type="date" value={c.nacimiento ?? ''} onChange={(e) => set({ nacimiento: e.target.value })} /></label>
        </div>
        <button className="link danger" onClick={borrar}>Borrar cliente</button>
      </details>

      {paquete && <PaqueteForm clienteId={id} inicial={paquete === 'nuevo' ? undefined : paquete} onClose={() => setPaquete(null)} />}
      {turno && <TurnoForm inicial={turno} onClose={() => setTurno(null)} />}
      {pagando && <PagoForm clienteId={id} onClose={() => setPagando(false)} />}
    </section>
  )
}
