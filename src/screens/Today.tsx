import { Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { equipmentLabel, summary } from '../data'
import { useStore } from '../store'
import { AlsoOn, CreatorMeta, GhostButton, MoveRows, PrimaryButton, Screen, Thumb, WatchLink } from '../ui'

export default function Today() {
  const { feed, saved, toggleSaved, prefs, onboarded } = useStore()
  const nav = useNavigate()
  const [params, setParams] = useSearchParams()
  const i = Math.min(Math.max(0, Math.floor(Number(params.get('i'))) || 0), Math.max(0, feed.length - 1))
  const setI = (n: number) => setParams({ i: String(n) }, { replace: true })
  if (!onboarded) return <Navigate to="/" replace />
  if (!feed.length) return <Navigate to="/caught-up" replace />
  const plan = feed[i]
  const isSaved = saved.includes(plan.id)
  const next = () => (i + 1 < feed.length ? setI(i + 1) : nav('/caught-up'))

  return (
    <Screen
      footer={
        <div className="flex gap-3">
          <GhostButton onClick={() => toggleSaved(plan.id)} className="w-[120px] shrink-0">
            {isSaved ? '♥ Saved' : '♡ Save'}
          </GhostButton>
          <PrimaryButton onClick={() => nav(`/plan/${plan.id}`)} className="flex-1">
            Start workout
          </PrimaryButton>
        </div>
      }
    >
      <div className="px-5 pt-10">
        <div className="flex items-end justify-between">
          <div>
            <p className="text-[12px] font-bold tracking-[.12em] text-mute">TODAY</p>
            <p className="text-[17px] font-bold">
              {i + 1} of {feed.length}
            </p>
          </div>
          <button onClick={() => nav('/setup')} className="text-right text-[13px] font-semibold text-mute hover:text-white">
            {prefs.minutes === 45 ? '45+ min' : `≤ ${prefs.minutes} min`} · {prefs.kit.join(', ')} ✎
          </button>
        </div>
        <div className="mt-2.5 flex gap-1">
          {feed.map((_, k) => (
            <button
              key={k}
              aria-label={`Plan ${k + 1}`}
              onClick={() => setI(k)}
              className={`h-1 flex-1 rounded-full ${k <= i ? 'bg-lime' : 'bg-[#3A3A3E]'}`}
            />
          ))}
        </div>
      </div>

      <div key={plan.id} className="mx-4 mt-4 overflow-hidden rounded-[24px] bg-card" style={{ animation: 'ffIn .25s ease-out' }}>
        <button onClick={() => nav(`/plan/${plan.id}`)} className="relative block h-[220px] w-full">
          <Thumb post={plan} className="h-full w-full" style={{ objectPosition: 'center 30%' }} />
          <WatchLink post={plan} className="absolute bottom-3 right-3" />
        </button>
        <div className="p-4">
          <CreatorMeta post={plan} />
          <h2 className="mt-3 text-[21px] font-extrabold leading-tight">{plan.title}</h2>
          <div className="mt-2 flex flex-wrap gap-2">
            <span className="rounded-lg bg-lime/15 px-2 py-1 text-[12px] font-bold text-lime">{summary(plan)}</span>
            <span className="rounded-lg bg-card2 px-2 py-1 text-[12px] font-bold text-soft">{equipmentLabel(plan)}</span>
          </div>
          {plan.alsoOn && (
            <div className="mt-2">
              <AlsoOn plan={plan} />
            </div>
          )}
          <div className="mt-2">
            <MoveRows plan={plan} limit={4} />
          </div>
          {plan.moves.length > 4 && <p className="text-[12px] text-mute">+ {plan.moves.length - 4} more moves</p>}
          <p className="mt-2 text-[12px] text-mute">✎ Plan from @{plan.creatorHandle}’s caption</p>
        </div>
      </div>
      <div className="flex justify-between px-5 pb-2 pt-3 text-[14px] font-semibold">
        <button disabled={i === 0} onClick={() => setI(i - 1)} className="text-mute disabled:opacity-30">
          ← Back
        </button>
        <button onClick={next} className="text-white">
          {i + 1 < feed.length ? 'Next plan →' : 'Finish →'}
        </button>
      </div>
      <style>{`@keyframes ffIn{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}`}</style>
    </Screen>
  )
}
