import { useState, type CSSProperties, type ReactNode } from 'react'

export const asset = (p: string) => {
  if (/^https?:\/\//.test(p)) return p
  return `${import.meta.env.BASE_URL}${p.replace(/^\//, '')}`
}

export function FallbackImg({
  src,
  fallbackSrc,
  initial = 'F',
  alt = '',
  className = '',
  style,
}: {
  src?: string | null
  fallbackSrc?: string | null
  initial?: string
  alt?: string
  className?: string
  style?: CSSProperties
}) {
  const [stage, setStage] = useState<'primary' | 'fallback' | 'empty'>(src ? 'primary' : fallbackSrc ? 'fallback' : 'empty')
  const [prevSrc, setPrevSrc] = useState(src)

  if (prevSrc !== src) {
    setPrevSrc(src)
    setStage(src ? 'primary' : fallbackSrc ? 'fallback' : 'empty')
  }

  const activeSrc = stage === 'primary' ? src : stage === 'fallback' ? fallbackSrc : null

  if (!activeSrc || stage === 'empty') {
    return (
      <div
        role="img"
        aria-label={alt || initial}
        style={style}
        className={`flex items-center justify-center bg-[var(--bg-secondary)] font-bold text-[var(--accent)] ${className}`}
      >
        <span className="text-[1.15em]">{(initial || 'F')[0].toUpperCase()}</span>
      </div>
    )
  }

  return (
    <img
      src={asset(activeSrc)}
      alt={alt}
      style={style}
      className={`object-cover ${className}`}
      onError={() => {
        if (stage === 'primary' && fallbackSrc && fallbackSrc !== src) {
          setStage('fallback')
        } else {
          setStage('empty')
        }
      }}
    />
  )
}

export function SafeArea({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div
      className={`flex h-full w-full flex-col overflow-hidden bg-[var(--bg-primary)] text-[var(--label-primary)] ${className}`}
      style={{
        paddingTop: 'max(28px, env(safe-area-inset-top, 0px))',
        paddingBottom: 'max(8px, env(safe-area-inset-bottom, 0px))',
      }}
    >
      {children}
    </div>
  )
}

export function PrimaryButton({
  children,
  onClick,
  disabled,
  className = '',
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`t-headline flex h-[var(--btn-h)] w-full items-center justify-center rounded-full bg-[var(--accent)] px-6 text-[var(--on-accent)] transition active:scale-[0.98] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}

export function GlassButton({
  children,
  onClick,
  disabled,
  className = '',
  type = 'button',
}: {
  children: ReactNode
  onClick?: () => void
  disabled?: boolean
  className?: string
  type?: 'button' | 'submit'
}) {
  return (
    <button
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={`glass t-headline flex h-[var(--btn-h)] w-full items-center justify-center rounded-full px-6 text-[var(--label-primary)] transition active:scale-[0.98] disabled:opacity-40 ${className}`}
    >
      {children}
    </button>
  )
}

export function GlassIconButton({
  children,
  onClick,
  label,
  className = '',
  active = false,
}: {
  children: ReactNode
  onClick?: () => void
  label: string
  className?: string
  active?: boolean
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className={`glass flex h-[var(--tap)] w-[var(--tap)] shrink-0 items-center justify-center rounded-full transition active:scale-95 ${
        active ? 'text-[var(--accent)]' : 'text-[var(--label-primary)]'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function Pill({
  children,
  selected = false,
  onClick,
  className = '',
}: {
  children: ReactNode
  selected?: boolean
  onClick?: () => void
  className?: string
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`t-subhead inline-flex h-[var(--tap)] shrink-0 items-center justify-center rounded-full px-[18px] font-semibold transition active:scale-[0.97] ${
        selected
          ? 'bg-[var(--accent)] text-[var(--on-accent)]'
          : 'glass text-[var(--label-primary)]'
      } ${className}`}
    >
      {children}
    </button>
  )
}

export function LimeCheck({ size = 24 }: { size?: number }) {
  return (
    <span
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]"
    >
      <svg width={size * 0.56} height={size * 0.56} viewBox="0 0 16 16" fill="none" aria-hidden="true">
        <path
          d="M3.2 8.4L6.4 11.6L12.8 4.8"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  )
}

export function OptionRow({
  icon,
  title,
  subtitle,
  selected = false,
  onClick,
}: {
  icon: ReactNode
  title: string
  subtitle: string
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`flex min-h-[76px] w-full items-center gap-3.5 rounded-[var(--r-row)] bg-[var(--bg-secondary)] px-4 py-3 text-left transition active:scale-[0.99] ${
        selected ? 'ring-2 ring-[var(--accent)]' : 'ring-1 ring-white/5'
      }`}
    >
      <span className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-xl bg-[var(--bg-tertiary)] text-[var(--label-primary)]">
        {icon}
      </span>
      <span className="min-w-0 flex-1">
        <span className="t-headline block leading-snug text-[var(--label-primary)]">{title}</span>
        <span className="t-footnote mt-0.5 block leading-snug text-[var(--label-secondary)]">{subtitle}</span>
      </span>
      {selected ? (
        <LimeCheck size={24} />
      ) : (
        <span className="h-6 w-6 shrink-0 rounded-full border-2 border-[var(--label-tertiary)]" />
      )}
    </button>
  )
}

export function PhotoTile({
  image,
  label,
  objectPosition,
  selected = false,
  onClick,
}: {
  image: string
  label: string
  objectPosition?: string
  selected?: boolean
  onClick?: () => void
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`relative aspect-[1.22/1] w-full overflow-hidden rounded-[var(--r-card)] bg-[var(--bg-secondary)] text-left transition active:scale-[0.98] ${
        selected ? 'ring-[3px] ring-[var(--accent)]' : 'ring-1 ring-white/10'
      }`}
    >
      <FallbackImg
        src={image}
        initial={label}
        alt={label}
        className="h-full w-full"
        style={objectPosition ? { objectPosition } : undefined}
      />
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: 'linear-gradient(to bottom, rgba(0,0,0,0.05) 30%, rgba(0,0,0,0.72) 100%)' }}
      />
      {selected && (
        <span className="absolute right-2.5 top-2.5">
          <LimeCheck size={24} />
        </span>
      )}
      <span className="t-headline absolute bottom-3 left-3.5 text-white">{label}</span>
    </button>
  )
}

