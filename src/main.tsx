import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import Acceso from './components/Acceso'
import '@fontsource-variable/figtree/wght.css'
import './styles.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Acceso><App /></Acceso>
  </StrictMode>,
)
