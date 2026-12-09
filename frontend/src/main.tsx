import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { startWarmup } from './backend'

startWarmup(import.meta.env.VITE_WS_PRIMARY_URL, import.meta.env.VITE_WS_URL)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
