import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { EQUIPMENT, PLANS, SCANNED, matches, type Kit } from '../data'
import { useStore } from '../store'
import { CreatorMeta, MoveRows, PrimaryButton, Screen, Thumb, WatchLink } from '../ui'

const STOPS = [5, 10, 15, 20, 30, 45]

export default function Setup() {
  const { prefs, setPrefs, setOnboarded } = useStore()
  const nav = useNavigate()
  const [kit, setKit] = useState<Kit[]>(prefs.kit)
  const [idx, setIdx] = useState(Math.max(0, STOPS.indexOf(prefs.minutes)))
  const minutes = STOPS[idx]
  const count = PLANS.filter((p) => matches(p, kit, minutes)).length
  const hero = PLANS[0]

  const toggle = (k: Kit) => {
    if (k === 'None') return setKit(['None'])
    const next = kit.filter((x) => x !== 'None')
    const out = next.includes(k) ? next.filter((x) => x !== k) : [...next, k]
    setKit(out.length ? out : ['None'])
  }

  const go = () => {
    setPrefs({ kit, minutes })
    setOnboarded(true)
    nav('/today')
  }

  const pct = (idx / (STOPS.length - 1)) * 100

  return (
    <Screen
      footer={
        <PrimaryButton onClick={go} className="w-full">
          {count ? `Show my ${count} plan${count > 1 ? 's' : ''}` : 'No plans match yet'}
        </PrimaryButton>
      }
    >
      <div className="px-5 pt-12">
        <p className="text-[12px] font-bold tracking-[.12em] text-mute">FIT FEED</p>
        <h1 className="mt-2 text-[28px] font-extrabold leading-[1.1]">
          Tell us what you’ve got.
          <br />
          The plans follow.
        </h1>
        <p className="mt-2 text-[14px] text-soft">
          Real workouts from TikTok, Instagram and YouTube, turned into plans you can actually do.
        </p>
      </div>

      <div className="mx-4 mt-5 overflow-hidden rounded-[22px] bg-card">
        <div className="relative h-[120px]">
          <Thumb post={hero} className="h-full w-full" style={{ objectPosition: 'center 30%' }} />
          <WatchLink post={hero} className="absolute bottom-2.5 right-2.5" />
        </div>
        <div className="p-3.5">
          <CreatorMeta post={hero} size={28} />
          <div className="mt-3 rounded-2xl bg-ink/70 p-3.5">
            <p className="text-[11px] font-bold tracking-[.1em] text-mute">WHAT DO YOU HAVE TODAY?</p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {EQUIPMENT.map((k) => {
                const on = kit.includes(k)
                return (
                  <button
                    key={k}
                    onClick={() => toggle(k)}
                    className={`rounded-full px-3.5 py-2 text-[14px] font-bold transition ${
                      on ? 'bg-lime text-black' : 'bg-card2 text-white ring-1 ring-white/10'
                    }`}
                  >
                    {on ? '✓ ' : ''}
                    {k}
                  </button>
                )
              })}
            </div>
            <div className="mt-4 flex items-center justify-between">
              <p className="text-[11px] font-bold tracking-[.1em] text-mute">HOW LONG?</p>
              <p className="text-[14px] font-bold text-lime">{minutes === 45 ? '45+ min' : `${minutes} min`}</p>
            </div>
            <input
              type="range"
              min={0}
              max={STOPS.length - 1}
              step={1}
              value={idx}
              onChange={(e) => setIdx(Number(e.target.value))}
              className="ff-range mt-3 w-full"
              style={{ background: `linear-gradient(90deg,#C8FF3D ${pct}%,#3A3A3E ${pct}%)` }}
            />
            <div className="mt-1.5 flex justify-between text-[11px] text-mute">
              {STOPS.map((s) => (
                <span key={s}>{s === 45 ? '45+' : s}</span>
              ))}
            </div>
          </div>
          <div className="mt-2">
            <MoveRows plan={hero} limit={2} />
          </div>
        </div>
      </div>
      <p className="mt-3 px-5 text-[13px] text-mute">
        <b className="text-white">{count} plans</b> match · picked from {SCANNED} real posts where the creator wrote the plan down
      </p>
    </Screen>
  )
}