export function GroupedList({
  children,
  className = '',
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`overflow-hidden rounded-[var(--r-card)] bg-[var(--bg-secondary)] ${className}`}>
      {children}
    </div>
  )
}

export function MoveRow({
  index,
  name,
  amount,
  isFirst = false,
}: {
  index: number
  name: string
  amount: string
  isFirst?: boolean
}) {
  return (
    <div className="relative flex min-h-[54px] items-center gap-3 px-4 py-3">
      {!isFirst && (
        <span
          className="pointer-events-none absolute right-0 top-0 h-[0.5px]"
          style={{ left: 58, background: 'var(--separator)' }}
        />
      )}
      <span className="t-footnote flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--bg-tertiary)] font-semibold text-[var(--label-secondary)]">
        {index}
      </span>
      <span className="t-subhead min-w-0 flex-1 truncate font-medium text-[var(--label-primary)]">{name}</span>
      <span className="t-subhead shrink-0 font-semibold text-[var(--label-secondary)]">{amount}</span>
    </div>
  )
}

export type RowStatus = 'done' | 'running' | 'waiting'

export function StatusRow({
  status,
  label,
  trailing,
}: {
  status: RowStatus
  label: string
  trailing?: string
}) {
  return (
    <div className="flex min-h-[40px] items-center gap-3">
      {status === 'done' && <LimeCheck size={22} />}
      {status === 'running' && (
        <span className="anim-spin inline-block h-[22px] w-[22px] shrink-0 rounded-full border-2 border-[var(--bg-tertiary)] border-t-[var(--accent)]" />
      )}
      {status === 'waiting' && (
        <span className="inline-block h-[22px] w-[22px] shrink-0 rounded-full border-2 border-[var(--label-tertiary)]" />
      )}
      <span
        className={`t-subhead flex-1 ${
          status === 'waiting' ? 'text-[var(--label-tertiary)]' : 'text-[var(--label-primary)]'
        }`}
      >
        {label}
      </span>
      {trailing && (
        <span className="t-footnote shrink-0 text-[var(--label-secondary)]">{trailing}</span>
      )}
    </div>
  )
}

