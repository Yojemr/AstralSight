import { Router, raw } from 'express'
import { currentUser, requireRole } from './auth.js'
import { ApiError, sql } from './db.js'

const maximumPhoto = 4 * 1024 * 1024
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i
const photoPath = (id) => '/api/observations/' + id + '/photo'

function photoMedia(bytes) {
  if (bytes.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  if (bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP') return 'image/webp'
  return null
}

async function readUpload(request) {
  let form
  try {
    form = await new Request('http://localhost/upload', {
      method: 'POST', headers: { 'Content-Type': request.get('content-type') }, body: request.body,
    }).formData()
  } catch {
    throw new ApiError(400, 'Selecciona una fotografía JPG, PNG o WebP.')
  }
  const text = (name) => String(form.get(name) ?? '').trim()
  const objectId = text('objectId')
  const title = text('title')
  const observedOn = text('date')
  const equipment = text('equipment')
  const date = new Date(observedOn + 'T00:00:00Z')
  if (!/^[a-z0-9-]{1,80}$/.test(objectId) || !title || title.length > 100 || equipment.length > 120 ||
      !/^\d{4}-\d{2}-\d{2}$/.test(observedOn) || !Number.isFinite(date.getTime()) ||
      date.toISOString().slice(0, 10) !== observedOn || observedOn.startsWith('0000')) {
    throw new ApiError(400, 'Comprueba el objeto, el título, la fecha y el equipo.')
  }

  const file = form.get('file')
  if (!(file instanceof File) || !file.size || file.size > maximumPhoto) {
    throw new ApiError(400, 'Selecciona una imagen JPG, PNG o WebP de hasta 4 MB.')
  }
  const bytes = Buffer.from(await file.arrayBuffer())
  const media = photoMedia(bytes)
  if (!media || media !== file.type) throw new ApiError(400, 'El formato de la fotografía no es válido.')
  return { objectId, title, observedOn, equipment, media, data: bytes.toString('base64') }
}

function validPhotoId(value) {
  if (!uuid.test(value)) throw new ApiError(404, 'Fotografía no encontrada.')
  return value
}

export const observations = Router()

observations.get('/', async (request, response) => {
  const user = await currentUser(request)
  const own = user?.id ?? null
  const admin = user?.role === 'admin'
  const rows = await sql`SELECT o.id, o.object_id AS "objectId", o.title, o.observed_on::text AS date,
    o.equipment, o.status, u.name AS "authorName",
    CASE WHEN o.author_id = ${own}::uuid OR ${admin} THEN o.author_id END AS "authorId",
    CASE WHEN o.author_id = ${own}::uuid OR ${admin} THEN o.reason END AS reason
    FROM astralsight.observations o JOIN astralsight.users u ON u.id = o.author_id
    WHERE o.status = 'approved' OR o.author_id = ${own}::uuid OR ${admin}
    ORDER BY o.created_at DESC`
  response.json({ observations: rows.map((row) => ({ ...row, image: photoPath(row.id) })) })
})

observations.get('/:id/photo', async (request, response) => {
  const id = validPhotoId(request.params.id)
  const user = await currentUser(request)
  const [photo] = await sql`SELECT photo_type, encode(photo, 'base64') AS data FROM astralsight.observations
    WHERE id = ${id} AND (status = 'approved' OR author_id = ${user?.id ?? null}::uuid OR ${user?.role === 'admin'})`
  if (!photo) throw new ApiError(404, 'Fotografía no encontrada.')
  response.type(photo.photo_type).send(Buffer.from(photo.data, 'base64'))
})

observations.post('/', requireRole('user'), raw({ type: 'multipart/form-data', limit: maximumPhoto + 64 * 1024 }),
  async (request, response) => {
    const { objectId, title, observedOn, equipment, media, data } = await readUpload(request)
    const [object] = await sql`SELECT id FROM astralsight.celestial_objects WHERE id = ${objectId}`
    if (!object) throw new ApiError(400, 'Elige un objeto del atlas.')
    const [entry] = await sql`INSERT INTO astralsight.observations
      (author_id, object_id, title, observed_on, equipment, photo, photo_type)
      VALUES (${request.user.id}, ${objectId}, ${title}, ${observedOn}, ${equipment}, decode(${data}, 'base64'), ${media})
      RETURNING id`
    response.status(201).json({ id: entry.id })
  })

observations.patch('/:id', requireRole('admin'), async (request, response) => {
  const id = validPhotoId(request.params.id)
  const { status, reason } = request.body ?? {}
  if (!['approved', 'rejected'].includes(status)) throw new ApiError(400, 'El estado de revisión no es válido.')
  const why = status === 'rejected' && typeof reason === 'string' ? reason.trim() : ''
  if (status === 'rejected' && (!why || why.length > 300)) {
    throw new ApiError(400, 'Escribe un motivo de rechazo de hasta 300 caracteres.')
  }
  const [entry] = await sql`UPDATE astralsight.observations SET status = ${status}, reason = ${why},
    reviewed_by = ${request.user.id}, reviewed_at = now() WHERE id = ${id} AND status = 'pending'
    RETURNING id`
  if (!entry) throw new ApiError(409, 'El aporte no está pendiente de revisión.')
  response.json({ id: entry.id })
})
