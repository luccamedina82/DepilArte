import { useMemo, useState } from 'react'
import { ir } from '../App'
import ClienteForm from '../components/ClienteForm'
import { grupo, resumenPaquete, saldoCliente, useDB } from '../store'
import { coincide, fmtFecha, hoy, money } from '../utils'
import Ficha from './Ficha'

const POR_VEZ = 100
const orden = new Intl.Collator('es')
const porNombre = (a: { nombre: string }, b: { nombre: string }) => orden.compare(a.nombre, b.nombre)

export default function Clientes({ clienteId }: { clienteId?: string }) {
  if (clienteId) return <div className="split"><ListaLateral activo={clienteId} /><Ficha key={clienteId} id={clienteId} /></div>
  return <Lista />
}

/** En pantallas anchas acompaña a la ficha, para saltar de un cliente a otro. */
function ListaLateral({ activo }: { activo: string }) {
  const db = useDB()
  const [q, setQ] = useState('')
  const todas = db.clientes.filter((c) => coincide(c, q)).sort(porNombre)
  // con muchas clientas muestra las que rodean a la que está abierta
  const desde = Math.max(0, todas.findIndex((c) => c.id === activo) - 20)
  const filas = todas.slice(desde, desde + POR_VEZ)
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
    return db.clientes
      .filter((c) => coincide(c, q))
      .map((c) => {
        const turnos = grupo(db.turnos, 'clienteId', c.id)
        const paquetes = grupo(db.paquetes, 'clienteId', c.id).map((p) => resumenPaquete(db, p))
        const pendientes = paquetes.filter((r) => !r.finalizado).reduce((a, r) => a + (r.total - r.usadas), 0)
        const ultimo = turnos.filter((t) => t.estado === 'asistio')
          .map((t) => t.fecha).sort().pop()
        const proximo = turnos.filter((t) => t.fecha >= hoy() && (t.estado === 'reservado' || t.estado === 'confirmado'))
          .map((t) => t.fecha).sort()[0]
        return { c, saldo: saldoCliente(db, c.id), pendientes, ultimo, proximo }
      })
      .filter((r) => filtro === 'todos' || (filtro === 'deuda' ? r.saldo > 0 : r.pendientes > 0))
      .sort((a, b) => porNombre(a.c, b.c))
  }, [db, q, filtro])

  const [creando, setCreando] = useState(false)
  const [todos, setTodos] = useState(false)

  return (
    <section>
      <div className="dayhead">
        <h1>Clientes <small className="muted">({db.clientes.length})</small></h1>
        <button className="btn" onClick={() => setCreando(true)}>+ Cliente</button>
      </div>
      <div className="toolbar">
        <input className="search" aria-label="Buscar cliente" placeholder="Buscar por nombre o teléfono" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="seg compact">
          <button className={filtro === 'todos' ? 'on' : ''} aria-pressed={filtro === 'todos'} onClick={() => setFiltro('todos')}>Todos</button>
          <button className={filtro === 'deuda' ? 'on' : ''} aria-pressed={filtro === 'deuda'} onClick={() => setFiltro('deuda')}>Con deuda</button>
          <button className={filtro === 'pendientes' ? 'on' : ''} aria-pressed={filtro === 'pendientes'} onClick={() => setFiltro('pendientes')}>Sesiones pendientes</button>
        </div>
      </div>
      {filas.length === 0 ? (
        <p className="empty">{db.clientes.length === 0 ? 'Todavía no cargaste clientes. Se pueden crear desde acá o al dar un turno.' : 'Sin resultados.'}</p>
      ) : (
        <table className="table">
          <thead><tr><th>Nombre</th><th>Teléfono</th><th>Sesiones pendientes</th><th>Último</th><th>Próximo</th><th className="r">Saldo</th></tr></thead>
          <tbody>
            {filas.slice(0, todos ? undefined : POR_VEZ).map(({ c, saldo, pendientes, ultimo, proximo }) => (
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
      {filas.length > POR_VEZ && !todos && <div className="actions ver-todos"><button className="btn ghost" onClick={() => setTodos(true)}>Ver los {filas.length}</button></div>}
      {creando && <ClienteForm onClose={() => setCreando(false)} onAbrir={(id) => ir('clientes', id)} />}
    </section>
  )
}
