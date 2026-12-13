import { useState } from 'react'
import {
  GlassButton,
  GlassIconButton,
  GroupedList,
  MoveRow,
  OptionRow,
  PhotoTile,
  Pill,
  PrimaryButton,
  SafeArea,
  SegmentedProgress,
  StatusRow,
  StepIndicator,
  Stepper,
  TabBar,
} from '../ui'

export default function ComponentsPreview() {
  const [count, setCount] = useState(10)
  const [tab, setTab] = useState<'today' | 'profile'>('today')
  const [selectedRow, setSelectedRow] = useState(1)

  return (
    <SafeArea>
      <div className="no-scrollbar flex-1 space-y-6 overflow-y-auto px-5 pb-8 pt-6">
        <header>
          <p className="t-footnote font-semibold tracking-wider text-[var(--accent)]">DEV ONLY</p>
          <h1 className="t-large-title mt-1">Fit Feed UI Kit</h1>
          <div className="mt-3">
            <StepIndicator step={2} />
          </div>
        </header>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Buttons</h2>
          <PrimaryButton>Primary Button</PrimaryButton>
          <GlassButton>Glass Button</GlassButton>
          <div className="flex gap-3">
            <GlassIconButton label="Back">‹</GlassIconButton>
            <GlassIconButton label="Close">×</GlassIconButton>
            <GlassIconButton label="Pause">❚❚</GlassIconButton>
            <GlassIconButton label="Save" active>★</GlassIconButton>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Pills</h2>
          <div className="flex flex-wrap gap-2">
            <Pill selected>Push</Pill>
            <Pill>Pull</Pill>
            <Pill>Legs</Pill>
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Photo Tiles</h2>
          <div className="grid grid-cols-2 gap-3">
            <PhotoTile image="assets/0_thumb.webp" label="Full body" selected />
            <PhotoTile image="assets/5_thumb.webp" label="Upper body" />
          </div>
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Option Rows</h2>
          <OptionRow
            icon={<span>🏠</span>}
            title="At home, no equipment"
            subtitle="Bodyweight only"
            selected={selectedRow === 0}
            onClick={() => setSelectedRow(0)}
          />
          <OptionRow
            icon={<span>🏋️</span>}
            title="At home with dumbbells"
            subtitle="One or two dumbbells"
            selected={selectedRow === 1}
            onClick={() => setSelectedRow(1)}
          />
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Grouped List & Move Rows</h2>
          <GroupedList>
            <MoveRow index={1} name="Alternating Single-Arm DB Squat" amount="×10" isFirst />
            <MoveRow index={2} name="Double DB Ground-to-Overhead" amount="×10" />
            <MoveRow index={3} name="DB Row (neutral)" amount="20 sec" />
          </GroupedList>
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Status Rows</h2>
          <StatusRow status="done" label="Scanned 600 creator workouts" trailing="TikTok · IG · YT" />
          <StatusRow status="running" label="Full body, with dumbbells" />
          <StatusRow status="waiting" label="Fits in 15 minutes" />
        </section>

        <section className="space-y-3">
          <h2 className="t-headline text-[var(--label-secondary)]">Stepper & Progress</h2>
          <SegmentedProgress total={12} completed={3} current={3} />
          <Stepper
            big
            value={count}
            unit="reps"
            onDecrement={() => setCount((c) => Math.max(1, c - 1))}
            onIncrement={() => setCount((c) => c + 1)}
          />
        </section>
      </div>
      <TabBar active={tab} onSelect={setTab} />
    </SafeArea>
  )
}
