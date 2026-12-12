import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import {
  PLATFORM_LABEL,
  formatAmount,
  frameForMove,
  getPlan,
  parseTarget,
  playerKindForMove,
  type Move,
  type Plan,
} from '../data'
import { useStore, type CompletedSession, type SetLogEntry, type WorkoutPhase, type WorkoutSession } from '../store'
import {
  FallbackImg,
  GlassButton,
  GlassIconButton,
  LimeCheck,
  PrimaryButton,
  SafeArea,
  SegmentedProgress,
  Stepper,
} from '../ui'

function formatClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000))
  const m = Math.floor(totalSec / 60)
  const s = totalSec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

function CountdownRing({
  size,
  progress,
  label,
  sublabel,
}: {
  size: number
  progress: number
  label: string
  sublabel?: string
}) {
  const stroke = 6
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  const offset = c * (1 - Math.max(0, Math.min(1, progress)))

  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="rgba(0,0,0,0.45)"
          stroke="rgba(255,255,255,0.16)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="font-bold leading-none text-white tabular-nums"
          style={{ fontSize: size >= 150 ? 48 : 44 }}
        >
          {label}
        </span>
        {sublabel && <span className="t-caption mt-1 text-[var(--label-secondary)]">{sublabel}</span>}
      </div>
    </div>
  )
}

function initialTargetReps(move: Move): number {
  const t = parseTarget(move.amount)
  if (t.type === 'range') return t.max
  if (t.type === 'reps') return t.reps
  return 10
}

function targetSubtitle(move: Move): string {
  const t = parseTarget(move.amount)
  if (t.type === 'timed') return `${t.seconds} sec`
  if (t.type === 'range') return `${t.min}–${t.max} reps`
  return t.perSide ? `${t.reps} reps / side` : `${t.reps} reps`
}

function createInitialSession(plan: Plan): WorkoutSession {
  const firstTarget = parseTarget(plan.moves[0]?.amount)
  return {
    planId: plan.id,
    phase: 'getReady',
    round: 1,
    moveIndex: 0,
    side: firstTarget.type === 'reps' && firstTarget.perSide ? 'L' : undefined,
    startedAt: Date.now(),
    elapsedMs: 0,
    lastWeightKg: 12.5,
    log: [],
  }
}

function countCompletedRounds(plan: Plan, log: SetLogEntry[]): number {
  let completed = 0
  for (let r = 1; r <= plan.rounds; r += 1) {
    const allDone = plan.moves.every((move, moveIndex) => {
      const target = parseTarget(move.amount)
      if (target.type === 'reps' && target.perSide) {
        const hasL = log.some((e) => e.round === r && e.moveIndex === moveIndex && e.side === 'L')
        const hasR = log.some((e) => e.round === r && e.moveIndex === moveIndex && e.side === 'R')
        return hasL && hasR
      }
      return log.some((e) => e.round === r && e.moveIndex === moveIndex)
    })
    if (allDone) completed += 1
  }
  return completed
}

function durationForPhase(plan: Plan | undefined, phase: WorkoutPhase, moveIndex: number): number {
  if (!plan) return 0
  if (phase === 'getReady') return 3000
  if (phase === 'move') {
    const target = parseTarget(plan.moves[moveIndex]?.amount)
    return target.type === 'timed' ? target.seconds * 1000 : 0
  }
  if (phase === 'rest') return 30_000
  if (phase === 'roundComplete') return 45_000
  return 0
}

