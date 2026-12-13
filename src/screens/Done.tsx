import { useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { creatorProfileUrl, formatCount } from '../data'
import { useStore } from '../store'
import {
  FallbackImg,
  GlassButton,
  GlassIconButton,
  LimeCheck,
  PrimaryButton,
  SafeArea,
} from '../ui'

function formatDuration(ms: number): string {
  const totalSec = Math.max(1, Math.round(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${m}:${String(s).padStart(2, '0')}`
}

export default function Done() {
  const { id } = useParams()
  const nav = useNavigate()
  const { lastDone, getPlanById } = useStore()
  const plan = getPlanById(id)
  const [shareOpen, setShareOpen] = useState(false)
  const [tagCreator, setTagCreator] = useState(true)
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null)

  if (!plan) {
    return (
      <SafeArea className="items-center justify-center p-6 text-center">
        <p className="t-headline">Workout not found</p>
        <div className="mt-4 w-48">
          <PrimaryButton onClick={() => nav('/today')}>Back to Today</PrimaryButton>
        </div>
      </SafeArea>
    )
  }

  const stats = lastDone && lastDone.planId === plan.id ? lastDone : null
  const timeStr = stats ? formatDuration(stats.elapsedMs) : `${plan.estMinutes}:00`
  const repsStr = stats && stats.totalReps > 0 ? String(stats.totalReps) : plan.kind === 'timed' ? 'Timed' : '0'
  const roundsStr = stats ? String(stats.roundsCompleted) : String(plan.rounds)

  const triggerShare = async (channel: string) => {
    const credit = tagCreator ? `@${plan.creatorHandle}'s ` : ''
    const text = `Did ${credit}${plan.title} on Fit Feed`
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: plan.title, text, url: plan.url })
        setShareOpen(false)
        return
      } catch {
        // fall through to copy
      }
    }
    try {
      await navigator.clipboard?.writeText(`${text} ${plan.url}`)
      setCopiedMsg(`Copied for ${channel}`)
      window.setTimeout(() => setCopiedMsg(null), 2000)
    } catch {
      setCopiedMsg('Ready to share')
      window.setTimeout(() => setCopiedMsg(null), 2000)
    }
  }

  return (
    <SafeArea className="relative">
      <div className="no-scrollbar flex-1 overflow-y-auto pb-6">
        <div className="relative h-[300px] w-full overflow-hidden bg-[var(--bg-secondary)]">
          <FallbackImg
            src={plan.doneFrameUrl || plan.thumb}
            fallbackSrc={plan.thumb}
            initial={plan.creatorHandle}
            alt={plan.title}
            className="h-full w-full"
          />
          <div
            className="pointer-events-none absolute inset-0"
            style={{
              background:
                'linear-gradient(to bottom, rgba(0,0,0,0.3) 0%, rgba(0,0,0,0.12) 45%, rgba(0,0,0,0.85) 85%, #000000 100%)',
            }}
          />
          <div className="absolute left-4 top-4">
            <GlassIconButton label="Close" onClick={() => nav('/today-done')}>
              <span className="text-[18px] leading-none">×</span>
            </GlassIconButton>
          </div>
        </div>

        <div className="-mt-10 px-5 text-center">
          <div className="anim-check inline-flex">
            <LimeCheck size={56} />
          </div>

          <h1 className="t-title-1 mt-3.5">Nice work</h1>
          <p className="t-subhead mt-1.5 text-[var(--label-secondary)]">
            You did @{plan.creatorHandle}&apos;s {plan.title}
          </p>

          <div className="anim-fade-up mt-6 grid grid-cols-3 rounded-[var(--r-card)] bg-[var(--bg-secondary)] px-3 py-4 text-center">
            <div>
              <div className="t-title-2 text-white tabular-nums">{timeStr}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Time</div>
            </div>
            <div>
              <div className="t-title-2 text-white tabular-nums">{repsStr}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Reps</div>
            </div>
            <div>
              <div className="t-title-2 text-white tabular-nums">{roundsStr}</div>
              <div className="t-caption mt-0.5 text-[var(--label-secondary)]">Rounds</div>
            </div>
          </div>

          <div className="anim-fade-up mt-3 flex items-center gap-3 rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-3.5 text-left">
            <div className="h-11 w-11 shrink-0 overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
              <FallbackImg
                src={plan.avatarUrl}
                fallbackSrc={plan.avatar}
                initial={plan.creatorHandle}
                className="h-full w-full"
              />
            </div>
            <div className="min-w-0 flex-1">
              <div className="t-subhead truncate font-semibold text-white">@{plan.creatorHandle}</div>
              <div className="t-caption truncate text-[var(--label-secondary)]">
                {plan.creatorFollowersTotal
                  ? `${formatCount(plan.creatorFollowersTotal)} followers · plan creator`
                  : 'Plan creator'}
              </div>
            </div>
            <a
              href={creatorProfileUrl(plan)}
              target="_blank"
              rel="noreferrer"
              className="t-footnote inline-flex h-9 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] px-4 font-semibold text-[var(--on-accent)] transition active:scale-95"
            >
              Follow
            </a>
          </div>

          <div className="mt-5 space-y-2.5">
            <PrimaryButton onClick={() => setShareOpen(true)}>Share workout</PrimaryButton>
            <GlassButton onClick={() => nav('/today-done')}>Done</GlassButton>
          </div>
        </div>
      </div>

      {/* C8 SHARE SHEET */}
      {shareOpen && (
        <div
          className="absolute inset-0 z-30 flex flex-col justify-end bg-black/75 backdrop-blur-xs"
          onClick={() => setShareOpen(false)}
        >
          <div
            className="anim-slide-up rounded-t-[28px] bg-[var(--bg-secondary)] px-5 pb-7 pt-3 ring-1 ring-white/10"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25" />
            <div className="flex items-center justify-between">
              <h2 className="t-title-3">Share workout</h2>
              <GlassIconButton label="Close share sheet" onClick={() => setShareOpen(false)}>
                <span className="text-[18px] leading-none">×</span>
              </GlassIconButton>
            </div>

            <div className="relative mt-4 h-[210px] w-full overflow-hidden rounded-[var(--r-card)] bg-[var(--bg-primary)] ring-1 ring-white/10">
              <FallbackImg
                src={plan.doneFrameUrl || plan.thumb}
                fallbackSrc={plan.thumb}
                initial={plan.creatorHandle}
                className="h-full w-full"
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.2), rgba(0,0,0,0.9))' }}
              />
              <div className="absolute left-3.5 top-3.5 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-bold text-black">
                FIT FEED
              </div>
              <div className="absolute inset-x-3.5 bottom-3.5 text-left">
                <div className="t-headline text-white">{plan.title}</div>
                <div className="t-caption mt-0.5 text-white/80">
                  {tagCreator ? `with @${plan.creatorHandle} · ` : ''}
                  {timeStr} · {roundsStr} rounds
                </div>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[var(--bg-tertiary)]/75 px-4 py-3">
              <span className="t-subhead font-medium text-white">Tag @{plan.creatorHandle}</span>
              <button
                type="button"
                role="switch"
                aria-checked={tagCreator}
                onClick={() => setTagCreator((v) => !v)}
                className={`relative h-7 w-12 rounded-full transition-colors ${
                  tagCreator ? 'bg-[var(--accent)]' : 'bg-white/20'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-6 w-6 rounded-full bg-black transition-transform ${
                    tagCreator ? 'left-[22px]' : 'left-0.5 bg-white'
                  }`}
                />
              </button>
            </div>

            {copiedMsg && (
              <p className="t-footnote mt-3 text-center font-semibold text-[var(--accent)]">{copiedMsg}</p>
            )}

            <div className="mt-4 grid grid-cols-4 gap-2">
              {['Stories', 'Challenge', 'Messages', 'More'].map((target) => (
                <button
                  key={target}
                  type="button"
                  onClick={() => triggerShare(target)}
                  className="flex flex-col items-center gap-1.5 rounded-2xl bg-[var(--bg-tertiary)]/75 py-3 transition hover:bg-[var(--bg-tertiary)] active:scale-95"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-[16px] text-white">
                    {target === 'Stories' ? '◎' : target === 'Challenge' ? '⚡' : target === 'Messages' ? '✉' : '↗'}
                  </span>
                  <span className="t-caption text-white/90">{target}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </SafeArea>
  )
}
