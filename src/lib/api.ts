const BASE_URL = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:3000/api/v1'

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

class ApiError extends Error {
  constructor(
    public statusCode: number,
    message: string,
  ) {
    super(message)
    this.name = 'ApiError'
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('access_token') : null

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string>),
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`
  }

  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers,
  })

  const json: ApiResponse<T> = await res.json()

  if (!json.success) {
    throw new ApiError(res.status, json.message)
  }

  return json
}

export const api = {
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
}

export { ApiError }
