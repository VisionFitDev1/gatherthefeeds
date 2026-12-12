import { useNavigate } from 'react-router-dom'
import { type Focus } from '../data'
import { useStore } from '../store'
import { PhotoTile, Pill, PrimaryButton, SafeArea, StepIndicator } from '../ui'

const TILES: { id: Focus; label: string; image: string; objectPosition: string }[] = [
  { id: 'upper', label: 'Upper body', image: 'assets/o1_upper.jpg', objectPosition: '50% 25%' },
  { id: 'lower', label: 'Lower body', image: 'assets/o1_lower.jpg', objectPosition: '50% 38%' },
  { id: 'full', label: 'Full body', image: 'assets/o1_full.jpg', objectPosition: '50% 35%' },
  { id: 'core', label: 'Core', image: 'assets/o1_core.jpg', objectPosition: '50% 50%' },
]

const SPLITS: { id: Focus; label: string }[] = [
  { id: 'push', label: 'Push' },
  { id: 'pull', label: 'Pull' },
  { id: 'legs', label: 'Legs' },
]

const BODY_PARTS: { id: Focus; label: string }[] = [
  { id: 'chest', label: 'Chest' },
  { id: 'back', label: 'Back' },
  { id: 'arms', label: 'Arms' },
  { id: 'shoulders', label: 'Shoulders' },
  { id: 'glutes', label: 'Glutes' },
  { id: 'abs', label: 'Abs' },
]

export default function OnboardingFocus() {
  const { answers, setAnswers } = useStore()
  const nav = useNavigate()

  const pick = (focus: Focus) => setAnswers((prev) => ({ ...prev, focus }))

  return (
    <SafeArea className="anim-push">
      <div className="flex items-center justify-center px-5 pb-2 pt-5">
        <StepIndicator step={1} />
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-5 pb-6 pt-3">
        <h1 className="t-title-1">What are we training today?</h1>

        <div className="mt-5 grid grid-cols-2 gap-3">
          {TILES.map((t) => (
            <PhotoTile
              key={t.id}
              image={t.image}
              label={t.label}
              objectPosition={t.objectPosition}
              selected={answers.focus === t.id}
              onClick={() => pick(t.id)}
            />
          ))}
        </div>

        <p className="t-footnote mt-6 text-[var(--label-secondary)]">Or follow a split</p>
        <div className="mt-2.5 flex flex-wrap gap-2">
          {SPLITS.map((s) => (
            <Pill key={s.id} selected={answers.focus === s.id} onClick={() => pick(s.id)}>
              {s.label}
            </Pill>
          ))}
        </div>

        <p className="t-footnote mt-5 text-[var(--label-secondary)]">Or pick a body part</p>
        <div className="no-scrollbar -mx-5 mt-2.5 flex gap-2 overflow-x-auto px-5">
          {BODY_PARTS.map((b) => (
            <Pill key={b.id} selected={answers.focus === b.id} onClick={() => pick(b.id)}>
              {b.label}
            </Pill>
          ))}
        </div>
      </div>

      <div className="shrink-0 px-5 pb-6 pt-3">
        <PrimaryButton disabled={!answers.focus} onClick={() => nav('/onboarding/where')}>
          Continue
        </PrimaryButton>
      </div>
    </SafeArea>
  )
}
