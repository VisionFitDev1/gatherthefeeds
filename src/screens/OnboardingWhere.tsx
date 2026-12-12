import { useNavigate } from 'react-router-dom'
import { type Where } from '../data'
import { useStore } from '../store'
import { GlassIconButton, OptionRow, PrimaryButton, SafeArea, StepIndicator } from '../ui'

const OPTIONS: { id: Where; title: string; subtitle: string; icon: 'bodyweight' | 'dumbbells' | 'gym' }[] = [
  { id: 'home-none', title: 'At home, no equipment', subtitle: 'Bodyweight only', icon: 'bodyweight' },
  { id: 'home-db', title: 'At home with dumbbells', subtitle: 'One or two dumbbells', icon: 'dumbbells' },
  { id: 'gym', title: 'In a gym', subtitle: 'Machines and free weights', icon: 'gym' },
]

function WhereIcon({ kind }: { kind: 'bodyweight' | 'dumbbells' | 'gym' }) {
  if (kind === 'bodyweight') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <circle cx="12" cy="6" r="2.5" stroke="currentColor" strokeWidth="1.9" />
        <path d="M7 12.5 12 10l5 2.5M9.5 20l2.5-6 2.5 6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    )
  }
  if (kind === 'dumbbells') {
    return (
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M6.5 8v8M17.5 8v8M4 10v4M20 10v4M6.5 12h11" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    )
  }
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M5 7v10M8 9v6M16 9v6M19 7v10M8 12h8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}

export default function OnboardingWhere() {
  const { answers, setAnswers } = useStore()
  const nav = useNavigate()

  return (
    <SafeArea className="anim-push">
      <div className="relative flex items-center justify-center px-5 pb-2 pt-4">
        <div className="absolute left-5">
          <GlassIconButton label="Back" onClick={() => nav('/onboarding/focus')}>
            <span className="text-[20px] leading-none">‹</span>
          </GlassIconButton>
        </div>
        <StepIndicator step={2} />
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6 pt-5">
        <h1 className="t-title-1">Where are you training?</h1>
        <p className="t-subhead mt-2 text-[var(--label-secondary)]">
          We only show workouts you can do there.
        </p>

        <div className="mt-6 space-y-3">
          {OPTIONS.map((opt) => (
            <OptionRow
              key={opt.id}
              icon={<WhereIcon kind={opt.icon} />}
              title={opt.title}
              subtitle={opt.subtitle}
              selected={answers.where === opt.id}
              onClick={() => setAnswers((prev) => ({ ...prev, where: opt.id }))}
            />
          ))}
        </div>
      </div>

      <div className="shrink-0 px-5 pb-6 pt-3">
        <PrimaryButton onClick={() => nav('/onboarding/time')}>Continue</PrimaryButton>
      </div>
    </SafeArea>
  )
}
