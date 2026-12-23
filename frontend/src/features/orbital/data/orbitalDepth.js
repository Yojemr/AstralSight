// In the ecliptic view positive Z points toward the observer.
export function isOcculted({ x, y, z }, radius) {
  return z < 0 && x * x + y * y < radius * radius
}

// Keep both halves connected at z = 0 and preserve the dash phase in projected km.
export function splitTrack(points) {
  if (points.length < 2) return []
  const segments = []
  let distance = 0
  function append(a, b, front) {
    const length = Math.hypot(b.x - a.x, b.y - a.y)
    if (!length) return
    if (segments.at(-1)?.front !== front) {
      segments.push({ front, offset: distance, points: [a] })
    }
    segments.at(-1).points.push(b)
    distance += length
  }

  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1], b = points[i]
    if (a.z * b.z < 0) {
      const t = a.z / (a.z - b.z)
      const cross = { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y), z: 0 }
      append(a, cross, a.z > 0)
      append(cross, b, b.z > 0)
    } else {
      append(a, b, a.z + b.z >= 0)
    }
  }
  return segments
}
