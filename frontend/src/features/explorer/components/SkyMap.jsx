import SkyEvents from '../../../shared/components/SkyEvents'
import NightBackdrop from '../../orbital/components/NightBackdrop'
import { EnterContemplation } from './Contemplation'
import { useState } from 'react'
import { Box, Button, IconButton, Link, Dialog, DialogContent, DialogTitle, Stack, Typography } from '@mui/material'
import ChevronLeftRounded from '@mui/icons-material/ChevronLeftRounded'
import ChevronRightRounded from '@mui/icons-material/ChevronRightRounded'
import OpenWithRounded from '@mui/icons-material/OpenWithRounded'
import TravelExploreRounded from '@mui/icons-material/TravelExploreRounded'
import { skyImage } from '../../../shared/atlasAssets'
import CatalogBrowser from './CatalogBrowser'
import { objectGroups, tourObjects as objects } from '../data/catalog'
import { objectFraction, routeIntervals, routeScale } from '../data/solarRoute'
import usePanorama from '../hooks/usePanorama'
import CelestialMarker from './CelestialMarker'
import DiscoveryMarker from './DiscoveryMarker'
import SolarProgress from './SolarProgress'

const navControl = {
  border: '1px solid #ffffff35', bgcolor: '#0a0a0abf',
  color: '#f4f4f4', '&:hover': { bgcolor: '#2a2a2a' },
  '&.Mui-disabled': { color: '#ffffff42', borderColor: '#ffffff1c' },
}

