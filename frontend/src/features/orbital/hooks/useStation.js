import { useEffect, useState } from 'react'

let cached
export default function useStation(active) {
  const [orbit, setOrbit] = useState(cached)
  useEffect(() => {
    if (!active) return
    const controller = new AbortController()
    let timer
    async function load() {
      const now = Date.now()
      try {
        if (!cached || now >= cached.refresh) {
          const response = await fetch('/api/station', { signal: controller.signal })
          if (!response.ok) throw new Error('Sin efemérides')
          const result = await response.json()
          if (!Array.isArray(result.states)) throw new Error('Datos orbitales no válidos')
          cached = { ...result, refresh: now + 30 * 60000 }
        }
        setOrbit(cached)
      } catch {
        if (!controller.signal.aborted) setOrbit(cached ?? null)
      }
      if (!controller.signal.aborted) timer = setTimeout(load, cached?.refresh > now ? cached.refresh - now : 5 * 60000)
    }
    load()
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [active])
  return orbit
}
