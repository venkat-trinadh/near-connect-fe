const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'

// ─── Response types ───────────────────────────────────────────────────────────

export interface ApiResponse<T = null> {
  success: boolean
  message: string
  data: T
  timestamp: string
  statusCode?: number
  path?: string
}

export interface SafeUser {
  id: string
  email: string
  fullName: string
  isEmailVerified: boolean
  isPhoneVerified: boolean
  phoneNumber: string | null
  countryCode: string | null
  googleId: string | null
  createdAt: string
}

export interface AuthData {
  accessToken: string
  user: SafeUser
}

export interface OnboardingStatus {
  isOnboardingComplete: boolean
  onboardingStep: number
  displayName: string | null
  bio: string | null
  gender: 'MALE' | 'FEMALE' | 'PREFER_NOT_TO_SAY' | null
  genderVisible: boolean
  avatarId: string | null
  interests: string[]
  locationGranted: boolean
  locationArea: string | null
  username: string | null
}

// ─── Discover types ───────────────────────────────────────────────────────────

export interface DiscoverCountData {
  count: number
  area: string
}

export interface DiscoverProfile {
  id: number
  name: string | null
  username: string | null
  avatarId: string | null
  distance: string
  distanceKm: number
  area: string
  bio: string
  sharedInterests: string[]
  otherInterests: string[]
  interests: string[]
  occupation: string | null
  languages: string[]
  verified: boolean
  joined: string
}

// ─── Connection types ─────────────────────────────────────────────────────────

export interface ConnectionRequestData {
  requestId: number
  status: string
}

export interface ConnectionUser {
  id: number
  displayName: string | null
  username: string | null
  avatarId: string | null
  locationArea: string | null
}

export interface Connection {
  requestId: number
  connectedAt: string
  user: ConnectionUser
}

export interface SentRequest {
  requestId: number
  status: string
  sentAt: string
  to: ConnectionUser
}

export interface IncomingRequest {
  requestId: number
  sentAt: string
  from: ConnectionUser
}

export interface UserProfile {
  id: number
  name: string | null
  username: string | null
  avatarId: string | null
  bio: string
  area: string
  distance: string | null
  sharedInterests: string[]
  otherInterests: string[]
  interests: string[]
  occupation: string | null
  languages: string[]
  verified: boolean
  joined: string
}

// ─── Error class ──────────────────────────────────────────────────────────────

export class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

// ─── Core fetch helpers ───────────────────────────────────────────────────────

function getAuthHeaders(): Record<string, string> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  return headers
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...getAuthHeaders(), ...(options.headers as Record<string, string>) },
  })

  const json: ApiResponse<T> = await res.json()

  if (!json.success) {
    throw new ApiError(res.status, json.message)
  }

  return json
}

/** For endpoints that return 204 No Content — returns null when exhausted */
async function requestOptional<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T> | null> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { ...getAuthHeaders(), ...(options.headers as Record<string, string>) },
  })

  if (res.status === 204) return null

  const json: ApiResponse<T> = await res.json()

  if (!json.success) {
    throw new ApiError(res.status, json.message)
  }

  return json
}

// ─── API surface ──────────────────────────────────────────────────────────────