export function Stepper({
  value,
  unit,
  onDecrement,
  onIncrement,
  big = false,
}: {
  value: string | number
  unit?: string
  onDecrement: () => void
  onIncrement: () => void
  big?: boolean
}) {
  return (
    <div className="flex items-center justify-center gap-5">
      <GlassIconButton label="Decrease" onClick={onDecrement}>
        <span className="text-[22px] leading-none">−</span>
      </GlassIconButton>
      <div className="min-w-[72px] text-center">
        <div
          className={
            big
              ? 'text-[96px] font-bold leading-none tracking-[-0.03em] text-[var(--accent)] tabular-nums'
              : 't-title-1 text-[var(--label-primary)] tabular-nums'
          }
        >
          {value}
        </div>
        {unit && <div className="t-footnote mt-1 text-[var(--label-secondary)]">{unit}</div>}
      </div>
      <GlassIconButton label="Increase" onClick={onIncrement}>
        <span className="text-[22px] leading-none">+</span>
      </GlassIconButton>
    </div>
  )
}

export function SegmentedProgress({
  total,
  completed,
  current,
}: {
  total: number
  completed: number
  current?: number
}) {
  const count = Math.max(1, total)
  return (
    <div className="flex w-full gap-1" role="progressbar" aria-valuenow={completed} aria-valuemax={count}>
      {Array.from({ length: count }).map((_, i) => {
        const isDone = i < completed
        const isCurrent = current !== undefined && i === current
        return (
          <div
            key={i}
            className="h-1 flex-1 rounded-full transition-colors duration-200"
            style={{
              background: isDone
                ? 'var(--accent)'
                : isCurrent
                  ? 'rgba(200, 255, 61, 0.55)'
                  : 'rgba(255, 255, 255, 0.2)',
            }}
          />
        )
      })}
    </div>
  )
}

export function StepIndicator({ step, total = 3 }: { step: number; total?: number }) {
  return (
    <div className="flex items-center gap-1.5">
      {Array.from({ length: total }).map((_, i) => (
        <span
          key={i}
          className="h-[3px] w-7 rounded-full transition-colors"
          style={{ background: i < step ? 'var(--accent)' : 'var(--bg-tertiary)' }}
        />
      ))}
    </div>
  )
}

export function TabBar({
  active,
  onSelect,
}: {
  active: 'today' | 'profile'
  onSelect: (tab: 'today' | 'profile') => void
}) {
  return (
    <nav aria-label="Primary" className="pointer-events-none flex justify-center pb-3 pt-2">
      <div className="glass pointer-events-auto inline-flex items-center gap-1 rounded-full p-1">
        <button
          type="button"
          onClick={() => onSelect('today')}
          className={`flex h-[44px] min-w-[96px] flex-col items-center justify-center rounded-full px-5 transition ${
            active === 'today'
              ? 'bg-white/15 text-[var(--accent)]'
              : 'text-[var(--label-secondary)] hover:text-white'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <path
              d="M12 2C12 2 17 7.2 17 13a5 5 0 1 1-10 0c0-2.5 1.3-4.7 2.5-6.2.2 1.6 1 2.7 2 3.2-.3-2.5.5-5.5.5-8Z"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
          </svg>
          <span className="t-caption mt-0.5 font-semibold">Today</span>
        </button>
        <button
          type="button"
          onClick={() => onSelect('profile')}
          className={`flex h-[44px] min-w-[96px] flex-col items-center justify-center rounded-full px-5 transition ${
            active === 'profile'
              ? 'bg-white/15 text-[var(--accent)]'
              : 'text-[var(--label-secondary)] hover:text-white'
          }`}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <circle cx="12" cy="8.5" r="3.5" stroke="currentColor" strokeWidth="1.9" />
            <path
              d="M5 19.5c1.4-3.1 4-4.5 7-4.5s5.6 1.4 7 4.5"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
            />
          </svg>
          <span className="t-caption mt-0.5 font-semibold">Profile</span>
        </button>
      </div>
    </nav>
  )
}
