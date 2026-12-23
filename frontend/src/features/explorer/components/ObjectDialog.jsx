import { lazy, Suspense, useState } from 'react'
import { Link as RouterLink, useLocation } from 'react-router-dom'
import {
  Box, Button, ButtonBase, Dialog, DialogContent, DialogTitle, Grow, IconButton,
  Link, Stack, Typography, useMediaQuery,
} from '@mui/material'
import AddPhotoAlternateOutlined from '@mui/icons-material/AddPhotoAlternateOutlined'
import CloseRounded from '@mui/icons-material/CloseRounded'
import ZoomInRounded from '@mui/icons-material/ZoomInRounded'
import StraightenRounded from '@mui/icons-material/StraightenRounded'
import { PlanetOrbitalPeriod } from 'astronomy-engine'
import { figures } from '../data/skyModels'
import Globe from './Globe'
import { planets, turns, day } from '../../orbital/data/orbits'
import { contentEntry, stageEntry } from '../../orbital/motion'
import ImageViewer from './ImageViewer'
import { objectFacts } from '../data/objectFacts'
import { diametersKm, diameterSources } from '../data/bodyDiameters'
import { objectDistance } from '../data/solarRoute'

const SizeComparison = lazy(() => import('./SizeComparison'))

export default function ObjectDialog({ object, observations, user, open, onClose, onExited }) {
  const { pathname } = useLocation()
  const diameter = diametersKm[object.id]
  const [model, setModel] = useState(!object.extended || Boolean(figures[object.id]))
  const stars = figures[object.id]?.stars
  const distances = stars?.filter(star => star.pc != null).map(star => Math.round(star.pc * 3.262))
  const planet = planets.find(entry => entry.id === object.id)
  const epoch = Date.UTC(2000, 0, 1, 12)
  const rotationRate = planet && turns(planet.id, epoch, epoch + 365 * day) / 365
  const rotationHours = planet && Math.abs(24 / rotationRate)
  const nasa = { pluton: 'pluto', ceres: 'ceres' }[object.id]
  const artistic = ['eris', 'haumea', 'makemake'].includes(object.id)
  const orbital = planet || object.id === 'sol' || object.id === 'luna'
  const observable = (planet && object.id !== 'tierra') || ['luna', 'orion', 'andromeda'].includes(object.id)
  const [activeImage, setActiveImage] = useState(object.photos[0].image)
  const [viewingImage, setViewingImage] = useState(false)
  const [showComparison, setShowComparison] = useState(false)
  const mobile = useMediaQuery((theme) => theme.breakpoints.down('sm'))
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const community = observations
    .filter((entry) => entry.objectId === object.id && entry.status === 'approved')
    .map((entry) => ({ image: entry.image, title: entry.title, credit: entry.authorName }))
  const photos = [...object.photos, ...community]
  const current = photos.find((photo) => photo.image === activeImage) ?? object.photos[0]
  const contributionPath = `/mis-fotos?objeto=${object.id}`
  const signInPath = `/ingresar?destino=${encodeURIComponent(contributionPath)}`
  const distance = objectDistance(object)
  const facts = objectFacts[object.id] ?? object.facts

  function changePhoto(step) {
    const index = (photos.indexOf(current) + step + photos.length) % photos.length
    setActiveImage(photos[index].image)
    setModel(false)
  }

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullScreen={mobile}
      fullWidth
      maxWidth="lg"
      slots={{ transition: Grow }}
      transitionDuration={reducedMotion ? 0 : { enter: 385, exit: 255 }}
      aria-labelledby="object-dialog-title"
      slotProps={{
        transition: { onExited },
        backdrop: { sx: { bgcolor: 'rgba(0,0,0,.6)' } },
        paper: {
          elevation: 0,
          sx: {
            bgcolor: 'rgba(4,4,4,.87)', backdropFilter: 'blur(20px)', backgroundImage: 'radial-gradient(ellipse at 8% 0%,#bf904212,transparent 58%)',
            border: { xs: 0, sm: '1px solid #ffffff33' }, borderRadius: { xs: 0, sm: 2 },
          },
        },
      }}
    >
      <DialogTitle component="div" id="object-dialog-header" sx={{ position: 'relative', px: { xs: 2.25, md: 4 }, pt: { xs: 2, md: 3 }, pb: 2, pr: { xs: 7, md: 8 } }}>
        <Typography color="#e5c698" variant="overline" component="span" sx={{ display: 'block', lineHeight: 1.8 }}>
          {object.type}{distance ? ' · ' + distance : ''}
        </Typography>
        <Typography component="h2" id="object-dialog-title" variant="h3" sx={{ fontFamily: 'Georgia, serif', fontWeight: 400, fontSize: { xs: '2.2rem', sm: '3.3rem' } }}>
          {object.name}
        </Typography>
        <IconButton
          aria-label="Cerrar ficha"
          onClick={onClose}
          sx={{ position: 'absolute', top: { xs: 16, md: 24 }, right: { xs: 16, md: 28 }, border: '1px solid #ffffff30' }}
        >
          <CloseRounded />
        </IconButton>
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 2.25, md: 4 }, pb: { xs: 2.5, md: 4 } }}>
        <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: 'minmax(0, 1.08fr) minmax(0, 1fr)' }, gap: { xs: 2.5, md: 4 } }}>
          <Stack spacing={1.15} sx={{ minWidth: 0, position: 'relative', ...stageEntry }}>
            {model ? <>
              <Box sx={{ display: 'grid', placeItems: 'center', height: { xs: 'min(36svh, 290px)', sm: 'clamp(245px, 43svh, 460px)' },
                containerType: 'size', background: 'radial-gradient(ellipse closest-side,#e3bd8910,transparent)' }}>
                <Globe id={object.id} size={502} interactive sx={{ width: 'min(100cqw,100cqh)', ...stageEntry }} />
              </Box>
              <Typography variant="body2" sx={{ textAlign: 'center', color: '#edd2a9' }}>{figures[object.id] ? 'Arrastra para cambiar el punto de vista' : diameter ? 'Arrastra para girar · Rotación ilustrativa' : 'Arrastra para girar · Profundidad artística'}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ textAlign: 'center' }}>
                {figures[object.id] ? <>
                  <Link color="inherit" target="_blank" rel="noreferrer" href="https://github.com/astronexus/HYG-Database/tree/main/hyg">HYG 4.1 · Astronexus</Link>
                  {' · '}<Link color="inherit" target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</Link>
                  {' · '}<Link color="inherit" target="_blank" rel="noreferrer" href="https://github.com/ofrohn/d3-celestial">D3-Celestial</Link>
                </> : !diameter ? <>
                  Nube de puntos · <Link color="inherit" target="_blank" rel="noreferrer" href={object.photos[0].source}>{object.photos[0].credit}</Link>
                  {object.photos[0].license && <> · <Link color="inherit" target="_blank" rel="noreferrer" href={object.photos[0].license.href}>{object.photos[0].license.label}</Link></>}
                </> : <>{artistic ? 'Superficie artística' : 'Textura'} · {nasa ? (
                  <Link color="inherit" target="_blank" rel="noreferrer" href={'https://science.nasa.gov/resource/' + nasa + '-3d-model/'}>NASA/VTAD</Link>
                ) : <>
                  <Link color="inherit" target="_blank" rel="noreferrer" href="https://www.solarsystemscope.com/textures/">Solar System Scope</Link>
                  {' · '}<Link color="inherit" target="_blank" rel="noreferrer" href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</Link>
                </>}</>}
              </Typography>
            </> : <>
              <ButtonBase
                disableRipple
                onClick={() => setViewingImage(true)}
                aria-label="Ampliar imagen"
                aria-haspopup="dialog"
                sx={{
                  width: '100%', height: { xs: 'min(36svh, 290px)', sm: 'clamp(245px, 43svh, 460px)' },
                  overflow: 'hidden', borderRadius: 1.4,
                  bgcolor: '#0008', position: 'relative',
                  cursor: 'zoom-in',
                  '&.Mui-focusVisible': { outline: '2px solid', outlineColor: 'primary.main' },
                }}
              >
                <Box
                  component="img"
                  key={current.image}
                  src={current.image}
                  alt={current.title}
                  sx={{
                    ...stageEntry, width: '100%', height: '100%', objectFit: 'contain',
                  }}
                />
                <Box sx={{ display: 'grid', placeItems: 'center', position: 'absolute', bottom: 10, right: 10, width: 34, height: 34, borderRadius: '50%', bgcolor: '#000c', color: '#eee' }}>
                  <ZoomInRounded fontSize="small" />
                </Box>
              </ButtonBase>
              <Typography component="h3" variant="subtitle1" sx={{ fontWeight: 650, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
                {current.title}
              </Typography>
              {current.source ? (
                <Link href={current.source} target="_blank" rel="noreferrer" variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                  {current.credit}
                </Link>
              ) : (
                <Typography variant="caption" color="text.secondary" sx={{ overflowWrap: 'anywhere' }}>
                  Comunidad · {current.credit}
                </Typography>
              )}
              {current.license && (
                <Link href={current.license.href} target="_blank" rel="noreferrer" variant="caption" color="text.secondary">
                  {current.license.label}
                </Link>
              )}
            </>}
          </Stack>
          <Stack spacing={1.65} sx={{ minWidth: 0, ...contentEntry, animationDelay: '120ms' }}>
            {facts && (
              <Stack spacing={0.75} sx={{ lineHeight: 1.65 }}>
                <Typography variant="body2">{facts.detail}</Typography>
                <Typography variant="body2" color="text.secondary">
                  <Box component="span" sx={{ fontWeight: 700, color: 'text.primary', mr: 1 }}>Curiosidad</Box>
                  {' '}{facts.curiosity}{' '}
                  <Link href={facts.source} target="_blank" rel="noreferrer" variant="caption" color="inherit" sx={{ ml: 0.5 }}>
                    Fuente
                  </Link>
                </Typography>
              </Stack>
            )}
            {object.id === 'pluton' && <Typography variant="caption" color="text.secondary">
              El detalle de la superficie varía según la cobertura de New Horizons.{' '}
              <Link color="inherit" target="_blank" rel="noreferrer" href="https://science.nasa.gov/photojournal/pluto-a-global-perspective/">Mapa de la NASA</Link>
            </Typography>}
            {object.ra != null && <Typography variant="body2" color="text.secondary">
              {[object.code, object.constellation, 'AR ' + (object.ra / 15).toLocaleString('es-CO', { maximumFractionDigits: 3 }) + ' h', 'Dec ' + object.dec.toLocaleString('es-CO', { maximumFractionDigits: 2 }) + '°'].filter(Boolean).join(' · ')}
            </Typography>}
            {object.observing && <Typography variant="body2">{object.observing}</Typography>}
            {stars && <Box component="details" sx={{ fontSize: 14, '& summary': { cursor: 'pointer', color: '#f3d8ab' } }}>
              <summary>Estrellas · magnitud y distancia</summary>
              <Box sx={{ maxHeight: 148, overflowY: 'auto', mt: 1 }}>
                {stars.slice().sort((a,b) => a.mag - b.mag).map(star => (
                  <Typography variant="body2" key={star.hip || star.hd || star.ra}>
                    {star.name || (star.hip ? 'HIP ' + star.hip : 'HD ' + star.hd)} · mag {star.mag} · {star.pc ? Math.round(star.pc * 3.262) + ' a. l.' : 'distancia desconocida'}
                  </Typography>
                ))}
              </Box>
            </Box>}
            {stars && <Typography variant="body2" sx={{ color: '#eed0a2' }}>
              {stars.length} estrellas · {distances.length} con distancia conocida · Entre {Math.min(...distances)} y {Math.max(...distances)} años luz aprox.
            </Typography>}
            {diameter && <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 2.5, borderBlock: '1px solid #ffffff1a', py: 1.25 }}>
              <Box>
                <Link variant="caption" color="text.secondary" target="_blank" rel="noreferrer"
                  href={diameterSources[object.id === 'sol' ? 1 : object.id === 'luna' ? 2 : 0][1]}>Diámetro aprox.</Link>
                <Typography sx={{ fontFamily: 'Consolas, monospace', color: '#f2d6a9' }}>{diameter.toLocaleString('es-CO')} km</Typography>
              </Box>
              {planet && <Box>
                <Link variant="caption" color="text.secondary" target="_blank" rel="noreferrer" href="https://github.com/cosinekitty/astronomy">Rotación sideral aprox.</Link>
                <Typography sx={{ fontFamily: 'Consolas, monospace', color: '#f2d6a9' }}>
                  {rotationHours.toLocaleString('es-CO', { maximumFractionDigits: 2 })} h{rotationRate < 0 ? ' · retrógrada' : ''}
                </Typography>
              </Box>}
              {planet && <Box>
                <Link variant="caption" color="text.secondary" target="_blank" rel="noreferrer" href="https://github.com/cosinekitty/astronomy">Periodo orbital</Link>
                <Typography sx={{ fontFamily: 'Consolas, monospace', color: '#f2d6a9' }}>
                  {PlanetOrbitalPeriod(planet.body).toLocaleString('es-CO', { maximumFractionDigits: 1 })} días
                </Typography>
              </Box>}
            </Stack>}
            <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between' }}>
              <Typography component="h3" variant="subtitle1">Galería · {photos.length}</Typography>
              <Button size="small" aria-pressed={model} onClick={() => setModel(!model)}
                sx={{ color: '#f2d6a9' }}>{model ? 'Ver imagen' : (object.extended && !stars ? 'Ver campo en 3D' : 'Ver modelo 3D')}</Button>
            </Stack>
            <Box component="ul" sx={{ display: 'flex', gap: 1.25, m: 0, p: 0, listStyle: 'none', overflowX: 'auto', scrollbarWidth: 'thin' }}>
              {photos.map((item, index) => (
                <Box component="li" key={item.image} sx={{ minWidth: 0, flex: photos.length === 2 ? '0 0 calc(50% - 5px)' : '0 0 calc((100% - 20px) / 3)', ...stageEntry, animationDelay: (140 + index * 55) + 'ms' }}>
                  <ButtonBase aria-label={'Ver ' + item.title + (item.source ? '' : ' · aporte de ' + item.credit)}
                    aria-pressed={!model && item.image === current.image}
                    onClick={() => { setActiveImage(item.image); setModel(false) }}
                    sx={{ width: '100%', flexDirection: 'column', alignItems: 'stretch', overflow: 'hidden',
                      borderBottom: '2px solid transparent', '&[aria-pressed="true"]': { borderColor: '#edc890' },
                      '&:hover img': { scale: '1.05' }, '&.Mui-focusVisible': { outline: '2px solid #eee', outlineOffset: -2 } }}>
                    <Box component="img" src={item.image} alt="" loading="lazy" sx={{ width: '100%', aspectRatio: '1.6',
                      objectFit: 'contain', bgcolor: '#000', transition: reducedMotion ? 'none' : 'scale 350ms' }} />
                    <Typography variant="caption" component="span" sx={{ py: 0.75, lineHeight: 1.3, overflowWrap: 'anywhere' }}>
                      {item.title}
                    </Typography>
                  </ButtonBase>
                </Box>
              ))}
            </Box>
            <Stack direction="row" spacing={1} useFlexGap sx={{ flexWrap: 'wrap' }}>
              {orbital && pathname !== '/mapa' && <Button component={RouterLink} to={'/mapa?objeto=' + object.id} size="small" sx={{ color: '#f2d6a9' }}>
                Localizar en el mapa
              </Button>}
              {observable && pathname !== '/esta-noche' && <Button component={RouterLink} to={'/esta-noche?objeto=' + object.id} size="small" sx={{ color: '#f2d6a9' }}>
                Consultar visibilidad
              </Button>}
              {diametersKm[object.id] && (
                <Button
                  variant="outlined" startIcon={<StraightenRounded />}
                  onClick={() => setShowComparison(true)}
                  aria-haspopup="dialog"
                >
                  Comparar tamaños
                </Button>
              )}
              {user?.role !== 'admin' && (
                <Button
                  component={RouterLink}
                  to={user ? contributionPath : signInPath}
                  variant="outlined"
                  startIcon={<AddPhotoAlternateOutlined />}
                  onClick={onClose}
                >
                  Aportar una foto
                </Button>
              )}
            </Stack>
          </Stack>
        </Box>
      </DialogContent>
      {showComparison && (
        <Suspense fallback={null}>
          <SizeComparison object={object} reducedMotion={reducedMotion} onClose={() => setShowComparison(false)} />
        </Suspense>
      )}
      {viewingImage && (
        <ImageViewer key={current.image} onStep={photos.length > 1 ? changePhoto : undefined} photo={current} reducedMotion={reducedMotion} onClose={() => setViewingImage(false)} />
      )}
    </Dialog>
  )
}
