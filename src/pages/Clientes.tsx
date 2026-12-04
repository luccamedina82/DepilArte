import { X, ArrowLeft } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ir } from '../App'
import ClienteForm from '../components/ClienteForm'
import { confirmar, informar, notificar } from '../components/Dialogos'
import PaqueteForm from '../components/PaqueteForm'
import PagoForm from '../components/PagoForm'
import TurnoForm, { ESTADOS } from '../components/TurnoForm'
import { remove, cuentaCliente, resumenPaquete, saldoCliente, upsert, useDB } from '../store'
import type { Cliente, Paquete, Turno } from '../types'
import { fmtFecha, hoy, money, norm, waLink } from '../utils'

export default function Clientes({ clienteId }: { clienteId?: string }) {
  if (clienteId) return <div className="split"><ListaLateral activo={clienteId} /><Detalle key={clienteId} id={clienteId} /></div>
  return <Lista />
}

/** En pantallas anchas acompaña a la ficha, para saltar de un cliente a otro. */
function ListaLateral({ activo }: { activo: string }) {
  const db = useDB()
  const [q, setQ] = useState('')
  const filas = db.clientes.filter((c) => norm(c.nombre).includes(norm(q))).sort((a, b) => a.nombre.localeCompare(b.nombre))
  return (
    <aside className="lateral">
      <input placeholder="Buscar cliente" aria-label="Buscar cliente" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul>
        {filas.map((c) => {
          const saldo = saldoCliente(db, c.id)
          return (
            <li key={c.id}>
              <a href={`#clientes/${c.id}`} className={c.id === activo ? 'on' : ''} aria-current={c.id === activo ? 'page' : undefined}>
                <span>{c.nombre}</span>
                {saldo > 0 && <small className="debe">{money(saldo)}</small>}
              </a>
            </li>
          )
        })}
      </ul>
    </aside>
  )
}

