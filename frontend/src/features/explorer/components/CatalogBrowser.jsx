import { useState } from 'react'
import { Box, Button, ButtonBase, Pagination, Stack, TextField, Typography } from '@mui/material'
import { zodiac } from '../data/zodiac'
import { matchesObject } from '../data/catalogSearch'
import { figures, stellarProjection } from '../data/skyModels'
import { markerImageFor } from '../data/catalog'

function Thumbnail({ item, compact }) {
  const figure = figures[item.id]
  const size = compact ? 52 : 76
  if (!figure) return <Box component="img" alt="" loading="lazy" src={markerImageFor(item.id)}
    sx={{ width: size, aspectRatio: 1, objectFit: 'contain', borderRadius: item.extended ? '50%' : 0 }} />
  const { positions, focal } = stellarProjection(figure, 100)
  const coords = positions.map(p => [50 + focal * p.x / p.z, 50 + focal * p.y / p.z])
  return <Box component="svg" aria-hidden="true" viewBox="0 0 100 100" sx={{ width: size, height: size }}>
    {figure.lines.map((indices,i) => <polyline key={i} points={indices.map(index => coords[index].join(',')).join(' ')}
      fill="none" stroke="#cfb58e" strokeWidth="1.1" />)}
    {coords.map(([x,y],i) => <circle key={i} cx={x} cy={y} r={Math.max(1.6, 4 - figure.stars[i].mag * .45)} fill="#fff0d7" />)}
  </Box>
}

export default function CatalogBrowser({ groups, onSelect, compact }) {
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('Todos')
  const [page, setPage] = useState(1)
  const entries = groups.flatMap(group => group.objects)
  const categories = [...new Set(entries.map(item => item.region ?? 'Sistema solar'))]
  if (categories.includes('Constelaciones')) categories.splice(categories.indexOf('Constelaciones') + 1, 0, 'Zodíaco')
  const matches = entries.filter(item => (category === 'Todos' ||
    (category === 'Zodíaco' ? zodiac.includes(item.id) : (item.region ?? 'Sistema solar') === category)) &&
    matchesObject(item, query))
  if (category === 'Zodíaco') matches.sort((a, b) => zodiac.indexOf(a.id) - zodiac.indexOf(b.id))
  const limit = compact ? 6 : 12
  return <Stack spacing={1.3} sx={{ pt: 0.75 }}>
    <TextField label="Buscar por nombre o código" type="search" size="small" value={query}
      onChange={event => { setQuery(event.target.value); setPage(1) }} />
    {categories.length > 1 && <Stack direction="row" useFlexGap sx={{ flexWrap: 'wrap', gap: 0.5 }}>
      {['Todos', ...categories].map(value => <Button key={value} size="small" aria-pressed={category === value}
        onClick={() => { setCategory(value); setPage(1) }}
        sx={{ borderRadius: 5, px: 1.25, minWidth: 0, color: '#ccc', '&[aria-pressed=true]': { color: '#ffd49c', bgcolor: '#f8bd721c' } }}>
        {value}
      </Button>)}
    </Stack>}
    <Typography role="status" variant="caption" color="text.secondary">
      {matches.length ? matches.length + (matches.length === 1 ? ' resultado' : ' resultados') : 'Sin coincidencias. Prueba otro nombre o código.'}
    </Typography>
    <Box sx={{ display: 'grid', gap: 1, gridTemplateColumns: compact ? 'repeat(2, minmax(0,1fr))' :
      { xs: 'repeat(2,minmax(0,1fr))', sm: 'repeat(3,minmax(0,1fr))', md: 'repeat(4,minmax(0,1fr))' } }}>
      {matches.slice((page - 1) * limit, page * limit).map(item => (
        <ButtonBase key={item.id} onClick={() => onSelect(item)} sx={{
          flexDirection: 'column', gap: 0.5, borderRadius: 2, p: 1, bgcolor: '#ffffff05',
          '&:hover, &.Mui-focusVisible': { bgcolor: '#f7d0981d' },
          '@media (prefers-reduced-motion: no-preference)': { transition: 'background-color 200ms', '& img': { transition: 'scale 320ms' }, '&:hover img': { scale: '1.07' } },
        }}>
          <Thumbnail item={item} compact={compact} />
          <Typography variant="body2" sx={{ overflowWrap: 'anywhere' }}>{item.name}</Typography>
          <Typography variant="caption" color="text.secondary">
            {[item.code && !item.name.includes(item.code) && !item.type.includes(item.code) && item.code, item.type].filter(Boolean).join(' · ')}
          </Typography>
        </ButtonBase>
      ))}
    </Box>
    {matches.length > limit && <Pagination size="small" count={Math.ceil(matches.length / limit)} page={page}
      siblingCount={0} onChange={(_, next) => setPage(next)} sx={{ alignSelf: 'center' }}
      getItemAriaLabel={(type, index) => type === 'page' ? 'Página ' + index : type === 'next' ? 'Página siguiente' : 'Página anterior'} />}
  </Stack>
}
