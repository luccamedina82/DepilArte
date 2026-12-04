import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Apple, CalendarDays, Ellipsis, House, Settings, Tag, Users, Wallet, Zap } from 'lucide-react'
import Inicio from './pages/Inicio'
import Agenda from './pages/Agenda'
import Jornadas from './pages/Jornadas'
import Clientes from './pages/Clientes'
import Servicios from './pages/Servicios'
import Caja from './pages/Caja'
import Ajustes from './pages/Ajustes'
import { enPrueba, salirDePrueba } from './prueba'
import { useDB } from './store'

const TABS = [
  { id: 'inicio', label: 'Inicio', Icono: House },
  { id: 'agenda', label: 'Agenda', Icono: CalendarDays },
  { id: 'depilacion', label: 'Depilación', Icono: Zap },
  { id: 'nutricionista', label: 'Nutricionista', Icono: Apple },
  { id: 'clientes', label: 'Clientes', Icono: Users },
  { id: 'caja', label: 'Caja', Icono: Wallet },
  { id: 'servicios', label: 'Servicios', Icono: Tag },
  { id: 'ajustes', label: 'Ajustes', Icono: Settings },
] as const
type Tab = (typeof TABS)[number]['id']

/** Ruta simple por hash: #agenda, #clientes/<id>, … */
const leerHash = (): { tab: Tab; param?: string } => {
  const [tab, param] = location.hash.replace('#', '').split('/')
  return TABS.some((t) => t.id === tab) ? { tab: tab as Tab, param } : { tab: 'inicio' }
}

/** En el celular entran cuatro secciones a la vista; el resto va en "Más". */
const EN_MAS: Tab[] = ['depilacion', 'nutricionista', 'servicios', 'ajustes']

export const ir = (tab: Tab, param?: string) => {
  location.hash = param ? `${tab}/${param}` : tab
}

export default function App() {
  const db = useDB()
  const [ruta, setRuta] = useState(leerHash)
  const [menu, setMenu] = useState(false) // solo en celular

  const rutaRef = useRef(ruta)
  const alturas = useRef<Record<string, number>>({})
  const destino = useRef(0)

  useLayoutEffect(() => { window.scrollTo(0, destino.current) }, [ruta])

  useEffect(() => {
    history.scrollRestoration = 'manual'
    const on = () => {
      const nueva = leerHash()
      const anterior = rutaRef.current
      // Las fichas abren arriba; al volver de una, la lista queda donde estaba.
      if (!anterior.param) alturas.current[anterior.tab] = window.scrollY
      destino.current = !nueva.param && anterior.param ? alturas.current[nueva.tab] ?? 0 : 0
      rutaRef.current = nueva
      setRuta(nueva)
      setMenu(false)
    }
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  return (
    <div className="app">
      <header className="top">
        <div className="brand">{db.config.negocio}</div>
        {menu && <div className="cerrar-menu" onClick={() => setMenu(false)} />}
        <nav className={`tabs ${menu ? 'abierto' : ''}`} onKeyDown={(e) => e.key === 'Escape' && setMenu(false)}>
          {TABS.map((t) => (
            <a key={t.id} href={`#${t.id}`} className={`${ruta.tab === t.id ? 'on' : ''} ${EN_MAS.includes(t.id) ? 'en-mas' : ''}`} aria-current={ruta.tab === t.id ? 'page' : undefined}
              onClick={() => setMenu(false)}>
              <t.Icono size={20} strokeWidth={1.75} aria-hidden />
              <span>{t.label}</span>
            </a>
          ))}
          <button className={`boton-mas ${menu || EN_MAS.includes(ruta.tab) ? 'on' : ''}`} aria-expanded={menu} onClick={() => setMenu(!menu)}>
            <Ellipsis size={20} strokeWidth={1.75} aria-hidden />
            <span>Más</span>
          </button>
        </nav>
      </header>
      <main className="main">
        {enPrueba && <p className="prueba"><span>Modo de prueba: lo que cargues queda solo en este dispositivo.</span><button className="link" onClick={salirDePrueba}>Salir</button></p>}
        {ruta.tab === 'inicio' && <Inicio />}
        {ruta.tab === 'agenda' && <Agenda key={ruta.param} inicial={ruta.param} />}
        {ruta.tab === 'depilacion' && <Jornadas key="depilacion" titulo="Depilación definitiva" prefijo="depil" />}
        {ruta.tab === 'nutricionista' && <Jornadas key="nutricionista" titulo="Nutricionista" prefijo="nutri" profesional="Nutricionista" />}
        {ruta.tab === 'clientes' && <Clientes clienteId={ruta.param} />}
        {ruta.tab === 'caja' && <Caja />}
        {ruta.tab === 'servicios' && <Servicios />}
        {ruta.tab === 'ajustes' && <Ajustes />}
      </main>
    </div>
  )
}
