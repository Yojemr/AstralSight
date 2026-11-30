import app from 'astralsight-backend'

export default function handler(request, response) {
  const url = new URL(request.url, 'http://localhost')
  if (url.pathname === '/api/atlas') {
    const route = url.searchParams.get('route')
    request.url = route ? '/api/' + route : '/api'
  }
  return app(request, response)
}
