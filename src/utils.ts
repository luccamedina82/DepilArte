export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4)

const pad = (n: number) => String(n).padStart(2, '0')

export const toISO = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
export const hoy = () => toISO(new Date())

export const parseISO = (s: string) => {
  const [y, m, d] = s.split('-').map(Number)
  return new Date(y, m - 1, d)
}

export const addDays = (s: string, n: number) => {
  const d = parseISO(s)
  d.setDate(d.getDate() + n)
  return toISO(d)
}

/** Lunes de la semana de esa fecha. */
export const lunesDe = (s: string) => addDays(s, -((parseISO(s).getDay() + 6) % 7))

export const DIAS = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado']
export const DIAS_CORTO = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb']
const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic']

export const fmtFecha = (s: string) => {
  if (!s) return ''
  const d = parseISO(s)
  return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`
}
export const fmtFechaLarga = (s: string) => {
  const d = parseISO(s)
  return `${DIAS[d.getDay()]} ${d.getDate()} ${MESES[d.getMonth()]}`
}

export const money = (n: number) =>
  '$' + Math.round(n || 0).toLocaleString('es-AR')

export const toMin = (hhmm: string) => {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + (m || 0)
}
export const fromMin = (m: number) => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`

export const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim()

export const waLink = (telefono: string, texto: string) => {
  let t = telefono.replace(/\D/g, '')
  if (t.startsWith('0')) t = t.slice(1)
  if (!t.startsWith('54')) t = '549' + t
  return `https://wa.me/${t}?text=${encodeURIComponent(texto)}`
}

/** Busca por nombre (sin importar acentos) o por teléfono (con o sin guiones). */
export const coincide = (c: { nombre: string; telefono: string }, busqueda: string) => {
  const n = norm(busqueda)
  const numeros = n.replace(/\D/g, '')
  return norm(c.nombre).includes(n) || (!!numeros && !/[a-z]/.test(n) && c.telefono.replace(/\D/g, '').includes(numeros))
}
