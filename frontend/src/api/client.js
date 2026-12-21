const configuredApiUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:8082'

export const API_URL = configuredApiUrl
  .replace(/\/+$/, '')
  .replace(/\/api$/i, '')
  .replace(/\/$/, '')

function buildApiUrl(path) {
  const normalizedPath = `/${String(path).replace(/^\/+/, '')}`
  const base = API_URL || ''
  return `${base}${normalizedPath}`
}

export async function apiRequest(path, options = {}) {
  const isFormData = options.body instanceof FormData
  const headers = {
    ...(!isFormData && options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...(options.headers || {}),
  }
  let response
  try {
    response = await fetch(buildApiUrl(path), { ...options, headers })
  } catch (requestError) {
    if (requestError instanceof TypeError) {
      throw new Error('API inaccessible. Vérifiez que le serveur backend est démarré puis réessayez.')
    }
    throw requestError
  }

  const responseText = await response.text().catch(() => '')
  let data = null
  if (responseText) {
    try {
      data = JSON.parse(responseText)
    } catch {
      data = null
    }
  }

  if (!response.ok) {
    const detail = data?.detail
    const message = data?.message
      || (Array.isArray(detail) ? detail.map((item) => item?.msg).filter(Boolean).join(', ') : detail)
      || data?.error
      || (!data && responseText.trim() ? responseText.trim() : '')
      || `Une erreur est survenue (HTTP ${response.status}).`
    throw new Error(typeof message === 'string' ? message : `Une erreur est survenue (HTTP ${response.status}).`)
  }
  return data
}

export function analyzeApplication(payload) {
  return apiRequest('/api/v1/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}
