import { z } from 'zod'

export const belts = ['White', 'Blue', 'Purple', 'Brown', 'Black'] as const
export const categories = ['Guard', 'Sweep', 'Submission', 'Takedown', 'Escape', 'Guard pass', 'Defense'] as const
export const formats = ['Gi', 'No-Gi'] as const
const label = z.string().trim().min(1).max(120)
const notes = z.string().max(12_000)
const count = z.number().int().min(0).max(999)
const minutes = z.number().int().min(1).max(1440)
const id = z.string().min(1).max(100)
const entity = { id, createdAt: z.iso.datetime(), updatedAt: z.iso.datetime() }
const performance = z.strictObject({ name: label, attempts: count, finishes: count })
  .refine(item => item.finishes <= item.attempts, 'Finishes cannot exceed attempts')
const sweep = z.strictObject({ name: label, guard: label.or(z.literal('')), attempts: count, finishes: count })
  .refine(item => item.finishes <= item.attempts, 'Completed sweeps cannot exceed attempts')

export const roundSchema = z.strictObject({
  ...entity,
  partnerId: id.nullable(),
  partnerName: label.or(z.literal('')),
  belt: z.enum(belts).nullable(),
  age: z.number().int().min(1).max(120).nullable(),
  weightKg: z.number().min(1).max(500).nullable(),
  minutes,
  style: label.or(z.literal('')),
  guards: z.array(label),
  sweeps: z.array(sweep),
  passes: z.array(label),
  escapes: z.array(label),
  submissions: z.array(performance),
  conceded: z.array(label),
  successful: notes,
  unsuccessful: notes,
})

export const sessionSchema = z.strictObject({
  ...entity,
  date: z.iso.date(),
  title: label,
  format: z.enum(formats),
  minutes,
  location: label.or(z.literal('')),
  learned: z.array(label),
  practiced: z.array(label),
  totalRounds: count,
  rounds: z.array(roundSchema),
  wentWell: notes,
  wentWrong: notes,
  improve: notes,
  notes,
}).refine(session => session.totalRounds >= session.rounds.length, 'Total rounds must cover the detailed rounds')

export const partnerSchema = z.strictObject({
  ...entity,
  name: label,
  belt: z.enum(belts).nullable(),
  age: z.number().int().min(1).max(120).nullable(),
  weightKg: z.number().min(1).max(500).nullable(),
  style: label.or(z.literal('')),
  notes,
})

function isYouTube(value: string) {
  if (!value) return true
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && !url.username && !url.password &&
      ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(url.hostname)
  } catch {
    return false
  }
}

export const techniqueSchema = z.strictObject({
  ...entity,
  name: label,
  category: z.enum(categories),
  video: z.string().max(2000).refine(isYouTube, 'Enter an HTTPS YouTube URL'),
  notes,
})

export const journalSchema = z.strictObject({
  version: z.literal(1),
  sessions: z.array(sessionSchema),
  partners: z.array(partnerSchema),
  techniques: z.array(techniqueSchema),
}).superRefine((journal, context) => {
  const ids = new Set<string>()
  const partnerIds = new Set(journal.partners.map(partner => partner.id))
  const rounds = journal.sessions.flatMap(session => session.rounds)
  for (const record of [...journal.sessions, ...journal.partners, ...journal.techniques, ...rounds]) {
    if (ids.has(record.id)) context.addIssue({ code: 'custom', message: 'Duplicate record ID' })
    ids.add(record.id)
  }
  for (const round of rounds) {
    if (round.partnerId && !partnerIds.has(round.partnerId)) {
      context.addIssue({ code: 'custom', message: 'A round refers to a missing partner' })
    }
  }
})

export type Round = z.infer<typeof roundSchema>
export type Session = z.infer<typeof sessionSchema>
export type Partner = z.infer<typeof partnerSchema>
export type Technique = z.infer<typeof techniqueSchema>
export type Journal = z.infer<typeof journalSchema>
export type Belt = (typeof belts)[number]

export function stamp() {
  const timestamp = new Date().toISOString()
  return { id: crypto.randomUUID(), createdAt: timestamp, updatedAt: timestamp }
}

export function newRound(): Round {
  return {
    ...stamp(), partnerId: null, partnerName: '', belt: null, age: null, weightKg: null,
    minutes: 5, style: '', guards: [], sweeps: [], passes: [], escapes: [], submissions: [],
    conceded: [], successful: '', unsuccessful: '',
  }
}

export function localDate(date = new Date()) {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

export function atLocalDate(date: string) {
  return new Date(`${date}T12:00:00`)
}

export function newSession(): Session {
  return {
    ...stamp(), date: localDate(), title: 'BJJ Class', format: 'Gi', minutes: 60,
    location: '', learned: [], practiced: [], totalRounds: 0, rounds: [],
    wentWell: '', wentWrong: '', improve: '', notes: '',
  }
}

export function removePartner(journal: Journal, id: string): Journal {
  const updatedAt = new Date().toISOString()
  return {
    ...journal,
    partners: journal.partners.filter(partner => partner.id !== id),
    sessions: journal.sessions.map(session => session.rounds.some(round => round.partnerId === id)
      ? {
        ...session, updatedAt,
        rounds: session.rounds.map(round => round.partnerId === id
          ? { ...round, partnerId: null, updatedAt } : round),
      }
      : session),
  }
}
