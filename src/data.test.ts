import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import {
  DEFAULT_ANSWERS,
  PLANS,
  formatCount,
  frameForMove,
  matchPlans,
  parseTarget,
  playerKindForMove,
} from './data.ts'

describe('parseTarget', () => {
  it('parses x10 and plain 10 as reps', () => {
    assert.deepEqual(parseTarget('x10'), { type: 'reps', reps: 10, perSide: false })
    assert.deepEqual(parseTarget('10'), { type: 'reps', reps: 10, perSide: false })
  })

  it('parses timed seconds', () => {
    assert.deepEqual(parseTarget('20 sec'), { type: 'timed', seconds: 20 })
    assert.deepEqual(parseTarget('30 sec'), { type: 'timed', seconds: 30 })
  })

  it('parses rep ranges with en-dash or hyphen', () => {
    assert.deepEqual(parseTarget('10–15'), { type: 'range', min: 10, max: 15 })
    assert.deepEqual(parseTarget('10-15'), { type: 'range', min: 10, max: 15 })
  })

  it('parses per-side reps', () => {
    assert.deepEqual(parseTarget('15 / side'), { type: 'reps', reps: 15, perSide: true })
    assert.deepEqual(parseTarget('x10 / side'), { type: 'reps', reps: 10, perSide: true })
  })

  it('defaults empty amounts to 10 reps', () => {
    assert.deepEqual(parseTarget(''), { type: 'reps', reps: 10, perSide: false })
  })
})

describe('matchPlans', () => {
  it('returns 4 matches for demo default with @marielaxfit first', () => {
    const res = matchPlans(DEFAULT_ANSWERS)
    assert.equal(res.relaxed, 'none')
    assert.equal(res.plans.length, 4)
    assert.equal(res.plans[0].creatorHandle, 'marielaxfit')
    assert.equal(res.plans[0].title, 'Full Body Dumbbell Workout')
  })

  it('relaxes time first when no plan fits the time limit', () => {
    const res = matchPlans({ focus: 'full', where: 'home-db', minutes: 5 })
    assert.equal(res.relaxed, 'time')
    assert.equal(res.plans.length, 4)
  })

  it('maps body parts to broader focus when needed and allows gym equipment', () => {
    const res = matchPlans({ focus: 'chest', where: 'gym', minutes: 20 })
    assert.equal(res.relaxed, 'none')
    assert.equal(res.plans[0].creatorHandle, 'jongkeun_gil')
  })
})

describe('formatCount & frameForMove', () => {
  it('formats follower and view counts cleanly', () => {
    assert.equal(formatCount(1_002_247), '1M')
    assert.equal(formatCount(895_000), '895K')
    assert.equal(formatCount(4_400_000), '4.4M')
    assert.equal(formatCount(25_300_000), '25.3M')
  })

  it('falls back to plan thumbnail when frameUrl is missing', () => {
    const plan = PLANS[0]
    assert.ok(frameForMove(plan, 0).startsWith('https://social-catalog-static.oriane.xyz/'))
    const noFrame = { ...plan, moves: [{ name: 'Test', amount: 'x10' }] }
    assert.equal(frameForMove(noFrame, 0), plan.thumb)
  })

  it('selects logSet player for range, bench, or gym', () => {
    const chest = PLANS.find((p) => p.creatorHandle === 'jongkeun_gil')!
    assert.equal(playerKindForMove(chest, chest.moves[0], 'home-db'), 'logSet')
    const full = PLANS[0]
    assert.equal(playerKindForMove(full, full.moves[0], 'home-db'), 'reps')
    assert.equal(playerKindForMove(full, full.moves[0], 'gym'), 'logSet')
    const back = PLANS.find((p) => p.creatorHandle === 'coralie_vdb_')!
    assert.equal(playerKindForMove(back, back.moves[0], 'home-db'), 'timed')
  })
})
