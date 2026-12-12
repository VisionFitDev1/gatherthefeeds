import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { PLATFORM_LABEL, getPlan, totalReps } from '../data'
import { useStore } from '../store'
import { CreatorMeta, GhostButton, PrimaryButton, Screen, Thumb } from '../ui'

export default function Done() {
  const { id } = useParams()
  const plan = getPlan(id)
  const nav = useNavigate()
  const { lastDone, completed } = useStore()
  if (!plan) return <Navigate to="/today" replace />
  const secs = lastDone?.id === plan.id ? lastDone.seconds : plan.estMinutes * 60
  const reps = totalReps(plan)
  const stats = [
    ['Time', `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`],
    reps ? ['Reps', String(reps)] : ['Sets', String(plan.moves.length * plan.rounds)],
    ['Rounds', String(plan.rounds)],
    ['Today', `${completed.length} done`],
  ]

  return (
    <Screen
      footer={
        <div className="flex flex-col gap-3">
          <PrimaryButton onClick={() => nav('/today')} className="w-full">
            Back to my plans
          </PrimaryButton>
          <GhostButton onClick={() => nav('/caught-up')} className="w-full">
            I’m done for today
          </GhostButton>
        </div>
      }
    >
      <div className="flex flex-col items-center px-5 pt-14 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-lime text-[48px] font-black text-black" style={{ animation: 'ffPop .4s ease-out' }}>
          ✓
        </div>
        <h1 className="mt-5 text-[32px] font-extrabold">Workout done</h1>
        <p className="mt-1 text-[15px] text-soft">{plan.title}</p>
      </div>
      <div className="mx-5 mt-6 grid grid-cols-2 gap-2.5">
        {stats.map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-card p-4">
            <p className="text-[13px] text-mute">{k}</p>
            <p className="mt-0.5 text-[26px] font-extrabold">{v}</p>
          </div>
        ))}
      </div>
      <div className="mx-5 mt-4 flex items-center gap-3 rounded-2xl bg-card p-3.5">
        <Thumb post={plan} className="h-16 w-12 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="mb-1 text-[12px] font-bold tracking-[.1em] text-mute">PLAN BY</p>
          <CreatorMeta post={plan} size={26} />
        </div>
      </div>
      <a
        href={plan.url}
        target="_blank"
        rel="noreferrer"
        className="mx-5 mt-3 block text-center text-[14px] font-semibold text-lime hover:underline"
      >
        Thank @{plan.creatorHandle} on {PLATFORM_LABEL[plan.platform]} ↗
      </a>
      <style>{`@keyframes ffPop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.1)}100%{transform:scale(1);opacity:1}}`}</style>
    </Screen>
  )
}
