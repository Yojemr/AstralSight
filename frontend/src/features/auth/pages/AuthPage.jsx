import { useEffect, useState } from 'react'
import { Link as RouterLink, Navigate, useSearchParams } from 'react-router-dom'
import { Alert, Box, Button, IconButton, InputAdornment, LinearProgress, Link, Stack, TextField, Typography } from '@mui/material'
import VisibilityOutlined from '@mui/icons-material/VisibilityOutlined'
import VisibilityOffOutlined from '@mui/icons-material/VisibilityOffOutlined'
import Globe from '../../explorer/components/Globe'
import NightBackdrop from '../../orbital/components/NightBackdrop'
import { contentEntry, stageEntry } from '../../orbital/motion'
import ArrowBackRounded from '@mui/icons-material/ArrowBackRounded'
import { skyImage } from '../../../shared/atlasAssets'
import { getObject } from '../../explorer/data/catalog'
import { dashboardFor } from '../dashboard'

const loginPlanets = [
  ['saturno', 'VI'], ['tierra', 'III'], ['jupiter', 'V'], ['marte', 'IV'],
  ['neptuno', 'VIII'], ['venus', 'II'], ['urano', 'VII'], ['mercurio', 'I'],
]
const planetKey = 'astralsight.login.planet'
let lastPlanet = ''

function nextPlanet() {
  let previous = lastPlanet
  try {
    previous = localStorage.getItem(planetKey) || previous
  } catch { /* Storage may be disabled. */ }
  const index = loginPlanets.findIndex(([id]) => id === previous)
  return loginPlanets[(index + 1) % loginPlanets.length]
}

const formInfo = {
  login: { title: 'Iniciar sesión', action: 'Ingresar', description: 'Accede a tus aportes y al recorrido celeste.' },
  register: { title: 'Crear una cuenta', action: 'Registrarme', description: 'Únete como observador y comparte tus fotografías astronómicas.' },
  recover: { title: 'Recuperar contraseña', action: 'Solicitar recuperación', description: 'Recuperación de acceso por correo electrónico.' },
}

