import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FOCUS_LABEL,
  PLANS,
  SCANNED,
  WHERE_LABEL,
  formatCount,
  matchPlans,
} from '../data'
import { useStore } from '../store'
import { FallbackImg, SafeArea, StatusRow, type RowStatus } from '../ui'

const COLS = [
  [PLANS[0], PLANS[8], PLANS[2], PLANS[6]],
  [PLANS[1], PLANS[5], PLANS[10], PLANS[7]],
  [PLANS[3], PLANS[9], PLANS[4], PLANS[0]],
]

export default function OnboardingFinding() {
  const { answers, resetExcludedCreators } = useStore()
  const nav = useNavigate()
  const [stage, setStage] = useState(0)

  const result = matchPlans(answers, PLANS)
  const matched = result.plans
  const found = stage >= 3

  useEffect(() => {
    resetExcludedCreators()
    const t1 = window.setTimeout(() => setStage(1), 700)
    const t2 = window.setTimeout(() => setStage(2), 1400)
    const t3 = window.setTimeout(() => setStage(3), 2100)
    const t4 = window.setTimeout(() => nav('/onboarding/creators', { replace: true }), 4200)
    return () => {
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
      window.clearTimeout(t4)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const statusFor = (idx: number): RowStatus => {
    if (stage > idx) return 'done'
    if (stage === idx) return 'running'
    return 'waiting'
  }

  const wherePhrase =
    answers.where === 'home-none'
      ? 'bodyweight only'
      : answers.where === 'home-db'
        ? 'with dumbbells'
        : 'in a gym'

  return (
    <SafeArea className="relative">
      <div className="relative h-[50%] w-full overflow-hidden">
        <div className="grid h-full grid-cols-3 gap-2 px-2">
          {COLS.map((col, colIdx) => (
            <div key={colIdx} className="overflow-hidden">
              <div className={colIdx % 2 === 0 ? 'anim-drift-up flex flex-col gap-2' : 'anim-drift-down flex flex-col gap-2'}>
                {[...col, ...col].map((plan, i) => (
                  <div key={`${plan.id}-${i}`} className="aspect-[3/4] overflow-hidden rounded-2xl bg-[var(--bg-secondary)]">
                    <FallbackImg
                      src={plan.thumb}
                      initial={plan.creatorHandle}
                      className="anim-slow-zoom h-full w-full"
                    />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div
          className="pointer-events-none absolute inset-0"
          style={{
            background: 'linear-gradient(to bottom, rgba(0,0,0,0.08) 0%, rgba(0,0,0,0.15) 75%, #000000 100%)',
          }}
        />
      </div>

      <div className="flex flex-1 flex-col bg-[var(--bg-primary)] px-5 pb-6 pt-3">
        <h1 className="t-title-2">
          {found
            ? `${matched.length} workout${matched.length === 1 ? '' : 's'} fit you`
            : 'Finding your workouts'}
        </h1>
        <p className="t-footnote mt-1 text-[var(--label-secondary)]">
          {FOCUS_LABEL[answers.focus]} · {WHERE_LABEL[answers.where]} · {answers.minutes} min
        </p>

        <div className="mt-5 space-y-2.5">
          <StatusRow
            status={statusFor(0)}
            label={`Scanned ${SCANNED} creator workouts`}
            trailing="TikTok · IG · YT"
          />
          <StatusRow
            status={statusFor(1)}
            label={`${FOCUS_LABEL[answers.focus]}, ${wherePhrase}`}
            trailing={stage > 1 ? `${result.equipmentCount} plans` : undefined}
          />
          <StatusRow
            status={statusFor(2)}
            label={`Fits in ${answers.minutes} minutes`}
            trailing={stage > 2 ? `${matched.length} plan${matched.length === 1 ? '' : 's'}` : undefined}
          />
        </div>

        {found && (
          <div className="anim-fade-up mt-auto pt-4">
            <div className="grid grid-cols-4 gap-2">
              {matched.slice(0, 4).map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => nav('/onboarding/creators', { replace: true })}
                  className="relative aspect-[3/4] overflow-hidden rounded-xl bg-[var(--bg-secondary)] text-left"
                >
                  <FallbackImg src={p.thumb} initial={p.creatorHandle} className="h-full w-full" />
                  <div
                    className="pointer-events-none absolute inset-0"
                    style={{ background: 'linear-gradient(to bottom, transparent 50%, rgba(0,0,0,0.82) 100%)' }}
                  />
                  <span className="t-caption absolute bottom-1.5 left-1.5 font-semibold text-white">
                    {formatCount(p.views)}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </SafeArea>
  )
}
