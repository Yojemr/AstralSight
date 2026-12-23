import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { eclipticRoute, zodiac } from './zodiac.js'
import { matchesObject } from './catalogSearch.js'
import { catalogIds } from '../../../../../backend/db/catalogIds.js'
import figures from './asterisms.json' with { type: 'json' }
import fields from './deepCatalog.json' with { type: 'json' }

test('el recorrido incluye los doce signos y distingue a Ofiuco', () => {
  assert.equal(new Set(zodiac).size, 12)
  assert.equal(eclipticRoute.length, 13)
  assert.deepEqual(eclipticRoute.slice(7, 10), ['con-sco', 'con-oph', 'con-sgr'])
  for (const id of eclipticRoute) assert.ok(figures.groups[id]?.lines.length, id)
})

test('la búsqueda distingue M1 de M102 y admite acentos y nombres largos', () => {
  const object = { code: 'M1', name: 'Nebulosa del Cangrejo', keywords: 'NGC 1952' }
  assert.ok(matchesObject(object, 'Messier 1'))
  assert.ok(matchesObject(object, 'M 1'))
  assert.ok(matchesObject(object, 'NGC1952'))
  assert.ok(!matchesObject({ code: 'M102' }, 'M1'))
  assert.ok(matchesObject({ name: 'Pléyades' }, 'pleyades'))
  assert.ok(matchesObject({ code: 'C99' }, 'Caldwell 99'))
})

test('los trazados de las 88 constelaciones enlazan estrellas con coordenadas y magnitudes válidas', () => {
  const groups = Object.values(figures.groups)
  assert.equal(new Set(groups.map(group => group.abbr)).size, 88)
  for (const { stars, lines, abbr } of groups) {
    assert.ok(lines.length && stars.some(star => star.pc > 0), abbr)
    for (const star of stars) {
      assert.ok(Number.isFinite(star.mag) && star.ra >= 0 && star.ra < 360 && Math.abs(star.dec) <= 90, abbr)
      assert.ok(star.pc == null || star.pc > 0, abbr)
    }
    for (const line of lines) assert.ok(line.length >= 2 && line.every(i => stars[i]), abbr)
  }
})

test('Messier y Caldwell cubren todos los números sin duplicados y sin confundir M102 con M101', () => {
  const codes = Object.values(fields.deep).map(item => item.code).filter(Boolean)
  assert.equal(codes.length, 219)
  const unique = new Set(codes)
  for (const [prefix, count] of [['M', 110], ['C', 109]]) {
    for (let i = 1; i <= count; i++) assert.ok(unique.has(prefix + i), prefix + i)
  }
  assert.equal(fields.deep.m102.ngc, 'NGC 5866')
  assert.notEqual(fields.deep.m101.ngc, fields.deep.m102.ngc)
})

test('cada campo tiene imagen JPEG local y un identificador vinculable en Neon', async () => {
  const ids = new Set(await catalogIds())
  assert.equal(ids.size, 328)
  for (const [id, data] of Object.entries({ ...figures.groups, ...fields.deep })) {
    assert.ok(ids.has(id), id)
    assert.ok(data.ra >= 0 && data.ra < 360 && Math.abs(data.dec) <= 90 && data.fov > 0, id)
    const bytes = await readFile(new URL('../../../../public/atlas/survey/' + id + '.jpg', import.meta.url))
    assert.equal(bytes.readUInt16BE(0), 0xffd8, id)
    assert.equal(bytes.readUInt16BE(bytes.length - 2), 0xffd9, id)
  }
})
