import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { FOCUS_LABEL, WHERE_LABEL } from '../data'
import { clearOrianePasscode, getOrianePasscode, setOrianePasscode } from '../oriane'
import { useStore } from '../store'
import { FallbackImg, GroupedList, SafeArea, TabBar } from '../ui'

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
}

export default function Profile() {
  const { answers, history, saved, getPlanById } = useStore()
  const nav = useNavigate()
  const [passcodeSaved, setPasscodeSaved] = useState(() => Boolean(getOrianePasscode()))
  const [passcodeInput, setPasscodeInput] = useState('')

  const handleSavePasscode = (e: FormEvent) => {
    e.preventDefault()
    const trimmed = passcodeInput.trim()
    if (!trimmed) return
    setOrianePasscode(trimmed)
    setPasscodeSaved(true)
    setPasscodeInput('')
  }

  const handleClearPasscode = () => {
    clearOrianePasscode()
    setPasscodeSaved(false)
  }

  const totalMinutes = Math.round(history.reduce((sum, h) => sum + h.elapsedMs, 0) / 60_000)

  return (
    <SafeArea className="relative">
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-24 pt-5">
        <header>
          <h1 className="t-large-title">Profile</h1>
          <p className="t-footnote mt-0.5 text-[var(--label-secondary)]">Your sessions and training setup</p>
        </header>

        <div className="mt-4 grid grid-cols-3 rounded-[var(--r-card)] bg-[var(--bg-secondary)] px-3 py-4 text-center">
          <div>
            <div className="t-title-2 text-[var(--accent)] tabular-nums">{history.length}</div>
            <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Workouts</div>
          </div>
          <div>
            <div className="t-title-2 text-white tabular-nums">{totalMinutes}</div>
            <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Minutes</div>
          </div>
          <div>
            <div className="t-title-2 text-white tabular-nums">{saved.length}</div>
            <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Saved</div>
          </div>
        </div>

        <section className="mt-6">
          <div className="flex items-center justify-between">
            <h2 className="t-title-3">Preferences</h2>
            <button
              type="button"
              onClick={() => nav('/onboarding/focus')}
              className="t-footnote font-semibold text-[var(--accent)]"
            >
              Edit
            </button>
          </div>
          <GroupedList className="mt-2.5">
            <div className="flex items-center justify-between px-4 py-3">
              <span className="t-subhead text-[var(--label-secondary)]">Focus</span>
              <span className="t-subhead font-semibold text-white">{FOCUS_LABEL[answers.focus]}</span>
            </div>
            <div className="mx-4 h-[0.5px] bg-[var(--separator)]" />
            <div className="flex items-center justify-between px-4 py-3">
              <span className="t-subhead text-[var(--label-secondary)]">Where</span>
              <span className="t-subhead font-semibold text-white">{WHERE_LABEL[answers.where]}</span>
            </div>
            <div className="mx-4 h-[0.5px] bg-[var(--separator)]" />
            <div className="flex items-center justify-between px-4 py-3">
              <span className="t-subhead text-[var(--label-secondary)]">Time</span>
              <span className="t-subhead font-semibold text-white">{answers.minutes} min</span>
            </div>
            <div className="mx-4 h-[0.5px] bg-[var(--separator)]" />
            <div className="px-4 py-3">
              <div className="flex items-center justify-between">
                <span className="t-subhead text-[var(--label-secondary)]">Live Oriane search</span>
                {passcodeSaved ? (
                  <button
                    type="button"
                    onClick={handleClearPasscode}
                    className="t-footnote font-semibold text-[var(--accent)]"
                  >
                    Unlocked · Lock
                  </button>
                ) : (
                  <span className="t-caption text-[var(--label-tertiary)]">Locked</span>
                )}
              </div>
              {!passcodeSaved && (
                <form onSubmit={handleSavePasscode} className="mt-2.5 flex items-center gap-2">
                  <input
                    type="password"
                    value={passcodeInput}
                    onChange={(e) => setPasscodeInput(e.target.value)}
                    placeholder="Enter team passcode..."
                    aria-label="Team passcode for live Oriane search"
                    className="t-footnote h-9 min-w-0 flex-1 rounded-full bg-[var(--bg-tertiary)] px-3.5 text-white placeholder:text-[var(--label-tertiary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                  />
                  <button
                    type="submit"
                    className="t-footnote h-9 shrink-0 rounded-full bg-[var(--accent)] px-3.5 font-semibold text-[var(--on-accent)] transition active:scale-95"
                  >
                    Unlock
                  </button>
                </form>
              )}
            </div>
          </GroupedList>
        </section>

        <section className="mt-6">
          <h2 className="t-title-3">History</h2>
          {history.length === 0 ? (
            <div className="mt-2.5 rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-5 text-center">
              <p className="t-subhead text-[var(--label-secondary)]">No workouts completed yet.</p>
              <button
                type="button"
                onClick={() => nav('/today')}
                className="t-footnote mt-2 font-semibold text-[var(--accent)]"
              >
                Go to Today&apos;s workout ›
              </button>
            </div>
          ) : (
            <div className="mt-2.5 space-y-2.5">
              {history.map((item) => {
                const plan = getPlanById(item.planId)
                if (!plan) return null
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => nav(`/plan/${plan.id}`)}
                    className="flex w-full items-center gap-3 rounded-[var(--r-row)] bg-[var(--bg-secondary)] p-3 text-left transition active:scale-[0.99]"
                  >
                    <div className="h-[58px] w-[48px] shrink-0 overflow-hidden rounded-xl bg-[var(--bg-tertiary)]">
                      <FallbackImg src={plan.thumb} initial={plan.creatorHandle} className="h-full w-full" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="t-subhead truncate font-semibold text-white">{plan.title}</div>
                      <div className="t-caption mt-0.5 truncate text-[var(--label-secondary)]">
                        @{plan.creatorHandle} · {formatShortDate(item.completedAt)}
                      </div>
                      <div className="t-caption mt-0.5 text-[var(--label-tertiary)] tabular-nums">
                        {formatDuration(item.elapsedMs)}
                        {item.totalReps > 0 ? ` · ${item.totalReps} reps` : ''} · {item.roundsCompleted} rounds
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <TabBar
          active="profile"
          onSelect={(t) => {
            if (t === 'today') nav('/today')
          }}
        />
      </div>
    </SafeArea>
  )
}
