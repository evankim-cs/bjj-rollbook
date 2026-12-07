import { describe, expect, it } from 'vitest'
import { analyze, attendance, rate, summarize } from './analytics'
import { newRound, newSession } from './model'
import type { Session } from './model'

const gi: Session = {
  ...newSession(), date: '2026-11-30', minutes: 90, totalRounds: 5,
  practiced: ['Spider Guard', 'spider guard'], improve: 'Break grips first.',
  rounds: [{
    ...newRound(), guards: ['Spider Guard', 'spider guard'], belt: 'Blue', weightKg: 70,
    sweeps: [
      { name: 'Tripod', guard: 'Spider Guard', attempts: 3, finishes: 2 },
      { name: 'Tripod', guard: '', attempts: 9, finishes: 4 },
    ],
    submissions: [{ name: 'Triangle', attempts: 4, finishes: 1 }], conceded: ['Armbar'],
  }],
}
const noGi: Session = {
  ...newSession(), date: '2026-12-06', format: 'No-Gi', minutes: 45, totalRounds: 1,
  rounds: [{ ...newRound(), sweeps: [{ name: 'Tripod', guard: 'spider guard', attempts: 1, finishes: 0 }] }],
}
const nextWeek = { ...newSession(), date: '2026-12-07' }

describe('recorded training analytics', () => {
  it('distinguishes total rounds from detailed rolls and counts recorded outcomes', () => {
    expect(summarize([gi, noGi])).toEqual({
      sessions: 2, minutes: 135, rounds: 6, detailedRounds: 2, attempts: 4, finishes: 1, conceded: 1,
    })
    expect(summarize([]).minutes).toBe(0)
    expect(rate(0, 0)).toBeNull()
    expect(rate(0, 4)).toBe(0)
  })

  it('groups Monday–Sunday weeks and splits dates across calendar months', () => {
    const now = new Date(2026, 11, 7, 12)
    expect(attendance([gi, noGi, nextWeek], 'week', now, 2).map(({ key, gi, noGi }) => [key, gi, noGi]))
      .toEqual([['2026-11-30', 1, 1], ['2026-12-07', 1, 0]])
    expect(attendance([gi, noGi, nextWeek], 'month', now, 2).map(({ key, gi, noGi }) => [key, gi, noGi]))
      .toEqual([['2026-11-01', 1, 0], ['2026-12-01', 1, 1]])
  })

  it('combines named guard attempts by count and excludes unnamed guards', () => {
    const result = analyze([gi, noGi])
    expect(result.guards).toEqual([{ name: 'Spider Guard', attempts: 4, finishes: 2 }])
    expect(rate(result.guards[0].finishes, result.guards[0].attempts)).toBe(50)
    expect(result.submissions).toEqual([{ name: 'Triangle', attempts: 4, finishes: 1 }])
  })

  it('deduplicates usage in each context and groups unknown opponents separately', () => {
    const result = analyze([gi, noGi])
    expect(result.usage.find(item => item.name === 'Spider Guard')).toEqual({ name: 'Spider Guard', rounds: 1, sessions: 1 })
    expect(result.weights.map(row => row.name)).toEqual(['70–<85 kg', 'Unknown'])
    expect(result.belts[0]).toEqual({ name: 'Blue', rounds: 1, attempts: 4, finishes: 1, conceded: 1 })
    expect(result.improvement[0]?.notes).toBe('Break grips first.')
  })
})
