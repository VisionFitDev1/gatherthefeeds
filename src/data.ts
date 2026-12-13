import raw from './data/plans-v9.json' with { type: 'json' }

export type Platform = 'tiktok' | 'instagram' | 'youtube'

export type Focus =
  | 'upper'
  | 'lower'
  | 'full'
  | 'core'
  | 'push'
  | 'pull'
  | 'legs'
  | 'chest'
  | 'back'
  | 'arms'
  | 'shoulders'
  | 'glutes'
  | 'abs'

export type Where = 'home-none' | 'home-db' | 'gym'

export interface Answers {
  focus: Focus
  where: Where
  minutes: number
}

export interface Move {
  name: string
  amount: string
  frameUrl?: string
  frameTimestampSec?: number
}

export interface Plan {
  id: string
  platform: Platform
  url: string
  creatorHandle: string
  creatorName: string
  avatar?: string | null
  avatarUrl?: string
  creatorFollowers?: Partial<Record<Platform, number>>
  creatorFollowersTotal?: number
  title: string
  thumb: string
  views: number
  likes: number
  publishedAt: string
  kind: 'reps' | 'timed'
  rounds: number
  equipment: string[]
  goals: string[]
  moves: Move[]
  caption?: string
  captionQuote?: string
  estMinutes: number
  minutesFromCreator?: boolean
  doneFrameUrl?: string
  liveSource?: 'oriane'
}

export type Target =
  | { type: 'timed'; seconds: number }
  | { type: 'reps'; reps: number; perSide: boolean }
  | { type: 'range'; min: number; max: number }

export type PlayerKind = 'timed' | 'reps' | 'logSet'

export interface MatchResult {
  plans: Plan[]
  relaxed: 'none' | 'time' | 'focus'
  equipmentCount: number
  focusAndEquipmentCount: number
}

export const DEFAULT_ANSWERS: Answers = {
  focus: 'full',
  where: 'home-db',
  minutes: 15,
}

const dataset = raw as unknown as { source: { query: string; matched: number }; plans: Plan[] }

export const PLANS: Plan[] = dataset.plans
export const SCANNED: number = dataset.source.matched

export function getPlan(id: string | undefined): Plan | undefined {
  return PLANS.find((p) => p.id === id)
}

export const PLATFORM_LABEL: Record<Platform, string> = {
  tiktok: 'TikTok',
  instagram: 'Instagram',
  youtube: 'YouTube',
}

export const FOCUS_LABEL: Record<Focus, string> = {
  upper: 'Upper body',
  lower: 'Lower body',
  full: 'Full body',
  core: 'Core',
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  chest: 'Chest',
  back: 'Back',
  arms: 'Arms',
  shoulders: 'Shoulders',
  glutes: 'Glutes',
  abs: 'Abs',
}

export const WHERE_LABEL: Record<Where, string> = {
  'home-none': 'Home, no equipment',
  'home-db': 'Home with dumbbells',
  gym: 'In a gym',
}

export const WHERE_SHORT_KIT: Record<Where, string> = {
  'home-none': 'No equipment',
  'home-db': 'Dumbbells',
  gym: 'Gym',
}

