import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { PLANS, matches, type Kit } from './data'

interface Prefs {
  kit: Kit[]
  minutes: number
}

interface Store {
  prefs: Prefs
  setPrefs: (p: Prefs) => void
  onboarded: boolean
  setOnboarded: (v: boolean) => void
  saved: string[]
  toggleSaved: (id: string) => void
  feed: typeof PLANS
  lastDone: { id: string; seconds: number } | null
  setLastDone: (v: { id: string; seconds: number } | null) => void
  completed: string[]
  markCompleted: (id: string) => void
  reset: () => void
}

const Ctx = createContext<Store | null>(null)

function useStored<T>(key: string, initial: T) {
  const [v, setV] = useState<T>(() => {
    try {
      const s = localStorage.getItem(key)
      return s ? (JSON.parse(s) as T) : initial
    } catch {
      return initial
    }
  })
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(v))
    } catch {
      // storage unavailable; keep in-memory state
    }
  }, [key, v])
  return [v, setV] as const
}

const DEFAULT_PREFS: Prefs = { kit: ['Dumbbells'], minutes: 15 }

export function StoreProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useStored<Prefs>('ff.prefs', DEFAULT_PREFS)
  const [onboarded, setOnboarded] = useStored('ff.onboarded', false)
  const [saved, setSaved] = useStored<string[]>('ff.saved', [])
  const [completed, setCompleted] = useStored<string[]>('ff.completed', [])
  const [lastDone, setLastDone] = useState<{ id: string; seconds: number } | null>(null)

  const feed = useMemo(() => PLANS.filter((p) => matches(p, prefs.kit, prefs.minutes)), [prefs])

  const value: Store = {
    prefs,
    setPrefs,
    onboarded,
    setOnboarded,
    saved,
    toggleSaved: (id) => setSaved((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id])),
    feed,
    lastDone,
    setLastDone,
    completed,
    markCompleted: (id) => setCompleted((c) => (c.includes(id) ? c : [...c, id])),
    reset: () => {
      setPrefs(DEFAULT_PREFS)
      setOnboarded(false)
      setSaved([])
      setCompleted([])
      setLastDone(null)
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useStore() {
  const s = useContext(Ctx)
  if (!s) throw new Error('useStore outside provider')
  return s
}
