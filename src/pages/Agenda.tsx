import { ChevronLeft, ChevronRight } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import ListaTurnos from '../components/ListaTurnos'
import TurnoForm, { ESTADOS } from '../components/TurnoForm'
import { useDB } from '../store'
import type { EstadoTurno, Turno } from '../types'
import { addDays, DIAS_CORTO, fmtFechaLarga, fromMin, hoy, lunesDe, money, parseISO, toMin } from '../utils'

const PX_POR_MIN = 1.6

const minutoActual = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes() }

/** Reparte el ancho solo entre los turnos que se pisan entre sí. */
function carriles(turnos: Turno[]) {
  const orden = [...turnos].sort((a, b) => toMin(a.hora) - toMin(b.hora))
  const pos = new Map<string, { lane: number; total: number }>()
  let grupo: string[] = []
  let fines: number[] = []
  const cerrar = () => {
    grupo.forEach((id) => { pos.get(id)!.total = fines.length })
    grupo = []
    fines = []
  }
  for (const t of orden) {
    const ini = toMin(t.hora)
    if (fines.every((f) => f <= ini)) cerrar()
    let i = fines.findIndex((f) => f <= ini)
    if (i === -1) i = fines.length
    fines[i] = ini + t.duracion
    grupo.push(t.id)
    pos.set(t.id, { lane: i, total: 1 })
  }
  cerrar()
  return pos
}

