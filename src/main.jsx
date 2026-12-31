import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import './components/liquid-glass.css'
import { initLiquidGlass } from './utils/liquidGlass.js'
import App from './App.jsx'
import './styles/grid-edition.css'
import './styles/workshop-services.css'
import './styles/staged-motion.css'

initLiquidGlass()

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
