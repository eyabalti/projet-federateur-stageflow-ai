import { API_URL, apiRequest } from '../api/client.js'

export const listOffers = () => apiRequest('/api/v1/offers')
export const getOffer = (id) => apiRequest(`/api/v1/offers/${id}`)
export const listCompanyOffers = (companyId) => {
  if (!companyId) {
    return Promise.reject(new Error('Identifiant entreprise manquant. Reconnectez-vous.'))
  }
  return apiRequest(`/api/v1/offers/company/${companyId}`)
}
export const createOffer = (payload) => apiRequest('/api/v1/offers', {
  method: 'POST',
  body: JSON.stringify(payload),
})
export const updateOffer = (id, payload) => apiRequest(`/api/v1/offers/${id}`, {
  method: 'PUT',
  body: JSON.stringify(payload),
})
export const setOfferStatus = (id, status, actorId) => apiRequest(`/api/v1/offers/${id}/status?status=${status}&actorId=${actorId}`, {
  method: 'PATCH',
})
export const createApplication = ({ offerId, studentId, coverLetter, cv }) => {
  const body = new FormData()
  body.append('offerId', offerId)
  body.append('studentId', studentId)
  if (coverLetter) body.append('coverLetter', coverLetter)
  if (cv) body.append('cv', cv)
  return apiRequest('/api/v1/applications', { method: 'POST', body })
}
export const listStudentApplications = (studentId) => apiRequest(`/api/v1/applications/student/${studentId}`)
export const listOfferApplications = (offerId) => apiRequest(`/api/v1/applications/offer/${offerId}`)
export const listApplicationsForOffers = (offers) =>
  Promise.all(offers.map((offer) => listOfferApplications(offer.id))).then((groups) => groups.flat())
export const listCompanyAnalyses = (companyId) => {
  if (!companyId) {
    return Promise.reject(new Error('Identifiant entreprise manquant. Reconnectez-vous.'))
  }
  return apiRequest(`/api/v1/analyses?companyId=${encodeURIComponent(companyId)}`)
}

export const getApplicationCvUrl = (applicationId) =>
  `${API_URL}/api/v1/applications/${applicationId}/cv`

export const setApplicationDecision = (applicationId, payload) =>
  apiRequest(`/api/v1/applications/${applicationId}/decision`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })

export const setApplicationCvReview = (applicationId, payload) =>
  apiRequest(`/api/v1/applications/${applicationId}/cv-review`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  })

export async function analyzeCandidate(applicationId, requestedBy) {
  return apiRequest('/api/v1/analyze', {
    method: 'POST',
    body: JSON.stringify({ applicationId, requestedBy }),
  })
}

export async function analyzeUploadedCv({ cv, offerId, requestedBy }) {
  const body = new FormData()
  body.append('cv', cv)
  body.append('offerId', offerId)
  body.append('requestedBy', requestedBy)
  return apiRequest('/api/v1/analyze/cv', { method: 'POST', body })
}

export const analyzeSyntheticCv = ({ cvId, offerId, requestedBy }) => {
  const query = new URLSearchParams({ cvId, offerId, requestedBy })
  return apiRequest(`/api/v1/analyze/demo?${query}`, { method: 'POST' })
}
