import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FOCUS_LABEL, WHERE_LABEL } from '../data'
import { useStore } from '../store'
import { GlassIconButton, GroupedList, PrimaryButton, SafeArea, StepIndicator } from '../ui'

const TICKS = [5, 15, 30, 45, 60]

export default function OnboardingTime() {
  const { answers, setAnswers } = useStore()
  const nav = useNavigate()
  const [displayMin, setDisplayMin] = useState(answers.minutes)
  const animRef = useRef<number | null>(null)
  const prevStepRef = useRef(answers.minutes)

  useEffect(() => {
    const startVal = displayMin
    const endVal = answers.minutes
    if (startVal === endVal) return
    const startTime = performance.now()
    const duration = 150

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration)
      const val = Math.round(startVal + (endVal - startVal) * t)
      setDisplayMin(val)
      if (t < 1) {
        animRef.current = requestAnimationFrame(tick)
      }
    }
    animRef.current = requestAnimationFrame(tick)
    return () => {
      if (animRef.current !== null) cancelAnimationFrame(animRef.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answers.minutes])

  const handleChange = (next: number) => {
    if (next !== prevStepRef.current) {
      prevStepRef.current = next
      if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
        navigator.vibrate(5)
      }
    }
    setAnswers((prev) => ({ ...prev, minutes: next }))
  }

  const pct = ((answers.minutes - 5) / (60 - 5)) * 100

  return (
    <SafeArea className="anim-push">
      <div className="relative flex items-center justify-center px-5 pb-2 pt-4">
        <div className="absolute left-5">
          <GlassIconButton label="Back" onClick={() => nav('/onboarding/where')}>
            <span className="text-[20px] leading-none">‹</span>
          </GlassIconButton>
        </div>
        <StepIndicator step={3} />
      </div>

      <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-5 pb-6 pt-5">
        <h1 className="t-title-1">How long have you got?</h1>
        <p className="t-subhead mt-2 text-[var(--label-secondary)]">Including a short warm-up.</p>

        <div className="my-auto py-6 text-center">
          <div className="text-[112px] font-bold leading-none tracking-[-0.04em] text-[var(--accent)] tabular-nums">
            {displayMin}
          </div>
          <div className="t-subhead mt-2 text-[var(--label-secondary)]">minutes</div>

          <div className="mt-8 px-1">
            <input
              type="range"
              aria-label="Workout duration in minutes"
              min={5}
              max={60}
              step={5}
              value={answers.minutes}
              onChange={(e) => handleChange(Number(e.target.value))}
              className="ff-range w-full"
              style={{
                background: `linear-gradient(to right, var(--accent) ${pct}%, var(--bg-tertiary) ${pct}%)`,
              }}
            />
            <div className="t-caption mt-2.5 flex justify-between text-[var(--label-tertiary)] tabular-nums">
              {TICKS.map((t) => (
                <span key={t}>{t === 60 ? '60 min' : t}</span>
              ))}
            </div>
          </div>
        </div>

        <GroupedList className="mt-4">
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="t-subhead text-[var(--label-secondary)]">Focus</span>
            <span className="t-subhead font-semibold text-[var(--label-primary)]">{FOCUS_LABEL[answers.focus]}</span>
          </div>
          <div className="mx-4 h-[0.5px] bg-[var(--separator)]" />
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="t-subhead text-[var(--label-secondary)]">Where</span>
            <span className="t-subhead font-semibold text-[var(--label-primary)]">{WHERE_LABEL[answers.where]}</span>
          </div>
          <div className="mx-4 h-[0.5px] bg-[var(--separator)]" />
          <div className="flex items-center justify-between px-4 py-3.5">
            <span className="t-subhead text-[var(--label-secondary)]">Time</span>
            <span className="t-subhead font-semibold text-[var(--label-primary)]">{answers.minutes} min</span>
          </div>
        </GroupedList>
      </div>

      <div className="shrink-0 px-5 pb-6 pt-3">
        <PrimaryButton onClick={() => nav('/onboarding/finding')}>Find my workout</PrimaryButton>
      </div>
    </SafeArea>
  )
}
