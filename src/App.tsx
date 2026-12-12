import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { StoreProvider, useStore } from './store'
import Setup from './screens/Setup'
import Today from './screens/Today'
import PlanDetail from './screens/PlanDetail'
import Workout from './screens/Workout'
import Done from './screens/Done'
import CaughtUp from './screens/CaughtUp'

function Home() {
  const { onboarded } = useStore()
  return onboarded ? <Navigate to="/today" replace /> : <Setup />
}

function Phone() {
  return (
    <div className="h-full w-full overflow-hidden bg-ink sm:relative sm:h-[844px] sm:max-h-[calc(100vh-48px)] sm:w-[390px] sm:rounded-[48px] sm:shadow-[0_0_0_10px_#1c1c1e,0_0_0_12px_#3a3a3c,0_40px_80px_rgba(0,0,0,.6)]">
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/setup" element={<Setup />} />
        <Route path="/today" element={<Today />} />
        <Route path="/plan/:id" element={<PlanDetail />} />
        <Route path="/workout/:id" element={<Workout />} />
        <Route path="/done/:id" element={<Done />} />
        <Route path="/caught-up" element={<CaughtUp />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

function Side() {
  const { reset } = useStore()
  return (
    <aside className="hidden max-w-[300px] lg:block">
      <p className="text-[13px] font-bold tracking-[.14em] text-lime">FIT FEED · DEMO</p>
      <h1 className="mt-3 text-[34px] font-extrabold leading-[1.1]">Every workout you scroll past, turned into one you can actually do.</h1>
      <p className="mt-4 text-[15px] leading-relaxed text-mute">
        11 real plans from TikTok, Instagram and YouTube creators. Pick your time and kit, follow the plan, and the creator gets the credit.
      </p>
      <ol className="mt-6 space-y-2 text-[14px] text-soft">
        <li>1 · Set time and equipment</li>
        <li>2 · Browse today’s plans</li>
        <li>3 · Open a plan</li>
        <li>4 · Do the workout</li>
        <li>5 · Done, then caught up</li>
      </ol>
      <button
        onClick={() => {
          reset()
          location.hash = '#/'
        }}
        className="mt-8 rounded-full border border-line px-4 py-2 text-[13px] font-semibold text-mute hover:text-white"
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
        <div className="flex h-full items-center justify-center gap-16 sm:bg-[radial-gradient(ellipse_at_top,#1a2208,#050506_60%)] sm:p-6">
          <Side />
          <Phone />
        </div>
      </HashRouter>
    </StoreProvider>
  )
}
