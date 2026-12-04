import { useSyncExternalStore } from 'react'
import type { Cliente, DB, Paquete, Servicio, Turno } from './types'
import { hoy, norm, toMin, uid } from './utils'

const KEY = 'depilarte-db-v1'

// Precios de promos tomados de la planilla de depilación (jueves 12 de marzo).
// El resto queda en $0 hasta que la dueña cargue los precios vigentes.
const servicioSeed = (nombre: string, categoria: string, duracion: number, precio = 0): Servicio => ({
  // id fijo: si dos dispositivos cargan los servicios iniciales, no se duplican
  id: norm(nombre).replace(/[^a-z0-9]+/g, '-'), nombre, categoria, duracion, precio, activo: true,
})

export const seed = (): DB => ({
  version: 2,
  config: {
    negocio: 'DepilArte',
    consultorios: ['Consultorio 1', 'Consultorio 2', 'Consultorio 3'],
    dias: [2, 3, 4, 5],
    horaInicio: 7,
    horaFin: 22,
    intervalo: 30,
  },
  clientes: [],
  servicios: [
    servicioSeed('Vela / Vela Velvet', 'Corporal', 40),
    servicioSeed('MIO / Mio Up', 'Corporal', 40),
    servicioSeed('Criolipólisis', 'Corporal', 60),
    servicioSeed('Electrodos', 'Corporal', 40),
    servicioSeed('Abdomen y flancos', 'Corporal', 40),
    servicioSeed('HIFU', 'Facial', 60),
    servicioSeed('Facial', 'Facial', 60),
    servicioSeed('Depilación – Promo 1', 'Depilación', 30, 26800),
    servicioSeed('Depilación – Promo 2', 'Depilación', 30),
    servicioSeed('Depilación – Promo 3', 'Depilación', 30, 34000),
    servicioSeed('Depilación – Promo 4', 'Depilación', 30, 39000),
    servicioSeed('Depilación – Promo 5', 'Depilación', 30, 42500),
    servicioSeed('Depilación – Promo 6', 'Depilación', 30, 53000),
    servicioSeed('Depilación – Rostro zona chica', 'Depilación', 20),
    servicioSeed('Consulta nutricional', 'Nutrición', 30),
  ],
  paquetes: [],
  turnos: [],
  pagos: [],
  gastos: [],
})

/** Actualiza datos guardados (o backups) de versiones anteriores. */
const migrar = (db: DB): DB =>
  db.version === 2 ? db : {
    ...db,
    version: 2,
    servicios: [...db.servicios, servicioSeed('Consulta nutricional', 'Nutrición', 30)],
  }

const load = (): DB => {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) return migrar(JSON.parse(raw) as DB)
  } catch { /* datos corruptos: arrancar de cero */ }
  return seed()
}

let state: DB = load()
const listeners = new Set<() => void>()

export const getDB = () => state

type Guardar = (antes: DB, ahora: DB) => void
let guardar: Guardar = (_, db) => localStorage.setItem(KEY, JSON.stringify(db))

/** Cambia los datos sin guardarlos (para lo que llega de la nube). */
export const recibir = (fn: (db: DB) => DB) => {
  state = fn(state)
  listeners.forEach((l) => l())
}

export const setDB = (fn: (db: DB) => DB) => {
  const antes = state
  recibir(fn)
  guardar(antes, state)
}

/** Pasa a guardar en la nube en vez de en este navegador. */
export const usarNube = (db: DB, fn: Guardar) => {
  guardar = fn
  recibir(() => db)
}

export const replaceDB = (db: DB) => setDB(() => migrar(db))

export const useDB = () =>
  useSyncExternalStore(
    (l) => { listeners.add(l); return () => listeners.delete(l) },
    () => state,
  )

// ---------- helpers genéricos ----------
type Coleccion = 'clientes' | 'servicios' | 'paquetes' | 'turnos' | 'pagos' | 'gastos'

export function upsert<K extends Coleccion>(col: K, item: DB[K][number]) {
  setDB((db) => {
    const list = db[col] as { id: string }[]
    const i = list.findIndex((x) => x.id === (item as { id: string }).id)
    const next = i >= 0 ? list.map((x, j) => (j === i ? item : x)) : [...list, item]
    return { ...db, [col]: next }
  })
}

export function remove(col: Coleccion, id: string) {
  setDB((db) => ({ ...db, [col]: (db[col] as { id: string }[]).filter((x) => x.id !== id) }))
}

export const nuevoCliente = (nombre: string, telefono = ''): Cliente => ({
  id: uid(), nombre: nombre.trim(), telefono, creado: hoy(),
})

// ---------- reglas de negocio ----------

/** Sesiones usadas de un servicio dentro de un paquete (turnos con asistencia). */
export const sesionesUsadas = (db: DB, paqueteId: string, servicioId: string) =>
  db.turnos.filter(
    (t) => t.paqueteId === paqueteId && t.servicioId === servicioId && t.estado === 'asistio',
  )

