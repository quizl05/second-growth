import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.tsx'
import CartProvider from './state/CartProvider.tsx'
import SmoothScrollProvider from './state/SmoothScrollProvider.tsx'
import { installPageTransitions } from './lib/pageTransition.ts'
import './index.css'

// Scroll reveals may hide content only when script runs and motion is allowed (see lib/reveal.ts).
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
const syncRevealClass = () => document.documentElement.classList.toggle('js-reveal', !reducedMotion.matches)
syncRevealClass()
reducedMotion.addEventListener('change', syncRevealClass)
installPageTransitions()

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