function Lista() {
  const db = useDB()
  const [q, setQ] = useState('')
  const [filtro, setFiltro] = useState<'todos' | 'deuda' | 'pendientes'>('todos')

  const filas = useMemo(() => {
    const n = norm(q)
    return db.clientes
      .map((c) => {
        const paquetes = db.paquetes.filter((p) => p.clienteId === c.id).map((p) => resumenPaquete(db, p))
        const pendientes = paquetes.filter((r) => !r.finalizado).reduce((a, r) => a + (r.total - r.usadas), 0)
        const ultimo = db.turnos.filter((t) => t.clienteId === c.id && t.estado === 'asistio')
          .map((t) => t.fecha).sort().pop()
        const proximo = db.turnos.filter((t) => t.clienteId === c.id && t.fecha >= hoy() && (t.estado === 'reservado' || t.estado === 'confirmado'))
          .map((t) => t.fecha).sort()[0]
        return { c, saldo: saldoCliente(db, c.id), pendientes, ultimo, proximo }
      })
      .filter((r) => !n || norm(r.c.nombre).includes(n) || r.c.telefono.includes(n))
      .filter((r) => filtro === 'todos' || (filtro === 'deuda' ? r.saldo > 0 : r.pendientes > 0))
      .sort((a, b) => a.c.nombre.localeCompare(b.c.nombre))
  }, [db, q, filtro])

  const [creando, setCreando] = useState(false)

  return (
    <section>
      <div className="dayhead">
        <h1>Clientes <small className="muted">({db.clientes.length})</small></h1>
        <button className="btn" onClick={() => setCreando(true)}>+ Cliente</button>
      </div>
      <div className="toolbar">
        <input className="search" placeholder="Buscar…" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg compact">
          <button className={filtro === 'todos' ? 'on' : ''} onClick={() => setFiltro('todos')}>Todos</button>
          <button className={filtro === 'deuda' ? 'on' : ''} onClick={() => setFiltro('deuda')}>Con deuda</button>
          <button className={filtro === 'pendientes' ? 'on' : ''} onClick={() => setFiltro('pendientes')}>Sesiones pendientes</button>
        </div>
      </div>
      {filas.length === 0 ? (
        <p className="empty">{db.clientes.length === 0 ? 'Todavía no cargaste clientes. Se pueden crear desde acá o al dar un turno.' : 'Sin resultados.'}</p>
      ) : (
        <table className="table">
          <thead><tr><th>Nombre</th><th>Teléfono</th><th>Sesiones pendientes</th><th>Último</th><th>Próximo</th><th className="r">Saldo</th></tr></thead>
          <tbody>
            {filas.map(({ c, saldo, pendientes, ultimo, proximo }) => (
              <tr key={c.id} onClick={() => ir('clientes', c.id)} className="click">
                <td><a className="nombre" href={`#clientes/${c.id}`}>{c.nombre}</a></td>
                <td>{c.telefono}</td>
                <td>{pendientes || ''}</td>
                <td>{ultimo ? fmtFecha(ultimo) : ''}</td>
                <td>{proximo ? fmtFecha(proximo) : ''}</td>
                <td className={`r ${saldo > 0 ? 'debe' : ''}`}>{saldo !== 0 ? money(saldo) : ''}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {creando && <ClienteForm onClose={() => setCreando(false)} onAbrir={(id) => ir('clientes', id)} />}
    </section>
  )
}

function Detalle({ id }: { id: string }) {
  const db = useDB()
  const c = db.clientes.find((x) => x.id === id)
  const [paquete, setPaquete] = useState<Paquete | 'nuevo' | null>(null)
  const [turno, setTurno] = useState<(Partial<Turno> & { fecha: string }) | null>(null)
  const [pagando, setPagando] = useState<{ paqueteId?: string } | null>(null)

  if (!c) return <section><p className="empty">Cliente no encontrado. <a href="#clientes">Volver</a></p></section>

  const set = (patch: Partial<Cliente>) => upsert('clientes', { ...c, ...patch })
  const paquetes = db.paquetes.filter((p) => p.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const turnos = db.turnos.filter((t) => t.clienteId === id).sort((a, b) => (b.fecha + b.hora).localeCompare(a.fecha + a.hora))
  const pagos = db.pagos.filter((p) => p.clienteId === id).sort((a, b) => b.fecha.localeCompare(a.fecha))
  const { saldo, deudas } = cuentaCliente(db, id)
  const srv = (sid: string) => db.servicios.find((s) => s.id === sid)?.nombre ?? '¿?'

  const borrar = async () => {
    if (turnos.length || pagos.length || paquetes.length) return void informar('No se puede borrar', 'Tiene turnos, paquetes o pagos cargados.')
    if (await confirmar(`¿Borrar a ${c.nombre}?`, { si: 'Borrar', peligro: true })) { remove('clientes', id); ir('clientes') }
  }

  return (
    <section>
      <a href="#clientes" className="back"><ArrowLeft size={16} aria-hidden /> Clientes</a>
      <div className="dayhead">
        <h1>{c.nombre}</h1>
        <div className="stats">
          <span className={saldo > 0 ? 'debe' : ''}>{saldo > 0 ? `Debe ${money(saldo)}` : saldo < 0 ? `A favor ${money(-saldo)}` : 'Al día'}</span>
        </div>
        <span className="grow" />
        {c.telefono && <a className="btn wa" href={waLink(c.telefono, `Hola ${c.nombre.split(' ')[0]}!`)} target="_blank" rel="noreferrer">WhatsApp</a>}
        <button className="btn ghost" onClick={() => setPagando({})}>Registrar pago</button>
        <button className="btn" onClick={() => setTurno({ fecha: hoy(), clienteId: id })}>+ Turno</button>
      </div>

      <div className="cols">
        <div className="card">
          <h3>Datos</h3>
          <label className="field"><span>Nombre y apellido</span><input value={c.nombre} onChange={(e) => set({ nombre: e.target.value })} /></label>
          <div className="row">
            <label className="field"><span>Teléfono / WhatsApp</span><input inputMode="tel" value={c.telefono} onChange={(e) => set({ telefono: e.target.value })} placeholder="351 555-1234" /></label>
            <label className="field"><span>DNI</span><input value={c.dni ?? ''} onChange={(e) => set({ dni: e.target.value })} /></label>
          </div>
          <label className="field"><span>Fecha de nacimiento</span><input type="date" value={c.nacimiento ?? ''} onChange={(e) => set({ nacimiento: e.target.value })} /></label>
          <label className="field"><span>Notas (contraindicaciones, fototipo, preferencias…)</span><textarea rows={3} value={c.notas ?? ''} onChange={(e) => set({ notas: e.target.value })} /></label>
          <button className="link danger" onClick={borrar}>Borrar cliente</button>
        </div>

        <div className="card">
          <div className="card-head"><h3>Paquetes</h3><button className="btn small" onClick={() => setPaquete('nuevo')}>+ Paquete</button></div>
          {paquetes.length === 0 && <p className="muted">Sin paquetes.</p>}
          {paquetes.map((p) => {
            const r = resumenPaquete(db, p)
            const falta = deudas.find((d) => d.paqueteId === p.id)?.monto ?? 0
            return (
              <div key={p.id} className={`paquete ${r.finalizado ? 'fin' : ''}`}>
                <div className="paq-head">
                  <button className="link" onClick={() => setPaquete(p)}>Paquete del {fmtFecha(p.fecha)}</button>
                  {r.finalizado && <span className="tag">Finalizado</span>}
                  {p.precio > 0 && falta === 0 && <span className="tag">Pagado</span>}
                  <span className="grow" />
                  <span>{money(p.precio)}</span>
                </div>
                {r.items.map((it) => (
                  <div key={it.servicioId} className="sesiones">
                    <span>{srv(it.servicioId)}</span>
                    <span className="dots">
                      {Array.from({ length: it.sesiones }, (_, i) => (
                        <i key={i} className={i < it.usadas ? 'hecha' : i < it.usadas + it.reservadas ? 'reservada' : ''} />
                      ))}
                    </span>
                    <small>{it.usadas}/{it.sesiones}</small>
                  </div>
                ))}
                <div className="paq-foot">
                  <small>Pagado {money(p.precio - falta)}</small>
                  {falta > 0 && <small className="debe">Falta {money(falta)}</small>}
                  <span className="grow" />
                  {falta > 0 && <button className="link" onClick={() => setPagando({ paqueteId: p.id })}>cobrar</button>}
                </div>
                {p.notas && <small className="muted">{p.notas}</small>}
              </div>
            )
          })}
        </div>
      </div>

      <div className="cols">
        <div className="card">
          <h3>Turnos</h3>
          {turnos.length === 0 && <p className="muted">Sin turnos.</p>}
          <ul className="hist">
            {turnos.map((t) => (
              <li key={t.id} className={`st-${t.estado}`}>
                <button className="link-row" onClick={() => setTurno(t)}>
                  <span>{fmtFecha(t.fecha)} {t.hora}</span>
                  <span>{srv(t.servicioId)}</span>
                  <span className={`pill st-${t.estado}`}>{ESTADOS.find((e) => e.id === t.estado)?.label}</span>
                </button>
                {t.motivo && <small className="muted"> — {t.motivo}</small>}
              </li>
            ))}
          </ul>
        </div>
        <div className="card">
          <h3>Pagos</h3>
          {pagos.length === 0 && <p className="muted">Sin pagos.</p>}
          <ul className="hist">
            {pagos.map((p) => (
              <li key={p.id}>
                <span>{fmtFecha(p.fecha)}</span>
                <span>{p.medio === 'efectivo' ? 'Efectivo' : 'Transferencia'}{p.nota ? ` · ${p.nota}` : ''}</span>
                <strong>{money(p.monto)}</strong>
                <button className="icon" aria-label="Borrar pago" onClick={() => { remove('pagos', p.id); notificar(`Pago de ${money(p.monto)} borrado`, () => upsert('pagos', p)) }}><X size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {paquete && <PaqueteForm clienteId={id} inicial={paquete === 'nuevo' ? undefined : paquete} onClose={() => setPaquete(null)} />}
      {turno && <TurnoForm inicial={turno} onClose={() => setTurno(null)} />}
      {pagando && <PagoForm clienteId={id} paqueteId={pagando.paqueteId} onClose={() => setPagando(null)} />}
    </section>
  )
}
