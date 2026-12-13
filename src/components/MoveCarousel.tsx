import { useEffect, useRef, useState } from 'react'
import { PLATFORM_LABEL, type Plan } from '../data'

interface MoveCarouselProps {
  plan: Plan
  currentIndex: number
  round: number
}

interface PreviewState {
  baseIndex: number
  baseRound: number
  index: number
}

const SIDE_OFFSET_PX = 174
const SWIPE_THRESHOLD_PX = 40

function resolveFrameUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  if (/^(https?:|data:|blob:)/.test(url)) return url
  return `${import.meta.env.BASE_URL}${url.replace(/^\/+/, '')}`
}

export default function MoveCarousel({ plan, currentIndex, round }: MoveCarouselProps) {
  const moves = plan.moves
  const [preview, setPreview] = useState<PreviewState | null>(null)
  const [dragX, setDragX] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [failedUrls, setFailedUrls] = useState<Record<string, true>>({})

  const pointerRef = useRef<{ id: number; startX: number; moved: boolean } | null>(null)
  const suppressClickRef = useRef(false)

  const displayedIndex =
    preview && preview.baseIndex === currentIndex && preview.baseRound === round
      ? preview.index
      : currentIndex

  // Preload the next move's frame when a move starts
  useEffect(() => {
    const nextUrl = resolveFrameUrl(moves[currentIndex + 1]?.frameUrl)
    if (!nextUrl) return
    const img = new Image()
    img.src = nextUrl
  }, [moves, currentIndex])

  // Snap back to the current move 3 seconds after swiping to preview another move
  useEffect(() => {
    if (displayedIndex === currentIndex) return
    const id = window.setTimeout(() => {
      setPreview(null)
    }, 3000)
    return () => window.clearTimeout(id)
  }, [displayedIndex, currentIndex])

  const setPreviewIndex = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(moves.length - 1, nextIdx))
    if (clamped === currentIndex) {
      setPreview(null)
    } else {
      setPreview({ baseIndex: currentIndex, baseRound: round, index: clamped })
    }
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('a')) return
    pointerRef.current = { id: e.pointerId, startX: e.clientX, moved: false }
    setDragX(0)
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current
    if (!p || p.id !== e.pointerId) return
    const dx = e.clientX - p.startX
    if (!p.moved && Math.abs(dx) > 6) {
      p.moved = true
      setDragging(true)
      e.currentTarget.setPointerCapture(e.pointerId)
    }
    if (!p.moved) return
    // Apply gentle resistance past the first/last move
    const atStart = displayedIndex === 0 && dx > 0
    const atEnd = displayedIndex === moves.length - 1 && dx < 0
    setDragX(atStart || atEnd ? dx * 0.28 : dx)
  }

  const finishDrag = (e: React.PointerEvent<HTMLDivElement>) => {
    const p = pointerRef.current
    if (!p || p.id !== e.pointerId) return
    const dx = e.clientX - p.startX
    suppressClickRef.current = p.moved
    pointerRef.current = null
    setDragging(false)
    setDragX(0)

    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
      const dir = dx < 0 ? 1 : -1
      setPreviewIndex(displayedIndex + dir)
    }
  }

  // Slots include -1 (empty prev card at start) and moves.length (empty next card at end)
  const slots: number[] = []
  for (let i = -1; i <= moves.length; i += 1) {
    slots.push(i)
  }

  const platformLabel = PLATFORM_LABEL[plan.platform]

  return (
    <div className="w-full shrink-0 pt-2">
      <div
        role="region"
        aria-roledescription="carousel"
        aria-label="Workout move carousel"
        tabIndex={0}
        className="relative h-[212px] w-full overflow-hidden select-none focus:outline-none focus-visible:ring-2 focus-visible:ring-[#C8FF3D]/60"
        style={{ touchAction: 'pan-y' }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishDrag}
        onPointerCancel={finishDrag}
        onKeyDown={(e) => {
          if ((e.target as HTMLElement).closest('a')) return
          if (e.key === 'ArrowLeft') {
            e.preventDefault()
            setPreviewIndex(displayedIndex - 1)
          } else if (e.key === 'ArrowRight') {
            e.preventDefault()
            setPreviewIndex(displayedIndex + 1)
          } else if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
            if (displayedIndex !== currentIndex) {
              e.preventDefault()
              setPreview(null)
            }
          }
        }}
      >
        {slots.map((slotIndex) => {
          const delta = slotIndex - displayedIndex
          const isEmptySlot = slotIndex < 0 || slotIndex >= moves.length
          const move = isEmptySlot ? undefined : moves[slotIndex]
          const isCenter = delta === 0
          const isAdjacent = Math.abs(delta) === 1
          const isVisible = Math.abs(delta) <= 2

          if (!isVisible) return null

          const tx = delta * SIDE_OFFSET_PX + dragX
          const scale = isCenter ? 1 : isAdjacent ? 0.82 : 0.76
          const opacity = isCenter ? 1 : isAdjacent ? (isEmptySlot ? 0.6 : 0.45) : 0

          const resolvedUrl = resolveFrameUrl(move?.frameUrl)
          const frameUrl = resolvedUrl && !failedUrls[resolvedUrl] ? resolvedUrl : undefined
          const showKenBurns = isCenter && slotIndex === currentIndex && Boolean(frameUrl)

          return (
            <div
              key={slotIndex}
              onClick={() => {
                if (suppressClickRef.current) {
                  suppressClickRef.current = false
                  return
                }
                if (isCenter && displayedIndex !== currentIndex) {
                  setPreview(null)
                } else if (isAdjacent && !isEmptySlot) {
                  setPreviewIndex(slotIndex)
                }
              }}
              className={`carousel-card absolute top-0 left-1/2 h-[212px] w-[180px] -ml-[90px] overflow-hidden rounded-[22px] bg-[#1C1C1E] ${
                dragging ? 'carousel-card-dragging' : ''
              } ${isAdjacent && !isEmptySlot ? 'cursor-pointer' : ''} ${
                isCenter && displayedIndex !== currentIndex ? 'cursor-pointer' : ''
              }`}
              style={{
                transform: `translate3d(${tx}px, 0, 0) scale(${scale})`,
                opacity,
                zIndex: isCenter ? 2 : isAdjacent ? 1 : 0,
                pointerEvents: isCenter || (isAdjacent && !isEmptySlot) ? 'auto' : 'none',
              }}
            >
              {isEmptySlot ? null : frameUrl ? (
                <img
                  key={showKenBurns ? `kb-${round}-${slotIndex}` : `img-${slotIndex}`}
                  src={frameUrl}
                  alt={move?.name ?? ''}
                  draggable={false}
                  onError={() => {
                    setFailedUrls((prev) => (prev[frameUrl] ? prev : { ...prev, [frameUrl]: true }))
                  }}
                  className={`h-full w-full object-cover object-center ${showKenBurns ? 'anim-ken-burns' : ''}`}
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center px-3.5 text-center">
                  <span className="text-[13px] leading-[17px] font-medium text-[var(--label-secondary)]">
                    {move?.name}
                  </span>
                </div>
              )}

              {isCenter && !isEmptySlot && (
                <a
                  href={plan.url}
                  target="_blank"
                  rel="noreferrer"
                  onClick={(e) => e.stopPropagation()}
                  className="glass-surface absolute bottom-[10px] left-1/2 -translate-x-1/2 flex items-center gap-1 whitespace-nowrap rounded-full bg-black/55 px-3 py-1.5 text-[11px] font-semibold text-white backdrop-blur-md"
                >
                  <span>↗</span>
                  <span>Watch on {platformLabel}</span>
                </a>
              )}
            </div>
          )
        })}
      </div>

      {/* Carousel dots: one per move in the round */}
      <div className="mt-3 flex items-center justify-center gap-1.5" aria-hidden="true">
        {moves.map((m, i) => {
          const active = i === displayedIndex
          return (
            <span
              key={`${m.name}-${i}`}
              className="h-[6px] rounded-full transition-all duration-300"
              style={{
                width: active ? 18 : 6,
                backgroundColor: active ? '#C8FF3D' : 'rgba(255,255,255,0.30)',
              }}
            />
          )
        })}
      </div>
    </div>
  )
}
