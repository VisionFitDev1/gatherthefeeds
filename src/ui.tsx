import type { ReactNode } from 'react'
import { PLATFORM_LABEL, formatDate, formatViews, type Plan, type Platform, type Post } from './data'

const asset = (p: string) => `${import.meta.env.BASE_URL}${p}`

export function Badge({ platform }: { platform: Platform }) {
  const cls =
    platform === 'tiktok'
      ? 'bg-black text-[#25F4EE]'
      : platform === 'instagram'
        ? 'bg-gradient-to-r from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white'
        : 'bg-[#FF0033] text-white'
  return (
    <span className={`inline-flex items-center rounded-md px-1.5 py-[1px] text-[11px] font-bold ${cls}`}>
      {PLATFORM_LABEL[platform]}
    </span>
  )
}

export function Avatar({ post, size = 32 }: { post: Post; size?: number }) {
  if (post.avatar)
    return (
      <img
        src={asset(post.avatar)}
        alt=""
        style={{ width: size, height: size }}
        className="shrink-0 rounded-full object-cover ring-1 ring-white/10"
      />
    )
  return (
    <div
      style={{ width: size, height: size, fontSize: size * 0.42 }}
      className="flex shrink-0 items-center justify-center rounded-full bg-card2 font-bold text-lime ring-1 ring-white/10"
    >
      {post.creatorHandle[0].toUpperCase()}
    </div>
  )
}

export function Thumb({ post, className = '', style }: { post: Post; className?: string; style?: React.CSSProperties }) {
  return <img src={asset(post.thumb)} alt="" className={`object-cover ${className}`} style={style} />
}

export function CreatorMeta({ post, size = 32, prefix }: { post: Post; size?: number; prefix?: string }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <Avatar post={post} size={size} />
      <div className="min-w-0">
        <div className="flex items-center gap-1.5">
          <b className="truncate text-[14px]">
            {prefix}@{post.creatorHandle}
          </b>
          <Badge platform={post.platform} />
        </div>
        <p className="mt-0.5 text-[12px] font-semibold text-mute">
          ▶ {formatViews(post.views)} views · {formatDate(post.publishedAt)}
        </p>
      </div>
    </div>
  )
}

export function WatchLink({ post, className = '' }: { post: Post; className?: string }) {
  return (
    <a
      href={post.url}
      target="_blank"
      rel="noreferrer"
      onClick={(e) => e.stopPropagation()}
      className={`rounded-full bg-black/65 px-3 py-1.5 text-[12px] font-bold text-white backdrop-blur hover:bg-black/80 ${className}`}
    >
      Watch on {PLATFORM_LABEL[post.platform]} ↗
    </a>
  )
}

export function AlsoOn({ plan }: { plan: Plan }) {
  if (!plan.alsoOn) return null
  return (
    <div className="flex items-center gap-1.5 text-[12px] font-semibold text-soft">
      <span>Also on</span>
      <a href={plan.alsoOn.url} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
        <Badge platform={plan.alsoOn.platform} />
      </a>
      <span className="text-mute">· {formatViews(plan.alsoOn.views)} views · shown once</span>
    </div>
  )
}

export function MoveRows({ plan, limit, size = 14 }: { plan: Plan; limit?: number; size?: number }) {
  const moves = limit ? plan.moves.slice(0, limit) : plan.moves
  return (
    <div>
      {moves.map((m, i) => (
        <div key={i} className="flex items-center gap-3 border-t border-line py-2.5 first:border-t-0">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-card2 text-[12px] font-bold text-soft">
            {i + 1}
          </span>
          <span className="flex-1 font-semibold leading-tight" style={{ fontSize: size }}>
            {m.name}
          </span>
          <span className="shrink-0 font-bold text-lime" style={{ fontSize: size }}>
            {m.amount}
          </span>
        </div>
      ))}
    </div>
  )
}

export function PrimaryButton({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`h-14 rounded-full bg-lime px-6 text-[17px] font-bold text-black transition active:scale-[.98] ${className}`}
    >
      {children}
    </button>
  )
}

export function GhostButton({ children, onClick, className = '' }: { children: ReactNode; onClick?: () => void; className?: string }) {
  return (
    <button
      onClick={onClick}
      className={`h-14 rounded-full bg-card px-6 text-[16px] font-bold text-white transition active:scale-[.98] ${className}`}
    >
      {children}
    </button>
  )
}

export function IconButton({ children, onClick, label }: { children: ReactNode; onClick?: () => void; label: string }) {
  return (
    <button
      aria-label={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-[18px] text-white backdrop-blur"
    >
      {children}
    </button>
  )
}

export function Screen({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="flex h-full flex-col bg-ink">
      <div className="no-scrollbar flex-1 overflow-y-auto">{children}</div>
      {footer && <div className="shrink-0 px-5 pb-6 pt-3">{footer}</div>}
    </div>
  )
}
