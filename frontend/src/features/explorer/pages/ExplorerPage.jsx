import { lazy, Suspense, useCallback, useState } from 'react'
import Box from '@mui/material/Box'
import LinearProgress from '@mui/material/LinearProgress'
import Contemplation from '../components/Contemplation'
import SkyMap from '../components/SkyMap'

const ObjectDialog = lazy(() => import('../components/ObjectDialog'))

export default function ExplorerPage({ observations, user, MapView = SkyMap }) {
  const [contemplating, setContemplating] = useState(false)
  const [labels, setLabels] = useState(false)
  const exit = useCallback(() => setContemplating(false), [])
  const [selected, setSelected] = useState(null)
  const [open, setOpen] = useState(false)

  const showDetails = useCallback((object) => {
    setSelected(object)
    setOpen(true)
  }, [])

  return (
    <Box component="main" data-contemplation={contemplating || undefined} sx={{
      '& [data-chrome], & .atlas-name': { transition: 'opacity 450ms, visibility 450ms' },
      ...(contemplating && {
        '& [data-chrome]': { opacity: 0, visibility: 'hidden', pointerEvents: 'none' },
        ...(!labels && { '& .atlas-name': { opacity: '0 !important' } }),
      }),
      '@media (prefers-reduced-motion: reduce)': { '& [data-chrome], & .atlas-name': { transition: 'none' } },
    }}>
      <MapView onSelect={showDetails} dialogOpen={Boolean(selected)} contemplating={contemplating}
        onContemplate={() => setContemplating(true)} />
      {contemplating && <Contemplation tour={MapView === SkyMap} labels={labels} onLabels={() => setLabels(!labels)}
        dialogOpen={Boolean(selected)} onExit={exit} />}
      {selected && (
        <Suspense fallback={
          <LinearProgress
            aria-label="Cargando galería"
            sx={{ position: 'fixed', top: 0, left: 0, right: 0, zIndex: 'modal' }}
          />
        }>
          <ObjectDialog
            key={selected.id}
            object={selected}
            observations={observations}
            user={user}
            open={open}
            onClose={() => setOpen(false)}
            onExited={() => setSelected(null)}
          />
        </Suspense>
      )}
    </Box>
  )
}
