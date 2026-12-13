import type { Focus, Plan, Where } from './data'

const PASSCODE_STORAGE_KEY = 'fitfeed_oriane_passcode'

export type OrianeErrorCode = 'ORIANE_DISABLED' | 'PASSCODE_REQUIRED'

export class OrianeSearchError extends Error {
  status: number
  code?: OrianeErrorCode

  constructor(message: string, status: number, code?: OrianeErrorCode) {
    super(message)
    this.name = 'OrianeSearchError'
    this.status = status
    this.code = code
  }
}

export function getOrianePasscode(): string {
  try {
    return (window.localStorage.getItem(PASSCODE_STORAGE_KEY) || '').trim()
  } catch {
    return ''
  }
}

export function setOrianePasscode(code: string): void {
  try {
    const trimmed = code.trim()
    if (trimmed) {
      window.localStorage.setItem(PASSCODE_STORAGE_KEY, trimmed)
    } else {
      window.localStorage.removeItem(PASSCODE_STORAGE_KEY)
    }
  } catch {
    // Ignore storage failures in restricted contexts
  }
}

export function clearOrianePasscode(): void {
  try {
    window.localStorage.removeItem(PASSCODE_STORAGE_KEY)
  } catch {
    // Ignore storage failures
  }
}

export interface OrianeSearchResponse {
  plans: Plan[]
  query: string
  totalMatches: number
  scanned: number
}

export async function searchOrianeWorkouts(params: {
  query?: string
  focus?: Focus | null
  where?: Where
  limit?: number
  passcode?: string
  signal?: AbortSignal
}): Promise<OrianeSearchResponse> {
  const passcode = (params.passcode ?? getOrianePasscode()).trim()
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (passcode) {
    headers['x-oriane-passcode'] = passcode
  }

  const resp = await fetch('/api/oriane-search', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      query: params.query?.trim() || undefined,
      focus: params.focus || undefined,
      where: params.where || undefined,
      limit: params.limit ?? 10,
    }),
    signal: params.signal,
  })

  if (!resp.ok) {
    const err = await resp.json().catch(() => ({}))
    throw new OrianeSearchError(
      err.error || `Search failed (${resp.status})`,
      resp.status,
      err.code as OrianeErrorCode | undefined,
    )
  }

  return (await resp.json()) as OrianeSearchResponse
}