export default function AuthPage({ mode, user, ready, onSignIn, onRegister }) {
  const [message, setMessage] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [params] = useSearchParams()
  const { title, action, description } = formInfo[mode]
  const login = mode === 'login'
  const register = mode === 'register'
  const recover = mode === 'recover'

  const [[planet, numeral]] = useState(nextPlanet)
  useEffect(() => {
    if (!login || !ready || user) return
    lastPlanet = planet
    try {
      localStorage.setItem(planetKey, planet)
    } catch { /* The in-memory sequence still works. */ }
  }, [login, ready, user, planet])

  const objectId = /^\/mis-fotos\?objeto=([a-z0-9-]+)$/.exec(params.get('destino') ?? '')?.[1]
  const object = getObject(objectId)
  const destination = object ? '/mis-fotos?objeto=' + object.id : null
  const authQuery = destination ? '?' + new URLSearchParams({ destino: destination }) : ''

  if (!ready) return <LinearProgress aria-label="Comprobando sesión" />
  if (user) return <Navigate to={user.role === 'user' && destination ? destination : dashboardFor(user)} replace />

  async function handleSubmit(event) {
    event.preventDefault()
    const values = new FormData(event.currentTarget)
    setMessage('')
    if (recover) return
    setShowPassword(false)
    setBusy(true)
    try {
      const email = String(values.get('email') ?? '')
      const password = String(values.get('password') ?? '')
      if (register && password !== values.get('confirmation')) {
        setMessage('Las contraseñas no coinciden. Revísalas y vuelve a intentarlo.')
        return
      }
      if (login) {
        await onSignIn(email, password)
      } else {
        await onRegister(String(values.get('name') ?? '').trim(), email, password)
      }
    } catch (error) {
      setMessage(error.message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Box component="main" sx={{
      minHeight: { xs: 'calc(100svh - 63px)', sm: 'calc(100svh - 71px)' }, position: 'relative',
      display: 'grid', gridTemplateColumns: { xs: '1fr', md: '53fr 47fr' }, alignItems: 'center',
      overflow: 'hidden', isolation: 'isolate', bgcolor: '#030303',
      backgroundImage: 'linear-gradient(100deg,#04030140,#04030380 42%,#040404f7 68%),url(' + skyImage.src + ')',
      backgroundSize: 'cover', backgroundPosition: 'center',
    }}>
      <NightBackdrop />
      <Box sx={{ ...stageEntry, position: 'relative', height: { xs: 'clamp(150px, 26svh, 290px)', md: '100%' },
        display: 'grid', placeItems: 'center', minWidth: 0, overflow: 'hidden',
        background: 'radial-gradient(ellipse closest-side,#e4b57316,transparent)' }}>
        <Box aria-hidden="true" sx={{ position: 'absolute', width: '89%', aspectRatio: '1.22', borderRadius: '50%',
          border: '1px solid #ead4a717', rotate: '-21deg', boxShadow: '0 0 0 42px #edcd9403' }} />
        <Globe id={login ? planet : register ? 'tierra' : 'orion'} size={login ? 960 : 660}
          sx={{ position: 'absolute', width: login && planet === 'saturno' ? { xs: 'min(90vw,47svh)', md: 'min(50vw,90svh)' }
            : { xs: 'min(40vw,23svh)', md: 'min(37vw,62svh)' }, ...stageEntry }} />
        {register && <Globe id="luna" size={156} sx={{ position: 'absolute', width: '14%', left: '76%', top: '14%' }} />}
        <Stack sx={{ position: 'absolute', left: '10%', bottom: '7%', display: { xs: 'none', md: 'flex' } }}>
          <Typography variant="overline" sx={{ color: '#daba8c', fontSize: 10, letterSpacing: '.26em' }}>
            {login ? 'Sistema solar  /  ' + numeral : register ? 'Sistema solar  /  III' : 'Cielo profundo  /  M42'}
          </Typography>
          <Typography sx={{ fontFamily: 'Georgia, serif', fontSize: 'clamp(26px, 3vw, 50px)' }}>
            {login ? getObject(planet).name : register ? 'Tierra y Luna' : 'Nebulosa de Orión'}
          </Typography>
        </Stack>
      </Box>
      <Stack spacing={{ xs: 2, md: 3.2 }} sx={{ ...contentEntry, position: 'relative', minWidth: 0,
        px: { xs: 3, sm: '10vw', md: '5vw' }, pr: { md: '7vw' }, py: { xs: 2, md: 7 },
        '& .MuiOutlinedInput-root': { bgcolor: '#10100fc9', borderRadius: '14px' },
        '& .MuiOutlinedInput-input': { py: { md: 2.35 } },
        '& .MuiInputLabel-root.Mui-focused': { color: '#edd4ad' },
        '& .MuiOutlinedInput-root.Mui-focused fieldset': { borderColor: '#dabc8c' } }}>
          <Link component={RouterLink} to={recover ? '/ingresar' + authQuery : '/'} underline="hover" sx={{ display: 'inline-flex', gap: 0.75, alignItems: 'center', alignSelf: 'flex-start' }}>
            <ArrowBackRounded fontSize="small" />
            {recover ? 'Volver al inicio de sesión' : 'Volver al recorrido'}
          </Link>
          <Box>
            <Typography variant="h2" component="h1" sx={{ fontFamily: 'Georgia, serif', fontWeight: 400, fontSize: 'clamp(2.5rem, 4.7vw, 5rem)', mb: 1.5 }}>{title}</Typography>
            <Typography color="text.secondary">{description}</Typography>
          </Box>
          <Stack component="form" spacing={2} onSubmit={handleSubmit}>
            {register && <TextField label="Nombre" name="name" autoComplete="name" required slotProps={{ htmlInput: { minLength: 2, maxLength: 80, pattern: '.*[^ ].*' } }} />}
            <TextField label="Correo" name="email" type="email" autoComplete="email" required disabled={recover} />
            {!recover && (
              <TextField
                label="Contraseña" name="password" type={showPassword ? 'text' : 'password'}
                autoComplete={register ? 'new-password' : 'current-password'}
                required helperText={register ? 'Mínimo 12 caracteres.' : undefined}
                slotProps={{
                  htmlInput: { minLength: register ? 12 : undefined, maxLength: 128 },
                  input: { endAdornment: (
                    <InputAdornment position="end">
                      <IconButton type="button" edge="end" aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                        aria-pressed={showPassword} onMouseDown={event => event.preventDefault()}
                        onClick={() => setShowPassword(value => !value)}>
                        {showPassword ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                      </IconButton>
                    </InputAdornment>
                  ) },
                }}
              />
            )}
            {register && <TextField name="confirmation" label="Confirmar contraseña"
              type={showPassword ? 'text' : 'password'} required autoComplete="new-password"
              slotProps={{ htmlInput: { minLength: 12, maxLength: 128 } }} />}
            {login && (
              <Link component={RouterLink} to={'/recuperar' + authQuery} underline="hover" variant="body2" sx={{ alignSelf: 'flex-end' }}>
                Olvidé mi contraseña
              </Link>
            )}
            {message && <Alert severity="error">{message}</Alert>}
            {recover && <Alert severity="info">La recuperación por correo no está disponible.</Alert>}
            <Button type="submit" variant="contained" size="large" sx={{ minHeight: 56, borderRadius: '14px', bgcolor: '#efd7b1', '&:hover': { bgcolor: '#fae9ce' } }} disabled={busy || recover}>{action}</Button>
          </Stack>
          {!recover && (
            <Typography color="text.secondary" variant="body2">
              {login ? '¿Aún no tienes cuenta? ' : '¿Ya tienes cuenta? '}
              <Link component={RouterLink} to={(login ? '/registro' : '/ingresar') + authQuery} underline="hover">
                {login ? 'Regístrate' : 'Iniciar sesión'}
              </Link>
            </Typography>
          )}
          <Typography variant="caption" sx={{ color: '#aaa', pt: 1 }}>
            {recover ? <Link color="inherit" href="https://science.nasa.gov/mission/hubble/science/explore-the-night-sky/hubble-messier-catalog/messier-42/" target="_blank" rel="noreferrer">Orión · NASA / ESA</Link>
              : <Link color="inherit" href="https://www.solarsystemscope.com/textures/" target="_blank" rel="noreferrer">Texturas · Solar System Scope</Link>}
            {' · '}<Link href={skyImage.source} target="_blank" rel="noreferrer" color="inherit">{skyImage.credit}</Link>
            {' · '}<Link href={skyImage.license} target="_blank" rel="noreferrer" color="inherit">CC BY 4.0</Link>
          </Typography>
      </Stack>
    </Box>
  )
}
