import { useNavigate } from 'react-router-dom'
import { PLANS, summary } from '../data'
import { useStore } from '../store'
import { Badge, GhostButton, PrimaryButton, Screen, Thumb } from '../ui'

export default function CaughtUp() {
  const { feed, saved, completed } = useStore()
  const nav = useNavigate()
  const savedPlans = PLANS.filter((p) => saved.includes(p.id))
  const first = savedPlans.find((p) => !completed.includes(p.id)) ?? savedPlans[0]

  return (
    <Screen
      footer={
        first ? (
          <PrimaryButton onClick={() => nav(`/plan/${first.id}`)} className="w-full truncate">
            Start {first.title}
          </PrimaryButton>
        ) : (
          <GhostButton onClick={() => nav('/setup')} className="w-full">
            Change time or equipment
          </GhostButton>
        )
      }
    >
      <div className="flex flex-col items-center px-6 pt-16 text-center">
        <div className="flex h-24 w-24 items-center justify-center rounded-full bg-lime text-[48px] font-black text-black">✓</div>
        <h1 className="mt-6 text-[30px] font-extrabold">You’re caught up</h1>
        <p className="mt-2 text-[15px] leading-relaxed text-soft">
          {feed.length ? `That’s all ${feed.length} plans for today.` : 'No plans match those settings.'} No more scrolling.
          <br />
          {savedPlans.length ? 'Pick one and press start.' : 'Go move.'}
        </p>
      </div>
      {savedPlans.length > 0 && (
        <div className="px-5 pt-8">
          <h2 className="text-[17px] font-bold">Saved ({savedPlans.length})</h2>
          <div className="mt-3 flex flex-col gap-2.5">
            {savedPlans.map((p) => (
              <button key={p.id} onClick={() => nav(`/plan/${p.id}`)} className="flex items-center gap-3 rounded-2xl bg-card p-3 text-left">
                <Thumb post={p} className="h-[88px] w-[62px] shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="truncate text-[16px] font-bold">
                    {completed.includes(p.id) ? '✓ ' : ''}
                    {p.title}
                  </p>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[13px] text-mute">
                    @{p.creatorHandle} <Badge platform={p.platform} />
                  </div>
                  <p className="mt-1 text-[13px] font-bold text-lime">{summary(p)}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
      <button onClick={() => nav('/today')} className="mx-auto mt-5 block text-[14px] font-semibold text-mute hover:text-white">
        ← Look through today again
      </button>
    </Screen>
  )
}
