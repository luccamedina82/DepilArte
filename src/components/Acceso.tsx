import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { enPrueba, entrarAPrueba, esClaveDePrueba } from '../prueba'
import { borrarCopia, iniciar, salir, supabase, useProblemaDeConexion } from '../sync'

type Paso = 'cargando' | 'login' | 'sin-permiso' | 'error' | 'listo'

/** Muestra la app solo a quien inició sesión y tiene permiso. */
export default function Acceso({ children }: { children: ReactNode }) {
  if (enPrueba) return children
  if (supabase) return <ConSesion>{children}</ConSesion>
  // Sin base configurada se guarda en el navegador, pero solo en desarrollo:
  // publicado así, parecería que los datos están en la nube y no lo estarían.
  if (import.meta.env.DEV) return children
  return <Pantalla><p>Falta conectar la base de datos. Hay que configurar VITE_SUPABASE_URL y VITE_SUPABASE_KEY y volver a publicar.</p></Pantalla>
}

function ConSesion({ children }: { children: ReactNode }) {
  const [usuario, setUsuario] = useState<string | null>()
  const [paso, setPaso] = useState<Paso>('cargando')
  const [intento, setIntento] = useState(0)
  const problema = useProblemaDeConexion()

  useEffect(() => {
    const { data } = supabase!.auth.onAuthStateChange((evento, sesion) => {
      if (evento === 'SIGNED_OUT') void borrarCopia().then(() => location.reload()) // no deja datos en el dispositivo
      else setUsuario(sesion?.user.id ?? null)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (usuario === undefined) return
    if (usuario === null) { void borrarCopia(); setPaso('login'); return }
    let vigente = true
    setPaso('cargando')
    iniciar(usuario).then((r) => vigente && setPaso(r), () => vigente && setPaso('error'))
    return () => { vigente = false }
  }, [usuario, intento])

  if (paso === 'listo') {
    return (
      <>
        {children}
        {problema && <div className="sin-conexion" role="status">Sin conexión con la nube. Los cambios se van a guardar cuando vuelva.</div>}
      </>
    )
  }
  if (paso === 'login') return <Pantalla><Login /></Pantalla>
  if (paso === 'cargando') return <Pantalla><p className="muted" role="status">Cargando…</p></Pantalla>
  return (
    <Pantalla>
      <p role="alert">{paso === 'error' ? 'No se pudieron cargar los datos. Revisá la conexión a internet.' : 'Tu usuario todavía no tiene permiso para entrar.'}</p>
      <div className="actions">
        <button className="btn" onClick={() => setIntento((n) => n + 1)}>Reintentar</button>
        <button className="btn ghost" onClick={salir}>Cerrar sesión</button>
      </div>
    </Pantalla>
  )
}

function Login() {
  const [email, setEmail] = useState('')
  const [contrasena, setContrasena] = useState('')
  const [error, setError] = useState('')
  const [enviando, setEnviando] = useState(false)

  const entrar = async (e: FormEvent) => {
    e.preventDefault()
    if (esClaveDePrueba(email, contrasena)) return entrarAPrueba()
    setEnviando(true)
    setError('')
    const { error } = await supabase!.auth.signInWithPassword({ email: email.trim(), password: contrasena })
    setEnviando(false)
    if (error) setError(error.code === 'invalid_credentials' ? 'El usuario o la contraseña no son correctos.' : 'No se pudo entrar. Revisá la conexión y probá de nuevo.')
  }

  return (
    <form onSubmit={entrar}>
      <label className="field"><span>Usuario o email</span><input inputMode="email" autoCapitalize="none" autoCorrect="off" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
      <label className="field"><span>Contraseña</span><input type="password" autoComplete="current-password" required value={contrasena} onChange={(e) => setContrasena(e.target.value)} /></label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="btn" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
    </form>
  )
}

const Pantalla = ({ children }: { children: ReactNode }) => (
  <main className="acceso">
    <div className="card">
      <h1>DepilArte</h1>
      {children}
    </div>
  </main>
)
