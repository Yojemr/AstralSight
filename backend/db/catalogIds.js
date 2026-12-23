import { readFile } from 'node:fs/promises'

export async function catalogIds() {
  const read = name => readFile(new URL('../../frontend/src/features/explorer/data/' + name, import.meta.url), 'utf8')
  const [catalog, figures, deep] = await Promise.all(['catalog.js', 'asterisms.json', 'deepCatalog.json'].map(read))
  const journey = [...catalog.matchAll(/^    id: '([a-z0-9-]+)',/gm)].map(match => match[1])
  const groups = Object.keys(JSON.parse(figures).groups)
  const fields = Object.keys(JSON.parse(deep).deep)
  const ids = [...new Set([...journey, ...groups, ...fields])]
  if (!journey.length || new Set(journey).size !== journey.length || groups.length !== 88 ||
      fields.length < 219 || ids.some(id => !/^[a-z0-9-]+$/.test(id))) {
    throw new Error('No se pudo leer el catálogo de AstralSight.')
  }
  return ids
}
