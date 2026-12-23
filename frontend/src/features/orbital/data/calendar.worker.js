import { calendar } from './calendar.js'

self.onmessage = ({ data }) => self.postMessage(calendar(data))
