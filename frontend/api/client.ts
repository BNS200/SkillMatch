const BASE_URL = 'http://localhost:8000'

export class ApiError extends Error {
  status: number;
  code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

let authToken: string | null = null

export function setAuthToken(token: string | null) {
  authToken = token
  if (token) localStorage.setItem('skillmatch_token', token)
  else localStorage.removeItem('skillmatch_token')
}

export function getAuthToken() { return authToken }

export function loadAuthToken() {
  authToken = localStorage.getItem('skillmatch_token')
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(init.headers as Record<string, string> | undefined),
  }
  if (authToken) headers.Authorization = `Bearer ${authToken}`

  const res = await fetch(`${BASE_URL}/api/v1${path}`, { ...init, headers })

  if (!res.ok) {
    let code = 'error'
    let message = `HTTP ${res.status}`
    try {
      const body = await res.json()
      // бэк отдаёт {error:{code,message}} — поддержим и плоский вариант
      const err = body?.error ?? body
      code = err?.code ?? code
      message = err?.message ?? err?.detail ?? message
    } catch { /* ignore */ }
    throw new ApiError(res.status, code, message)
  }
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}