export default function Agenda({ inicial }: { inicial?: string }) {
  const db = useDB()
  const { config } = db
  const [fecha, setFecha] = useState(() => {
    if (inicial && /^\d{4}-\d\d-\d\d$/.test(inicial)) return inicial
    let d = hoy()
    for (let i = 0; i < 7 && !config.dias.includes(parseISO(d).getDay()); i++) d = addDays(d, 1)
    return d
  })
  const [celular] = useState(() => matchMedia('(max-width: 767px)').matches)
  const [vista, setVista] = useState<'grilla' | 'lista'>(celular ? 'lista' : 'grilla')
  const [editando, setEditando] = useState<(Partial<Turno> & { fecha: string }) | null>(null)

  const grilla = useRef<HTMLDivElement>(null)
  const [ahora, setAhora] = useState(minutoActual)
  useEffect(() => {
    const i = setInterval(() => setAhora(minutoActual()), 60_000)
    return () => clearInterval(i)
  }, [])

  // Al cambiar de día, la grilla arranca en la hora actual o en el primer turno.
  useEffect(() => {
    const horas = db.turnos.filter((t) => t.fecha === fecha && t.estado !== 'cancelado').map((t) => toMin(t.hora))
    const desde = fecha === hoy() ? minutoActual() - 60 : horas.length ? Math.min(...horas) - 30 : config.horaInicio * 60
    grilla.current?.scrollTo({ top: Math.max(0, desde - config.horaInicio * 60) * PX_POR_MIN })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fecha, vista])

  // Semana (lunes a domingo) que contiene la fecha, filtrada a los días de atención o con turnos.
  const semana = useMemo(() => {
    const lunes = lunesDe(fecha)
    return Array.from({ length: 7 }, (_, i) => addDays(lunes, i))
      .filter((f) => config.dias.includes(parseISO(f).getDay()) || f === fecha ||
        db.turnos.some((t) => t.fecha === f && t.estado !== 'cancelado'))
  }, [fecha, config.dias, db.turnos])

  const delDia = db.turnos.filter((t) => t.fecha === fecha)
  const activos = delDia.filter((t) => t.estado !== 'cancelado')
  const cliente = (id: string) => db.clientes.find((c) => c.id === id)
  const servicio = (id: string) => db.servicios.find((s) => s.id === id)

  const inicio = config.horaInicio * 60
  const fin = config.horaFin * 60
  const filas: number[] = []
  for (let m = inicio; m < fin; m += config.intervalo) filas.push(m)

  const previsto = activos.filter((t) => !t.paqueteId).reduce((a, t) => a + (t.precio || 0), 0)
  const contar = (e: EstadoTurno) => delDia.filter((t) => t.estado === e).length

  const elegirFecha = <input type="date" className="date-jump" aria-label="Ir a otra fecha" value={fecha} onChange={(e) => e.target.value && setFecha(e.target.value)} />

  return (
    <section className="agenda">
      <div className="toolbar">
        <button className="btn ghost small" onClick={() => setFecha(addDays(fecha, -7))} aria-label="Semana anterior"><ChevronLeft size={20} aria-hidden /></button>
        <div className="week llena">
          {semana.map((f) => {
            const d = parseISO(f)
            const n = db.turnos.filter((t) => t.fecha === f && t.estado !== 'cancelado').length
            return (
              <button key={f} className={`day ${f === fecha ? 'on' : ''} ${f === hoy() ? 'today' : ''}`} onClick={() => setFecha(f)}>
                <span>{DIAS_CORTO[d.getDay()]}</span>
                <strong>{d.getDate()}</strong>
                {n > 0 && <em>{n}</em>}
              </button>
            )
          })}
        </div>
        <button className="btn ghost small" onClick={() => setFecha(addDays(fecha, 7))} aria-label="Semana siguiente"><ChevronRight size={20} aria-hidden /></button>
        {!celular && elegirFecha}
      </div>

      <div className="dayhead">
        <h1>{fmtFechaLarga(fecha)}</h1>
        {celular && elegirFecha}
        <div className="stats">
          <span>{activos.length} {activos.length === 1 ? 'turno' : 'turnos'}</span>
          <span className="st-confirmado">{contar('confirmado')} {contar('confirmado') === 1 ? 'confirmado' : 'confirmados'}</span>
          <span className="st-asistio">{contar('asistio')} {contar('asistio') === 1 ? 'asistió' : 'asistieron'}</span>
          {contar('ausente') > 0 && <span className="st-ausente">{contar('ausente')} {contar('ausente') === 1 ? 'no vino' : 'no vinieron'}</span>}
          {previsto > 0 && <span>Sueltos: {money(previsto)}</span>}
        </div>
        <span className="grow" />
        <div className="seg compact">
          <button className={vista === 'grilla' ? 'on' : ''} aria-pressed={vista === 'grilla'} onClick={() => setVista('grilla')}>Grilla</button>
          <button className={vista === 'lista' ? 'on' : ''} aria-pressed={vista === 'lista'} onClick={() => setVista('lista')}>Lista</button>
        </div>
        <button className="btn" onClick={() => setEditando({ fecha })}>+ Turno</button>
      </div>

      {vista === 'grilla' ? (
        <div className="grid-wrap" ref={grilla}>
          <div className="grid" style={{ gridTemplateColumns: `60px repeat(${config.consultorios.length}, minmax(130px, 1fr))` }}>
            <div className="gh esquina" />
            {config.consultorios.map((c) => <div key={c} className="gh">{c}</div>)}

            <div className="times" style={{ height: (fin - inicio) * PX_POR_MIN }}>
              {filas.map((m) => (
                <div key={m} className="time" style={{ top: (m - inicio) * PX_POR_MIN }}>{m % 60 === 0 ? fromMin(m) : ''}</div>
              ))}
            </div>

            {config.consultorios.map((_, ci) => {
              const col = delDia.filter((t) => t.consultorio === ci + 1)
              const pos = carriles(col.filter((t) => t.estado !== 'cancelado'))
              const posCancelados = carriles(col.filter((t) => t.estado === 'cancelado'))
              return (
                <div key={ci} className="col" style={{ height: (fin - inicio) * PX_POR_MIN }}>
                  {filas.map((m) => (
                    <button
                      key={m}
                      className={`slot ${m % 60 === 0 ? 'hour' : ''}`}
                      style={{ top: (m - inicio) * PX_POR_MIN, height: config.intervalo * PX_POR_MIN }}
                      onClick={() => setEditando({ fecha, hora: fromMin(m), consultorio: ci + 1 })}
                      aria-label={`Nuevo turno ${fromMin(m)} ${config.consultorios[ci]}`}
                    />
                  ))}
                  {fecha === hoy() && ahora >= inicio && ahora < fin && <div className="ahora" style={{ top: (ahora - inicio) * PX_POR_MIN }} />}
                  {col.map((t) => {
                    const top = (toMin(t.hora) - inicio) * PX_POR_MIN
                    const cancel = t.estado === 'cancelado'
                    const { lane: l, total } = pos.get(t.id) ?? { lane: 0, total: 1 }
                    const w = 100 / total
                    return (
                      <button
                        key={t.id}
                        className={`turno st-${t.estado} ${t.duracion < 30 ? 'corto' : ''}`}
                        style={{
                          top, height: Math.max(22, t.duracion * PX_POR_MIN - 2),
                          // el cancelado queda angosto, a la derecha, para poder dar otro turno en ese hueco
                          ...(cancel ? { right: (posCancelados.get(t.id)?.lane ?? 0) * 30 } : { left: `${l * w}%`, width: `calc(${w}% - 4px)` }),
                        }}
                        onClick={() => setEditando(t)}
                        title={`${t.hora} ${cliente(t.clienteId)?.nombre ?? ''} — ${servicio(t.servicioId)?.nombre ?? ''} (${ESTADOS.find((e) => e.id === t.estado)?.label})`}
                      >
                        <span className="t-n"><span className="t-h">{t.hora}</span> {cliente(t.clienteId)?.nombre ?? '¿?'}</span>
                        <span className="t-s">{servicio(t.servicioId)?.nombre}{t.profesional ? ` · ${t.profesional}` : ''}</span>
                      </button>
                    )
                  })}
                </div>
              )
            })}
          </div>
        </div>
      ) : (
        <ListaTurnos turnos={delDia} onEditar={setEditando} />
      )}

      {editando && <TurnoForm inicial={editando} onClose={() => setEditando(null)} />}
    </section>
  )
}
