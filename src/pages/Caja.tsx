import { X, ChevronLeft, ChevronRight } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ir } from '../App'
import { notificar } from '../components/Dialogos'
import { deudores as listarDeudores, remove, upsert, useDB } from '../store'
import { addDays, fmtFecha, fmtFechaLarga, hoy, lunesDe, money, uid } from '../utils'

type Rango = 'dia' | 'semana' | 'mes'

export default function Caja() {
  const db = useDB()
  const [fecha, setFecha] = useState(hoy())
  const [rango, setRango] = useState<Rango>('dia')
  const [concepto, setConcepto] = useState('')
  const [monto, setMonto] = useState('')
  const [error, setError] = useState('')

  const [desde, hasta] = useMemo(() => {
    if (rango === 'dia') return [fecha, fecha]
    if (rango === 'mes') {
      const ini = fecha.slice(0, 8) + '01'
      const fin = addDays(addDays(ini, 32).slice(0, 8) + '01', -1)
      return [ini, fin]
    }
    const lunes = lunesDe(fecha)
    return [lunes, addDays(lunes, 6)]
  }, [fecha, rango])

  const enRango = (f: string) => f >= desde && f <= hasta
  const pagos = db.pagos.filter((p) => enRango(p.fecha)).sort((a, b) => a.fecha.localeCompare(b.fecha))
  const gastos = db.gastos.filter((g) => enRango(g.fecha))
  const efectivo = pagos.filter((p) => p.medio === 'efectivo').reduce((a, p) => a + p.monto, 0)
  const transf = pagos.filter((p) => p.medio === 'transferencia').reduce((a, p) => a + p.monto, 0)
  const totalGastos = gastos.reduce((a, g) => a + g.monto, 0)
  const turnos = db.turnos.filter((t) => enRango(t.fecha))
  const asistieron = turnos.filter((t) => t.estado === 'asistio').length
  const ausentes = turnos.filter((t) => t.estado === 'ausente').length

  const deudores = listarDeudores(db)

  const nombre = (id: string) => db.clientes.find((c) => c.id === id)?.nombre ?? '¿?'

  const agregarGasto = () => {
    const m = Number(monto)
    if (!concepto.trim() || !(m > 0)) return setError('Escribí el concepto y el monto.')
    setError('')
    upsert('gastos', { id: uid(), fecha: rango === 'dia' ? fecha : hoy(), concepto: concepto.trim(), monto: m })
    setConcepto(''); setMonto('')
  }

  const mover = (n: number) => setFecha(rango === 'dia' ? addDays(fecha, n) : rango === 'semana' ? addDays(fecha, 7 * n) : addDays(fecha.slice(0, 8) + '15', 30 * n))

  return (
    <section>
      <div className="toolbar">
        <div className="seg compact">
          {(['dia', 'semana', 'mes'] as Rango[]).map((r) => (
            <button key={r} className={rango === r ? 'on' : ''} aria-pressed={rango === r} onClick={() => setRango(r)}>{r === 'dia' ? 'Día' : r === 'semana' ? 'Semana' : 'Mes'}</button>
          ))}
        </div>
        <button className="btn ghost small" onClick={() => mover(-1)} aria-label="Anterior"><ChevronLeft size={20} aria-hidden /></button>
        <input type="date" aria-label="Fecha" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />
        <button className="btn ghost small" onClick={() => mover(1)} aria-label="Siguiente"><ChevronRight size={20} aria-hidden /></button>
      </div>

      <div className="dayhead">
        <h1>{rango === 'dia' ? fmtFechaLarga(fecha) : `${fmtFecha(desde)} al ${fmtFecha(hasta)}`}</h1>
      </div>

      <dl className="resumen">
        <div><dt>Efectivo</dt><dd>{money(efectivo)}</dd></div>
        <div><dt>Transferencia</dt><dd>{money(transf)}</dd></div>
        <div><dt>Gastos</dt><dd>{totalGastos > 0 ? '−' : ''}{money(totalGastos)}</dd></div>
        <div className="total"><dt>Neto</dt><dd>{money(efectivo + transf - totalGastos)}</dd></div>
        <div><dt>Asistencias</dt><dd>{asistieron}{ausentes > 0 && <small> y {ausentes} {ausentes === 1 ? 'falta' : 'faltas'}</small>}</dd></div>
      </dl>

      <div className="cols caja">
        <div className="card">
          <h3>Cobros</h3>
          {pagos.length === 0 && <p className="muted">Sin cobros en este período.</p>}
          <ul className="hist">
            {pagos.map((p) => (
              <li key={p.id}>
                {rango !== 'dia' && <span>{fmtFecha(p.fecha)}</span>}
                <button className="link" onClick={() => ir('clientes', p.clienteId)}>{nombre(p.clienteId)}</button>
                <span className="muted">{p.medio === 'efectivo' ? 'Efectivo' : 'Transf.'}{p.nota ? ` · ${p.nota}` : ''}</span>
                <strong>{money(p.monto)}</strong>
              </li>
            ))}
          </ul>
        </div>

        <div className="card">
          <h3>Gastos</h3>
          <p className="muted small">Alquiler de máquina, pago a operadora, insumos, etc.</p>
          <form className="row tight" onSubmit={(e) => { e.preventDefault(); agregarGasto() }}>
            <input aria-label="Concepto del gasto" placeholder="Concepto" value={concepto} onChange={(e) => setConcepto(e.target.value)} list="conceptos" />
            <input className="num" type="number" aria-label="Monto del gasto" placeholder="Monto" value={monto} onChange={(e) => setMonto(e.target.value)} />
            <button className="btn small">Agregar</button>
          </form>
          {error && <p className="error" role="alert">{error}</p>}
          <datalist id="conceptos">
            {[...new Set(['Alquiler máquina', 'Pago operadora', 'Insumos', ...db.gastos.map((g) => g.concepto)])].map((c) => <option key={c} value={c} />)}
          </datalist>
          <ul className="hist">
            {gastos.map((g) => (
              <li key={g.id}>
                {rango !== 'dia' && <span>{fmtFecha(g.fecha)}</span>}
                <span>{g.concepto}</span>
                <strong>−{money(g.monto)}</strong>
                <button className="icon" aria-label={`Borrar ${g.concepto}`} onClick={() => { remove('gastos', g.id); notificar(`${g.concepto} borrado`, () => upsert('gastos', g)) }}><X size={18} aria-hidden /></button>
              </li>
            ))}
          </ul>
        </div>

      <div className="card">
        <h3>Clientes que deben <small className="muted">(total {money(deudores.reduce((a, d) => a + d.saldo, 0))})</small></h3>
        {deudores.length === 0 && <p className="muted">Nadie debe nada.</p>}
        <ul className="hist">
          {deudores.map(({ c, saldo }) => (
            <li key={c.id}>
              <button className="link" onClick={() => ir('clientes', c.id)}>{c.nombre}</button>
              <span className="grow" />
              <strong className="debe">{money(saldo)}</strong>
            </li>
          ))}
        </ul>
      </div>
      </div>
    </section>
  )
}
