import { apiRequest } from '../api/client.js'

function request(path, payload) {
  return apiRequest(`/api/v1/auth${path}`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function registerUser(payload) {
  return request('/register', payload)
}

export function loginUser(payload) {
  return request('/login', payload)
}

export function verifyOtp(payload) {
  return request('/otp/verify', payload)
}

export function resetPassword(payload) {
  return request('/password/reset', payload)
}

export async function listAdminUsers() {
  return apiRequest('/api/v1/auth/admin/users')
}

export async function setUserApproval(id, approved) {
  return apiRequest(`/api/v1/auth/admin/users/${id}/approval?approved=${approved}`, {
    method: 'PATCH',
  })
}

export async function setUserActive(id, active) {
  return apiRequest(`/api/v1/auth/admin/users/${id}/active?active=${active}`, {
    method: 'PATCH',
  })
}

async function companyProfileRequest(id, method, profile) {
  return apiRequest(`/api/v1/auth/company/${id}/profile`, {
    method,
    ...(profile ? { body: JSON.stringify(profile) } : {}),
  })
}

export const getCompanyProfile = (id) => companyProfileRequest(id, 'GET')
export const updateCompanyProfile = (id, profile) => companyProfileRequest(id, 'PUT', profile)

async function studentProfileRequest(id, method, profile) {
  const data = await apiRequest(`/api/v1/auth/student/${id}/profile`, {
    method,
    ...(profile ? { body: JSON.stringify(profile) } : {}),
  })
  return { ...data, userId: data.id }
}

export const getStudentProfile = (id) => studentProfileRequest(id, 'GET')
export const updateStudentProfile = (id, profile) => studentProfileRequest(id, 'PUT', profile)
