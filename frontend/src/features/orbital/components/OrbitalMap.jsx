import { useEffect, useRef, useState } from 'react'
import { Box, Button, Collapse, IconButton, Paper, Stack, Typography, useMediaQuery } from '@mui/material'
import HubOutlined from '@mui/icons-material/HubOutlined'
import BlurOnRounded from '@mui/icons-material/BlurOnRounded'
import ExpandLessRounded from '@mui/icons-material/ExpandLessRounded'
import PushPinOutlined from '@mui/icons-material/PushPinOutlined'
import PushPinRounded from '@mui/icons-material/PushPinRounded'
import CloseRounded from '@mui/icons-material/CloseRounded'
import { contentEntry, easeOut, motion, stageEntry } from '../motion'
import SkyEvents from '../../../shared/components/SkyEvents'
import { EnterContemplation } from '../../explorer/components/Contemplation'
import NightBackdrop from './NightBackdrop'
import { skyImage } from '../../../shared/atlasAssets'
import { objectGroups } from '../../explorer/data/catalog'
import useSimulation from '../hooks/useSimulation'
import { dateLabel, timeLabel } from '../data/orbits'
import OrbitStage from './OrbitStage'
import PhysicalStage from './PhysicalStage'
import TimeControls, { Catalog } from './TimeControls'
import Events from './Events'
import { eventTitle, useCalendar } from '../hooks/useCalendar'

const glass = {
  bgcolor: '#090909ec', backdropFilter: 'blur(20px)', border: '1px solid #ffffff29',
  borderRadius: 3, boxShadow: '0 16px 50px #0008', backgroundImage: 'none',
}
const tabs = ['Tiempo', 'Objetos', 'Eventos']
const options = [
  { group: objectGroups[1], Icon: HubOutlined, side: 'left' },
  { group: objectGroups[2], Icon: BlurOnRounded, side: 'right' },
]

