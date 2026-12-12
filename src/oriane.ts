import type { Focus, Plan, Where } from './data'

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
  signal?: AbortSignal
}): Promise<OrianeSearchResponse> {
  const resp = await fetch('/api/oriane-search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
    throw new Error(err.error || `Search failed (${resp.status})`)
  }

  return (await resp.json()) as OrianeSearchResponse
}
