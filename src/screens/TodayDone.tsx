import { useNavigate } from 'react-router-dom'
import { PLANS, equipmentAllowed, formatCount, planSummaryLine } from '../data'
import { useStore } from '../store'
import { FallbackImg, LimeCheck, SafeArea, TabBar } from '../ui'

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function TodayDone() {
  const { answers, excludedCreators, lastDone, todayPlan, matchResult, getPlanById } = useStore()
  const nav = useNavigate()

  const completedPlan = (lastDone && getPlanById(lastDone.planId)) || todayPlan
  const morePlans = matchResult.plans
    .filter((p) => p.id !== completedPlan.id)
    .concat(
      PLANS.filter(
        (p) =>
          p.id !== completedPlan.id &&
          equipmentAllowed(p, answers.where) &&
          !excludedCreators.includes(p.creatorHandle) &&
          !matchResult.plans.some((m) => m.id === p.id),
      ),
    )
    .slice(0, 4)

  return (
    <SafeArea className="relative">
      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-24 pt-5">
        <header>
          <h1 className="t-large-title">Today</h1>
          <p className="t-subhead mt-1 text-[var(--accent)]">Today&apos;s workout is done</p>
        </header>

        <div
          role="button"
          tabIndex={0}
          onClick={() => nav(`/plan/${completedPlan.id}`)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') nav(`/plan/${completedPlan.id}`)
          }}
          className="mt-4 overflow-hidden rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-4 ring-1 ring-[var(--accent)]/40"
        >
          <div className="flex items-center gap-3">
            <div className="h-[74px] w-[60px] shrink-0 overflow-hidden rounded-2xl bg-[var(--bg-tertiary)]">
              <FallbackImg src={completedPlan.thumb} initial={completedPlan.creatorHandle} className="h-full w-full" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <LimeCheck size={18} />
                <span className="t-caption font-semibold text-[var(--accent)]">COMPLETED</span>
              </div>
              <h2 className="t-headline mt-1 truncate text-white">{completedPlan.title}</h2>
              <p className="t-footnote truncate text-[var(--label-secondary)]">
                @{completedPlan.creatorHandle} ·{' '}
                {lastDone ? `${formatDuration(lastDone.elapsedMs)} · ${lastDone.roundsCompleted} rounds` : planSummaryLine(completedPlan)}
              </p>
            </div>
          </div>
        </div>

        <section className="mt-7">
          <h2 className="t-title-3">Still up for more?</h2>
          <p className="t-footnote mt-1 text-[var(--label-secondary)]">
            Other matches ready when you are.
          </p>

          <div className="mt-3 space-y-2.5">
            {morePlans.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => nav(`/plan/${p.id}`)}
                className="flex w-full items-center gap-3 rounded-[var(--r-row)] bg-[var(--bg-secondary)] p-3 text-left transition active:scale-[0.99]"
              >
                <div className="h-[68px] w-[54px] shrink-0 overflow-hidden rounded-xl bg-[var(--bg-tertiary)]">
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
                <span className="t-footnote shrink-0 pr-1 font-semibold text-[var(--accent)]">Open</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0">
        <TabBar
          active="today"
          onSelect={(t) => {
            if (t === 'profile') nav('/profile')
          }}
        />
      </div>
    </SafeArea>
  )
}
