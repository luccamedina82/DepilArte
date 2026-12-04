import { createClient } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'
import { confirmar, informar } from './components/Dialogos'
import { enPrueba } from './prueba'
import { getDB, recibir, seed, setDB, usarNube } from './store'
import type { Config, DB } from './types'

const url = import.meta.env.VITE_SUPABASE_URL
const clave = import.meta.env.VITE_SUPABASE_KEY
export const supabase = url && clave && !enPrueba ? createClient(url, clave) : null
export const enNube = !!supabase

const LISTAS = ['clientes', 'servicios', 'paquetes', 'turnos', 'pagos', 'gastos'] as const
const PAGINA = 1000 // máximo de filas por consulta en Supabase
const LOTE = 500
const ESPERA_MS = 20_000

interface Fila {
  coleccion: string
  id: string
  datos: unknown
  borrado: boolean
}
type FilaNube = Fila & { actualizado: string }
const claveDe = (f: Fila) => `${f.coleccion}/${f.id}`

// ---------- DB de la app <-> filas ----------

const cambios = (antes: DB, ahora: DB): Fila[] => {
  const filas: Fila[] = []
  if (antes.config !== ahora.config) filas.push({ coleccion: 'config', id: 'config', datos: ahora.config, borrado: false })
  for (const coleccion of LISTAS) {
    if (antes[coleccion] === ahora[coleccion]) continue
    const viejos = new Map<string, unknown>(antes[coleccion].map((x) => [x.id, x]))
    for (const x of ahora[coleccion]) {
      if (viejos.get(x.id) !== x) filas.push({ coleccion, id: x.id, datos: x, borrado: false })
      viejos.delete(x.id)
    }
    for (const [id, datos] of viejos) filas.push({ coleccion, id, datos, borrado: true })
  }
  return filas
}

const aplicar = (db: DB, filas: Fila[]): DB => {
  const nueva = { ...db }
  for (const f of filas) if (f.coleccion === 'config') nueva.config = f.datos as Config
  for (const col of LISTAS) {
    const propias = filas.filter((f) => f.coleccion === col)
    if (!propias.length) continue
    const mapa = new Map<string, unknown>(db[col].map((x) => [x.id, x]))
    for (const f of propias) f.borrado ? mapa.delete(f.id) : mapa.set(f.id, f.datos)
    Object.assign(nueva, { [col]: [...mapa.values()] })
  }
  return nueva
}

// ---------- cambios que todavía no llegaron a la nube ----------

let pendientes = new Map<string, Fila>()
let dondePendientes = ''
let usuarioActual = ''

// ponytail: una sola copia por usuario; dos pestañas sin conexión a la vez se pisan.
const recordarPendientes = () => {
  try {
    if (pendientes.size) localStorage.setItem(dondePendientes, JSON.stringify([...pendientes.values()]))
    else localStorage.removeItem(dondePendientes)
  } catch { /* sin espacio: siguen en memoria y se envían igual */ }
}

const anotar = (antes: DB, ahora: DB) => {
  for (const f of cambios(antes, ahora)) pendientes.set(claveDe(f), f)
  recordarPendientes()
  programar(600)
}

// ---------- copia en el dispositivo: al abrir se baja solo lo nuevo ----------

const COPIA = 'depilarte-copia-1' // cambiar el número si cambia la forma de los datos
const DIA_MS = 86_400_000
interface Copia { ultimo: number; completa: number; db: DB }

let completa = 0 // cuándo se bajó todo por última vez
let copiado: DB | null = null
let copiadoEn = 0

const leerCopia = async (usuario: string): Promise<Copia | null> => {
  try {
    const r = await (await caches.open(COPIA)).match(`/${usuario}`)
    const copia = r ? await r.json() as Copia : null
    // una vez por semana se baja todo de nuevo, por si algo quedó distinto
    return copia && Date.now() - copia.completa < 7 * DIA_MS ? copia : null
  } catch { return null }
}

/** Solo se copia lo que ya está en la nube; los cambios sin enviar se guardan aparte. */
const guardarCopia = async () => {
  const db = getDB()
  if (!usuarioActual || pendientes.size || db === copiado || (!document.hidden && Date.now() - copiadoEn < 5 * 60_000)) return
  copiado = db
  copiadoEn = Date.now()
  try {
    await (await caches.open(COPIA)).put(`/${usuarioActual}`, new Response(JSON.stringify({ ultimo, completa, db } satisfies Copia)))
  } catch { /* sin espacio o sin permiso: la próxima vez se baja todo */ }
}

/** Al cerrar sesión no quedan datos de clientes en el dispositivo. */
export const borrarCopia = async () => {
  usuarioActual = ''
  try { await caches.delete(COPIA) } catch { /* no había copia */ }
}

// ---------- sincronización: primero enviar, después traer, nunca a la vez ----------

const vistos = new Map<string, string>()
let ultimo = 0

const enviar = async () => {
  while (pendientes.size) {
    const lote = [...pendientes.values()].slice(0, LOTE)
    const { error } = await supabase!.from('registros').upsert(lote).abortSignal(AbortSignal.timeout(20_000))
    if (error) throw error
    // si se volvió a editar mientras viajaba, queda pendiente la versión nueva
    for (const f of lote) if (pendientes.get(claveDe(f)) === f) pendientes.delete(claveDe(f))
    recordarPendientes()
  }
}

