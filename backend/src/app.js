import express from 'express'
import { station } from './station.js'
import { auth } from './auth.js'
import { ApiError, sql } from './db.js'
import { observations } from './observations.js'

const origins = process.env.APP_ORIGIN
  ? [new URL(process.env.APP_ORIGIN).origin]
  : ['http://127.0.0.1:4199', 'http://127.0.0.1:4201']
const app = express()
app.disable('x-powered-by')
if (process.env.VERCEL === '1') app.set('trust proxy', 1)
app.use('/api', (request, response, next) => {
  response.set({
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin',
  })
  if (!['GET', 'HEAD', 'OPTIONS'].includes(request.method) && !origins.includes(request.get('origin'))) {
    throw new ApiError(403, 'Origen de solicitud no permitido.')
  }
  next()
})
app.use('/api', express.json({ limit: '24kb' }))
app.get('/api/health', async (request, response) => {
  await sql`SELECT 1 FROM astralsight.celestial_objects LIMIT 1`
  response.json({ database: 'ok' })
})

app.get('/api/station', station)
app.use('/api/auth', auth)
app.use('/api/observations', observations)
app.use('/api', (request, response) => response.status(404).json({ error: 'Ruta no encontrada.' }))
app.use((error, request, response, next) => {
  if (response.headersSent) return next(error)
  if (error instanceof ApiError) return response.status(error.status).json({ error: error.message })
  if (error.status === 413) return response.status(413).json({ error: 'El archivo excede el tamaño permitido.' })
  if (error.type === 'entity.parse.failed') return response.status(400).json({ error: 'El formato de la solicitud no es válido.' })
  console.error('Error interno de la API', error.code ?? error.name)
  response.status(500).json({ error: 'No se pudo completar la solicitud.' })
})

export default app
