import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Dialogos from './components/Dialogos'
import Acceso from './components/Acceso'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'

// La rueda del mouse no tiene que cambiar precios ni minutos: solo mover la página.
document.addEventListener('wheel', (e) => {
  if (e.target instanceof HTMLInputElement && e.target.type === 'number') e.target.blur()
}, { passive: true })

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Acceso><App /></Acceso>
    <Dialogos />
  </StrictMode>,
)
