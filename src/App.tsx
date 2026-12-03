import { useEffect, useState } from 'react'
import { Apple, CalendarDays, Settings, Tag, Users, Wallet, Zap } from 'lucide-react'
import Agenda from './pages/Agenda'
import Jornadas from './pages/Jornadas'
import Clientes from './pages/Clientes'
import Servicios from './pages/Servicios'
import Caja from './pages/Caja'
import Ajustes from './pages/Ajustes'
import { useDB } from './store'

const TABS = [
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
  return TABS.some((t) => t.id === tab) ? { tab: tab as Tab, param } : { tab: 'agenda' }
}

export const ir = (tab: Tab, param?: string) => {
  location.hash = param ? `${tab}/${param}` : tab
}

export default function App() {
  const db = useDB()
  const [ruta, setRuta] = useState(leerHash)

  useEffect(() => {
    const on = () => setRuta(leerHash())
    window.addEventListener('hashchange', on)
    return () => window.removeEventListener('hashchange', on)
  }, [])

  return (
    <div className="app">
      <header className="top">
        <div className="brand">{db.config.negocio}</div>
        <nav className="tabs">
          {TABS.map((t) => (
            <a key={t.id} href={`#${t.id}`} className={ruta.tab === t.id ? 'on' : ''} aria-current={ruta.tab === t.id ? 'page' : undefined}>
              <t.Icono size={20} strokeWidth={1.75} aria-hidden />
              <span>{t.label}</span>
            </a>
          ))}
        </nav>
      </header>
      <main className="main">
        {ruta.tab === 'agenda' && <Agenda />}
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
