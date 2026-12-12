import raw from './data/plans.json'

export type Platform = 'tiktok' | 'instagram' | 'youtube'

export interface Post {
  id: string
  platform: Platform
  creatorHandle: string
  creatorName: string
  views: number
  likes: number
  publishedAt: string
  url: string
  thumb: string
  avatar: string | null
}

export interface Move {
  name: string
  amount: string
  frame?: string
  t?: number
}

export interface Plan extends Post {
  title: string
  kind: 'reps' | 'timed'
  rounds: number
  equipment: string[]
  moves: Move[]
  captionQuote: string
  estMinutes: number
  minutesFromCreator: boolean
  alsoOn?: Post
}

export const PLANS = (raw as unknown as { plans: Plan[] }).plans
export const SCANNED = (raw as unknown as { source: { matched: number } }).source.matched

export const getPlan = (id: string | undefined) => PLANS.find((p) => p.id === id)

export const EQUIPMENT = ['None', 'Dumbbells', 'Band', 'Gym'] as const
export type Kit = (typeof EQUIPMENT)[number]

const KIT_COVERS: Record<Kit, string[]> = {
  None: ['None'],
  Band: ['None', 'Band'],
  Dumbbells: ['None', 'Dumbbells'],
  Gym: ['None', 'Dumbbells', 'Band', 'Bench', 'Gym'],
}

export function matches(plan: Plan, kit: Kit[], minutes: number) {
  const have = new Set(kit.flatMap((k) => KIT_COVERS[k]))
  have.add('None')
  const kitOk = plan.equipment.every((e) => have.has(e))
  return kitOk && (minutes >= 45 || plan.estMinutes <= minutes)
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
}

export function formatViews(n: number) {
  if (n >= 1e6) return `${(n / 1e6).toFixed(1).replace(/\.0$/, '')}M`
  if (n >= 1e3) return `${(n / 1e3).toFixed(n >= 1e4 ? 0 : 1).replace(/\.0$/, '')}K`
  return String(n)
}

export function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

export const minutesLabel = (p: Plan) => (p.minutesFromCreator ? `${p.estMinutes} min` : `~${p.estMinutes} min`)

export function summary(p: Plan) {
  return `${p.moves.length} moves · ${p.rounds} round${p.rounds > 1 ? 's' : ''} · ${minutesLabel(p)}`
}

export function equipmentLabel(p: Plan) {
  return p.equipment.includes('None') ? 'No equipment' : p.equipment.join(' + ')
}

export function moveSeconds(m: Move): number | null {
  const s = m.amount.match(/(\d+)\s*sec/i)
  return s ? Number(s[1]) : null
}

export function moveReps(m: Move): number {
  if (moveSeconds(m) !== null) return 0
  const n = m.amount.match(/(\d+)/)
  if (!n) return 0
  return Number(n[1]) * (/side/i.test(m.amount) ? 2 : 1)
}

export function totalReps(p: Plan) {
  return p.moves.reduce((a, m) => a + moveReps(m), 0) * p.rounds
}

export function repLabel(m: Move) {
  const sec = moveSeconds(m)
  if (sec !== null) return { big: String(sec), unit: 'sec' }
  const n = m.amount.match(/(\d+(?:[–-]\d+)?)/)
  const side = /side/i.test(m.amount) ? ' / side' : ''
  return { big: n ? n[1] : m.amount, unit: `reps${side}` }
}

export function watchUrl(post: Post, m: Move): string {
  const yt = post.url.match(/youtube\.com\/shorts\/([\w-]+)/)
  return yt && m.t ? `https://www.youtube.com/watch?v=${yt[1]}&t=${m.t}s` : post.url
}
