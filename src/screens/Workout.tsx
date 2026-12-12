import { useEffect, useMemo, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { getPlan, moveSeconds, repLabel } from '../data'
import { useStore } from '../store'
import { Avatar, GhostButton, PrimaryButton } from '../ui'

const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Workout() {
  const { id } = useParams()
  const plan = getPlan(id)
  const nav = useNavigate()
  const { setLastDone, markCompleted } = useStore()
  const steps = useMemo(
    () => (plan ? Array.from({ length: plan.rounds }, (_, r) => plan.moves.map((m, i) => ({ m, i, r }))).flat() : []),
    [plan],
  )
  const [step, setStep] = useState(0)
  const [elapsed, setElapsed] = useState(0)
  const [paused, setPaused] = useState(false)
  const [left, setLeft] = useState<number | null>(() => (steps[0] ? moveSeconds(steps[0].m) : null))

  const cur = steps[step]
  const secs = cur ? moveSeconds(cur.m) : null

  useEffect(() => {
    if (paused) return
    const t = setInterval(() => {
      setElapsed((e) => e + 1)
      setLeft((l) => (l === null ? l : Math.max(0, l - 1)))
    }, 1000)
    return () => clearInterval(t)
  }, [paused])

  const advance = () => {
    if (!plan) return
    if (step + 1 >= steps.length) {
      markCompleted(plan.id)
      setLastDone({ id: plan.id, seconds: Math.max(elapsed, 1) })
      nav(`/done/${plan.id}`, { replace: true })
    } else {
      setStep(step + 1)
      setLeft(moveSeconds(steps[step + 1].m))
    }
  }

  useEffect(() => {
    if (left === 0 && !paused) {
      const t = setTimeout(advance, 400)
      return () => clearTimeout(t)
    }
  })

  if (!plan || !cur) return <Navigate to="/today" replace />
  const next = steps[step + 1]
  const label = repLabel(cur.m)
  const progress = (step / steps.length) * 100
  const ring = secs && left !== null ? left / secs : 0

  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto bg-ink">
      <div className="px-5 pt-10">
        <div className="flex items-center justify-between">
          <button onClick={() => nav(-1)} className="text-[15px] font-semibold text-mute hover:text-white">
            ✕ End
          </button>
          <p className="text-[15px] font-bold">
            Round {cur.r + 1} of {plan.rounds}
          </p>
          <p className="w-12 text-right font-mono text-[15px] font-semibold text-mute">{fmt(elapsed)}</p>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#3A3A3E]">
          <div className="h-full rounded-full bg-lime transition-all" style={{ width: `${progress}%` }} />
        </div>
        <div className="mt-2 flex gap-1.5">
          {plan.moves.map((_, k) => (
            <span key={k} className={`h-1.5 flex-1 rounded-full ${k < cur.i ? 'bg-lime/60' : k === cur.i ? 'bg-white' : 'bg-card2'}`} />
          ))}
        </div>
      </div>

      <button onClick={secs === null ? advance : undefined} className="flex flex-1 shrink-0 flex-col items-center justify-center px-6 py-4 text-center">
        <p className="text-[13px] font-bold tracking-[.12em] text-mute">
          MOVE {cur.i + 1} OF {plan.moves.length}
        </p>
        <h1 className="mt-3 text-[30px] font-extrabold leading-tight">{cur.m.name}</h1>
        {secs !== null && left !== null ? (
          <div className="relative mt-6 h-[200px] w-[200px]">
            <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
              <circle cx="50" cy="50" r="45" fill="none" stroke="#232327" strokeWidth="6" />
              <circle
                cx="50"
                cy="50"
                r="45"
                fill="none"
                stroke="#C8FF3D"
                strokeWidth="6"
                strokeLinecap="round"
                strokeDasharray={2 * Math.PI * 45}
                strokeDashoffset={2 * Math.PI * 45 * (1 - ring)}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-[72px] font-extrabold leading-none text-lime">{left}</span>
              <span className="text-[15px] font-semibold text-mute">{paused ? 'paused' : 'seconds'}</span>
            </div>
          </div>
        ) : (
          <>
            <p className="mt-4 text-[120px] font-extrabold leading-none text-lime">{label.big}</p>
            <p className="text-[18px] font-semibold text-soft">{label.unit}</p>
            <p className="mt-3 text-[13px] text-mute">Tap anywhere when you’re done</p>
          </>
        )}
      </button>

      <div className="mx-5 flex items-center gap-3 rounded-2xl bg-card p-3.5">
        {next ? (
          <>
            <span className="text-[12px] font-bold tracking-[.1em] text-mute">NEXT</span>
            <span className="flex-1 truncate text-[15px] font-semibold">
              {next.r !== cur.r ? `Round ${next.r + 1}: ` : ''}
              {next.m.name}
            </span>
            <span className="text-[15px] font-bold text-lime">{next.m.amount}</span>
          </>
        ) : (
          <>
            <Avatar post={plan} size={24} />
            <span className="flex-1 text-[14px] font-semibold text-soft">Last move. Finish strong.</span>
          </>
        )}
      </div>

      <div className="flex gap-3 px-5 pb-6 pt-3">
        {secs !== null && (
          <GhostButton onClick={() => setPaused(!paused)} className="w-[130px] shrink-0 whitespace-nowrap">
            {paused ? '▶ Resume' : '❚❚ Pause'}
          </GhostButton>
        )}
        <PrimaryButton onClick={advance} className="flex-1">
          {next ? (secs !== null ? 'Skip · next move' : 'Done · next move') : 'Finish workout'}
        </PrimaryButton>
      </div>
    </div>
  )
}
