import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { formatCount, matchPlans } from '../data'
import { creatorsForOnboarding, useStore } from '../store'
import { FallbackImg, LimeCheck, PrimaryButton, SafeArea } from '../ui'

export default function OnboardingCreators() {
  const { answers, catalogPlans, excludedCreators, toggleCreator, setOnboarded, setActivePlanId } = useStore()
  const nav = useNavigate()

  const creators = useMemo(() => {
    const base = matchPlans(answers, catalogPlans).plans
    return creatorsForOnboarding(base, catalogPlans)
  }, [answers, catalogPlans])

  const finish = () => {
    setActivePlanId(null)
    setOnboarded(true)
    nav('/today', { replace: true })
  }

  return (
    <SafeArea className="anim-push relative">
      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-28 pt-6">
        <h1 className="t-title-1">Creators for you</h1>
        <p className="t-subhead mt-1.5 text-[var(--label-secondary)]">
          Their written plans fit you. Untick any you don&apos;t want.
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {creators.map((c) => {
            const selected = !excludedCreators.includes(c.handle)
            return (
              <button
                key={c.handle}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCreator(c.handle)}
                className={`overflow-hidden rounded-[var(--r-card)] bg-[var(--bg-secondary)] text-left transition active:scale-[0.98] ${
                  selected ? 'ring-2 ring-[var(--accent)]' : 'opacity-65 ring-1 ring-white/10'
                }`}
              >
                <div className="relative h-[108px] w-full overflow-hidden bg-[var(--bg-tertiary)]">
                  <FallbackImg src={c.coverThumb} initial={c.handle} className="h-full w-full" />
                  <span className="absolute right-2.5 top-2.5">
                    {selected ? (
                      <LimeCheck size={24} />
                    ) : (
                      <span className="inline-block h-6 w-6 rounded-full border-2 border-white/60 bg-black/40" />
                    )}
                  </span>
                </div>

                <div className="px-3 pb-3.5">
                  <div className="relative z-10 -mt-7 mb-2 h-[56px] w-[56px] overflow-hidden rounded-full border-2 border-[var(--bg-secondary)] bg-[var(--bg-tertiary)]">
                    <FallbackImg
                      src={c.avatarUrl}
                      fallbackSrc={c.avatarFallback}
                      initial={c.handle}
                      className="h-full w-full"
                    />
                  </div>
                  <div className="t-subhead truncate font-semibold text-[var(--label-primary)]">
                    @{c.handle}
                  </div>
                  <div className="t-caption mt-0.5 text-[var(--label-secondary)]">
                    {c.followersTotal > 0 ? `${formatCount(c.followersTotal)} followers` : c.name}
                  </div>
                  <div className="t-caption mt-0.5 truncate text-[var(--label-tertiary)]">
                    {c.planCount} {c.planCount === 1 ? 'plan' : 'plans'} · {c.focusSummary}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-5 pb-6 pt-10"
        style={{ background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.92) 45%, #000000 100%)' }}
      >
        <div className="pointer-events-auto">
          <PrimaryButton onClick={finish}>Show today&apos;s workout</PrimaryButton>
        </div>
      </div>
    </SafeArea>
  )
}
