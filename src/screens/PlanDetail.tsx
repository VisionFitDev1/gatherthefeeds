import { Navigate, useNavigate, useParams } from 'react-router-dom'
import { getPlan, minutesLabel, totalReps } from '../data'
import { useStore } from '../store'
import { AlsoOn, CreatorMeta, IconButton, MoveRows, PrimaryButton, Screen, Thumb, WatchLink } from '../ui'

export default function PlanDetail() {
  const { id } = useParams()
  const plan = getPlan(id)
  const nav = useNavigate()
  const { saved, toggleSaved } = useStore()
  if (!plan) return <Navigate to="/today" replace />
  const reps = totalReps(plan)
  const stats = [
    ['Moves', String(plan.moves.length)],
    ['Rounds', String(plan.rounds)],
    ['Time', minutesLabel(plan).replace(' min', 'm')],
    reps ? ['Reps', String(reps)] : ['Work', `${plan.moves.length * plan.rounds} sets`],
  ]

  return (
    <Screen
      footer={
        <PrimaryButton onClick={() => nav(`/workout/${plan.id}`)} className="w-full">
          Start · {plan.rounds} round{plan.rounds > 1 ? 's' : ''}
        </PrimaryButton>
      }
    >
      <div className="relative h-[280px]">
        <Thumb post={plan} className="h-full w-full" style={{ objectPosition: 'center 25%' }} />
        <div className="absolute inset-0 bg-gradient-to-b from-black/40 via-transparent to-ink" />
        <div className="absolute left-4 right-4 top-10 flex justify-between">
          <IconButton label="Back" onClick={() => nav(-1)}>
            ‹
          </IconButton>
          <IconButton label="Save" onClick={() => toggleSaved(plan.id)}>
            {saved.includes(plan.id) ? '♥' : '♡'}
          </IconButton>
        </div>
        <WatchLink post={plan} className="absolute bottom-5 right-4" />
      </div>
      <div className="relative -mt-2 px-5">
        <h1 className="text-[26px] font-extrabold leading-tight">{plan.title}</h1>
        <div className="mt-2.5">
          <CreatorMeta post={plan} prefix="by " />
        </div>
        {plan.alsoOn && (
          <div className="mt-2">
            <AlsoOn plan={plan} />
          </div>
        )}
        <div className="mt-4 grid grid-cols-4 gap-2">
          {stats.map(([k, v]) => (
            <div key={k} className="rounded-2xl bg-card px-3 py-2.5">
              <p className="text-[12px] text-mute">{k}</p>
              <p className="text-[18px] font-bold">{v}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 flex items-center justify-between">
          <h2 className="text-[18px] font-bold">The plan</h2>
          <p className="text-[12px] text-mute">✎ From @{plan.creatorHandle}’s caption</p>
        </div>
        <div className="mt-1">
          <MoveRows plan={plan} size={15} />
        </div>
        <blockquote className="mt-3 rounded-2xl border-l-[3px] border-lime bg-card p-3.5 text-[14px] leading-relaxed text-soft">
          “{plan.captionQuote}”
          <p className="mt-1 text-[12px] text-mute">@{plan.creatorHandle}</p>
        </blockquote>
        <p className="mt-3 pb-2 text-[12px] text-mute">
          Fit Feed doesn’t host the video. Tap “Watch on” to see the original post and give the creator the view.
        </p>
      </div>
    </Screen>
  )
}
