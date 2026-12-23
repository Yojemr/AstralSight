import { lazy, startTransition, Suspense, useEffect, useRef, useState } from 'react'
import { Alert, LinearProgress, Snackbar } from '@mui/material'
import { Navigate, Outlet, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import { dashboardFor } from './features/auth/dashboard'
import { api } from './shared/api'
import ExplorerPage from './features/explorer/pages/ExplorerPage'
import SiteHeader from './shared/components/SiteHeader'
import ViewErrorBoundary from './shared/components/ViewErrorBoundary'

const OrbitalMap = lazy(() => import('./features/orbital/components/OrbitalMap'))
const AuthPage = lazy(() => import('./features/auth/pages/AuthPage'))
const ObservationsPage = lazy(() => import('./features/observations/pages/ObservationsPage'))
const ModerationPage = lazy(() => import('./features/moderation/pages/ModerationPage'))
const TonightPage = lazy(() => import('./features/tonight/pages/TonightPage'))

function RoleRoute({ user, role, ready }) {
  if (!ready) return <LinearProgress aria-label="Comprobando sesión" />
  if (!user) return <Navigate to="/ingresar" replace />
  return user.role === role ? <Outlet /> : <Navigate to={dashboardFor(user)} replace />
}

export default function App() {
  const [user, setUser] = useState(null)
  const [ready, setReady] = useState(false)
  const [message, setMessage] = useState('')
  const [observations, setObservations] = useState([])
  const pendingList = useRef(null)
  const [observationRevision, setObservationRevision] = useState(0)
  const { pathname } = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  useEffect(() => {
    const controller = new AbortController()
    api('/auth/session', { signal: controller.signal }).then(({ user: session }) => {
      setUser(session)
    }).catch((error) => {
      if (!controller.signal.aborted) setMessage(error.message)
    }).finally(() => {
      if (!controller.signal.aborted) setReady(true)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => {
    if (!ready) return
    const controller = new AbortController()
    pendingList.current = controller
    api('/observations', { signal: controller.signal }).then(({ observations: entries }) => {
      if (!controller.signal.aborted) setObservations(entries)
    }).catch((error) => {
      if (!controller.signal.aborted) setMessage(error.message)
    })
    return () => controller.abort()
  }, [ready, user?.id, observationRevision])

  async function authenticate(action, data) {
    const { user: account } = await api('/auth/' + action, { method: 'POST', data })
    setUser(account)
    return account
  }

  async function addObservation({ file, ...entry }) {
    const data = new FormData()
    for (const [name, value] of Object.entries(entry)) data.set(name, value)
    data.set('file', file)
    await api('/observations', { method: 'POST', data })
    setObservationRevision((version) => version + 1)
  }

  async function reviewObservation(id, status, reason) {
    await api('/observations/' + id, { method: 'PATCH', data: { status, reason } })
    setObservationRevision((version) => version + 1)
  }

  async function signOut() {
    try {
      await api('/auth/logout', { method: 'POST' })
      pendingList.current?.abort()
      setObservations((entries) => entries.filter((entry) => entry.status === 'approved'))
      startTransition(() => {
        setUser(null)
        navigate('/', { replace: true })
      })
    } catch (error) {
      setMessage(error.message)
    }
  }

  const authProps = {
    user, ready,
    onSignIn: (email, password) => authenticate('login', { email, password }),
    onRegister: (name, email, password) => authenticate('register', { name, email, password }),
  }
  return (
    <>
      <SiteHeader immersive={pathname === '/' || pathname === '/mapa'} user={user} dashboardPath={user ? dashboardFor(user) : null} onSignOut={signOut} />
      <ViewErrorBoundary key={pathname}>
        <Suspense fallback={<LinearProgress aria-label="Cargando vista" />}>
          <Routes>
            <Route index element={<ExplorerPage observations={observations} user={user} />} />
            <Route path="mapa" element={<ExplorerPage MapView={OrbitalMap} observations={observations} user={user} />} />
            <Route path="esta-noche" element={<TonightPage observations={observations} user={user} />} />
            <Route path="ingresar" element={<AuthPage key="login" mode="login" {...authProps} />} />
            <Route path="registro" element={<AuthPage key="register" mode="register" {...authProps} />} />
            <Route path="recuperar" element={<AuthPage key="recover" mode="recover" {...authProps} />} />
            <Route element={<RoleRoute user={user} ready={ready} role="user" />}>
              <Route path="mis-fotos" element={<ObservationsPage user={user} observations={observations} onSubmit={addObservation} />} />
            </Route>
            <Route element={<RoleRoute user={user} ready={ready} role="admin" />}>
              <Route path="moderacion" element={<ModerationPage observations={observations} onReview={reviewObservation} />} />
            </Route>
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ViewErrorBoundary>
      <Snackbar open={Boolean(message)} autoHideDuration={6000} onClose={() => setMessage('')}>
        <Alert severity="error" onClose={() => setMessage('')}>{message}</Alert>
      </Snackbar>
    </>
  )
}
