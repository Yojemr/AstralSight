import { keyframes } from '@mui/material/styles'

export const motion = '@media (prefers-reduced-motion: no-preference)'
export const easeOut = 'cubic-bezier(0.22, 1, 0.36, 1)'

const arrive = keyframes({
  from: { opacity: 0, transform: 'scale(0.975)' },
  to: { opacity: 1, transform: 'scale(1)' },
})
const reveal = keyframes({
  from: { opacity: 0, transform: 'translateY(8px)' },
  to: { opacity: 1, transform: 'translateY(0)' },
})
const trace = keyframes({
  from: { strokeDashoffset: 1 },
  to: { strokeDashoffset: 0 },
})
const shimmer = keyframes({
  '0%, 100%': { opacity: 0.2 },
  '48%': { opacity: 0.95 },
})
const radiance = keyframes({
  '0%, 100%': { opacity: 0.45, scale: '0.92' },
  '50%': { opacity: 0.85, scale: '1.08' },
})
const pulse = keyframes({
  from: { scale: '1', opacity: 0.9 },
  to: { scale: '2.3', opacity: 0 },
})

export const stageEntry = { [motion]: { animation: `${arrive} 480ms ${easeOut} both` } }
export const contentEntry = { [motion]: { animation: `${reveal} 280ms ${easeOut} backwards` } }
export const orbitTrace = { [motion]: { animation: `${trace} 1100ms ${easeOut} backwards` } }
export const twinkle = { [motion]: { animation: `${shimmer} 5s ease-in-out infinite` } }
export const locatorPulse = { [motion]: { animation: `${pulse} 850ms ease-out both` } }
export const corona = { [motion]: { animation: `${radiance} 6s ease-in-out infinite` } }
