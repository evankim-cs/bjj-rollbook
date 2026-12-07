import { describe, expect, it } from 'vitest'
import { demoJournal } from './demo'
import { newSession, removePartner } from './model'
import { emptyJournal, parseBackup, readJournal, storageKey, writeJournal } from './storage'
import type { JournalStore } from './storage'

function memoryStorage(): JournalStore {
  const values = new Map<string, string>()
  return {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => { values.set(key, value) },
  }
}

describe('local journal backups', () => {
  it('starts empty and round-trips edits with stable identifiers', () => {
    const storage = memoryStorage()
    expect(readJournal(storage)).toEqual(emptyJournal())
    const original = newSession()
    writeJournal(storage, { ...emptyJournal(), sessions: [original] })
    const stored = readJournal(storage)
    stored.sessions[0] = { ...stored.sessions[0], notes: 'Work on retention.' }
    writeJournal(storage, stored)
    const restored = parseBackup(storage.getItem(storageKey)!)
    expect(restored.sessions[0]).toEqual({ ...original, notes: 'Work on retention.' })
  })

  it('rejects duplicate IDs, dangling links, and impossible attempt counts before writing', () => {
    const storage = memoryStorage()
    const journal = demoJournal(new Date(2026, 11, 7))
    writeJournal(storage, journal)
    const previous = storage.getItem(storageKey)
    expect(() => writeJournal(storage, { ...journal, partners: [...journal.partners, journal.partners[0]] })).toThrow(/Duplicate/)
    expect(() => writeJournal(storage, { ...journal, partners: [] })).toThrow(/missing partner/)
    const session = journal.sessions[0]
    const round = { ...session.rounds[0], submissions: [{ name: 'Triangle', attempts: 1, finishes: 2 }] }
    expect(() => writeJournal(storage, { ...journal, sessions: [{ ...session, rounds: [round] }] })).toThrow(/cannot exceed/)
    expect(storage.getItem(storageKey)).toBe(previous)
  })

  it('validates imported JSON, schema versions and record limits', () => {
    expect(() => parseBackup('not json')).toThrow(/valid JSON/)
    expect(() => parseBackup('{"version":2,"sessions":[],"partners":[],"techniques":[]}')).toThrow(/version/)
    expect(() => parseBackup(JSON.stringify({ ...emptyJournal(), sessions: [{ ...newSession(), date: '2026-02-30' }] }))).toThrow(/date/)
    expect(() => parseBackup(JSON.stringify({ ...emptyJournal(), sessions: [{ ...newSession(), minutes: -10 }] }))).toThrow(/minutes/)
  })

  it('keeps corrupt storage available for recovery and accepts a valid replacement', () => {
    const storage = memoryStorage()
    storage.setItem(storageKey, '{')
    expect(() => readJournal(storage)).toThrow()
    expect(storage.getItem(storageKey)).toBe('{')
    writeJournal(storage, emptyJournal())
    expect(readJournal(storage)).toEqual(emptyJournal())
  })

  it('surfaces storage write failures', () => {
    const storage = { ...memoryStorage(), setItem: () => { throw new Error('quota') } }
    expect(() => writeJournal(storage, emptyJournal())).toThrow('quota')
  })

  it('preserves historical round snapshots when deleting a partner', () => {
    const journal = demoJournal(new Date(2026, 11, 7))
    const partner = journal.partners[0]
    const deleted = removePartner(journal, partner.id)
    expect(deleted.partners.some(item => item.id === partner.id)).toBe(false)
    const rounds = deleted.sessions.flatMap(session => session.rounds).filter(round => round.partnerName === partner.name)
    expect(rounds.length).toBeGreaterThan(0)
    expect(rounds.every(round => round.partnerId === null && round.belt === partner.belt)).toBe(true)
    expect(() => parseBackup(JSON.stringify(deleted))).not.toThrow()
  })
})
