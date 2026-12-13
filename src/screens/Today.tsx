import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  FOCUS_LABEL,
  PLANS,
  PLATFORM_LABEL,
  WHERE_SHORT_KIT,
  equipmentAllowed,
  formatCount,
  planSummaryLine,
  type Plan,
} from '../data'
import {
  OrianeSearchError,
  clearOrianePasscode,
  getOrianePasscode,
  searchOrianeWorkouts,
  setOrianePasscode,
} from '../oriane'
import { useStore } from '../store'
import {
  FallbackImg,
  GlassButton,
  GlassIconButton,
  PrimaryButton,
  SafeArea,
  TabBar,
} from '../ui'

const QUICK_ORIANE_QUERIES = ['Glutes', 'Kettlebell', 'Upper body', 'Core']

export default function Today() {
  const {
    answers,
    excludedCreators,
    matchResult,
    todayPlan,
    setActivePlanId,
    addLivePlans,
    setSession,
    todayDone,
  } = useStore()
  const nav = useNavigate()
  const [swapOpen, setSwapOpen] = useState(false)
  const [orianeQuery, setOrianeQuery] = useState('')
  const [orianeLoading, setOrianeLoading] = useState(false)
  const [orianeError, setOrianeError] = useState<string | null>(null)
  const [orianeResults, setOrianeResults] = useState<Plan[]>([])
  const [orianeSummary, setOrianeSummary] = useState<string | null>(null)
  const [passcodeSaved, setPasscodeSaved] = useState(() => Boolean(getOrianePasscode()))
  const [passcodeInput, setPasscodeInput] = useState('')
  const [passcodePrompt, setPasscodePrompt] = useState(false)

  const runOrianeSearch = async (queryOverride?: string) => {
    const q = (queryOverride ?? orianeQuery).trim()
    if (queryOverride !== undefined) setOrianeQuery(queryOverride)
    if (!getOrianePasscode()) {
      setPasscodePrompt(true)
      setOrianeError('Enter the team passcode below to unlock live Oriane search.')
      return
    }
    setOrianeLoading(true)
    setOrianeError(null)
    try {
      const res = await searchOrianeWorkouts({
        query: q || undefined,
        focus: answers.focus,
        where: answers.where,
        limit: 12,
      })
      setPasscodePrompt(false)
      setOrianeResults(res.plans)
      if (res.plans.length > 0) {
        setOrianeSummary(`Found ${res.plans.length} playable workout${res.plans.length === 1 ? '' : 's'} from ${formatCount(res.totalMatches)} Oriane videos`)
      } else {
        setOrianeSummary(null)
        setOrianeError(`No structured exercise lists found for "${res.query}". Try another term like "dumbbell" or "glutes".`)
      }
    } catch (err) {
      setOrianeSummary(null)
      if (err instanceof OrianeSearchError && err.code === 'PASSCODE_REQUIRED') {
        clearOrianePasscode()
        setPasscodeSaved(false)
        setPasscodePrompt(true)
        setOrianeError('Invalid team passcode. Please re-enter to unlock live search.')
      } else if (err instanceof OrianeSearchError && err.code === 'ORIANE_DISABLED') {
        setOrianeError('Live Oriane search is currently paused — showing curated workouts.')
      } else {
        setOrianeError(err instanceof Error ? err.message : 'Live Oriane search failed')
      }
    } finally {
      setOrianeLoading(false)
    }
  }

  const handleSavePasscode = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = passcodeInput.trim()
    if (!trimmed) return
    setOrianePasscode(trimmed)
    setPasscodeSaved(true)
    setPasscodeInput('')
    setPasscodePrompt(false)
    setOrianeError(null)
  }

  const handleClearPasscode = () => {
    clearOrianePasscode()
    setPasscodeSaved(false)
    setPasscodePrompt(false)
    setOrianeResults([])
    setOrianeSummary(null)
    setOrianeError(null)
  }

  const handleOrianeSubmit = (e: FormEvent) => {
    e.preventDefault()
    void runOrianeSearch()
  }

  const matches = matchResult.plans
  const others = matches.filter((p) => p.id !== todayPlan.id)
  const swapChoices: Plan[] =
    others.length > 0
      ? others
      : PLANS.filter(
          (p) =>
            p.id !== todayPlan.id &&
            equipmentAllowed(p, answers.where) &&
            !excludedCreators.includes(p.creatorHandle),
        ).slice(0, 4)

  const startWorkout = (plan: Plan) => {
    setSession(null)
    nav(`/workout/${plan.id}`)
  }

  const whyText = (() => {
    if (todayPlan.liveSource === 'oriane') {
      return `Found live on Oriane — @${todayPlan.creatorHandle}'s post parsed into a guided workout.`
    }
    const focus = FOCUS_LABEL[answers.focus]
    const kit = WHERE_SHORT_KIT[answers.where].toLowerCase()
    if (matchResult.relaxed === 'time') {
      return `Nothing under ${answers.minutes} min, here's a ${todayPlan.estMinutes}-min one.`
    }
    if (matchResult.relaxed === 'focus') {
      return `No exact ${focus.toLowerCase()} match here, showing the top ${kit} plan.`
    }
    if (matches[0]?.id !== todayPlan.id) {
      return `${focus}, ${kit}, under ${answers.minutes} min. Picked from your ${matches.length} matches.`
    }
    return `${focus}, ${kit}, under ${answers.minutes} min. The most-watched of your ${matches.length} match${matches.length === 1 ? '' : 'es'}.`
  })()

  return (
    <SafeArea className="relative">
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-24 pt-5">
        <header className="flex items-start justify-between">
          <div>
            <h1 className="t-large-title">Today</h1>
            <p className="t-footnote mt-0.5 text-[var(--label-secondary)]">
              {FOCUS_LABEL[answers.focus]} · {answers.minutes} min · {WHERE_SHORT_KIT[answers.where]}
            </p>
          </div>
          <GlassIconButton label="Edit preferences" onClick={() => nav('/onboarding/focus')}>
            <span className="text-[18px] tracking-widest leading-none">•••</span>
          </GlassIconButton>
        </header>

        {todayDone && (
          <button
            type="button"
            onClick={() => nav('/today-done')}
            className="mt-3 flex w-full items-center justify-between rounded-2xl bg-[var(--bg-secondary)] px-4 py-2.5 text-left ring-1 ring-[var(--accent)]/35"
          >
            <span className="t-footnote font-semibold text-[var(--accent)]">
              Today&apos;s workout completed · View summary
            </span>
            <span className="t-footnote text-[var(--label-secondary)]">›</span>
          </button>
        )}

        <div
          role="button"
          tabIndex={0}
          onClick={() => nav(`/plan/${todayPlan.id}`)}
          onKeyDown={(e) => {
            if (e.target !== e.currentTarget) return
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault()
              nav(`/plan/${todayPlan.id}`)
            }
          }}
          className="relative mt-4 h-[488px] w-full cursor-pointer overflow-hidden rounded-[var(--r-hero)] bg-[var(--bg-secondary)] ring-1 ring-white/10"
        >
          <FallbackImg
            src={todayPlan.thumb}
            initial={todayPlan.creatorHandle}
            alt={todayPlan.title}
            className="h-full w-full"
          />

          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.22) 0%, rgba(0,0,0,0.05) 36%, rgba(0,0,0,0.72) 68%, rgba(0,0,0,0.96) 100%)',
            }}
          />

          <a
            href={todayPlan.url}
            target="_blank"
            rel="noreferrer"
            onClick={(e) => e.stopPropagation()}
            className="glass t-caption absolute right-3.5 top-3.5 inline-flex h-9 items-center gap-1 rounded-full px-3.5 font-semibold text-white transition hover:bg-white/20"
          >
            <span>↗</span>
            <span>Watch on {PLATFORM_LABEL[todayPlan.platform]}</span>
          </a>

          <div className="absolute inset-x-0 bottom-0 p-4">
            <p className="t-caption font-semibold tracking-[0.08em] text-[var(--accent)]">YOUR WORKOUT</p>

            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-5 w-5 overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                <FallbackImg
                  src={todayPlan.avatarUrl}
                  fallbackSrc={todayPlan.avatar}
                  initial={todayPlan.creatorHandle}
                  className="h-full w-full"
                />
              </div>
              <span className="t-footnote truncate text-white/85">
                <strong className="font-semibold text-white">@{todayPlan.creatorHandle}</strong> ·{' '}
                {PLATFORM_LABEL[todayPlan.platform]} · {formatCount(todayPlan.views)} views
              </span>
            </div>

            <h2 className="t-title-2 mt-1.5 text-white">{todayPlan.title}</h2>
            <p className="t-footnote mt-1 text-[var(--label-secondary)]">{planSummaryLine(todayPlan)}</p>

            <div className="mt-4 flex items-center gap-2.5" onClick={(e) => e.stopPropagation()}>
              <PrimaryButton className="flex-1" onClick={() => startWorkout(todayPlan)}>
                Start
              </PrimaryButton>
              <GlassButton className="!w-auto shrink-0 px-6" onClick={() => setSwapOpen(true)}>
                Swap
              </GlassButton>
            </div>
          </div>
        </div>

        <p className="t-footnote mt-3.5 flex items-start gap-2 px-1 text-[var(--label-secondary)]">
          <span className="text-[var(--accent)]" aria-hidden="true">✦</span>
          <span>{whyText}</span>
        </p>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <TabBar
          active="today"
          onSelect={(t) => {
            if (t === 'profile') nav('/profile')
          }}
        />
      </div>

      {swapOpen && (
        <div
          className="absolute inset-0 z-30 flex flex-col justify-end bg-black/70 backdrop-blur-xs"
          onClick={() => setSwapOpen(false)}
        >
          <div
            className="anim-slide-up max-h-[78%] overflow-hidden rounded-t-[28px] bg-[var(--bg-secondary)] px-5 pb-6 pt-3 ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25" />
            <div className="flex items-center justify-between">
              <div>
                <h2 className="t-title-3">Swap or search live</h2>
                <p className="t-footnote mt-0.5 text-[var(--label-secondary)]">
                  Search Oriane live or pick a curated match
                </p>
              </div>
              <GlassIconButton label="Close" onClick={() => setSwapOpen(false)}>
                <span className="text-[18px] leading-none">×</span>
              </GlassIconButton>
            </div>

            {passcodeSaved && !passcodePrompt ? (
              <>
                <form onSubmit={handleOrianeSubmit} className="mt-3.5 flex items-center gap-2">
                  <input
                    type="text"
                    value={orianeQuery}
                    onChange={(e) => setOrianeQuery(e.target.value)}
                    placeholder="Search Oriane (e.g. glutes, kettlebell)..."
                    aria-label="Search Oriane live"
                    className="t-subhead h-11 min-w-0 flex-1 rounded-full bg-[var(--bg-tertiary)] px-4 text-white placeholder:text-[var(--label-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    disabled={orianeLoading}
                    className="t-subhead h-11 shrink-0 rounded-full bg-[var(--accent)] px-4 font-semibold text-[var(--on-accent)] transition active:scale-95 disabled:opacity-50"
                  >
                    {orianeLoading ? '...' : 'Find'}
                  </button>
                </form>

                <div className="no-scrollbar mt-2.5 flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {QUICK_ORIANE_QUERIES.map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={orianeLoading}
                      onClick={() => void runOrianeSearch(chip)}
                      className="t-caption shrink-0 rounded-full bg-white/10 px-3 py-1 text-white/85 transition hover:bg-white/15 active:scale-95 disabled:opacity-50"
                    >
                      {chip}
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={handleClearPasscode}
                    className="t-caption ml-auto shrink-0 rounded-full px-2.5 py-1 text-[var(--label-tertiary)] transition hover:text-white"
                  >
                    Lock
                  </button>
                </div>
              </>
            ) : (
              <form onSubmit={handleSavePasscode} className="mt-3.5 flex items-center gap-2">
                <input
                  type="password"
                  value={passcodeInput}
                  onChange={(e) => setPasscodeInput(e.target.value)}
                  placeholder="Team passcode for live Oriane search..."
                  aria-label="Team passcode for live Oriane search"
                  className="t-subhead h-11 min-w-0 flex-1 rounded-full bg-[var(--bg-tertiary)] px-4 text-white placeholder:text-[var(--label-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                />
                <button
                  type="submit"
                  className="t-subhead h-11 shrink-0 rounded-full bg-[var(--accent)] px-4 font-semibold text-[var(--on-accent)] transition active:scale-95"
                >
                  Unlock
                </button>
              </form>
            )}

            {orianeSummary && (
              <p className="t-caption mt-2 text-[var(--accent)]">{orianeSummary}</p>
            )}
            {orianeError && (
              <p className="t-caption mt-2 text-red-400">{orianeError}</p>
            )}

            <div className="no-scrollbar mt-3 max-h-[300px] space-y-2.5 overflow-y-auto pr-0.5">
              {orianeResults.map((p) => (
                <button
                  key={`live-${p.id}`}
                  type="button"
                  onClick={() => {
                    addLivePlans([p])
                    setActivePlanId(p.id)
                    setSwapOpen(false)
                  }}
                  className="flex w-full items-center gap-3 rounded-[20px] bg-[var(--bg-tertiary)]/90 p-2.5 text-left ring-1 ring-[var(--accent)]/35 transition hover:bg-[var(--bg-tertiary)] active:scale-[0.99]"
                >
                  <div className="h-[68px] w-[54px] shrink-0 overflow-hidden rounded-xl bg-[var(--bg-primary)]">
                    <FallbackImg src={p.thumb} initial={p.creatorHandle} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[var(--accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide text-[var(--on-accent)]">
                        Live
                      </span>
                      <span className="t-subhead truncate font-semibold text-white">{p.title}</span>
                    </div>
                    <div className="t-caption mt-0.5 truncate text-[var(--label-secondary)]">
                      @{p.creatorHandle} · {PLATFORM_LABEL[p.platform]} · {formatCount(p.views)} views
                    </div>
                    <div className="t-caption mt-0.5 truncate text-[var(--label-tertiary)]">
                      {planSummaryLine(p)}
                    </div>
                  </div>
                  <span className="t-footnote shrink-0 pr-1 font-semibold text-[var(--accent)]">Pick</span>
                </button>
              ))}

              {swapChoices.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePlanId(p.id)
                    setSwapOpen(false)
                  }}
                  className="flex w-full items-center gap-3 rounded-[20px] bg-[var(--bg-tertiary)]/75 p-2.5 text-left transition hover:bg-[var(--bg-tertiary)] active:scale-[0.99]"
                >
                  <div className="h-[68px] w-[54px] shrink-0 overflow-hidden rounded-xl bg-[var(--bg-primary)]">
                    <FallbackImg src={p.thumb} initial={p.creatorHandle} className="h-full w-full" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="t-subhead truncate font-semibold text-white">{p.title}</div>
                    <div className="t-caption mt-0.5 truncate text-[var(--label-secondary)]">
                      @{p.creatorHandle} · {formatCount(p.views)} views
                    </div>
                    <div className="t-caption mt-0.5 truncate text-[var(--label-tertiary)]">
                      {planSummaryLine(p)}
                    </div>
                  </div>
                  <span className="t-footnote shrink-0 pr-1 font-semibold text-[var(--accent)]">Pick</span>
                </button>
              ))}
            </div>

            <div className="mt-4">
              <GlassButton onClick={() => setSwapOpen(false)}>Keep this workout</GlassButton>
            </div>
          </div>
        </div>
      )}
    </SafeArea>
  )
}
