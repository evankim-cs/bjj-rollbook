import { atLocalDate, belts, localDate } from './model'
import type { Round, Session } from './model'

export function shiftDate(date: Date, days: number) {
  const shifted = new Date(date)
  shifted.setDate(shifted.getDate() + days)
  return shifted
}

export function weekStart(date: Date) {
  return shiftDate(date, -((date.getDay() + 6) % 7))
}

export function summarize(sessions: Session[]) {
  const rounds = sessions.flatMap(session => session.rounds)
  return {
    sessions: sessions.length,
    minutes: sessions.reduce((sum, session) => sum + session.minutes, 0),
    rounds: sessions.reduce((sum, session) => sum + session.totalRounds, 0),
    detailedRounds: rounds.length,
    attempts: rounds.flatMap(round => round.submissions).reduce((sum, row) => sum + row.attempts, 0),
    finishes: rounds.flatMap(round => round.submissions).reduce((sum, row) => sum + row.finishes, 0),
    conceded: rounds.reduce((sum, round) => sum + round.conceded.length, 0),
  }
}

export function attendance(sessions: Session[], period: 'week' | 'month', now = new Date(), size = 8) {
  return Array.from({ length: size }, (_, index) => {
    const offset = index - size + 1
    const start = period === 'week'
      ? shiftDate(weekStart(now), offset * 7)
      : new Date(now.getFullYear(), now.getMonth() + offset, 1, 12)
    const end = period === 'week'
      ? shiftDate(start, 7)
      : new Date(start.getFullYear(), start.getMonth() + 1, 1, 12)
    const from = localDate(start)
    const to = localDate(end)
    const matches = sessions.filter(session => session.date >= from && session.date < to)
    return {
      key: from,
      label: new Intl.DateTimeFormat('en', period === 'week' ? { month: 'short', day: 'numeric' } : { month: 'short', year: '2-digit' }).format(start),
      gi: matches.filter(session => session.format === 'Gi').length,
      noGi: matches.filter(session => session.format === 'No-Gi').length,
    }
  })
}

export function rate(finishes: number, attempts: number) {
  return attempts ? Math.round(100 * finishes / attempts) : null
}

function groupAttempts(rows: { name: string; attempts: number; finishes: number }[]) {
  const groups = new Map<string, { name: string; attempts: number; finishes: number }>()
  for (const row of rows) {
    const key = row.name.toLocaleLowerCase()
    const group = groups.get(key) ?? { name: row.name, attempts: 0, finishes: 0 }
    group.attempts += row.attempts
    group.finishes += row.finishes
    groups.set(key, group)
  }
  return [...groups.values()].filter(group => group.attempts > 0)
    .sort((first, second) => second.attempts - first.attempts || first.name.localeCompare(second.name))
}

function opponentStats(rounds: Round[], group: (round: Round) => string, labels: readonly string[]) {
  return labels.map(name => {
    const matches = rounds.filter(round => group(round) === name)
    return {
      name,
      rounds: matches.length,
      attempts: matches.flatMap(round => round.submissions).reduce((sum, item) => sum + item.attempts, 0),
      finishes: matches.flatMap(round => round.submissions).reduce((sum, item) => sum + item.finishes, 0),
      conceded: matches.reduce((sum, round) => sum + round.conceded.length, 0),
    }
  }).filter(row => row.rounds > 0)
}

export function analyze(sessions: Session[]) {
  const rounds = sessions.flatMap(session => session.rounds)
  const usage = new Map<string, { name: string; rounds: number; sessions: number }>()
  const recordUsage = (names: string[], scope: 'rounds' | 'sessions') => {
    const seen = new Set<string>()
    for (const name of names) {
      const key = name.toLocaleLowerCase()
      if (seen.has(key)) continue
      seen.add(key)
      const row = usage.get(key) ?? { name, rounds: 0, sessions: 0 }
      row[scope]++
      usage.set(key, row)
    }
  }
  for (const round of rounds) {
    recordUsage([
      ...round.guards, ...round.passes, ...round.escapes,
      ...[...round.sweeps, ...round.submissions].filter(row => row.attempts).map(row => row.name),
    ], 'rounds')
  }
  for (const session of sessions) recordUsage(session.practiced, 'sessions')
  return {
    guards: groupAttempts(rounds.flatMap(round => round.sweeps
      .filter(sweep => sweep.guard).map(sweep => ({ ...sweep, name: sweep.guard })))),
    submissions: groupAttempts(rounds.flatMap(round => round.submissions)),
    usage: [...usage.values()].sort((first, second) => (second.rounds + second.sessions) - (first.rounds + first.sessions)
      || first.name.localeCompare(second.name)),
    belts: opponentStats(rounds, round => round.belt ?? 'Unknown', [...belts, 'Unknown']),
    weights: opponentStats(rounds, round => round.weightKg === null ? 'Unknown' : round.weightKg < 70
      ? 'Under 70 kg' : round.weightKg < 85 ? '70–<85 kg' : '85+ kg',
    ['Under 70 kg', '70–<85 kg', '85+ kg', 'Unknown']),
    improvement: sessions.filter(session => session.improve.trim() || session.wentWrong.trim())
      .sort((first, second) => second.date.localeCompare(first.date)).map(session => ({
        id: session.id, date: atLocalDate(session.date), title: session.title, notes: session.improve.trim() || session.wentWrong.trim(),
      })),
  }
}

export function recentSessions(sessions: Session[]) {
  return [...sessions].sort((first, second) => second.date.localeCompare(first.date)
    || second.createdAt.localeCompare(first.createdAt))
}
