import { useEffect, useRef, useState } from 'react'
import useMediaQuery from '@mui/material/useMediaQuery'

export default function usePanorama() {
  const track = useRef(null)
  const viewport = useRef(null)
  const motion = useRef(null)
  const gesture = useRef(null)
  const suppressClick = useRef(false)
  const [dragging, setDragging] = useState(false)
  const [progress, setProgress] = useState(0)
  const reducedMotion = useMediaQuery('(prefers-reduced-motion: reduce)')
  const behavior = reducedMotion ? 'auto' : 'smooth'

  useEffect(() => {
    const element = viewport.current
    const lane = track.current
    let mirroredLeft = 0

    function syncFromPage() {
      const max = element.scrollWidth - element.clientWidth
      const scrolled = Math.max(0, Math.min(max, -lane.getBoundingClientRect().top))
      if (Math.abs(element.scrollLeft - scrolled) > 0.5) element.scrollLeft = scrolled
      mirroredLeft = element.scrollLeft
      const fraction = max > 0 ? scrolled / max : 0
      lane.style.setProperty('--atlas-sky-progress', String(fraction))
      setProgress(Math.round(fraction * 1000) / 10)
    }

    function syncFromHorizontalScroll() {
      const left = element.scrollLeft
      if (Math.abs(left - mirroredLeft) <= 0.5) return

      const fromTop = window.scrollY + lane.getBoundingClientRect().top
      window.scrollTo({ top: fromTop + left, behavior: 'auto' })
    }

    let frame, target, current, previous
    function stop() {
      cancelAnimationFrame(frame)
      frame = null
    }
    function advance(now) {
      const dt = Math.max(1, Math.min(60, now - previous))
      previous = now
      current += (target - current) * (1 - Math.exp(-dt / 108))
      const done = Math.abs(target - current) < 0.5
      const top = window.scrollY + lane.getBoundingClientRect().top
      window.scrollTo({ top: top + (done ? target : current), behavior: 'instant' })
      frame = done ? null : requestAnimationFrame(advance)
    }
    function glide(delta) {
      if (!frame) {
        current = target = element.scrollLeft
        previous = performance.now()
        frame = requestAnimationFrame(advance)
      }
      target = Math.max(0, Math.min(element.scrollWidth - element.clientWidth, target + delta))
    }
    function wheel(event) {
      if (reducedMotion || event.ctrlKey || !event.cancelable || gesture.current ||
          Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) {
        stop()
        return
      }
      event.preventDefault()
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? element.clientWidth : 1
      glide(event.deltaY * unit)
    }
    motion.current = { stop, glide }
    lane.addEventListener('wheel', wheel, { passive: false })
    window.addEventListener('keydown', stop)
    let previousWidth = element.scrollWidth - element.clientWidth
    const resize = new ResizeObserver(() => {
      const width = element.scrollWidth - element.clientWidth
      if (previousWidth && width !== previousWidth) {
        stop()
        const top = window.scrollY + lane.getBoundingClientRect().top
        window.scrollTo(0, top + width * mirroredLeft / previousWidth)
      }
      previousWidth = width
      syncFromPage()
    })
    syncFromPage()

    resize.observe(element)
    window.addEventListener('scroll', syncFromPage, { passive: true })
    element.addEventListener('scroll', syncFromHorizontalScroll, { passive: true })
    return () => {
      stop()
      lane.removeEventListener('wheel', wheel)
      window.removeEventListener('keydown', stop)
      resize.disconnect()
      window.removeEventListener('scroll', syncFromPage)
      element.removeEventListener('scroll', syncFromHorizontalScroll)
    }
  }, [reducedMotion])

  function setPosition(left, scrollBehavior) {
    motion.current?.stop()
    const element = viewport.current
    const max = element.scrollWidth - element.clientWidth
    const fromTop = window.scrollY + track.current.getBoundingClientRect().top
    window.scrollTo({
      top: fromTop + Math.max(0, Math.min(max, left)),
      behavior: scrollBehavior,
    })
  }

  function step(direction) {
    const element = viewport.current
    setPosition(element.scrollLeft + direction * element.clientWidth * 0.74, behavior)
  }

  function goTo(fraction, scrollBehavior = behavior) {
    const element = viewport.current
    setPosition((element.scrollWidth - element.clientWidth) * fraction, scrollBehavior)
  }

  function start(event) {
    motion.current?.stop()
    suppressClick.current = false
    if (!event.isPrimary || event.pointerType !== 'mouse' || event.button !== 0) return
    gesture.current = {
      id: event.pointerId,
      x: event.clientX,
      startLeft: viewport.current.scrollLeft,
      moved: false, last: event.timeStamp, lastX: event.clientX, velocity: 0,
    }
  }

  function move(event) {
    const pointer = gesture.current
    if (!pointer || pointer.id !== event.pointerId) return
    const offset = event.clientX - pointer.x
    if (!pointer.moved) {
      if (Math.abs(offset) < 6) return
      event.currentTarget.setPointerCapture(pointer.id)
      pointer.moved = true
      suppressClick.current = true
      setDragging(true)
    }
    const elapsed = Math.max(1, event.timeStamp - pointer.last)
    pointer.velocity = pointer.velocity * 0.45 + 0.55 * (pointer.lastX - event.clientX) / elapsed
    pointer.last = event.timeStamp
    pointer.lastX = event.clientX
    setPosition(pointer.startLeft - offset, 'auto')
  }

  function finish(event) {
    if (gesture.current?.id !== event.pointerId) return
    const { moved, last, velocity } = gesture.current
    if (!reducedMotion && moved && event.type === 'pointerup' && event.timeStamp - last < 80) {
      motion.current?.glide(Math.max(-360, Math.min(360, velocity * 115)))
    }
    gesture.current = null
    setDragging(false)
  }

  function preventDragClick(event) {
    if (suppressClick.current && event.detail > 0) {
      event.stopPropagation()
      event.preventDefault()
      suppressClick.current = false
    }
  }

  function handleKeyDown(event) {
    if (event.currentTarget !== event.target) return
    switch (event.key) {
      case 'ArrowLeft':
        event.preventDefault()
        step(-1)
        break
      case 'ArrowRight':
        event.preventDefault()
        step(1)
        break
      case 'Home':
        event.preventDefault()
        goTo(0)
        break
      case 'End':
        event.preventDefault()
        goTo(1)
        break
      default:
        break
    }
  }

  return {
    track, viewport, progress, dragging, step, goTo,
    viewportHandlers: {
      onPointerDown: start,
      onPointerMove: move,
      onPointerUp: finish,
      onPointerCancel: finish,
      onLostPointerCapture: finish,
      onPointerLeave: (event) => {
        if (!gesture.current?.moved) finish(event)
      },
      onClickCapture: preventDragClick,
      onKeyDown: handleKeyDown,
    },
  }
}