export default function SkyMap({ onSelect, contemplating, onContemplate, dialogOpen }) {
  const { track, viewport, progress, dragging, step, goTo, viewportHandlers } = usePanorama()
  const [menuAnchor, setMenuAnchor] = useState(null)
  const scale = routeScale(progress)

  return (
    <Box
      ref={track}
      data-atlas-map
      component="section"
      aria-labelledby="map-title"
      sx={{
        position: 'relative', bgcolor: '#040404', containerType: 'inline-size',
        '--atlas-sky-width': { xs: 'max(3200px, 490cqw)', sm: 'max(4600px, 490cqw)' },
        '--atlas-stop-spacing': { xs: 'max(340px, 48.75cqw)', sm: 'max(410px, 48.75cqw)' },
        '--atlas-panorama-width': 'calc(100cqw + ' + routeIntervals + ' * var(--atlas-stop-spacing))',
      }}
    >
      <Box sx={{ position: 'sticky', top: 0, height: '100svh', overflow: 'clip', bgcolor: '#040404', isolation: 'isolate' }}>
        <Box component="picture" sx={{ display: 'contents' }}>
          <source media="(width < 600px)" srcSet={skyImage.mobileSrc} />
          <Box
            component="img"
            src={skyImage.src}
            alt=""
            draggable={false}
            fetchPriority="high"
            decoding="async"
            sx={{
              position: 'absolute', inset: 0, width: 'var(--atlas-sky-width)', height: '100%', objectFit: 'cover',
              objectPosition: '50% 46%', pointerEvents: 'none',
              translate: 'calc((100cqw - var(--atlas-sky-width)) * var(--atlas-sky-progress, 0)) 0',
            }}
          />
        </Box>
        <Box
          aria-hidden="true"
          sx={{
            position: 'absolute', inset: 0, pointerEvents: 'none',
            background: 'linear-gradient(180deg,#000e 0%,#0008 16%,transparent 40%,#0002 61%,#000d 88%,#040404 100%)',
          }}
        />

        <Box sx={{ position: 'absolute', pointerEvents: 'none', inset: 0, width: '175%',
          translate: 'calc(-40% * var(--atlas-sky-progress, 0)) 0' }}>
          <NightBackdrop wide />
        </Box>
        <Box aria-hidden="true" sx={{ position: 'absolute', inset: 0, pointerEvents: 'none',
          '@media (prefers-reduced-motion: no-preference)': { transition: 'opacity 800ms' },
          background: 'radial-gradient(ellipse at 17% 53%, #ec8a2426, transparent 50%)',
          opacity: Math.max(0, 1 - progress / 11),
        }} />
        <SkyEvents active={contemplating && !dialogOpen} />
        <Box
          ref={viewport}
          tabIndex={0}
          role="region"
          aria-label="Panorama celeste desplazable"
          aria-describedby="panorama-instructions"
          {...viewportHandlers}
          sx={{
            position: 'absolute', inset: 0, containerType: 'inline-size', overflowX: 'auto', overflowY: 'hidden',
            overscrollBehaviorX: 'contain', touchAction: 'pan-x pan-y pinch-zoom', scrollbarWidth: 'none',
            cursor: dragging ? 'grabbing' : 'grab', userSelect: 'none',
            '&:focus-visible': { outline: '1px solid #a9a9a9', outlineOffset: '-2px' },
            ...(dragging && { '& button': { cursor: 'grabbing' } }),
          }}
        >
          <Box
            sx={{
              position: 'relative', height: '100%',
              width: 'var(--atlas-panorama-width)',
            }}
          >
            <Box
              sx={{
                position: 'absolute', insetBlock: 0,
                '@media (prefers-reduced-motion: no-preference)': { transition: 'filter 450ms, scale 550ms', scale: dialogOpen ? '1.012' : '1', transformOrigin: 'calc(var(--atlas-sky-progress, 0) * 100%) 50%', filter: dialogOpen ? 'brightness(.45)' : 'none' },
                insetInlineStart: { xs: '50cqw', sm: '24cqw' },
                insetInlineEnd: { xs: '50cqw', sm: '76cqw' },
              }}
            >
              {objects.map((object) => (
                <CelestialMarker key={object.id} object={object} paused={dialogOpen} fraction={objectFraction(object)} onSelect={onSelect} />
              ))}
              <DiscoveryMarker onRestart={() => goTo(0)} />
            </Box>
          </Box>
        </Box>
        <Box
          data-chrome=""
          sx={{
            position: 'absolute', zIndex: 2, top: { xs: 86, sm: 104, md: 'max(95px, 16%)' },
            left: { xs: 20, sm: 64, lg: 88 },
            opacity: Math.max(0, 1 - progress / 2), pointerEvents: 'none',
            '@media (max-height: 660px) and (max-width: 599px), (max-height: 500px)': { display: 'none' },
          }}
        >
          <Typography variant="overline" sx={{ color: '#e9c991', fontSize: 10, fontWeight: 500, letterSpacing: '.28em',
            display: 'flex', gap: 1.5, alignItems: 'center',
            '&::before': { content: '""', width: 34, height: '1px', bgcolor: 'currentColor' } }}>
            Sistema solar
          </Typography>
          <Typography id="map-title" variant="h1" sx={{ fontFamily: 'Georgia, serif', fontWeight: 400,
            fontSize: 'clamp(2.1rem, 4.5vw, 4.8rem)', letterSpacing: '-.04em', textShadow: '0 3px 35px #000e' }}>
            Explora el <Box component="em" sx={{ color: '#f3debd' }}>cielo</Box>
          </Typography>
        </Box>
        <Stack
          data-chrome=""
          spacing={0.25}
          sx={{
            position: 'absolute', zIndex: 2, top: { xs: progress > 2 ? 85 : 162, sm: 'max(100px, 16%)' },
            left: { xs: 20, sm: 'auto' }, right: { sm: 48, md: 64, lg: 88 },
            textAlign: { sm: 'right' }, alignItems: { sm: 'flex-end' },
            maxWidth: { xs: 'calc(100% - 40px)', sm: '44%', md: '40%' },
            '@media (max-height: 660px) and (max-width: 599px)': {
              top: 78, '& > a, & > .MuiTypography-caption': { fontSize: 10.5, lineHeight: 1.35 },
            },
            '@media (max-height: 500px)': { top: 72, '& > a, & > .MuiTypography-caption': { display: 'none' } },
            textShadow: '0 2px 12px #000',
          }}
        >
          <Typography variant="overline" color="text.secondary" sx={{ lineHeight: 1.4, color: '#e9c991', fontSize: 10, fontWeight: 500 }}>
            {scale.title}
          </Typography>
          {scale.value && (
            <Typography
              data-atlas-distance
              component="span"
              sx={{ fontSize: { xs: '1.42rem', sm: 'clamp(1.5rem, 2.6vw, 2.65rem)' }, fontFamily: 'Consolas, monospace', fontWeight: 400, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}
            >
              {scale.value}
            </Typography>
          )}
          {scale.source ? (
            <Link href={scale.source} target="_blank" rel="noreferrer" variant="caption" color="text.secondary" underline="hover">
              {scale.note}
            </Link>
          ) : scale.note && (
            <Typography variant="caption" color="text.secondary">{scale.note}</Typography>
          )}
        </Stack>
        <Stack
          data-chrome=""
          spacing={0.5}
          sx={{
            position: 'absolute', zIndex: 2,
            bottom: { xs: 8, md: 20 }, left: { xs: 20, sm: 64, lg: 88 }, right: { xs: 20, sm: 64, lg: 88 },
            pointerEvents: 'none',
          }}
        >
          <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 2 }}>
            <Typography id="solar-radiation-label" variant="caption" color="text.secondary" sx={{ lineHeight: 1.3, '@media (max-width: 480px)': { fontSize: 10.5 } }}>
              Irradiancia solar · escala logarítmica
            </Typography>
            <Stack direction="row" sx={{ gap: 0.5 }}>
              <EnterContemplation onClick={onContemplate} />
              <Button
                id="object-picker"
                aria-haspopup="dialog"
                aria-controls={menuAnchor ? 'object-menu' : undefined}
                aria-expanded={menuAnchor ? 'true' : undefined}
                onClick={(event) => setMenuAnchor(event.currentTarget)}
                startIcon={<TravelExploreRounded fontSize="small" />}
                size="small"
                sx={{ ...navControl, pointerEvents: 'auto', borderRadius: '20px', px: 1.3 }}
              >
                Objetos
              </Button>
            </Stack>
          </Stack>
          <Stack direction="row" spacing={{ xs: 1.4, sm: 2 }} sx={{ alignItems: 'center' }}>
            <IconButton
              aria-label="Desplazar a la izquierda"
              onClick={() => step(-1)}
              disabled={progress <= 0}
              sx={{ ...navControl, pointerEvents: 'auto' }}
            >
              <ChevronLeftRounded />
            </IconButton>
            <SolarProgress progress={progress} goTo={goTo} />
            <IconButton
              aria-label="Desplazar a la derecha"
              onClick={() => step(1)}
              disabled={progress >= 100}
              sx={{ ...navControl, pointerEvents: 'auto' }}
            >
              <ChevronRightRounded />
            </IconButton>
          </Stack>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={{ xs: 0.35, md: 3 }} sx={{ justifyContent: 'space-between' }}>
            <Stack direction="row" spacing={0.7} sx={{ alignItems: 'center', color: 'text.secondary', '@media (max-height: 680px)': { display: 'none' } }}>
              <OpenWithRounded sx={{ fontSize: 15 }} />
              <Typography id="panorama-instructions" variant="caption">
                Usa la rueda, arrastra o mueve la barra
              </Typography>
            </Stack>
            <Stack
              component="footer"
              direction={{ xs: 'column', sm: 'row' }}
              spacing={{ xs: 0.35, sm: 1.5 }}
              sx={{ alignItems: { sm: 'baseline' }, justifyContent: { md: 'flex-end' } }}
            >
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.4, fontSize: '0.69rem', textAlign: { md: 'right' } }}>
                Composición ilustrada · Vía Láctea:{' '}
                <Link href={skyImage.source} target="_blank" rel="noreferrer" color="inherit" sx={{ pointerEvents: 'auto' }}>
                  {skyImage.credit}
                </Link>
                {' · '}
                <Link href={skyImage.license} target="_blank" rel="noreferrer" color="inherit" sx={{ pointerEvents: 'auto' }}>
                  CC BY 4.0
                </Link>
                {' · recorte monocromo'}
              </Typography>
            </Stack>
          </Stack>
        </Stack>
        <Dialog id="object-menu" open={Boolean(menuAnchor)} onClose={() => setMenuAnchor(null)}
          aria-labelledby="catalog-title" fullWidth maxWidth="md" slotProps={{ paper: { sx: {
            bgcolor: '#0e0d0cf5', backgroundImage: 'none', border: '1px solid #ffffff21', borderRadius: 3,
            m: 1, width: 'calc(100% - 16px)', maxHeight: '88svh',
          } } }}>
          <DialogTitle id="catalog-title" sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            Catálogo celeste<Button onClick={() => setMenuAnchor(null)}>Cerrar</Button>
          </DialogTitle>
          <DialogContent>
            <CatalogBrowser groups={objectGroups} onSelect={object => {
              setMenuAnchor(null)
              const fraction = objectFraction(object)
              if (fraction != null) goTo(fraction, 'auto')
              onSelect(object)
            }} />
            <Button size="small" onClick={() => { setMenuAnchor(null); goTo(1, 'auto') }}>Por descubrir</Button>
          </DialogContent>
        </Dialog>
      </Box>
      <Box aria-hidden="true" sx={{ height: 'calc(var(--atlas-panorama-width) - 100cqw)' }} />
    </Box>
  )
}