/** Sesiones reservadas a futuro (aún no realizadas) dentro de un paquete. */
export const sesionesReservadas = (db: DB, paqueteId: string, servicioId: string) =>
  db.turnos.filter(
    (t) => t.paqueteId === paqueteId && t.servicioId === servicioId &&
      (t.estado === 'reservado' || t.estado === 'confirmado'),
  )

export const resumenPaquete = (db: DB, p: Paquete) => {
  const items = p.items.map((it) => {
    const usadas = sesionesUsadas(db, p.id, it.servicioId).length
    const reservadas = sesionesReservadas(db, p.id, it.servicioId).length
    return { ...it, usadas, reservadas, restantes: Math.max(0, it.sesiones - usadas) }
  })
  const total = items.reduce((a, i) => a + i.sesiones, 0)
  const usadas = items.reduce((a, i) => a + i.usadas, 0)
  const finalizado = p.cerrado || usadas >= total
  return { items, total, usadas, finalizado }
}

/** Paquetes activos de un cliente que incluyen el servicio y tienen sesiones libres. */
export const paquetesDisponibles = (db: DB, clienteId: string, servicioId: string, turnoId?: string) =>
  db.paquetes.filter((p) => {
    if (p.clienteId !== clienteId || p.cerrado) return false
    const it = p.items.find((i) => i.servicioId === servicioId)
    if (!it) return false
    const ocupadas = db.turnos.filter(
      (t) => t.id !== turnoId && t.paqueteId === p.id && t.servicioId === servicioId &&
        t.estado !== 'cancelado' && t.estado !== 'ausente',
    ).length
    return ocupadas < it.sesiones
  })

export interface Deuda {
  paqueteId?: string
  turnoId?: string
  fecha: string
  monto: number // lo que falta pagar
}

/**
 * Qué debe un cliente, paquete por paquete y turno por turno. El saldo es siempre la suma de esas deudas
 * (negativo si tiene plata a favor). La plata sin destino, o de más, cubre primero la deuda más vieja.
 */
export const cuentaCliente = (db: DB, clienteId: string) => {
  const turnos = db.turnos.filter((t) => t.clienteId === clienteId && !t.paqueteId)
  const deudas: Deuda[] = [
    ...db.paquetes.filter((p) => p.clienteId === clienteId).map((p) => ({ paqueteId: p.id, fecha: p.fecha, monto: p.precio })),
    ...turnos.filter((t) => t.estado === 'asistio').map((t) => ({ turnoId: t.id, fecha: t.fecha, monto: t.precio || 0 })),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha))

  let favor = 0
  for (const p of db.pagos) {
    if (p.clienteId !== clienteId) continue
    const d = deudas.find((x) => (p.paqueteId ? x.paqueteId === p.paqueteId : !!p.turnoId && x.turnoId === p.turnoId))
    if (d) d.monto -= p.monto
    // la seña de un turno que todavía no se hizo queda guardada para ese turno
    else if (p.paqueteId || !turnos.some((t) => t.id === p.turnoId && (t.estado === 'reservado' || t.estado === 'confirmado'))) favor += p.monto
  }
  for (const d of deudas) if (d.monto < 0) { favor -= d.monto; d.monto = 0 }
  for (const d of deudas) {
    const cubre = Math.min(favor, d.monto)
    d.monto -= cubre
    favor -= cubre
  }
  const pendientes = deudas.filter((d) => d.monto > 0)
  return { deudas: pendientes, saldo: pendientes.reduce((a, d) => a + d.monto, 0) - favor }
}

export const saldoCliente = (db: DB, clienteId: string) => cuentaCliente(db, clienteId).saldo

/** Lo que falta pagar de un turno ya hecho o, si es parte de un paquete, de ese paquete. */
export const deudaTurno = (db: DB, t: Turno) =>
  t.estado !== 'asistio' ? 0
    : cuentaCliente(db, t.clienteId).deudas.find((d) => (t.paqueteId ? d.paqueteId === t.paqueteId : d.turnoId === t.id))?.monto ?? 0

/** Clientes que deben, del que más debe al que menos. */
export const deudores = (db: DB) =>
  db.clientes.map((c) => ({ c, saldo: saldoCliente(db, c.id) })).filter((x) => x.saldo > 0).sort((a, b) => b.saldo - a.saldo)

/** Turno que se superpone en el mismo consultorio (o con la misma profesional). */
export const conflicto = (db: DB, t: Turno) => {
  const ini = toMin(t.hora)
  const fin = ini + t.duracion
  return db.turnos.find((o) => {
    if (o.id === t.id || o.fecha !== t.fecha || o.estado === 'cancelado') return false
    const mismoLugar = o.consultorio === t.consultorio
    const mismaProf = !!t.profesional && !!o.profesional &&
      o.profesional.trim().toLowerCase() === t.profesional.trim().toLowerCase()
    if (!mismoLugar && !mismaProf) return false
    const oi = toMin(o.hora)
    return ini < oi + o.duracion && oi < fin
  })
}
