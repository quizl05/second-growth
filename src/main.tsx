import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import CartProvider from './state/CartProvider.tsx'
import SmoothScrollProvider from './state/SmoothScrollProvider.tsx'
import './index.css'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <SmoothScrollProvider>
        <CartProvider>
          <App />
        </CartProvider>
      </SmoothScrollProvider>
    </BrowserRouter>
  </StrictMode>,
)
