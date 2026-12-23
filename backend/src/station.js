const ephemeris = 'https://nasa-public-data.s3.amazonaws.com/iss-coords/current/ISS_OEM/ISS.OEM_J2K_EPH.txt'
const hour = 3600000
let last
let request
let retryAt = 0

export function readOrbit(body) {
  if (!/^OBJECT_ID\s*=\s*1998-067-A\s*$/m.test(body) || !/^REF_FRAME\s*=\s*EME2000\s*$/m.test(body) ||
      !/^TIME_SYSTEM\s*=\s*UTC\s*$/m.test(body)) throw new Error('Formato orbital no compatible')
  const issued = Date.parse(/^CREATION_DATE\s*=\s*(\S+)/m.exec(body)?.[1] + 'Z')
  const states = []
  for (const line of body.split('\n')) {
    if (!/^\d{4}-\d{2}-\d{2}T/.test(line)) continue
    const [iso, ...values] = line.trim().split(/\s+/)
    const time = Date.parse(iso + 'Z')
    const state = values.map(Number)
    const radius = Math.hypot(...state.slice(0, 3))
    const speed = Math.hypot(...state.slice(3))
    if (!Number.isFinite(time) || state.length !== 6 || !state.every(Number.isFinite) ||
        radius < 6500 || radius > 7100 || speed < 7 || speed > 8.5) continue
    if (states.at(-1)?.[0] === time) states.pop()
    if (!states.length || time > states.at(-1)[0]) states.push([time, ...state])
  }
  if (!Number.isFinite(issued) || states.length < 2) throw new Error('Efemérides incompletas')
  return { issued, states }
}

async function update() {
  const response = await fetch(ephemeris, { signal: AbortSignal.timeout(9500) })
  if (!response.ok) throw new Error('Fuente no disponible')
  const orbit = readOrbit(await response.text())
  const now = Date.now()
  if (orbit.states[0][0] > now || orbit.states.at(-1)[0] < now) throw new Error('Fuera del intervalo')
  last = { ...orbit, fetched: now }
}

export async function station(_req, res) {
  const now = Date.now()
  if ((!last || now - last.fetched > hour) && now >= retryAt) {
    request ??= update().catch(() => { retryAt = Date.now() + 5 * 60000 }).finally(() => { request = null })
    await request
  }
  const states = last?.states.filter(([time]) => time >= now - 2 * hour && time <= now + 3 * hour)
  if (!states?.length || states[0][0] > now || states.at(-1)[0] <= now) {
    return res.status(503).json({ error: 'Sin trayectoria vigente para la EEI.' })
  }
  res.set('Cache-Control', 'public, max-age=300, s-maxage=1800').json({ issued: last.issued, states })
}
