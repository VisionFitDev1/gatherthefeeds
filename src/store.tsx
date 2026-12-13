import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import {
  DEFAULT_ANSWERS,
  PLANS,
  creatorsForOnboarding,
  equipmentAllowed,
  matchPlans,
  type Answers,
  type MatchResult,
  type Plan,
} from './data'

export type WorkoutPhase = 'getReady' | 'move' | 'rest' | 'roundComplete' | 'paused' | 'done'

export interface SetLogEntry {
  moveIndex: number
  round: number
  side?: 'L' | 'R'
  reps?: number
  weightKg?: number
  seconds?: number
}

export interface WorkoutSession {
  planId: string
  phase: WorkoutPhase
  previousPhase?: Exclude<WorkoutPhase, 'paused'>
  round: number
  moveIndex: number
  side?: 'L' | 'R'
  startedAt: number
  elapsedMs: number
  lastWeightKg: number
  log: SetLogEntry[]
}

export interface CompletedSession {
  id: string
  planId: string
  completedAt: string
  elapsedMs: number
  totalReps: number
  roundsCompleted: number
  log: SetLogEntry[]
}

interface Store {
  answers: Answers
  setAnswers: (next: Answers | ((prev: Answers) => Answers)) => void
  onboarded: boolean
  setOnboarded: (v: boolean) => void
  excludedCreators: string[]
  toggleCreator: (handle: string) => void
  resetExcludedCreators: () => void
  matchResult: MatchResult
  todayPlan: Plan
  activePlanId: string | null
  setActivePlanId: (id: string | null) => void
  livePlans: Plan[]
  addLivePlans: (incoming: Plan[]) => void
  onboardingLivePlans: Plan[]
  setOnboardingLivePlans: (plans: Plan[]) => void
  catalogPlans: Plan[]
  getPlanById: (id: string | undefined) => Plan | undefined
  saved: string[]
  toggleSaved: (id: string) => void
  session: WorkoutSession | null
  setSession: (next: WorkoutSession | null | ((prev: WorkoutSession | null) => WorkoutSession | null)) => void
  history: CompletedSession[]
  recordCompletion: (entry: CompletedSession) => void
  lastDone: CompletedSession | null
  setLastDone: (entry: CompletedSession | null) => void
  todayDone: boolean
  resetDemo: () => void
}

const Ctx = createContext<Store | null>(null)

function useStored<T>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? (JSON.parse(raw) as T) : initial
    } catch {
      return initial
    }
  })

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [key, value])

  return [value, setValue] as const
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [answers, setAnswers] = useStored<Answers>('ff.v9.answers', DEFAULT_ANSWERS)
  const [onboarded, setOnboarded] = useStored<boolean>('ff.v9.onboarded', false)
  const [excludedCreators, setExcludedCreators] = useStored<string[]>('ff.v9.excludedCreators', [])
  const [activePlanId, setActivePlanId] = useStored<string | null>('ff.v9.activePlanId', null)
  const [livePlans, setLivePlans] = useStored<Plan[]>('ff.v9.livePlans', [])
  const [onboardingLivePlans, setOnboardingLivePlans] = useStored<Plan[]>('ff.v9.onboardingLivePlans', [])
  const [saved, setSaved] = useStored<string[]>('ff.v9.saved', [])
  const [session, setSession] = useStored<WorkoutSession | null>('ff.v9.session', null)
  const [history, setHistory] = useStored<CompletedSession[]>('ff.v9.history', [])
  const [lastDone, setLastDone] = useStored<CompletedSession | null>('ff.v9.lastDone', null)

  const todayDone = useMemo(() => {
    const todayStr = new Date().toDateString()
    return history.some((entry) => new Date(entry.completedAt).toDateString() === todayStr)
  }, [history])

  const catalogPlans = useMemo(() => {
    if (onboardingLivePlans.length === 0) return PLANS
    const curatedIds = new Set(PLANS.map((p) => p.id))
    const freshLive = onboardingLivePlans.filter((p) => !curatedIds.has(p.id))
    return [...freshLive, ...PLANS]
  }, [onboardingLivePlans])

  const matchResult = useMemo(() => {
    if (excludedCreators.length === 0) return matchPlans(answers, catalogPlans)
    const eligible = catalogPlans.filter((p) => !excludedCreators.includes(p.creatorHandle))
    const hasEquipmentMatch = eligible.some((p) => equipmentAllowed(p, answers.where))
    return matchPlans(answers, hasEquipmentMatch ? eligible : catalogPlans)
  }, [answers, catalogPlans, excludedCreators])

  const getPlanById = (id: string | undefined) => {
    if (!id) return undefined
    return (
      PLANS.find((p) => p.id === id) ??
      onboardingLivePlans.find((p) => p.id === id) ??
      livePlans.find((p) => p.id === id)
    )
  }

  const todayPlan = useMemo(() => {
    if (activePlanId) {
      const found =
        matchResult.plans.find((p) => p.id === activePlanId) ??
        PLANS.find((p) => p.id === activePlanId) ??
        onboardingLivePlans.find((p) => p.id === activePlanId) ??
        livePlans.find((p) => p.id === activePlanId)
      if (found) return found
    }
    return matchResult.plans[0] ?? catalogPlans[0] ?? PLANS[0]
  }, [activePlanId, catalogPlans, livePlans, matchResult.plans, onboardingLivePlans])

  const value: Store = {
    answers,
    setAnswers,
    onboarded,
    setOnboarded,
    excludedCreators,
    toggleCreator: (handle) =>
      setExcludedCreators((prev) =>
        prev.includes(handle) ? prev.filter((h) => h !== handle) : [...prev, handle],
      ),
    resetExcludedCreators: () => setExcludedCreators([]),
    matchResult,
    todayPlan,
    activePlanId,
    setActivePlanId,
    livePlans,
    addLivePlans: (incoming) =>
      setLivePlans((prev) => {
        const pinnedIds = new Set<string>()
        for (const p of incoming) pinnedIds.add(p.id)
        if (activePlanId) pinnedIds.add(activePlanId)
        if (session?.planId) pinnedIds.add(session.planId)
        if (lastDone?.planId) pinnedIds.add(lastDone.planId)
        for (const id of saved) pinnedIds.add(id)
        for (const h of history) pinnedIds.add(h.planId)

        const byId = new Map<string, Plan>()
        for (const p of incoming) byId.set(p.id, p)
        for (const p of prev) if (!byId.has(p.id)) byId.set(p.id, p)

        const all = [...byId.values()]
        const pinned = all.filter((p) => pinnedIds.has(p.id))
        const unpinned = all.filter((p) => !pinnedIds.has(p.id)).slice(0, Math.max(0, 30 - pinned.length))
        return [...pinned, ...unpinned]
      }),
    onboardingLivePlans,
    setOnboardingLivePlans,
    catalogPlans,
    getPlanById,
    saved,
    toggleSaved: (id) =>
      setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id])),
    session,
    setSession,
    history,
    recordCompletion: (entry) => {
      setHistory((prev) => [entry, ...prev])
      setLastDone(entry)
      setSession(null)
    },
    lastDone,
    setLastDone,
    todayDone,
    resetDemo: () => {
      setAnswers(DEFAULT_ANSWERS)
      setOnboarded(false)
      setExcludedCreators([])
      setActivePlanId(null)
      setLivePlans([])
      setOnboardingLivePlans([])
      setSaved([])
      setSession(null)
      setHistory([])
      setLastDone(null)
    },
  }

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('useStore must be used inside StoreProvider')
  return ctx
}

export { creatorsForOnboarding }
