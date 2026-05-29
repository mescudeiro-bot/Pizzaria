import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import './shim.js'
import './index.css'
import App from './App.jsx'
import ClientMenu from './ClientMenu.jsx'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<ClientMenu />} />
        <Route path="/admin" element={<App />} />
      </Routes>
    </BrowserRouter>
  </StrictMode>,
)
