import { atlasAsset } from '../../../shared/atlasAssets'

const tau = 2 * Math.PI
export const tilts = { tierra: -23, marte: -25, jupiter: 3, saturno: -16, urano: 82, neptuno: -28, haumea: -22 }
const retrograde = new Set(['venus', 'urano', 'pluton'])
export const flattening = { jupiter: 0.94, saturno: 0.91, haumea: 0.59, ceres: 0.94 }
export const atmosphere = { tierra: [74, 164, 246], marte: [156, 70, 30], venus: [192, 139, 65], neptuno: [65, 121, 219] }

async function surface(id, width) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = width / 2
  const ctx = canvas.getContext('2d')
  for (const layer of id === 'tierra' ? ['tierra', 'nubes'] : [id]) {
    const image = new Image()
    image.src = atlasAsset('surfaces/' + layer + '.jpg')
    await image.decode()
    if (layer === 'nubes') ctx.globalCompositeOperation = 'screen'
    ctx.drawImage(image, 0, 0, width, width / 2)
  }
  return ctx.getImageData(0, 0, width, width / 2).data
}

export function rotationOffset(id, time, rotation) {
  const period = id === 'jupiter' || id === 'saturno' ? 44000 : 72000
  return rotation - (retrograde.has(id) ? -1 : 1) * time / period
}

async function ringProfile(size) {
  const source = new Image()
  source.src = atlasAsset('surfaces/anillos.png')
  await source.decode()
  const strip = document.createElement('canvas')
  strip.width = Math.max(64, Math.round(size * 0.24))
  strip.height = 1
  const ctx = strip.getContext('2d')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(source, 0, 0, strip.width, 1)
  const profile = ctx.getImageData(0, 0, strip.width, 1).data
  return (radius, x, z) => {
    if (radius < 1.11 || radius >= 2.3) return null
    const i = Math.floor((radius - 1.11) / 1.19 * strip.width) * 4
    const shadow = z < 0 ? Math.max(0, 1 - Math.abs(x + 0.55 * z) / 0.97) : 0
    const light = (68 + profile[i]) * (1 - 0.78 * Math.min(1, shadow * 5))
    return [light, light * 0.92, light * 0.8, profile[i + 3] * 0.92]
  }
}

// Orthographic rays intersect the globe and the ring plane. Only longitude changes during rotation.
export async function makeGlobe(canvas, id, size, real = false) {
  const small = size <= 144
  if (id === 'saturno') size = Math.min(860, Math.round(size * 1.8))
  const ringColor = id === 'saturno' ? await ringProfile(size) : null
  const overlay = []
  const width = size < 150 ? 512 : size < 340 ? 1024 : 2048
  const texture = await surface(id, width)
  const ctx = canvas.getContext('2d')
  canvas.width = canvas.height = size
  const frame = ctx.createImageData(size, size)
  const pixels = frame.data
  const samples = new Float32Array(size * size * 5)
  const normals = (small || real) ? new Float32Array(size * size * 3) : null
  const angle = (tilts[id] || 0) * tau / 360
  const cos = Math.cos(angle), sin = Math.sin(angle)
  const tilt = id === 'saturno' ? 0.34 : 0.1
  const elevation = Math.sqrt(1 - tilt * tilt)
  const radius = size * (id === 'saturno' ? 1 / 4.68 : real ? 1 / 2.03 : id === 'sol' ? 0.406 : 0.457)
  const haze = atmosphere[id] || [0, 0, 0]
  let count = 0
  for (let i = 0; i < size * size; i++) {
    const dx = (i % size + 0.5 - size / 2) / radius
    const dy = (Math.floor(i / size) + 0.5 - size / 2) / radius
    const x = cos * dx + sin * dy
    const y = cos * dy - sin * dx
    const v = y / (flattening[id] || 1)
    const depth = 1 - x * x - v * v
    const z = Math.sqrt(Math.max(0, depth))
    if (id === 'saturno') {
      const ringZ = y * elevation / tilt
      const color = ringColor(Math.hypot(x, y / tilt), x, ringZ)
      if (color && (depth < 0 || ringZ > z)) {
        if (depth < 0) {
          pixels.set(color, i * 4)
          continue
        }
        overlay.push([i * 4, color])
      }
    }
    if (depth < 0) continue
    const longitude = Math.atan2(x, z * elevation + v * tilt) / tau + 0.5
    const latitude = 0.5 + Math.asin(Math.max(-1, Math.min(1, v * elevation - z * tilt))) / Math.PI
    const light = Math.max(0, 0.79 * z - 0.54 * dx - 0.29 * dy)
    if (normals) {
      normals[i * 3] = dx
      normals[i * 3 + 1] = dy
      normals[i * 3 + 2] = z
    }
    samples[count++] = i * 4
    samples[count++] = longitude * width
    samples[count++] = Math.min(width / 2 - 1, Math.floor(latitude * width / 2)) * width
    samples[count++] = id === 'sol' ? 0.74 + 0.4 * z : 0.08 + 1.09 * Math.sqrt(light)
    samples[count++] = (1 - z) ** 3 * (light + 0.15)
    pixels[i * 4 + 3] = Math.min(255, depth * radius * 128)
  }
  return function render(time, rotation = 0, sunlight) {
    const turn = (rotationOffset(id, time, rotation) + (id === 'pluton' ? .39 : 0)) * width
    for (let i = 0; i < count; i += 5) {
      const offset = samples[i], u = samples[i + 1] + turn, row = samples[i + 2]
      const col = Math.floor(u), blend = u - col
      const a = 4 * (row + (col & (width - 1)))
      const b = 4 * (row + ((col + 1) & (width - 1)))
      let intensity = samples[i + 3]
      const rim = samples[i + 4]
      if (sunlight && normals && id !== 'sol') {
        const index = offset / 4 * 3
        const dot = normals[index] * sunlight.x + normals[index + 1] * sunlight.y
        intensity = real ? 0.105 + 1.04 * Math.sqrt(Math.max(0, dot + sunlight.z * normals[index + 2]))
          : 0.18 + Math.sqrt(Math.max(0, 0.78 * dot + 0.62 * normals[index + 2]))
      }
      for (let c = 0; c < 3; c++) {
        const value = texture[a + c] + blend * (texture[b + c] - texture[a + c])
        pixels[offset + c] = value * intensity + haze[c] * rim
      }
    }
    for (const [offset, color] of overlay) {
      for (let c = 0; c < 3; c++) pixels[offset + c] += (color[c] - pixels[offset + c]) * color[3] / 255
    }
    ctx.putImageData(frame, 0, 0)
  }
}
