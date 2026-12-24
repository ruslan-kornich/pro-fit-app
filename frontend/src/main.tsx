import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { AuthProvider } from './features/auth/AuthContext'
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react'
import { DateProvider } from './context/DateContext'
import { ConfirmProvider } from './components/ConfirmDialog'
import './i18n'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <BrowserRouter>
          <AuthProvider>
            <DateProvider>
              <ConfirmProvider>
                <App />
              </ConfirmProvider>
            </DateProvider>
          </AuthProvider>
        </BrowserRouter>
      </MotionConfig>
    </LazyMotion>
  </React.StrictMode>,
)
