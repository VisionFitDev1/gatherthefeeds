import { HashRouter, Navigate, Route, Routes, useNavigate } from 'react-router-dom'
import { PLANS } from './data'
import { StoreProvider, useStore } from './store'
import ComponentsPreview from './screens/ComponentsPreview'
import Done from './screens/Done'
import OnboardingCreators from './screens/OnboardingCreators'
import OnboardingFinding from './screens/OnboardingFinding'
import OnboardingFocus from './screens/OnboardingFocus'
import OnboardingTime from './screens/OnboardingTime'
import OnboardingWhere from './screens/OnboardingWhere'
import PlanDetail from './screens/PlanDetail'
import Profile from './screens/Profile'
import Today from './screens/Today'
import TodayDone from './screens/TodayDone'
import Workout from './screens/Workout'

function Home() {
  const { onboarded } = useStore()
  return onboarded ? <Navigate to="/today" replace /> : <OnboardingFocus />
}

function Phone() {
  return (
    <div className="h-full w-full overflow-hidden bg-[var(--bg-primary)] sm:relative sm:h-[min(874px,calc(100vh-36px))] sm:w-auto sm:max-w-[402px] sm:aspect-[402/874] sm:rounded-[52px] sm:shadow-[0_0_0_10px_#1c1c1e,0_0_0_12px_#3a3a3c,0_40px_80px_rgba(0,0,0,.65)]">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/onboarding/focus" element={<OnboardingFocus />} />
        <Route path="/onboarding/where" element={<OnboardingWhere />} />
        <Route path="/onboarding/time" element={<OnboardingTime />} />
        <Route path="/onboarding/finding" element={<OnboardingFinding />} />
        <Route path="/onboarding/creators" element={<OnboardingCreators />} />
        <Route path="/today" element={<Today />} />
        <Route path="/today-done" element={<TodayDone />} />
        <Route path="/plan/:id" element={<PlanDetail />} />
        <Route path="/workout/:id" element={<Workout />} />
        <Route path="/done/:id" element={<Done />} />
        <Route path="/profile" element={<Profile />} />
        {import.meta.env.DEV && <Route path="/components" element={<ComponentsPreview />} />}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

function Side() {
  const { resetDemo, setOnboarded, setSession } = useStore()
  const nav = useNavigate()

  const timedPlan = PLANS.find((p) => p.creatorHandle === 'coralie_vdb_')
  const gymPlan = PLANS.find((p) => p.creatorHandle === 'jongkeun_gil')

  return (
    <aside className="hidden max-w-[300px] lg:block">
      <p className="t-footnote font-bold tracking-[0.14em] text-[var(--accent)]">FIT FEED · V9</p>
      <h1 className="t-large-title mt-3">Stop saving. Start doing.</h1>
      <p className="t-subhead mt-3 text-[var(--label-secondary)]">
        Real workout posts from TikTok, Instagram and YouTube turned into one guided workout for today.
      </p>

      <div className="mt-6 space-y-2">
        <p className="t-caption font-semibold tracking-wider text-[var(--label-tertiary)]">QUICK STARTS</p>
        <button
          type="button"
          onClick={() => {
            resetDemo()
            nav('/onboarding/focus')
          }}
          className="t-footnote block w-full rounded-xl bg-[var(--bg-secondary)] px-3.5 py-2.5 text-left font-medium text-white transition hover:bg-[var(--bg-tertiary)]"
        >
          1 · Onboarding (O1–O5)
        </button>
        <button
          type="button"
          onClick={() => {
            setOnboarded(true)
            nav('/today')
          }}
          className="t-footnote block w-full rounded-xl bg-[var(--bg-secondary)] px-3.5 py-2.5 text-left font-medium text-white transition hover:bg-[var(--bg-tertiary)]"
        >
          2 · Today (@marielaxfit)
        </button>
        {timedPlan && (
          <button
            type="button"
            onClick={() => {
              setOnboarded(true)
              setSession(null)
              nav(`/plan/${timedPlan.id}`)
            }}
            className="t-footnote block w-full rounded-xl bg-[var(--bg-secondary)] px-3.5 py-2.5 text-left font-medium text-white transition hover:bg-[var(--bg-tertiary)]"
          >
            3 · Timed plan (@coralie_vdb_)
          </button>
        )}
        {gymPlan && (
          <button
            type="button"
            onClick={() => {
              setOnboarded(true)
              setSession(null)
              nav(`/plan/${gymPlan.id}`)
            }}
            className="t-footnote block w-full rounded-xl bg-[var(--bg-secondary)] px-3.5 py-2.5 text-left font-medium text-white transition hover:bg-[var(--bg-tertiary)]"
          >
            4 · Gym plan / log sets (@jongkeun_gil)
          </button>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          resetDemo()
          nav('/')
        }}
        className="mt-6 rounded-full border border-[var(--separator)] px-4 py-2 text-[13px] font-semibold text-[var(--label-secondary)] transition hover:text-white"
      >
        ↺ Restart demo
      </button>
    </aside>
  )
}

export default function App() {
  return (
    <StoreProvider>
      <HashRouter>
        <div className="flex h-full items-center justify-center gap-16 sm:bg-[radial-gradient(ellipse_at_top,#1a2208,#050506_60%)] sm:p-5">
          <Side />
          <Phone />
        </div>
      </HashRouter>
    </StoreProvider>
  )
}
