import { createHash, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'
import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { ApiError, sql } from './db.js'

const derive = promisify(scrypt)
const ttl = 7 * 24 * 60 * 60 * 1000
const cookie = 'astralsight_session'
const cookieOptions = {
  httpOnly: true, sameSite: 'lax', path: '/',
  secure: process.env.VERCEL === '1' || Boolean(process.env.APP_ORIGIN?.startsWith('https://')),
}
const tokenHash = (token) => createHash('sha256').update(token).digest('hex')
const scryptOptions = { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024 }

function tokenFrom(request) {
  return request.headers.cookie?.match(/(?:^|;\s*)astralsight_session=([a-f0-9]{64})(?=;|$)/)?.[1] ?? null
}

function sessionHash(request) {
  const token = tokenFrom(request)
  return token ? tokenHash(token) : null
}

function newSession() {
  const token = randomBytes(32).toString('hex')
  return { token, hash: tokenHash(token), expires: new Date(Date.now() + ttl).toISOString() }
}

function credentials(body) {
  const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body?.password === 'string' ? body.password : ''
  if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !password || password.length > 128) {
    throw new ApiError(400, 'Escribe un correo y una contraseña válidos.')
  }
  return { email, password }
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const digest = await derive(password, salt, 64, scryptOptions)
  return salt + ':' + digest.toString('hex')
}

async function verifyPassword(password, stored) {
  const [salt, digest] = (stored ?? '00000000000000000000000000000000:' + '0'.repeat(128)).split(':')
  const expected = Buffer.from(digest, 'hex')
  const received = await derive(password, salt, 64, scryptOptions)
  return expected.length === received.length && timingSafeEqual(expected, received)
}

export async function currentUser(request) {
  const hash = sessionHash(request)
  if (!hash) return null
  const [user] = await sql`SELECT u.id, u.name, u.email, u.role FROM astralsight.sessions s
    JOIN astralsight.users u ON u.id = s.user_id
    WHERE s.token_hash = ${hash} AND s.expires_at > now()`
  return user ?? null
}

export function requireRole(role) {
  return async (request, response, next) => {
    const user = await currentUser(request)
    if (!user) throw new ApiError(401, 'Inicia sesión para continuar.')
    if (user.role !== role) throw new ApiError(403, 'Tu cuenta no tiene permiso para esta acción.')
    request.user = user
    next()
  }
}

export const auth = Router()
const authLimit = rateLimit({
  windowMs: 10 * 60 * 1000, limit: 25, standardHeaders: 'draft-8', legacyHeaders: false,
  message: { error: 'Demasiados intentos. Espera unos minutos para volver a intentar.' },
})

auth.get('/session', async (request, response) => {
  response.json({ user: await currentUser(request) })
})

auth.post('/register', authLimit, async (request, response) => {
  const { email, password } = credentials(request.body)
  const name = typeof request.body?.name === 'string' ? request.body.name.trim() : ''
  if (name.length < 2 || name.length > 80) throw new ApiError(400, 'Escribe un nombre de entre 2 y 80 caracteres.')
  if (password.length < 12) throw new ApiError(400, 'La contraseña debe tener al menos 12 caracteres.')

  const session = newSession()
  const digest = await hashPassword(password)
  const [user] = await sql`WITH account AS (
      INSERT INTO astralsight.users (name, email, password_hash) VALUES (${name}, ${email}, ${digest})
      ON CONFLICT (email) DO NOTHING RETURNING id, name, email, role
    ), new_session AS (
      INSERT INTO astralsight.sessions (token_hash, user_id, expires_at)
      SELECT ${session.hash}, id, ${session.expires}::timestamptz FROM account
    )
    SELECT id, name, email, role FROM account`
  if (!user) throw new ApiError(409, 'Ya existe una cuenta con ese correo.')
  response.cookie(cookie, session.token, { ...cookieOptions, maxAge: ttl }).status(201).json({ user })
})

auth.post('/login', authLimit, async (request, response) => {
  const { email, password } = credentials(request.body)
  const [account] = await sql`SELECT id, name, email, role, password_hash FROM astralsight.users WHERE email = ${email}`
  if (!await verifyPassword(password, account?.password_hash) || !account) {
    throw new ApiError(401, 'El correo o la contraseña son incorrectos.')
  }
  const session = newSession()
  const { password_hash, ...user } = account
  await sql.transaction([
    sql`DELETE FROM astralsight.sessions WHERE expires_at <= now() OR token_hash = ${sessionHash(request)}`,
    sql`INSERT INTO astralsight.sessions (token_hash, user_id, expires_at)
      VALUES (${session.hash}, ${user.id}, ${session.expires}::timestamptz)`,
  ])
  response.cookie(cookie, session.token, { ...cookieOptions, maxAge: ttl }).json({ user })
})

auth.post('/logout', async (request, response) => {
  const hash = sessionHash(request)
  if (hash) await sql`DELETE FROM astralsight.sessions WHERE token_hash = ${hash}`
  response.clearCookie(cookie, cookieOptions).status(204).end()
})