export default function OrbitalMap({ onSelect, dialogOpen, onContemplate }) {
  const sim = useSimulation(dialogOpen)
  const reduced = useMediaQuery('(prefers-reduced-motion: reduce)', { noSsr: true })
  const panelTiming = reduced ? 0 : { enter: 290, exit: 190 }
  const events = useCalendar(sim.now)
  const [panel, setPanel] = useState(null)
  const [pinned, setPinned] = useState(false)
  const [tab, setTab] = useState('Tiempo')
  const [calendarView, setCalendarView] = useState({ filter: 'all', selected: null, cityId: null })
  const timer = useRef(null)
  const trigger = useRef(null)
  const isVirtual = Boolean(sim.trip)
  const event = sim.trip?.event
  const open = panel === 'dock'

  useEffect(() => () => clearTimeout(timer.current), [])
  function show(id, fixed) {
    clearTimeout(timer.current)
    setPanel(id)
    setPinned(fixed)
  }
  function close() { show(null, false) }
  function hover(id) {
    return {
      onPointerEnter: e => {
        if (e.pointerType !== 'mouse' || (pinned && panel !== id)) return
        clearTimeout(timer.current)
        if (panel !== id && e.target.closest('button[aria-expanded]')) timer.current = setTimeout(() => show(id, false), 130)
      },
      onPointerLeave: e => {
        clearTimeout(timer.current)
        if (e.pointerType === 'mouse' && !pinned && panel === id) timer.current = setTimeout(close, 250)
      },
    }
  }
  function toggle(id, e) {
    trigger.current = e.currentTarget
    if (panel === id && pinned) close()
    else show(id, true)
  }
  function select(body) {
    close()
    onSelect(body)
  }
  function travel(destination) {
    sim.prepare(sim.period, 1, destination, true)
    setTab('Tiempo')
    close()
  }

  return (
    <Box component="section" aria-label="Mapa orbital" onKeyDown={e => {
      if (e.key === 'Escape' && panel) {
        close()
        trigger.current?.focus()
      }
    }} onPointerDown={e => { if (panel && !e.target.closest('[data-controls]')) close() }}
      sx={{
        height: '100svh', minHeight: 460, position: 'relative', overflow: 'hidden', isolation: 'isolate',
        backgroundImage: 'linear-gradient(180deg,#000d,#0004 45%,#000b), url(' + skyImage.src + ')',
        backgroundSize: 'cover', backgroundPosition: 'center', '--bar': { xs: '63px', sm: '71px' },
        '@media (prefers-reduced-motion: reduce)': {
          '& *, & *::after, & *::before': { transition: 'none !important', animation: 'none !important' },
        },
      }}>
      <NightBackdrop />
      <SkyEvents active={isVirtual && !dialogOpen} />
      <Box key={isVirtual ? 'virtual' : 'real'} sx={{ ...stageEntry, position: 'absolute', inset: 'var(--bar) 0 0' }}>
        {isVirtual
          ? <OrbitStage key={event?.instant ?? 'solar'} instant={sim.instant} trip={sim.trip} smoothSpin={sim.smoothSpin} event={event} onSelect={select} />
          : <PhysicalStage instant={sim.instant} onSelect={select} />}
      </Box>
      <Box data-chrome="" sx={{ position: 'absolute', top: 'calc(var(--bar) + 14px)', left: { xs: 1.5, sm: 4, lg: 10 },
        right: { xs: 1.5, sm: 4, lg: 10 }, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        {options.map(({ group, Icon, side }) => (
          <Box key={group.id} data-controls="" {...hover(group.id)}>
            <Button aria-expanded={panel === group.id} aria-label={group.title} title={group.title}
              onClick={e => toggle(group.id, e)}
              sx={{ borderRadius: 8, minWidth: 40, px: 1, gap: 1, color: panel === group.id ? '#ffdaab' : '#eee',
                '& svg': { transition: 'transform 420ms ' + easeOut },
                '&[aria-expanded=true] svg': { transform: 'rotate(30deg) scale(1.12)' },
              }}>
              <Icon sx={{ color: '#eec692' }} />
              <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>{group.title}</Box>
            </Button>
            <Collapse timeout={panelTiming} in={panel === group.id} unmountOnExit sx={{
              position: 'absolute', [side]: 0, top: '100%', width: 'min(360px, 100%)', zIndex: 4,
            }}>
              <Paper sx={{ ...glass, mt: 1, p: 1.5, maxHeight: 'min(60svh, 490px)', overflowY: 'auto' }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', pl: 1 }}>
                  <Typography sx={{ fontWeight: 700 }}>{group.title}</Typography>
                  <IconButton onClick={close} aria-label="Cerrar catálogo"><CloseRounded fontSize="small" /></IconButton>
                </Stack>
                <Catalog group={group} onSelect={select} />
              </Paper>
            </Collapse>
          </Box>
        ))}
        <Stack data-controls="" direction="row" aria-label="Modo orbital" sx={{
          ...glass, position: 'absolute', left: '50%', translate: '-50% 0', p: 0.45, borderRadius: 8,
          '&::before': {
            content: '""', position: 'absolute', inset: '4px auto 4px 4px', width: 'calc(50% - 4px)',
            borderRadius: 8, bgcolor: '#f6efe4', transform: isVirtual ? 'translateX(100%)' : 'none',
            [motion]: { transition: 'transform 340ms ' + easeOut },
          },
          '& button': { borderRadius: 8, width: 78, px: 1, gap: 0.8, fontSize: 13, color: '#ccc' },
          '& button[aria-pressed=true]': { bgcolor: 'transparent', color: '#141310' },
        }}>
          <Button aria-pressed={!isVirtual} onClick={() => { sim.live(); close(); setTab('Tiempo') }}>
            <Box component="span" sx={{ width: 6, height: 6, bgcolor: isVirtual ? '#888' : '#33815b', borderRadius: '50%' }} />
            Real
          </Button>
          <Button aria-pressed={isVirtual} onClick={e => {
            trigger.current = e.currentTarget
            if (!isVirtual) sim.prepare()
            setTab('Tiempo')
            show('dock', true)
          }}>Virtual</Button>
        </Stack>
      </Box>
      <Box data-chrome="" sx={{ position: 'absolute', right: { xs: 1.4, md: 3 }, top: 'calc(var(--bar) + 68px)' }}>
        <EnterContemplation onClick={() => { close(); onContemplate() }} />
      </Box>
      {isVirtual && <Typography data-chrome="" variant="caption" sx={{ position: 'absolute', bottom: 32, left: { sm: 3, lg: 10 },
        display: { xs: 'none', md: 'block' }, color: '#bfbfbf', pointerEvents: 'none' }}>
        Sistema solar · Distancias y tamaños sin escala
      </Typography>}
      <Box data-chrome="" data-controls="" {...hover('dock')} sx={{ position: 'absolute', bottom: 'max(12px, env(safe-area-inset-bottom))',
        left: '50%', translate: '-50% 0', width: 'min(314px, calc(100vw - 20px))', textAlign: 'center' }}>
        <Button aria-expanded={open} aria-label="Tiempo, objetos y eventos" onClick={e => toggle('dock', e)}
          sx={{ ...glass, width: '100%', px: 1, py: 0.85, borderRadius: 8, gap: 1.5, transition: 'border-color 240ms, background-color 240ms',
            '&:hover, &[aria-expanded=true]': { bgcolor: '#151515', borderColor: '#eec6927a' } }}>
          <ExpandLessRounded sx={{ transition: 'transform 300ms ' + easeOut, transform: open ? 'rotate(180deg)' : 'none', color: '#f3cd99' }} />
          {isVirtual && <Box aria-hidden="true" sx={{
            position: 'absolute', left: '10%', bottom: 0, height: 2, borderRadius: 1,
            width: '80%', bgcolor: '#ffffff18', overflow: 'hidden',
          }}>
            <Box sx={{ height: '100%', bgcolor: '#ffd197', transformOrigin: 'left' }}
              style={{ transform: 'scaleX(' + sim.progress + ')' }} />
          </Box>}
          <Box sx={{ lineHeight: 1.3 }}>
            <Typography component="span" sx={{ display: 'block', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums', fontWeight: 650, fontSize: { xs: 12, sm: 14 } }}>
              {dateLabel(sim.instant)} · {timeLabel(sim.instant)} COT
            </Typography>
            <Typography component="span" variant="caption" sx={{ color: '#e7c599' }}>
              {event ? eventTitle(event) + (sim.progress === 1 ? ' · Destino' : '') : isVirtual ? (sim.running ? 'Simulando' : sim.progress === 1 ? 'Destino alcanzado' : 'Simulación en pausa') :
                'Tiempo · Objetos · Eventos'}
            </Typography>
          </Box>
        </Button>
        <Collapse timeout={panelTiming} in={open} unmountOnExit sx={{ position: 'absolute', bottom: '100%', left: '50%',
          translate: '-50% 0', width: 'min(560px, 100vw - 20px)', textAlign: 'left' }}>
          <Paper sx={{ ...glass, mb: 1, p: { xs: 1.25, sm: 2 }, maxHeight: 'min(57svh, 490px)', overflowY: 'auto', scrollbarWidth: 'thin' }}>
            <Stack direction="row" sx={{ alignItems: 'center', mb: 1.5, borderBottom: '1px solid #ffffff20', pb: 1 }}>
              {tabs.map(name => (
                <Button key={name} aria-pressed={tab === name} onClick={() => setTab(name)}
                  sx={{ fontSize: { xs: 12, sm: 14 }, minWidth: 0, px: { xs: 0.8, sm: 1.5 }, borderRadius: 6,
                    color: tab === name ? '#ffdaab' : '#bcbcbc', bgcolor: tab === name ? '#ffcc8418' : 'transparent' }}>{name}</Button>
              ))}
              <IconButton size="small" sx={{ ml: 'auto' }} aria-label={pinned ? 'Soltar panel' : 'Fijar panel'}
                onClick={() => setPinned(!pinned)}>{pinned ? <PushPinRounded fontSize="small" /> : <PushPinOutlined fontSize="small" />}</IconButton>
              <IconButton size="small" aria-label="Cerrar panel" onClick={close}><CloseRounded fontSize="small" /></IconButton>
            </Stack>
            <Box key={tab} sx={contentEntry}>
              {tab === 'Tiempo' && <TimeControls sim={sim} onPlay={close} />}
              {tab === 'Objetos' && <Catalog group={objectGroups[0]} onSelect={select} />}
              {tab === 'Eventos' && <Events events={events} now={sim.now} onTravel={travel} view={calendarView} setView={setCalendarView} />}
            </Box>
          </Paper>
        </Collapse>
      </Box>
    </Box>
  )
}