export function formatCount(n: number): string {
  if (n >= 1_000_000) {
    const val = n / 1_000_000
    const rounded = Math.round(val * 10) / 10
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}M`
  }
  if (n >= 1_000) {
    const val = n / 1_000
    const rounded = val >= 10 ? Math.round(val) : Math.round(val * 10) / 10
    return `${Number.isInteger(rounded) ? rounded.toFixed(0) : rounded.toFixed(1)}K`
  }
  return String(n)
}

export function parseTarget(amount: string | undefined | null): Target {
  const clean = (amount ?? '').trim()
  if (!clean) return { type: 'reps', reps: 10, perSide: false }

  const secMatch = clean.match(/(\d+)\s*(?:sec|s)\b/i)
  if (secMatch) {
    return { type: 'timed', seconds: Number(secMatch[1]) }
  }

  const rangeMatch = clean.match(/(\d+)\s*[–-]\s*(\d+)/)
  if (rangeMatch) {
    return { type: 'range', min: Number(rangeMatch[1]), max: Number(rangeMatch[2]) }
  }

  const repMatch = clean.match(/(\d+)/)
  const perSide = /\/\s*side\b|\bper\s*side\b|\beach(?:\s+side)?\b/i.test(clean)
  if (repMatch) {
    return { type: 'reps', reps: Number(repMatch[1]), perSide }
  }

  return { type: 'reps', reps: 10, perSide }
}

export function playerKindForMove(plan: Plan, move: Move, where?: Where): PlayerKind {
  const target = parseTarget(move.amount)
  if (target.type === 'timed') return 'timed'
  if (target.type === 'range' || plan.equipment.includes('Bench') || where === 'gym') {
    return 'logSet'
  }
  return 'reps'
}

export function formatAmount(amount: string): string {
  return amount.replace(/^x(\d+)/i, '×$1')
}

export function frameForMove(plan: Plan, moveIndex: number): string {
  return plan.moves[moveIndex]?.frameUrl || plan.thumb
}

export function planFocusTags(plan: Plan): Focus[] {
  const tags = new Set<Focus>()
  const text = `${plan.title} ${plan.goals.join(' ')}`.toLowerCase()

  const directKeys: Focus[] = [
    'upper',
    'lower',
    'full',
    'core',
    'push',
    'pull',
    'legs',
    'chest',
    'back',
    'arms',
    'shoulders',
    'glutes',
    'abs',
  ]
  for (const k of directKeys) {
    if (plan.goals.map((g) => g.toLowerCase()).includes(k)) tags.add(k)
  }

  if (/\bfull\s*body\b/.test(text) || /\b15\s*minute\s*dumbbell\b/.test(text)) {
    tags.add('full')
  }
  if (/\bback\b/.test(text)) {
    tags.add('upper')
    tags.add('pull')
    tags.add('back')
  }
  if (/\bchest\b/.test(text) && !/\bknees-to-chest\b/.test(text)) {
    tags.add('upper')
    tags.add('push')
    tags.add('chest')
  }
  if (/\bshoulder|\barm/.test(text)) {
    tags.add('upper')
    tags.add('push')
    if (/\bshoulder/.test(text)) tags.add('shoulders')
    if (/\barm/.test(text)) tags.add('arms')
  }
  if (/\bleg|\bglute|\blunge/.test(text)) {
    tags.add('lower')
    tags.add('legs')
    tags.add('glutes')
  }
  if (/\bcore\b|\babs\b|\bknees-to-chest/.test(text)) {
    tags.add('core')
    tags.add('abs')
  }

  if (tags.size === 0) tags.add('full')
  return Array.from(tags)
}

export function primaryFocusLabel(plan: Plan): string {
  const tags = planFocusTags(plan)
  if (tags.includes('full')) return 'Full body'
  if (tags.includes('shoulders') && tags.includes('arms')) return 'Shoulders & arms'
  if (tags.includes('back')) return 'Back'
  if (tags.includes('chest')) return 'Chest'
  if (tags.includes('legs')) return 'Legs'
  if (tags.includes('core')) return 'Core'
  return FOCUS_LABEL[tags[0]]
}

const FOCUS_FALLBACK: Partial<Record<Focus, Focus>> = {
  push: 'upper',
  pull: 'upper',
  chest: 'upper',
  back: 'upper',
  arms: 'upper',
  shoulders: 'upper',
  legs: 'lower',
  glutes: 'lower',
  abs: 'core',
}

export function equipmentAllowed(plan: Plan, where: Where): boolean {
  if (where === 'gym') return true
  const allowed = where === 'home-none' ? new Set(['None']) : new Set(['None', 'Dumbbells'])
  return plan.equipment.every((e) => allowed.has(e))
}

export function matchPlans(answers: Answers, sourcePlans: Plan[] = PLANS): MatchResult {
  const byViews = (a: Plan, b: Plan) => b.views - a.views

  const equipOk = sourcePlans.filter((p) => equipmentAllowed(p, answers.where)).sort(byViews)

  const matchesFocus = (p: Plan, f: Focus) => planFocusTags(p).includes(f)

  let focusAndEquip = equipOk.filter((p) => matchesFocus(p, answers.focus))
  if (focusAndEquip.length === 0 && FOCUS_FALLBACK[answers.focus]) {
    const broad = FOCUS_FALLBACK[answers.focus]!
    focusAndEquip = equipOk.filter((p) => matchesFocus(p, broad))
  }

  const exact = focusAndEquip.filter((p) => p.estMinutes <= answers.minutes)
  if (exact.length > 0) {
    return {
      plans: exact,
      relaxed: 'none',
      equipmentCount: equipOk.length,
      focusAndEquipmentCount: focusAndEquip.length,
    }
  }

  if (focusAndEquip.length > 0) {
    return {
      plans: focusAndEquip,
      relaxed: 'time',
      equipmentCount: equipOk.length,
      focusAndEquipmentCount: focusAndEquip.length,
    }
  }

  const equipWithinTime = equipOk.filter((p) => p.estMinutes <= answers.minutes)
  const fallback = equipWithinTime.length > 0 ? equipWithinTime : equipOk.length > 0 ? equipOk : [...sourcePlans].sort(byViews)
  return {
    plans: fallback,
    relaxed: 'focus',
    equipmentCount: equipOk.length,
    focusAndEquipmentCount: equipOk.length,
  }
}

export function minutesLabel(plan: Plan, exact = false): string {
  if (plan.kind === 'timed' || plan.minutesFromCreator) {
    return `${plan.estMinutes} min`
  }
  return exact ? `about ${plan.estMinutes} min` : `~${plan.estMinutes} min`
}

export function planSummaryLine(plan: Plan): string {
  const roundsPart = plan.rounds > 1 ? `${plan.rounds} rounds` : `${plan.rounds} round`
  return `${plan.moves.length} moves · ${roundsPart} · ${minutesLabel(plan, true)}`
}

export function planKitLabel(plan: Plan): string {
  if (plan.equipment.includes('None')) return 'None'
  if (plan.equipment.includes('Dumbbells') && plan.equipment.includes('Bench')) return 'DB + bench'
  return plan.equipment.join(' + ')
}

export function planRightRule(plan: Plan): string {
  const first = parseTarget(plan.moves[0]?.amount)
  if (first.type === 'timed') {
    return plan.rounds === 1 ? `${first.seconds} sec each, no rest` : `${first.seconds} sec each · ${plan.rounds} rounds`
  }
  if (first.type === 'range') {
    return `${first.min}–${first.max} reps per set`
  }
  return plan.rounds > 1 ? `Repeat ${plan.rounds} times` : '1 round'
}

export function planStatOne(plan: Plan): { value: string; label: string } {
  const first = parseTarget(plan.moves[0]?.amount)
  if (first.type === 'timed' && plan.rounds === 1) {
    return { value: String(plan.moves.length), label: 'Moves' }
  }
  if (first.type === 'range') {
    return { value: `${plan.rounds} sets`, label: 'Each move' }
  }
  return { value: String(plan.rounds), label: plan.rounds === 1 ? 'Round' : 'Rounds' }
}

export interface CreatorCardData {
  handle: string
  name: string
  avatarUrl?: string
  avatarFallback?: string | null
  coverThumb: string
  followersTotal: number
  planCount: number
  focusSummary: string
  profileUrl: string
  platform: Platform
}

export function creatorProfileUrl(plan: Plan): string {
  if (plan.platform === 'tiktok') return `https://www.tiktok.com/@${plan.creatorHandle}`
  if (plan.platform === 'instagram') return `https://www.instagram.com/${plan.creatorHandle}/`
  return `https://www.youtube.com/@${plan.creatorHandle}`
}

export function creatorsForOnboarding(matchedPlans: Plan[], allPlans: Plan[] = PLANS): CreatorCardData[] {
  const ordered = [...matchedPlans, ...allPlans.filter((p) => !matchedPlans.some((m) => m.id === p.id))]
  const map = new Map<string, CreatorCardData>()

  for (const p of ordered) {
    const existing = map.get(p.creatorHandle)
    if (existing) {
      existing.planCount += 1
    } else {
      map.set(p.creatorHandle, {
        handle: p.creatorHandle,
        name: p.creatorName,
        avatarUrl: p.avatarUrl,
        avatarFallback: p.avatar,
        coverThumb: p.thumb,
        followersTotal: p.creatorFollowersTotal ?? 0,
        planCount: 1,
        focusSummary: primaryFocusLabel(p),
        profileUrl: creatorProfileUrl(p),
        platform: p.platform,
      })
    }
  }

  return Array.from(map.values())
}
