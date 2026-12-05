import { API_URL } from '../config/api'

export interface CorporateBranch {
  id: number
  companyName: string
  branchName: string
  branchAddress: string
  branchLat: number
  branchLng: number
  createdAt?: string
}

export interface StaffRouteSurvey {
  id: number
  surveyRef: string
  companyName: string
  branchName: string
  branchAddress: string
  branchLat: number
  branchLng: number
  houseAddress: string
  houseLat: number
  houseLng: number
  staffName: string
  staffEmail: string
  staffPhone: string
  department: string
  shiftWindow: string
  returnTime: string
  notes: string
  createdAt: string
}

export interface CreateRouteSurveyPayload {
  companyName: string
  branchName: string
  branchAddress: string
  branchLat: number
  branchLng: number
  houseAddress: string
  houseLat: number
  houseLng: number
  staffName: string
  staffEmail?: string
  staffPhone?: string
  department?: string
  shiftWindow?: string
  returnTime?: string
  notes?: string
}

class RouteSurveyService {
  async listBranches(): Promise<CorporateBranch[]> {
    try {
      const res = await fetch(`${API_URL}/corporate-branches`)
      if (!res.ok) return []
      const data = await res.json()
      return Array.isArray(data.branches) ? data.branches : []
    } catch {
      return []
    }
  }

  async createBranch(payload: Omit<CorporateBranch, 'id' | 'createdAt'>): Promise<CorporateBranch | null> {
    const res = await fetch(`${API_URL}/corporate-branches`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({}))
      throw new Error(err.error || 'Failed to save branch')
    }
    const data = await res.json()
    return data.branch || null
  }

  async listSurveys(params?: { company?: string; search?: string }): Promise<StaffRouteSurvey[]> {
    const qs = new URLSearchParams()
    if (params?.company) qs.set('company', params.company)
    if (params?.search) qs.set('search', params.search)
    const suffix = qs.toString() ? `?${qs.toString()}` : ''

    const res = await fetch(`${API_URL}/route-surveys${suffix}`)
    if (!res.ok) {
      throw new Error('Failed to load route surveys')
    }
    const data = await res.json()
    return Array.isArray(data.surveys) ? data.surveys : []
  }

  async submitSurvey(payload: CreateRouteSurveyPayload): Promise<StaffRouteSurvey> {
    const res = await fetch(`${API_URL}/route-surveys`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok || !data.success) {
      throw new Error(data.error || 'Failed to submit route survey')
    }
    return data.survey
  }

  async deleteSurvey(id: number): Promise<void> {
    const res = await fetch(`${API_URL}/route-surveys/${id}`, {
      method: 'DELETE',
    })
    if (!res.ok) {
      throw new Error('Failed to delete route survey')
    }
  }
}

export const routeSurveyService = new RouteSurveyService()