const traer = async (): Promise<Fila[]> => {
  const filas: FilaNube[] = []
  // 30 s de margen por cambios que se estaban guardando durante la consulta anterior
  const desde = new Date(Math.max(0, ultimo - 30_000)).toISOString()
  for (let i = 0; ; i += PAGINA) {
    const { data, error } = await supabase!.from('registros')
      .select('coleccion,id,datos,borrado,actualizado')
      .gt('actualizado', desde)
      .order('creado').order('coleccion').order('id')
      .range(i, i + PAGINA - 1)
      .abortSignal(AbortSignal.timeout(20_000))
    if (error) throw error
    filas.push(...data)
    if (data.length < PAGINA) break
  }
  return filas.filter((f) => {
    const k = claveDe(f)
    if (pendientes.has(k) || vistos.get(k) === f.actualizado) return false
    vistos.set(k, f.actualizado)
    ultimo = Math.max(ultimo, Date.parse(f.actualizado))
    return true
  })
}

let reloj: ReturnType<typeof setTimeout> | undefined
let enCurso: Promise<void> | null = null

const programar = (ms: number) => {
  clearTimeout(reloj)
  reloj = setTimeout(sincronizar, ms)
}

const sincronizar = () =>
  enCurso ??= (async () => {
    let fallo = false
    try {
      await enviar()
      const filas = await traer()
      if (filas.length) recibir((db) => aplicar(db, filas))
      void guardarCopia()
    } catch (e) {
      console.error('No se pudo sincronizar', e)
      fallo = true
    }
    enCurso = null
    avisar(fallo)
    if (fallo) programar(5_000)
    else if (pendientes.size) programar(600)
    else if (!document.hidden) programar(ESPERA_MS)
  })()

let conProblema = false
const oyentes = new Set<() => void>()
const avisar = (v: boolean) => { conProblema = v; oyentes.forEach((l) => l()) }

/** true mientras no se puede guardar ni traer cambios. */
export const useProblemaDeConexion = () =>
  useSyncExternalStore((l) => { oyentes.add(l); return () => oyentes.delete(l) }, () => conProblema)

// ---------- entrada y salida ----------

const cargar = async (usuario: string): Promise<'listo' | 'sin-permiso'> => {
  const { data, error } = await supabase!.from('miembros').select('user_id').eq('user_id', usuario)
    .abortSignal(AbortSignal.timeout(20_000))
  if (error) throw error
  if (!data.length) { await borrarCopia(); return 'sin-permiso' }

  dondePendientes = `depilarte-pendientes-${usuario}`
  try {
    const previos = JSON.parse(localStorage.getItem(dondePendientes) ?? '[]') as Fila[]
    pendientes = new Map(previos.map((f) => [claveDe(f), f]))
  } catch { /* copia ilegible: se sigue con lo que hay en la nube */ }

  usuarioActual = usuario
  const copia = await leerCopia(usuario)
  vistos.clear()
  ultimo = copia ? copia.ultimo - DIA_MS : 0 // un día de margen: repetir filas no cambia nada
  completa = copia?.completa ?? Date.now()
  const filas = await traer()
  ultimo = Math.max(ultimo, copia?.ultimo ?? 0)
  const inicial = seed()
  const base = copia?.db ?? { ...inicial, servicios: [] }
  usarNube(aplicar(base, [...filas, ...pendientes.values()]), anotar)
  // primera vez: la nube no tiene nada, se cargan los servicios y la configuración iniciales
  if (!copia && !filas.length && !pendientes.size) setDB(() => ({ ...inicial, config: { ...inicial.config } }))

  void guardarCopia()
  programar(pendientes.size ? 0 : ESPERA_MS)
  // al volver a la app trae lo nuevo; al salir manda lo que falte
  document.addEventListener('visibilitychange', () => programar(0))
  window.addEventListener('online', () => programar(0))
  return 'listo'
}

let carga: { usuario: string; resultado: ReturnType<typeof cargar> } | null = null

/** Carga los datos una sola vez por sesión; si falla o no hay permiso se puede reintentar. */
export const iniciar = (usuario: string) => {
  if (carga && carga.usuario !== usuario) location.reload() // entró otra persona en otra pestaña
  if (!carga) {
    const resultado = cargar(usuario)
    carga = { usuario, resultado }
    const olvidar = () => { carga = null }
    resultado.then((r) => { if (r !== 'listo') olvidar() }, olvidar)
  }
  return carga.resultado
}

export const salir = async () => {
  await enCurso
  if (pendientes.size) await sincronizar()
  if (pendientes.size && !await confirmar('Hay cambios sin guardar en la nube', { texto: 'Se van a enviar la próxima vez que entres en este dispositivo.', si: 'Cerrar sesión igual' })) return
  const { error } = await supabase!.auth.signOut({ scope: 'local' })
  if (error) informar('No se pudo cerrar la sesión', 'Revisá la conexión y probá de nuevo.')
}
