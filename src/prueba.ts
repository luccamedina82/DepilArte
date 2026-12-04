import { seed, usarNube } from './store'
import type { DB } from './types'

// Modo de prueba: se entra con admin / admin. Es una app vacía que guarda solo en ese navegador
// y nunca se conecta a la base real, así que esta clave no protege ni abre ningún dato.
const MARCA = 'depilarte-prueba'
const DATOS = 'depilarte-prueba-datos'

export const enPrueba = localStorage.getItem(MARCA) === 'si'

export const esClaveDePrueba = (usuario: string, clave: string) =>
  usuario.trim().toLowerCase() === 'admin' && clave.trim().toLowerCase() === 'admin'

export const vacia = (): DB => ({ ...seed(), servicios: [] })

export const entrarAPrueba = () => { localStorage.setItem(MARCA, 'si'); location.hash = ''; location.reload() }
export const salirDePrueba = () => { localStorage.removeItem(MARCA); location.hash = ''; location.reload() }

if (enPrueba) {
  let db = vacia()
  try { db = JSON.parse(localStorage.getItem(DATOS) ?? '') as DB } catch { /* primera vez */ }
  usarNube(db, (_, nueva) => localStorage.setItem(DATOS, JSON.stringify(nueva)))
}
