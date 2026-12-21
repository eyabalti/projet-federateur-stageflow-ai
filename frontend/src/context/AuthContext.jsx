import { createContext, useMemo, useState } from 'react'

export const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('stageflow_token'))
  const [role, setRole] = useState(() => localStorage.getItem('stageflow_role'))
  const [profile, setProfile] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem('stageflow_profile') || 'null')
    } catch {
      return null
    }
  })

  const login = (nextToken, nextRole = 'Administrateur', nextProfile = null) => {
    localStorage.setItem('stageflow_token', nextToken)
    localStorage.setItem('stageflow_role', nextRole)
    if (nextProfile) {
      localStorage.setItem('stageflow_profile', JSON.stringify(nextProfile))
      setProfile(nextProfile)
    }
    setToken(nextToken)
    setRole(nextRole)
  }

  const logout = () => {
    localStorage.removeItem('stageflow_token')
    localStorage.removeItem('stageflow_role')
    localStorage.removeItem('stageflow_profile')
    setToken(null)
    setRole(null)
    setProfile(null)
  }

  const updateProfile = (nextProfile) => {
    const updated = { ...profile, ...nextProfile }
    localStorage.setItem('stageflow_profile', JSON.stringify(updated))
    setProfile(updated)
  }

  const value = useMemo(() => ({ token, role, profile, login, logout, updateProfile }), [token, role, profile])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
