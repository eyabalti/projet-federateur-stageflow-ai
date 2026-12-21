export const API_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:8082').replace(/\/+$/, '')

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(!isFormData && options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  }
  let response
  try {
    response = await fetch(`${API_URL}${path}`, { ...options, headers })
  } catch (requestError) {
    if (requestError instanceof TypeError) {
      throw new Error('API inaccessible. Vérifiez que le serveur backend est démarré puis réessayez.')
    }
    throw requestError
  }
  const data = await response.json().catch(() => null)
  if (!response.ok) {
    const detail = data?.detail
    const message = data?.message
      || (Array.isArray(detail) ? detail.map((item) => item?.msg).filter(Boolean).join(', ') : detail)
      || data?.error
      || 'Une erreur est survenue.'
    throw new Error(typeof message === 'string' ? message : 'Une erreur est survenue.')
  }
  return data
}

export function analyzeApplication(payload) {
  return apiRequest('/api/v1/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
