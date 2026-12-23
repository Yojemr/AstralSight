import { useState, useEffect } from 'react'
import { day } from '../data/orbits'
import { getObject } from '../../explorer/data/catalog'

export function eventTitle(event) {
  return event.type === 'opposition' ? 'Oposición de ' + getObject(event.ids[0]).name : event.title
}

export function useCalendar(now) {
  const [events, setEvents] = useState(null)
  const today = Math.floor(now / day)
  useEffect(() => {
    const worker = new Worker(new URL('../data/calendar.worker.js', import.meta.url), { type: 'module' })
    worker.onmessage = ({ data }) => setEvents(data)
    worker.onerror = () => setEvents([])
    worker.postMessage(today * day)
    return () => worker.terminate()
  }, [today])
  return events
}
