export async function api(path, { method = 'GET', data, signal } = {}) {
  const upload = data instanceof FormData
  let response
  try {
    response = await fetch('/api' + path, {
      method,
      signal,
      headers: data && !upload ? { 'Content-Type': 'application/json' } : undefined,
      body: upload ? data : data ? JSON.stringify(data) : undefined,
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error('No se pudo conectar con AstralSight.')
  }
  if (response.status === 204) return
  const result = await response.json().catch(() => null)
  if (!response.ok || !result) throw new Error(result?.error ?? 'El servicio de AstralSight no está disponible.')
  return result
}