export const api = {
  // ── Auth ────────────────────────────────────────────────────────────────────
  register: (body: { fullName: string; email: string; password: string }) =>
    request<AuthData>('/auth/register', { method: 'POST', body: JSON.stringify(body) }),

  login: (body: { email: string; password: string }) =>
    request<AuthData>('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  me: () => request<SafeUser>('/auth/me'),

  logout: () => request<null>('/auth/logout', { method: 'POST' }),

  sendOtp: (body: { countryCode: string; phoneNumber: string }) =>
    request<null>('/auth/send-otp', { method: 'POST', body: JSON.stringify(body) }),

  verifyOtp: (body: { code: string }) =>
    request<null>('/auth/verify-otp', { method: 'POST', body: JSON.stringify(body) }),

  forgotPassword: (body: { email: string }) =>
    request<null>('/auth/forgot-password', { method: 'POST', body: JSON.stringify(body) }),

  resetPassword: (body: { token: string; password: string }) =>
    request<null>('/auth/reset-password', { method: 'POST', body: JSON.stringify(body) }),

  resendVerification: (body: { email: string }) =>
    request<null>('/auth/resend-verification', { method: 'POST', body: JSON.stringify(body) }),

  googleAuthUrl: () => `${BASE_URL}/auth/google`,

  // ── Onboarding ──────────────────────────────────────────────────────────────
  onboardingStatus: () => request<OnboardingStatus>('/onboarding/status'),

  saveBasicInfo: (body: {
    displayName: string
    bio?: string
    gender: string
    genderVisible?: boolean
  }) => request<null>('/onboarding/basic-info', { method: 'PATCH', body: JSON.stringify(body) }),

  saveAvatar: (body: { avatarId: string }) =>
    request<null>('/onboarding/avatar', { method: 'PATCH', body: JSON.stringify(body) }),

  saveInterests: (body: { interests: string[] }) =>
    request<null>('/onboarding/interests', { method: 'PATCH', body: JSON.stringify(body) }),

  saveLocation: (body: {
    locationGranted: boolean
    latitude?: number
    longitude?: number
    locationArea?: string
  }) => request<null>('/onboarding/location', { method: 'PATCH', body: JSON.stringify(body) }),

  checkUsername: (handle: string) =>
    request<{ available: boolean }>(`/onboarding/username/check/${encodeURIComponent(handle)}`),

  saveUsername: (body: { username: string }) =>
    request<{ username: string }>('/onboarding/username', {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),

  completeOnboarding: () => request<null>('/onboarding/complete', { method: 'POST' }),

  // ── Discover ────────────────────────────────────────────────────────────────
  discoverCount: (lat: number, lng: number, radius = 10, area?: string) => {
    const p = new URLSearchParams({ lat: String(lat), lng: String(lng), radius: String(radius) })
    if (area) p.set('area', area)
    return request<DiscoverCountData>(`/discover/count?${p}`)
  },

  /** Returns null when backend responds 204 (all nearby people already seen) */
  discoverNext: (lat: number, lng: number, radius = 10, seen: number[] = [], area?: string) => {
    const p = new URLSearchParams({ lat: String(lat), lng: String(lng), radius: String(radius) })
    if (seen.length) p.set('seen', seen.join(','))
    if (area) p.set('area', area)
    return requestOptional<DiscoverProfile>(`/discover/next?${p}`)
  },

  // ── Connections ─────────────────────────────────────────────────────────────
  sendConnectionRequest: (targetUserId: number) =>
    request<ConnectionRequestData>('/connections/request', {
      method: 'POST',
      body: JSON.stringify({ targetUserId }),
    }),

  listConnections: () => request<Connection[]>('/connections'),

  listSentRequests: () => request<SentRequest[]>('/connections/requests/sent'),

  listIncomingRequests: () => request<IncomingRequest[]>('/connections/requests/incoming'),

  acceptRequest: (requestId: number) =>
    request<ConnectionRequestData>(`/connections/requests/${requestId}/accept`, {
      method: 'PATCH',
    }),

  rejectRequest: (requestId: number) =>
    request<ConnectionRequestData>(`/connections/requests/${requestId}/reject`, {
      method: 'PATCH',
    }),

  getUserProfile: (userId: number) =>
    request<UserProfile>(`/discover/profile/${userId}`),

  cancelSentRequest: (requestId: number) =>
    request<{ requestId: number }>(`/connections/requests/${requestId}`, {
      method: 'DELETE',
    }),

  removeConnection: (requestId: number) =>
    request<{ requestId: number }>(`/connections/${requestId}`, {
      method: 'DELETE',
    }),
}
