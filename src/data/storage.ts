import { journalSchema } from './model'
import type { Journal } from './model'

export const storageKey = 'bjj-rollbook:journal:v1'
export type JournalStore = Pick<Storage, 'getItem' | 'setItem'>

export function emptyJournal(): Journal {
  return { version: 1, sessions: [], partners: [], techniques: [] }
}

export function parseBackup(raw: string): Journal {
  let value: unknown
  try {
    value = JSON.parse(raw)
  } catch {
    throw new Error('Choose a valid JSON backup.')
  }
  const parsed = journalSchema.safeParse(value)
  if (!parsed.success) {
    const issue = parsed.error.issues[0]
    const path = issue.path.join('.')
    throw new Error(`Invalid Rollbook backup${path ? ` (${path})` : ''}. ${issue.message}.`)
  }
  return parsed.data
}

export function readJournal(storage: JournalStore): Journal {
  const raw = storage.getItem(storageKey)
  return raw === null ? emptyJournal() : parseBackup(raw)
}

export function writeJournal(storage: JournalStore, journal: Journal): Journal {
  const validated = journalSchema.parse(journal)
  storage.setItem(storageKey, JSON.stringify(validated))
  return validated
}
