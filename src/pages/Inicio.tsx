import { CalendarDays, ChevronRight, Plus } from 'lucide-react'
import { useEffect, useState } from 'react'
import ListaTurnos from '../components/ListaTurnos'
import TurnoForm from '../components/TurnoForm'
import { deudaTurno, deudores, useDB } from '../store'
import type { Turno } from '../types'
import { addDays, fmtFechaLarga, hoy, lunesDe, money, toMin } from '../utils'

export default function Inicio() {
  const db = useDB()
  const [editando, setEditando] = useState<(Partial<Turno> & { fecha: string }) | null>(null)
  const [ahora, setAhora] = useState(() => new Date())
  useEffect(() => {
    const i = setInterval(() => setAhora(new Date()), 60_000)
    return () => clearInterval(i)
  }, [])

  const dia = hoy()
  const minuto = ahora.getHours() * 60 + ahora.getMinutes()
  const deHoy = db.turnos.filter((t) => t.fecha === dia && t.estado !== 'cancelado')
  // Quedan a la vista los que siguen y los que todavía hay que cerrar o cobrar.
  const terminado = (t: Turno) =>
    toMin(t.hora) + t.duracion < minuto && t.estado !== 'reservado' && t.estado !== 'confirmado' && deudaTurno(db, t) === 0
  const terminados = deHoy.filter(terminado)
  const siguen = deHoy.filter((t) => !terminados.includes(t))

  const hasta = addDays(dia, 14)
  const proximos = db.turnos.filter((t) => t.fecha > dia && t.fecha <= hasta && (t.estado === 'reservado' || t.estado === 'confirmado'))
  const dias = [...new Set(proximos.map((t) => t.fecha))].sort().slice(0, 5)

  const balance = [
    { nombre: 'Hoy', desde: dia },
    { nombre: 'Esta semana', desde: lunesDe(dia) },
    { nombre: 'Este mes', desde: dia.slice(0, 8) + '01' },
  ].map(({ nombre, desde }) => {
    const suma = (l: { fecha: string; monto: number }[]) => l.filter((x) => x.fecha >= desde && x.fecha <= dia).reduce((a, x) => a + x.monto, 0)
    return { nombre, cobrado: suma(db.pagos), gastos: suma(db.gastos) }
  })
  const deben = deudores(db)

  return (
    <section>
      <div className="dayhead">
        <h1>{fmtFechaLarga(dia)}</h1>
        <div className="stats"><span>{deHoy.length === 0 ? 'Sin turnos hoy' : `${deHoy.length} ${deHoy.length === 1 ? 'turno' : 'turnos'} hoy`}</span></div>
        <span className="grow" />
        <a className="btn ghost" href="#agenda"><CalendarDays size={18} aria-hidden /> Ver agenda</a>
        <button className="btn" onClick={() => setEditando({ fecha: dia })}><Plus size={18} aria-hidden /> Turno</button>
      </div>

      <div className="inicio">
        <div className="inicio-turnos">
          <h2>Turnos de hoy</h2>
          <ListaTurnos turnos={siguen} onEditar={setEditando} vacio={deHoy.length ? 'No queda nada pendiente por hoy.' : 'No hay turnos para hoy.'} />
          {terminados.length > 0 && (
            <details className="plegado">
              <summary>Ya terminados ({terminados.length})</summary>
              <ListaTurnos turnos={terminados} onEditar={setEditando} />
            </details>
          )}

          <h2>Próximos días</h2>
          {dias.length === 0 ? <p className="empty">No hay turnos en las próximas dos semanas.</p> : (
            <ul className="proximos">
              {dias.map((f) => {
                const ts = proximos.filter((t) => t.fecha === f).sort((a, b) => a.hora.localeCompare(b.hora))
                const sinConfirmar = ts.filter((t) => t.estado === 'reservado').length
                const nombres = ts.slice(0, 3).map((t) => `${t.hora} ${db.clientes.find((c) => c.id === t.clienteId)?.nombre ?? '¿?'}`).join(', ')
                return (
                  <li key={f}>
                    <a href={`#agenda/${f}`}>
                      <strong>{fmtFechaLarga(f)}</strong>
                      <span>
                        {ts.length} {ts.length === 1 ? 'turno' : 'turnos'}
                        {sinConfirmar > 0 && <span className="muted">, {sinConfirmar} sin confirmar</span>}
                        <small className="muted">{nombres}{ts.length > 3 ? '…' : ''}</small>
                      </span>
                      <ChevronRight size={18} aria-hidden />
                    </a>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <div className="inicio-plata">
          <div className="card">
            <div className="card-head"><h2>Balance</h2><a href="#caja">Ver caja</a></div>
            <table className="balance">
              <thead><tr><td /><th scope="col">Cobrado</th><th scope="col">Gastos</th><th scope="col">Queda</th></tr></thead>
              <tbody>
                {balance.map((b) => (
                  <tr key={b.nombre}><th scope="row">{b.nombre}</th><td>{money(b.cobrado)}</td><td>{money(b.gastos)}</td><td><strong>{money(b.cobrado - b.gastos)}</strong></td></tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="card">
            <div className="card-head"><h2>Te deben</h2>{deben.length > 0 && <strong className="debe">{money(deben.reduce((a, d) => a + d.saldo, 0))}</strong>}</div>
            {deben.length === 0 ? <p className="muted">Nadie debe nada.</p> : (
              <ul className="hist">
                {deben.slice(0, 5).map(({ c, saldo }) => <li key={c.id}><a href={`#clientes/${c.id}`}>{c.nombre}</a><strong>{money(saldo)}</strong></li>)}
                {deben.length > 5 && <li><a href="#caja">Ver los {deben.length}</a></li>}
              </ul>
            )}
          </div>
        </div>
      </div>

      {editando && <TurnoForm inicial={editando} onClose={() => setEditando(null)} />}
    </section>
  )
}
