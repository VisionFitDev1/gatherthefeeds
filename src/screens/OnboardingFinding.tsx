import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FOCUS_LABEL,
  PLANS,
  SCANNED,
  WHERE_LABEL,
  formatCount,
  matchPlans,
  type Plan,
} from '../data'
import { getOrianePasscode, searchOrianeWorkouts } from '../oriane'
import { useStore } from '../store'
import { FallbackImg, SafeArea, StatusRow, type RowStatus } from '../ui'

const COLS = [
  [PLANS[0], PLANS[8], PLANS[2], PLANS[6]],
  [PLANS[1], PLANS[5], PLANS[10], PLANS[7]],
  [PLANS[3], PLANS[9], PLANS[4], PLANS[0]],
]

export default function OnboardingFinding() {
  const { answers, resetExcludedCreators, setOnboardingLivePlans, addLivePlans } = useStore()
  const nav = useNavigate()
  const [stage, setStage] = useState(0)
  const [livePlans, setLivePlans] = useState<Plan[]>([])
  const [liveScanned, setLiveScanned] = useState<number | null>(null)
  const [searchDone, setSearchDone] = useState(false)

  const combinedCatalog = useMemo(() => {
    if (livePlans.length === 0) return PLANS
    const curatedIds = new Set(PLANS.map((p) => p.id))
    const freshLive = livePlans.filter((p) => !curatedIds.has(p.id))
    return [...freshLive, ...PLANS]
  }, [livePlans])

  const result = useMemo(() => matchPlans(answers, combinedCatalog), [answers, combinedCatalog])
  const matched = result.plans
  const found = stage >= 3 && searchDone

  useEffect(() => {
    resetExcludedCreators()
    setOnboardingLivePlans([])

    const controller = new AbortController()
    const timeoutId = window.setTimeout(() => controller.abort(), 6500)

    const t1 = window.setTimeout(() => setStage(1), 650)
    const t2 = window.setTimeout(() => setStage(2), 1300)
    const t3 = window.setTimeout(() => setStage(3), 1950)

    const passcode = getOrianePasscode()
    if (!passcode) {
      window.clearTimeout(timeoutId)
      setSearchDone(true)
    } else {
      searchOrianeWorkouts({
        focus: answers.focus,
        where: answers.where,
        limit: 15,
        passcode,
        signal: controller.signal,
      })
        .then((res) => {
          setLiveScanned(res.totalMatches || null)
          if (res.plans.length > 0) {
            setLivePlans(res.plans)
            setOnboardingLivePlans(res.plans)
            addLivePlans(res.plans)
          }
        })
        .catch(() => {
          // Fallback silently to the curated catalog if Oriane is paused, locked, unreachable, or times out
        })
        .finally(() => {
          window.clearTimeout(timeoutId)
          setSearchDone(true)
        })
    }

    return () => {
      controller.abort()
      window.clearTimeout(timeoutId)
      window.clearTimeout(t1)
      window.clearTimeout(t2)
      window.clearTimeout(t3)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (!found) return
    const t = window.setTimeout(() => nav('/onboarding/creators', { replace: true }), 1800)
    return () => window.clearTimeout(t)
  }, [found, nav])

  const statusFor = (idx: number): RowStatus => {
    if (idx === 0) return stage > 0 && searchDone ? 'done' : 'running'
    if (stage > idx && searchDone) return 'done'
    if (stage === idx || (idx === 2 && stage >= 2 && !searchDone)) return 'running'
    return 'waiting'
  }

  const wherePhrase =
    answers.where === 'home-none'
      ? 'bodyweight only'
      : answers.where === 'home-db'
        ? 'with dumbbells'
        : 'in a gym'

  const scannedLabel = liveScanned
    ? `Scanned ${formatCount(liveScanned)} live Oriane videos`
    : getOrianePasscode()
      ? `Searching Oriane (${SCANNED}+ creator workouts)`
      : `Scanned ${SCANNED}+ creator workouts`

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
            label={scannedLabel}
            trailing="TikTok · IG · YT"
          />
          <StatusRow
            status={statusFor(1)}
            label={`${FOCUS_LABEL[answers.focus]}, ${wherePhrase}`}
            trailing={stage > 1 && searchDone ? `${result.equipmentCount} plans` : undefined}
          />
          <StatusRow
            status={statusFor(2)}
            label={`Fits in ${answers.minutes} minutes`}
            trailing={found ? `${matched.length} plan${matched.length === 1 ? '' : 's'}` : undefined}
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
