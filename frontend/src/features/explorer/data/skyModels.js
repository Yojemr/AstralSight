import catalog from './asterisms.json'
import { markerImageFor } from './catalog'

export const figures = catalog.groups
const tau = 2 * Math.PI
const rad = Math.PI / 180

// Equatorial coordinates projected into a local camera frame, with distances in parsecs.
export function stellarProjection(group, size) {
  const { stars } = group
  const ra = group.ra * rad, dec = group.dec * rad
  const positions = stars.map(star => {
    const a = star.ra * rad - ra, d = star.dec * rad
    const distance = star.pc ?? 1
    const forward = Math.cos(d) * Math.cos(a)
    return {
      known: star.pc != null,
      x: -distance * Math.cos(d) * Math.sin(a),
      y: distance * (Math.sin(dec) * forward - Math.cos(dec) * Math.sin(d)),
      z: distance * (Math.cos(dec) * forward + Math.sin(dec) * Math.sin(d)),
      radius: size * Math.max(0.003, 0.0105 - star.mag * 0.0016),
    }
  })
  const depth = Math.min(...positions.filter(p => p.known).map(p => p.z))
  const extent = Math.max(...positions.map(p => Math.max(Math.abs(p.x), Math.abs(p.y)) / p.z))
  const focal = 0.39 * size / extent
  return { positions, depth, extent, focal }
}

function constellation(ctx, group, size) {
  const { lines } = group
  const { positions, depth, extent, focal } = stellarProjection(group, size)
  return (time, rotation) => {
    const shift = Math.sin(time / 11000 + rotation * tau) * depth * extent * 0.22
    const projected = positions.map(p => ({
      x: size / 2 + focal * (p.x - (p.known ? shift : 0)) / p.z,
      y: size / 2 + focal * p.y / p.z,
    }))
    ctx.clearRect(0, 0, size, size)
    ctx.beginPath()
    for (const line of lines) {
      line.forEach((index, i) => {
        const p = projected[index]
        if (i) ctx.lineTo(p.x, p.y)
        else ctx.moveTo(p.x, p.y)
      })
    }
    ctx.lineWidth = size / 370
    ctx.strokeStyle = '#e5d8caa8'
    ctx.stroke()
    projected.forEach(({ x, y }, i) => {
      const r = positions[i].radius * (1 + 0.08 * Math.sin(i * 2 + time / 1100))
      const glow = ctx.createRadialGradient(x, y, 0, x, y, r * 7)
      glow.addColorStop(0, '#fff')
      glow.addColorStop(0.12, '#fff7df')
      glow.addColorStop(0.22, '#ffdf995a')
      glow.addColorStop(1, '#ffe2b000')
      ctx.fillStyle = glow
      ctx.fillRect(x - r * 7, y - r * 7, r * 14, r * 14)
    })
  }
}

// Luminance samples form a point cloud. Depth is artistic, not an astrometric measurement.
async function nebula(ctx, id, size) {
  const image = new Image()
  image.src = markerImageFor(id)
  await image.decode()
  const grid = Math.min(320, size)
  const buffer = document.createElement('canvas')
  buffer.width = buffer.height = grid
  const layer = buffer.getContext('2d')
  const k = grid / Math.max(image.width, image.height)
  const w = image.width * k, h = image.height * k
  layer.drawImage(image, (grid - w) / 2, (grid - h) / 2, w, h)
  const colors = layer.getImageData(0, 0, grid, grid).data
  const cloud = []
  const disk = ['sombrero', 'via-lactea', 'andromeda'].includes(id)
  for (let i = 0; i < grid ** 2; i++) {
    const x = i % grid - grid / 2, y = Math.floor(i / grid) - grid / 2
    const radius = Math.hypot(x / w, y / h)
    const opacity = colors[i * 4 + 3] / 255 * Math.min(1, (0.5 - radius) * 7)
    const peak = Math.max(colors[i * 4], colors[i * 4 + 1], colors[i * 4 + 2])
    if (opacity <= 0 || peak < 9) continue
    const depth = (0.3 * Math.sin(x / 34 + y / 41) + 0.19 * Math.cos(y / 18 - x / 47)) * grid * (0.5 - radius)
    const z = disk ? 0.65 * y + depth * 0.32 : depth * 0.72
    cloud.push(x, y, z, opacity * 1.05, i * 4)
  }
  const samples = Float32Array.from(cloud)
  const frame = layer.createImageData(grid, grid)
  const out = frame.data
  return (time, rotation) => {
    const angle = Math.sin(time / 9500) * 0.23 - rotation * tau
    const c = Math.cos(angle), s = Math.sin(angle)
    out.fill(0)
    for (let i = 0; i < samples.length; i += 5) {
      const x = samples[i], y = samples[i + 1], z = samples[i + 2]
      const px = grid / 2 + (x * c + z * s) * 0.95
      const py = grid / 2 + y * 0.95
      const col = Math.floor(px), row = Math.floor(py)
      if (col < 0 || col >= grid - 1 || row < 0 || row >= grid - 1) continue
      const source = samples[i + 4]
      for (let j = 0; j < 4; j++) {
        const a = j % 2, b = j >> 1
        const index = 4 * ((row + b) * grid + col + a)
        const weight = samples[i + 3] * (1 - Math.abs(px - col - a)) * (1 - Math.abs(py - row - b))
        out[index] += colors[source] * weight
        out[index + 1] += colors[source + 1] * weight
        out[index + 2] += colors[source + 2] * weight
        out[index + 3] = Math.min(255, out[index + 3] + weight * 255)
      }
    }
    layer.putImageData(frame, 0, 0)
    ctx.clearRect(0, 0, size, size)
    ctx.drawImage(buffer, 0, 0, size, size)
  }
}

export async function makeSkyModel(canvas, id, size) {
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  return figures[id] ? constellation(ctx, figures[id], size) : nebula(ctx, id, size)
}