export default function Workout() {
  const { id } = useParams()
  const plan = getPlan(id)
  const nav = useNavigate()
  const { answers, session: storedSession, setSession: setStoredSession, recordCompletion } = useStore()

  const [session, setLocalSession] = useState<WorkoutSession | null>(() => {
    if (!plan) return null
    if (storedSession && storedSession.planId === plan.id && storedSession.phase !== 'done') {
      return storedSession
    }
    return createInitialSession(plan)
  })

  // Sync session to store/localStorage
  useEffect(() => {
    if (session) setStoredSession(session)
  }, [session, setStoredSession])

  const currentMove = plan && session ? plan.moves[session.moveIndex] ?? plan.moves[0] : undefined
  const playerKind = plan && currentMove ? playerKindForMove(plan, currentMove, answers.where) : 'reps'

  const [repsValue, setRepsValue] = useState(() => (currentMove ? initialTargetReps(currentMove) : 10))
  const [weightKg, setWeightKg] = useState(() => session?.lastWeightKg ?? 12.5)

  // Reset stepper defaults whenever move/round/side changes
  const moveKey = session ? `${session.round}-${session.moveIndex}-${session.side ?? ''}-${session.phase}` : ''
  useEffect(() => {
    if (!currentMove || !session) return
    if (session.phase === 'move') {
      setRepsValue(initialTargetReps(currentMove))
      setWeightKg(session.lastWeightKg)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [moveKey])

  // rAF-driven phase countdown (ms remaining) + elapsed workout timer
  const initialDur = session ? durationForPhase(plan, session.phase === 'paused' ? (session.previousPhase ?? 'move') : session.phase, session.moveIndex) : 0
  const [phaseDurationMs, setPhaseDurationMs] = useState(initialDur)
  const [phaseRemainingMs, setPhaseRemainingMs] = useState(initialDur)
  const lastFrameRef = useRef<number | null>(null)

  const transitionTo = useCallback(
    (next: WorkoutSession) => {
      const dur = durationForPhase(plan, next.phase, next.moveIndex)
      setLocalSession(next)
      setPhaseDurationMs(dur)
      setPhaseRemainingMs(dur)
    },
    [plan],
  )

  const finishWorkout = useCallback(
    (s: WorkoutSession, completedRoundsOverride?: number) => {
      if (!plan) return
      if (s.log.length === 0) {
        setLocalSession(null)
        setStoredSession(null)
        nav('/today', { replace: true })
        return
      }
      const totalReps = s.log.reduce((sum, entry) => sum + (entry.reps ?? 0), 0)
      const fullRounds = completedRoundsOverride ?? countCompletedRounds(plan, s.log)
      const completed: CompletedSession = {
        id: `${plan.id}-${Date.now()}`,
        planId: plan.id,
        completedAt: new Date().toISOString(),
        elapsedMs: s.elapsedMs,
        totalReps,
        roundsCompleted: Math.min(plan.rounds, fullRounds),
        log: s.log,
      }
      recordCompletion(completed)
      nav(`/done/${plan.id}`, { replace: true })
    },
    [plan, recordCompletion, setStoredSession, nav],
  )

  const advanceAfterMove = useCallback(
    (s: WorkoutSession, logEntry?: SetLogEntry) => {
      if (!plan) return
      const move = plan.moves[s.moveIndex]
      const target = parseTarget(move?.amount)
      const nextLog = logEntry ? [...s.log, logEntry] : s.log
      const nextWeight = logEntry?.weightKg ?? s.lastWeightKg

      // Per-side: run Left, then Right
      if (target.type === 'reps' && target.perSide && s.side === 'L') {
        transitionTo({
          ...s,
          side: 'R',
          lastWeightKg: nextWeight,
          log: nextLog,
        })
        return
      }

      const isLastMoveInRound = s.moveIndex >= plan.moves.length - 1
      if (isLastMoveInRound) {
        if (s.round >= plan.rounds) {
          finishWorkout({ ...s, log: nextLog, lastWeightKg: nextWeight }, plan.rounds)
          return
        }
        transitionTo({
          ...s,
          phase: 'roundComplete',
          lastWeightKg: nextWeight,
          log: nextLog,
        })
        return
      }

      // Timed 1-round "no rest" plans (e.g. @coralie_vdb_ 3 min toned back) advance directly
      const isNoRestTimed = target.type === 'timed' && plan.rounds === 1
      if (isNoRestTimed) {
        const nextIdx = s.moveIndex + 1
        const nextTarget = parseTarget(plan.moves[nextIdx]?.amount)
        transitionTo({
          ...s,
          phase: 'move',
          moveIndex: nextIdx,
          side: nextTarget.type === 'reps' && nextTarget.perSide ? 'L' : undefined,
          lastWeightKg: nextWeight,
          log: nextLog,
        })
        return
      }

      transitionTo({
        ...s,
        phase: 'rest',
        lastWeightKg: nextWeight,
        log: nextLog,
      })
    },
    [plan, finishWorkout, transitionTo],
  )

  const goToNextMoveFromRest = useCallback(
    (s: WorkoutSession) => {
      if (!plan) return
      const nextIdx = s.moveIndex + 1
      if (nextIdx >= plan.moves.length) {
        if (s.round >= plan.rounds) {
          finishWorkout(s, plan.rounds)
          return
        }
        transitionTo({ ...s, phase: 'roundComplete' })
        return
      }
      const nextTarget = parseTarget(plan.moves[nextIdx]?.amount)
      transitionTo({
        ...s,
        phase: 'move',
        moveIndex: nextIdx,
        side: nextTarget.type === 'reps' && nextTarget.perSide ? 'L' : undefined,
      })
    },
    [plan, finishWorkout, transitionTo],
  )

  const startNextRound = useCallback(
    (s: WorkoutSession) => {
      if (!plan) return
      const firstTarget = parseTarget(plan.moves[0]?.amount)
      transitionTo({
        ...s,
        phase: 'move',
        round: s.round + 1,
        moveIndex: 0,
        side: firstTarget.type === 'reps' && firstTarget.perSide ? 'L' : undefined,
      })
    },
    [plan, transitionTo],
  )

  // Unified requestAnimationFrame loop for elapsed time and active countdowns
  const sessionPhase = session?.phase
  useEffect(() => {
    if (!sessionPhase || sessionPhase === 'paused' || sessionPhase === 'done') {
      lastFrameRef.current = null
      return
    }

    let rafId = 0
    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now
      }
      const dt = Math.min(250, now - lastFrameRef.current)
      lastFrameRef.current = now

      if (sessionPhase !== 'getReady') {
        setLocalSession((prev) => (prev && prev.phase !== 'paused' ? { ...prev, elapsedMs: prev.elapsedMs + dt } : prev))
      }

      if (
        sessionPhase === 'getReady' ||
        sessionPhase === 'rest' ||
        sessionPhase === 'roundComplete' ||
        (sessionPhase === 'move' && playerKind === 'timed')
      ) {
        setPhaseRemainingMs((rem) => Math.max(0, rem - dt))
      }

      rafId = requestAnimationFrame(tick)
    }

    rafId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(rafId)
  }, [sessionPhase, playerKind])

  // Auto-advance when phase countdown hits 0
  useEffect(() => {
    if (!session || !currentMove || session.phase === 'paused' || phaseDurationMs <= 0) return
    if (phaseRemainingMs > 0) return

    if (session.phase === 'getReady') {
      transitionTo({ ...session, phase: 'move' })
    } else if (session.phase === 'move' && playerKind === 'timed') {
      const target = parseTarget(currentMove.amount)
      const seconds = target.type === 'timed' ? target.seconds : 20
      advanceAfterMove(session, {
        moveIndex: session.moveIndex,
        round: session.round,
        seconds,
      })
    } else if (session.phase === 'rest') {
      goToNextMoveFromRest(session)
    } else if (session.phase === 'roundComplete') {
      startNextRound(session)
    }
  }, [
    phaseRemainingMs,
    phaseDurationMs,
    session,
    currentMove,
    playerKind,
    transitionTo,
    advanceAfterMove,
    goToNextMoveFromRest,
    startNextRound,
  ])

  if (!plan || !session || !currentMove) {
    return (
      <SafeArea className="items-center justify-center p-6 text-center">
        <p className="t-headline">Workout not found</p>
        <div className="mt-4 w-48">
          <PrimaryButton onClick={() => nav('/today')}>Back to Today</PrimaryButton>
        </div>
      </SafeArea>
    )
  }

  const pause = () => {
    if (session.phase === 'paused') return
    setLocalSession({ ...session, previousPhase: session.phase, phase: 'paused' })
  }

  const resume = () => {
    setLocalSession({ ...session, phase: session.previousPhase ?? 'move' })
  }

  const activePhase = session.phase === 'paused' ? session.previousPhase ?? 'move' : session.phase
  const totalSegments = plan.moves.length * plan.rounds
  const completedSegments = (session.round - 1) * plan.moves.length + session.moveIndex
  const nextMove = plan.moves[session.moveIndex + 1]
  const prevSetForMove = [...session.log].reverse().find((e) => e.moveIndex === session.moveIndex)

  const handleLogMove = () => {
    if (playerKind === 'logSet') {
      advanceAfterMove(session, {
        moveIndex: session.moveIndex,
        round: session.round,
        side: session.side,
        reps: repsValue,
        weightKg,
      })
    } else if (playerKind === 'reps') {
      advanceAfterMove(session, {
        moveIndex: session.moveIndex,
        round: session.round,
        side: session.side,
        reps: repsValue,
      })
    } else {
      const t = parseTarget(currentMove.amount)
      advanceAfterMove(session, {
        moveIndex: session.moveIndex,
        round: session.round,
        seconds: t.type === 'timed' ? t.seconds : 20,
      })
    }
  }

  return (
    <SafeArea className="anim-slide-up relative">
      {/* C3 GET READY */}
      {activePhase === 'getReady' && (
        <div className="flex h-full flex-col">
          <div className="relative h-[50%] w-full overflow-hidden bg-[var(--bg-secondary)]">
            <FallbackImg
              src={frameForMove(plan, 0)}
              fallbackSrc={plan.thumb}
              initial={plan.creatorHandle}
              className="h-full w-full"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(0,0,0,0.45) 0%, rgba(0,0,0,0.1) 40%, rgba(0,0,0,0.7) 80%, #000000 100%)',
              }}
            />
            <div className="absolute inset-x-4 top-4 flex items-center justify-between">
              <GlassIconButton label="Close workout" onClick={pause}>
                <span className="text-[18px] leading-none">×</span>
              </GlassIconButton>
              <div className="text-center">
                <div className="t-caption font-semibold tracking-wider text-white/75">GET READY</div>
                <div className="t-footnote font-semibold text-white">
                  Round 1 of {plan.rounds}
                </div>
              </div>
              <div className="w-[44px]" />
            </div>

            <div className="absolute inset-x-0 bottom-2 flex justify-center">
              <CountdownRing
                size={132}
                progress={phaseDurationMs > 0 ? phaseRemainingMs / phaseDurationMs : 1}
                label={String(Math.max(1, Math.ceil(phaseRemainingMs / 1000)))}
              />
            </div>
          </div>

          <div className="flex flex-1 flex-col px-5 pb-6 pt-3 text-center">
            <p className="t-footnote text-[var(--label-secondary)]">First up</p>
            <h1 className="t-title-2 mt-1 text-white">{plan.moves[0].name}</h1>
            <p className="t-subhead mt-1 text-[var(--label-secondary)]">{targetSubtitle(plan.moves[0])}</p>

            {plan.captionQuote && (
              <div className="mt-auto rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-4 text-left">
                <p className="t-footnote text-white/90">&ldquo;{plan.captionQuote}&rdquo;</p>
                <div className="mt-2.5 flex items-center gap-2">
                  <div className="h-5 w-5 overflow-hidden rounded-full bg-[var(--bg-tertiary)]">
                    <FallbackImg
                      src={plan.avatarUrl}
                      fallbackSrc={plan.avatar}
                      initial={plan.creatorHandle}
                      className="h-full w-full"
                    />
                  </div>
                  <span className="t-caption text-[var(--label-secondary)]">
                    <strong className="text-white">@{plan.creatorHandle}</strong> · from the caption
                  </span>
                </div>
              </div>
            )}

            <div className="mt-4">
              <GlassButton onClick={() => transitionTo({ ...session, phase: 'move' })}>
                Start now
              </GlassButton>
            </div>
          </div>
        </div>
      )}

      {/* C4 / E1 / E8 ACTIVE MOVE */}
      {activePhase === 'move' && (
        <div className="flex h-full flex-col">
          <div className="relative h-[38%] w-full shrink-0 overflow-hidden bg-[var(--bg-secondary)]">
            <FallbackImg
              src={frameForMove(plan, session.moveIndex)}
              fallbackSrc={plan.thumb}
              initial={plan.creatorHandle}
              className="h-full w-full"
            />
            <div
              className="pointer-events-none absolute inset-0"
              style={{
                background:
                  'linear-gradient(to bottom, rgba(0,0,0,0.52) 0%, rgba(0,0,0,0.08) 45%, #000000 100%)',
              }}
            />

            <div className="absolute inset-x-4 top-4 space-y-3">
              <div className="flex items-center justify-between">
                <GlassIconButton label="End or pause workout" onClick={pause}>
                  <span className="text-[18px] leading-none">×</span>
                </GlassIconButton>
                <div className="text-center">
                  <div className="t-footnote font-semibold text-white">
                    {playerKind === 'logSet'
                      ? `Set ${session.round} of ${plan.rounds}`
                      : `Round ${session.round} of ${plan.rounds}`}
                  </div>
                  <div className="t-caption text-white/70 tabular-nums">{formatClock(session.elapsedMs)}</div>
                </div>
                <GlassIconButton label="Pause workout" onClick={pause}>
                  <span className="text-[14px] leading-none tracking-tighter">❚❚</span>
                </GlassIconButton>
              </div>
              <SegmentedProgress
                total={totalSegments}
                completed={completedSegments}
                current={completedSegments}
              />
            </div>

            <a
              href={plan.url}
              target="_blank"
              rel="noreferrer"
              className="glass t-caption absolute bottom-3 right-4 inline-flex h-9 items-center gap-1 rounded-full px-3.5 font-semibold text-white transition hover:bg-white/20"
            >
              <span>↗</span>
              <span>Watch how on {PLATFORM_LABEL[plan.platform]}</span>
            </a>
          </div>

          <div className="no-scrollbar flex flex-1 flex-col overflow-y-auto px-5 pb-6 pt-3">
            <p className="t-caption text-center font-semibold tracking-[0.06em] text-[var(--label-secondary)]">
              MOVE {session.moveIndex + 1} OF {plan.moves.length}
              {session.side ? ` · ${session.side === 'L' ? 'LEFT SIDE' : 'RIGHT SIDE'}` : ''}
              {playerKind === 'logSet' ? ` · TARGET ${formatAmount(currentMove.amount).toUpperCase()} REPS` : ''}
            </p>
            <h1 className="t-title-2 mt-1.5 line-clamp-2 text-center text-white">{currentMove.name}</h1>

            <div className="my-auto py-4">
              {playerKind === 'reps' && (
                <div className="text-center">
                  <Stepper
                    big
                    value={repsValue}
                    unit={session.side ? `reps · ${session.side === 'L' ? 'Left' : 'Right'}` : 'reps'}
                    onDecrement={() => setRepsValue((r) => Math.max(1, r - 1))}
                    onIncrement={() => setRepsValue((r) => r + 1)}
                  />
                  <p className="t-caption mt-3 text-[var(--label-tertiary)]">
                    Did fewer? Tap − before you finish.
                  </p>
                </div>
              )}

              {playerKind === 'timed' && (
                <div className="flex flex-col items-center">
                  <CountdownRing
                    size={156}
                    progress={phaseDurationMs > 0 ? phaseRemainingMs / phaseDurationMs : 0}
                    label={String(Math.ceil(phaseRemainingMs / 1000))}
                    sublabel="sec left"
                  />
                  <p className="t-caption mt-3 text-[var(--label-tertiary)]">
                    Auto-advances when the timer ends.
                  </p>
                </div>
              )}

              {playerKind === 'logSet' && (
                <div>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-3.5 text-center">
                      <div className="t-caption font-semibold tracking-wider text-[var(--label-secondary)]">
                        REPS
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <GlassIconButton label="Decrease reps" onClick={() => setRepsValue((r) => Math.max(1, r - 1))}>
                          <span className="text-[20px] leading-none">−</span>
                        </GlassIconButton>
                        <div>
                          <div className="t-title-1 text-white tabular-nums">{repsValue}</div>
                          <div className="t-caption text-[var(--label-secondary)]">reps</div>
                        </div>
                        <GlassIconButton label="Increase reps" onClick={() => setRepsValue((r) => r + 1)}>
                          <span className="text-[20px] leading-none">+</span>
                        </GlassIconButton>
                      </div>
                    </div>

                    <div className="rounded-[var(--r-card)] bg-[var(--bg-secondary)] p-3.5 text-center">
                      <div className="t-caption font-semibold tracking-wider text-[var(--label-secondary)]">
                        WEIGHT
                      </div>
                      <div className="mt-2.5 flex items-center justify-between">
                        <GlassIconButton
                          label="Decrease weight"
                          onClick={() => setWeightKg((w) => Math.max(0, Number((w - 2.5).toFixed(1))))}
                        >
                          <span className="text-[20px] leading-none">−</span>
                        </GlassIconButton>
                        <div>
                          <div className="t-title-1 text-white tabular-nums">{weightKg}</div>
                          <div className="t-caption text-[var(--label-secondary)]">kg</div>
                        </div>
                        <GlassIconButton
                          label="Increase weight"
                          onClick={() => setWeightKg((w) => Number((w + 2.5).toFixed(1)))}
                        >
                          <span className="text-[20px] leading-none">+</span>
                        </GlassIconButton>
                      </div>
                    </div>
                  </div>

                  <p className="t-footnote mt-3 text-center text-[var(--label-secondary)]">
                    {prevSetForMove
                      ? `Set ${prevSetForMove.round}: ${prevSetForMove.reps ?? repsValue} reps × ${prevSetForMove.weightKg ?? weightKg} kg`
                      : 'Enter reps and weight, then log set.'}
                  </p>
                </div>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <p className="t-caption mb-1.5 text-[var(--label-secondary)]">Up next</p>
                <div className="flex items-center gap-3 rounded-[18px] bg-[var(--bg-secondary)] px-3.5 py-2.5">
                  <span className="t-caption flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-tertiary)] font-semibold text-[var(--label-secondary)]">
                    {nextMove ? session.moveIndex + 2 : '✓'}
                  </span>
                  <span className="t-footnote flex-1 truncate text-white">
                    {session.side === 'L'
                      ? `${currentMove.name} (Right side)`
                      : nextMove
                        ? nextMove.name
                        : session.round < plan.rounds
                          ? `Round ${session.round} complete`
                          : 'Finish workout'}
                  </span>
                  {nextMove && session.side !== 'L' && (
                    <span className="t-footnote shrink-0 text-[var(--label-secondary)]">
                      {formatAmount(nextMove.amount)}
                    </span>
                  )}
                </div>
              </div>

              {playerKind === 'timed' ? (
                <GlassButton onClick={handleLogMove}>Skip move</GlassButton>
              ) : (
                <PrimaryButton onClick={handleLogMove}>
                  {playerKind === 'logSet'
                    ? 'Log set'
                    : session.side === 'L'
                      ? 'Next side (Right)'
                      : 'Done'}
                </PrimaryButton>
              )}
            </div>
          </div>
        </div>
      )}

      {/* C5 REST */}
      {activePhase === 'rest' && (
        <div className="flex h-full flex-col px-5 pb-6 pt-4">
          <div className="flex items-center justify-between">
            <GlassIconButton label="Close workout" onClick={pause}>
              <span className="text-[18px] leading-none">×</span>
            </GlassIconButton>
            <div className="text-center">
              <div className="t-caption font-semibold tracking-wider text-[var(--accent)]">REST</div>
              <div className="t-caption text-[var(--label-secondary)] tabular-nums">
                {formatClock(session.elapsedMs)}
              </div>
            </div>
            <GlassIconButton label="Pause workout" onClick={pause}>
              <span className="text-[14px] leading-none tracking-tighter">❚❚</span>
            </GlassIconButton>
          </div>

          <div className="mt-3">
            <SegmentedProgress total={totalSegments} completed={completedSegments + 1} />
          </div>

          <div className="my-auto flex flex-col items-center text-center">
            <CountdownRing
              size={168}
              progress={phaseDurationMs > 0 ? phaseRemainingMs / phaseDurationMs : 0}
              label={String(Math.ceil(phaseRemainingMs / 1000))}
              sublabel="seconds"
            />
            <div className="mt-6 flex items-center gap-3">
              <GlassButton
                className="!h-[44px] !w-auto px-5"
                onClick={() => setPhaseRemainingMs((r) => Math.max(1000, r - 10_000))}
              >
                −10 s
              </GlassButton>
              <GlassButton
                className="!h-[44px] !w-auto px-5"
                onClick={() => {
                  setPhaseDurationMs((d) => d + 10_000)
                  setPhaseRemainingMs((r) => r + 10_000)
                }}
              >
                +10 s
              </GlassButton>
            </div>
          </div>

          {nextMove && (
            <div className="mb-3">
              <p className="t-caption mb-1.5 text-[var(--label-secondary)]">Up next</p>
              <div className="flex items-center gap-3 rounded-[18px] bg-[var(--bg-secondary)] px-3.5 py-3">
                <span className="t-caption flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-tertiary)] font-semibold text-[var(--label-secondary)]">
                  {session.moveIndex + 2}
                </span>
                <span className="t-subhead flex-1 truncate font-medium text-white">{nextMove.name}</span>
                <span className="t-footnote shrink-0 text-[var(--label-secondary)]">
                  {formatAmount(nextMove.amount)}
                </span>
              </div>
            </div>
          )}

          <PrimaryButton onClick={() => goToNextMoveFromRest(session)}>Skip rest</PrimaryButton>
        </div>
      )}

      {/* E2 ROUND COMPLETE */}
      {activePhase === 'roundComplete' && (
        <div className="flex h-full flex-col px-5 pb-6 pt-4 text-center">
          <div className="flex items-center justify-between">
            <GlassIconButton label="Close workout" onClick={pause}>
              <span className="text-[18px] leading-none">×</span>
            </GlassIconButton>
            <span className="t-footnote text-[var(--label-secondary)] tabular-nums">
              {formatClock(session.elapsedMs)}
            </span>
            <GlassIconButton label="Pause workout" onClick={pause}>
              <span className="text-[14px] leading-none tracking-tighter">❚❚</span>
            </GlassIconButton>
          </div>

          <div className="my-auto flex flex-col items-center">
            <div className="anim-check">
              <LimeCheck size={64} />
            </div>
            <h1 className="t-large-title mt-5">Round {session.round} done</h1>
            <p className="t-subhead mt-2 text-[var(--label-secondary)] tabular-nums">
              Next round starts in {formatClock(phaseRemainingMs)}
            </p>

            <div className="mt-7 flex items-center gap-2.5">
              {Array.from({ length: plan.rounds }).map((_, i) => {
                const done = i < session.round
                const next = i === session.round
                return (
                  <div
                    key={i}
                    className={`flex h-11 min-w-[74px] items-center justify-center gap-1.5 rounded-full px-3.5 text-[14px] font-semibold ${
                      done
                        ? 'bg-[var(--accent)] text-[var(--on-accent)]'
                        : next
                          ? 'bg-[var(--bg-secondary)] text-white ring-1 ring-[var(--accent)]'
                          : 'bg-[var(--bg-secondary)] text-[var(--label-tertiary)]'
                    }`}
                  >
                    {done && <span>✓</span>}
                    <span>R{i + 1}</span>
                  </div>
                )
              })}
            </div>
          </div>

          <PrimaryButton onClick={() => startNextRound(session)}>
            Start round {session.round + 1}
          </PrimaryButton>
        </div>
      )}

      {/* C6 PAUSED SHEET */}
      {session.phase === 'paused' && (
        <div className="absolute inset-0 z-30 flex flex-col justify-end bg-black/75 backdrop-blur-xs">
          <div className="anim-slide-up rounded-t-[28px] bg-[var(--bg-secondary)] px-5 pb-7 pt-3 ring-1 ring-white/10">
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-white/25" />
            <h2 className="t-title-2 text-center">Workout paused</h2>
            <p className="t-footnote mt-1 text-center text-[var(--label-secondary)] tabular-nums">
              {plan.title} · {formatClock(session.elapsedMs)}
            </p>

            <div className="mt-6 space-y-2.5">
              <PrimaryButton onClick={resume}>Resume</PrimaryButton>
              <GlassButton
                onClick={() => {
                  const prev = session.previousPhase ?? 'move'
                  if (prev === 'rest') {
                    goToNextMoveFromRest({ ...session, phase: 'rest' })
                  } else if (prev === 'roundComplete') {
                    startNextRound({ ...session, phase: 'roundComplete' })
                  } else {
                    advanceAfterMove({ ...session, phase: 'move' })
                  }
                }}
              >
                Skip this move
              </GlassButton>
              <GlassButton
                className="!text-[#FF6961]"
                onClick={() => finishWorkout(session)}
              >
                End workout
              </GlassButton>
            </div>
          </div>
        </div>
      )}
    </SafeArea>
  )
}
