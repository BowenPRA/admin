import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import './index.css'
import App from './App.jsx'
import { LangProvider } from './lib/i18n'
import { ToastProvider } from './lib/toast'
import { preloadPage } from './pages'

// The page in the address starts downloading now, while the sign-in is being checked.
preloadPage(window.location.hash.slice(1).split('?')[0] || '/')

// HashRouter keeps deep links (#/invoice/...) working on GitHub Pages with no
// server config needed.
createRoot(document.getElementById('root')).render(
  <StrictMode>
    <HashRouter>
      <LangProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </LangProvider>
    </HashRouter>
  </StrictMode>,
)
