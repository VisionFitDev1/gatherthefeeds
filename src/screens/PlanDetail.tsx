import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  PLATFORM_LABEL,
  formatAmount,
  formatCount,
  minutesLabel,
  parseTarget,
  planKitLabel,
  planRightRule,
  planStatOne,
} from '../data'
import { useStore } from '../store'
import {
  FallbackImg,
  GlassIconButton,
  GroupedList,
  MoveRow,
  PrimaryButton,
  SafeArea,
} from '../ui'

export default function PlanDetail() {
  const { id } = useParams()
  const nav = useNavigate()
  const { saved, toggleSaved, setSession, getPlanById } = useStore()
  const plan = getPlanById(id)
  const [copied, setCopied] = useState(false)

  if (!plan) {
    return (
      <SafeArea className="items-center justify-center p-6 text-center">
        <p className="t-headline">Plan not found</p>
        <div className="mt-4 w-48">
          <PrimaryButton onClick={() => nav('/today')}>Back to Today</PrimaryButton>
        </div>
      </SafeArea>
    )
  }

  const isSaved = saved.includes(plan.id)
  const stat1 = planStatOne(plan)
  const isPerSide = plan.moves.some((m) => {
    const t = parseTarget(m.amount)
    return t.type === 'reps' && t.perSide
  })

  const handleShare = async () => {
    const text = `Check out @${plan.creatorHandle}'s ${plan.title} on Fit Feed`
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: plan.title, text, url: plan.url })
        return
      } catch {
        // fall through to copy
      }
    }
    try {
      await navigator.clipboard?.writeText(plan.url)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1800)
    } catch {
      // ignore clipboard errors
    }
  }

  return (
    <SafeArea className="anim-push relative">
      <div className="no-scrollbar flex-1 overflow-y-auto pb-28">
        <div className="relative h-[228px] w-full overflow-hidden bg-[var(--bg-secondary)]">
          <FallbackImg src={plan.thumb} initial={plan.creatorHandle} alt={plan.title} className="h-full w-full" />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.35) 0%, rgba(0,0,0,0.12) 45%, #000000 100%)',
            }}
          />

          <div className="absolute inset-x-4 top-4 flex items-center justify-between">
            <GlassIconButton label="Back" onClick={() => nav(-1)}>
              <span className="text-[20px] leading-none">‹</span>
            </GlassIconButton>
            <div className="flex items-center gap-2">
              <GlassIconButton
                label={isSaved ? 'Unsave plan' : 'Save plan'}
                active={isSaved}
                onClick={() => toggleSaved(plan.id)}
              >
                <svg width="18" height="18" viewBox="0 0 24 24" fill={isSaved ? 'currentColor' : 'none'} aria-hidden="true">
                  <path
                    d="M6.5 4.5h11a1 1 0 0 1 1 1v14.8l-6.5-4.1-6.5 4.1V5.5a1 1 0 0 1 1-1Z"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinejoin="round"
                  />
                </svg>
              </GlassIconButton>
              <GlassIconButton label="Share plan" onClick={handleShare}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path
                    d="M12 4v11m0-11L8.5 7.5M12 4l3.5 3.5M5 13v5a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-5"
                    stroke="currentColor"
                    strokeWidth="1.9"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </GlassIconButton>
            </div>
          </div>

          {copied && (
            <div className="glass t-caption absolute right-4 top-16 rounded-full px-3 py-1 font-semibold text-[var(--accent)]">
              Link copied
            </div>
          )}
        </div>

        <div className="relative z-10 -mt-3 px-5">
          <div className="flex items-center gap-2">
            <div className="h-6 w-6 overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
              <FallbackImg
                src={plan.avatarUrl}
                fallbackSrc={plan.avatar}
                initial={plan.creatorHandle}
                className="h-full w-full"
              />
            </div>
            <span className="t-footnote text-[var(--label-secondary)]">
              <strong className="font-semibold text-white">@{plan.creatorHandle}</strong> ·{' '}
              {PLATFORM_LABEL[plan.platform]} · {formatCount(plan.views)} views
            </span>
          </div>

          <h1 className="t-title-1 mt-2">{plan.title}</h1>
          <p className="t-footnote mt-1.5 text-[var(--accent)]">
            From @{plan.creatorHandle}&apos;s caption ·{' '}
            <a
              href={plan.url}
              target="_blank"
              rel="noreferrer"
              className="font-semibold underline-offset-2 hover:underline"
            >
              Watch on {PLATFORM_LABEL[plan.platform]} ↗
            </a>
          </p>

          <div className="mt-4 grid grid-cols-3 rounded-[var(--r-card)] bg-[var(--bg-secondary)] px-3 py-3.5 text-center">
            <div>
              <div className="t-headline text-white">{stat1.value}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">{stat1.label}</div>
            </div>
            <div>
              <div className="t-headline text-white">{minutesLabel(plan)}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Time</div>
            </div>
            <div>
              <div className="t-headline text-white">{planKitLabel(plan)}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Kit</div>
            </div>
          </div>

          <div className="mt-6 flex items-baseline justify-between">
            <h2 className="t-title-3">Moves</h2>
            <span className="t-footnote text-[var(--label-secondary)]">{planRightRule(plan)}</span>
          </div>

          <GroupedList className="mt-3">
            {plan.moves.map((m, i) => (
              <MoveRow
                key={`${m.name}-${i}`}
                index={i + 1}
                name={m.name}
                amount={formatAmount(m.amount)}
                isFirst={i === 0}
              />
            ))}
          </GroupedList>

          {isPerSide && (
            <p className="t-caption mt-2.5 px-1 text-[var(--label-tertiary)]">
              Each side counts separately: left, then right.
            </p>
          )}
        </div>
      </div>

      <div
        className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-5 pb-6 pt-8"
        style={{ background: 'linear-gradient(to bottom, transparent, rgba(0,0,0,0.94) 45%, #000000 100%)' }}
      >
        <div className="pointer-events-auto">
          <PrimaryButton
            onClick={() => {
              setSession(null)
              nav(`/workout/${plan.id}`)
            }}
          >
            Start workout
          </PrimaryButton>
        </div>
      </div>
    </SafeArea>
  )
}
