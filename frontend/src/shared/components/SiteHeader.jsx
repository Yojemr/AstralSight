import { Link as RouterLink, NavLink } from 'react-router-dom'
import { AppBar, Box, Button, Container, Stack, Toolbar, Typography } from '@mui/material'
import GitHub from '@mui/icons-material/GitHub'
import LogoutRounded from '@mui/icons-material/LogoutRounded'
import NightsStayOutlined from '@mui/icons-material/NightsStayOutlined'

export default function SiteHeader({ user, dashboardPath, onSignOut, immersive }) {
  return (
    <AppBar
      position={immersive ? 'fixed' : 'sticky'}
      color="transparent"
      sx={{
        'body:has([data-contemplation]) &': {
          background: 'none', borderColor: 'transparent', pointerEvents: 'none',
          '& nav, & [aria-label="AstralSight · Recorrido"]': { opacity: 0, visibility: 'hidden' },
          '& [data-author]': { opacity: 0.72, pointerEvents: 'auto' },
        },
        '@media (prefers-reduced-motion: no-preference)': { transition: 'opacity 420ms, visibility 420ms' },
        borderBottom: '1px solid', borderColor: immersive ? '#ffffff17' : 'divider',
        background: immersive ? 'linear-gradient(180deg,#000b,#0004)' : '#060606',
      }}
    >
      <Container maxWidth={immersive ? false : 'xl'} sx={{ px: immersive ? { xs: 2.5, sm: 3, md: 8, lg: 11 } : { xs: 2, sm: 4, lg: 6 } }}>
        <Toolbar disableGutters sx={{ justifyContent: 'space-between', gap: 1, '@media(max-width: 390px)': { '& nav .MuiButton-root': { px: 0.55, fontSize: 12 }, '& nav svg': { fontSize: 17 } }, minHeight: { xs: 62, sm: 70 } }}>
          <Stack sx={{ flexShrink: 0 }}>
          <Box
            component={RouterLink}
            to="/"
            aria-label="AstralSight · Recorrido"
            sx={{
              display: 'inline-flex', gap: { xs: 0.75, sm: 1.1 }, alignItems: 'center',
              color: 'text.primary', textDecoration: 'none',
            }}
          >
            <Box
              component="img"
              src={`${import.meta.env.BASE_URL}pwa/telescope.png`}
              alt=""
              sx={{ width: { xs: 25, sm: 29 }, height: { xs: 25, sm: 29 }, flexShrink: 0 }}
            />
            <Typography component="span" sx={{ fontSize: { xs: '0.91rem', sm: '1.07rem' }, fontWeight: 750, letterSpacing: '-0.025em', whiteSpace: 'nowrap', '@media (max-width: 419px)': { display: 'none' } }}>
              AstralSight
            </Typography>
          </Box>
          <Box component="a" data-author="" href="https://github.com/Yojemr" target="_blank" rel="noreferrer"
            aria-label="Juan Esteban Maya en GitHub"
            sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.55, ml: { xs: 0, sm: 4.7 },
              mt: { xs: 0.15, sm: -0.35 }, width: 'fit-content', color: '#d5b88f', textDecoration: 'none',
              whiteSpace: 'nowrap', fontSize: 11, '&:hover': { color: '#fff2dd' } }}>
            <GitHub sx={{ fontSize: 13 }} />
            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>Juan Esteban Maya</Box>
            <Box component="span" sx={{ display: { xs: 'inline', sm: 'none' } }}>Yojemr</Box>
          </Box>
          </Stack>
          <Stack component="nav" direction="row" spacing={{ xs: 0.35, sm: 0.65, md: 1.25 }} aria-label="Navegación principal" sx={{ alignItems: "center" }}>
            <Button component={NavLink} end to="/" color="inherit" sx={{
              display: { xs: 'none', sm: 'inline-flex' }, minWidth: 0,
              '&.active': { color: '#efd1a2', bgcolor: '#e9c6970e' },
            }}>
              Recorrido
            </Button>
            <Button component={NavLink} to="/mapa" color="inherit"
              sx={{ minWidth: 0, px: 1, '&.active': { color: '#efd1a2', bgcolor: '#e9c6970e' } }}>
              Mapa
            </Button>
            <Button
              component={NavLink}
              to="/esta-noche"
              color="inherit"
              aria-label="Qué observar esta noche"
              title="Qué observar esta noche"
              sx={{ minWidth: 0, px: { xs: 0.75, sm: 1 }, gap: 0.65, whiteSpace: 'nowrap', '&.active': { color: '#efd1a2', bgcolor: '#e9c6970e' } }}
            >
              <NightsStayOutlined fontSize="small" />
              <Box component="span" sx={{ display: { xs: 'none', md: 'inline' } }}>Qué observar esta noche</Box>
              <Box component="span" sx={{ display: { xs: 'inline', md: 'none' }, '@media (max-width: 719px)': { display: 'none' } }}>Esta noche</Box>
            </Button>
            {user ? (
              <>
                <Button component={NavLink} to={dashboardPath} color="inherit" sx={{ '&.active': { color: 'primary.main' } }}>
                  {user.role === 'admin' ? 'Moderación' : 'Mis fotos'}
                </Button>
                <Button color="inherit" onClick={onSignOut} sx={{ minWidth: 40 }} aria-label="Cerrar sesión">
                  <LogoutRounded fontSize="small" />
                </Button>
              </>
            ) : (
              <Button component={RouterLink} to="/ingresar" variant="outlined" size="small" sx={{ px: { xs: 1.25, sm: 1.8 } }}>Iniciar sesión</Button>
            )}
          </Stack>
        </Toolbar>
      </Container>
    </AppBar>
  )
}
