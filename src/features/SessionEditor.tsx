import { useId, useState } from 'react'
import { ChevronDown, Plus, Trash2 } from 'lucide-react'
import { ErrorMessage, Field, Modal, splitLabels } from '../components/ui'
import { belts, newRound, sessionSchema } from '../data/model'
import type { Journal, Round, Session } from '../data/model'

function LabelInput({ label, values, onChange, hint = 'Separate entries with commas.' }: {
  label: string; values: string[]; onChange: (values: string[]) => void; hint?: string
}) {
  const [raw, setRaw] = useState(values.join(', '))
  return <Field label={label} hint={hint}><input value={raw} onChange={event => {
    setRaw(event.target.value)
    onChange(splitLabels(event.target.value))
  }} /></Field>
}

const reflectionFields = [
  ['wentWell', 'What went well'],
  ['wentWrong', 'What went wrong'],
  ['improve', 'Improve next time'],
  ['notes', 'Training notes'],
] as const

function RoundEditor({ round, journal, onChange }: { round: Round; journal: Journal; onChange: (round: Round) => void }) {
  const id = useId()
  const set = <K extends keyof Round>(key: K, value: Round[K]) => onChange({ ...round, [key]: value })
  const choosePartner = (value: string) => {
    const partner = journal.partners.find(item => item.id === value)
    if (!partner) {
      set('partnerId', null)
      return
    }
    onChange({
      ...round, partnerId: partner.id, partnerName: partner.name, belt: partner.belt,
      age: partner.age, weightKg: partner.weightKg, style: partner.style,
    })
  }
  return <div className="round-fields">
    <div className="form-grid">
      <Field label="Partner profile"><select value={round.partnerId ?? ''} onChange={event => choosePartner(event.target.value)}>
        <option value="">Unlinked / manual entry</option>
        {journal.partners.map(partner => <option key={partner.id} value={partner.id}>{partner.name}</option>)}
      </select></Field>
      <Field label="Partner name"><input maxLength={120} value={round.partnerName} onChange={event => set('partnerName', event.target.value)} /></Field>
      <Field label="Partner belt"><select value={round.belt ?? ''} onChange={event => set('belt', (event.target.value || null) as Round['belt'])}>
        <option value="">Unknown</option>{belts.map(belt => <option key={belt}>{belt}</option>)}
      </select></Field>
      <Field label="Round duration (min)"><input type="number" required min={1} max={1440} value={round.minutes || ''} onChange={event => set('minutes', Number(event.target.value))} /></Field>
      <Field label="Approximate age"><input type="number" min={1} max={120} value={round.age ?? ''} onChange={event => set('age', event.target.value === '' ? null : Number(event.target.value))} /></Field>
      <Field label="Approximate weight (kg)"><input type="number" min={1} max={500} step="any" value={round.weightKg ?? ''} onChange={event => set('weightKg', event.target.value === '' ? null : Number(event.target.value))} /></Field>
      <Field label="Opponent’s style"><input maxLength={120} placeholder="e.g. Pressure passer" value={round.style} onChange={event => set('style', event.target.value)} /></Field>
      <LabelInput label="Guards used" values={round.guards} onChange={value => set('guards', value)} />
      <LabelInput label="Guard passes" values={round.passes} onChange={value => set('passes', value)} />
      <LabelInput label="Escapes" values={round.escapes} onChange={value => set('escapes', value)} />
      <LabelInput label="Submissions conceded" values={round.conceded} onChange={value => set('conceded', value)} hint="Enter the name of each submission, separated by commas." />
    </div>
    <datalist id={`${id}-sweeps`}>{journal.techniques.filter(item => item.category === 'Sweep').map(item => <option key={item.id} value={item.name} />)}</datalist>
    <datalist id={`${id}-submissions`}>{journal.techniques.filter(item => item.category === 'Submission').map(item => <option key={item.id} value={item.name} />)}</datalist>
    <datalist id={`${id}-guards`}>{[...new Set([...round.guards, ...journal.techniques.filter(item => item.category === 'Guard').map(item => item.name)])].map(item => <option key={item} value={item} />)}</datalist>
    {(['sweeps', 'submissions'] as const).map(kind => {
      const rows = round[kind]
      const title = kind === 'sweeps' ? 'Sweep' : 'Submission'
      return <div className="attempt-group" key={kind}>
        <div className="section-line"><h4>{title} attempts</h4><button type="button" className="text-button" onClick={() => {
          if (kind === 'sweeps') set(kind, [...round.sweeps, { name: '', guard: '', attempts: 1, finishes: 0 }])
          else set(kind, [...round.submissions, { name: '', attempts: 1, finishes: 0 }])
        }}><Plus size={15} />Add {title.toLowerCase()}</button></div>
        {rows.map((row, index) => {
          const update = (update: Partial<Round['sweeps'][number]>) => {
            if (kind === 'sweeps') set(kind, round.sweeps.map((item, i) => i === index ? { ...item, ...update } : item))
            else set(kind, round.submissions.map((item, i) => i === index ? { ...item, ...update } : item))
          }
          return <div className="attempt-row" key={index}>
            <Field label={title}><input required maxLength={120} list={`${id}-${kind}`} value={row.name} onChange={event => update({ name: event.target.value })} /></Field>
            {'guard' in row && <Field label="From guard"><input maxLength={120} list={`${id}-guards`} value={row.guard} onChange={event => update({ guard: event.target.value })} /></Field>}
            <Field label="Attempts"><input type="number" required min={0} max={999} value={row.attempts} onChange={event => update({ attempts: Number(event.target.value) })} /></Field>
            <Field label={kind === 'sweeps' ? 'Completed' : 'Finished'}><input type="number" required min={0} max={row.attempts} value={row.finishes} onChange={event => update({ finishes: Number(event.target.value) })} /></Field>
            <button type="button" className="icon-button" aria-label={`Remove ${title.toLowerCase()} ${index + 1}`} onClick={() => {
              if (kind === 'sweeps') set(kind, round.sweeps.filter((_, i) => i !== index))
              else set(kind, round.submissions.filter((_, i) => i !== index))
            }}><Trash2 size={17} /></button>
          </div>
        })}
      </div>
    })}
    <div className="form-grid">
      <Field label="Successful techniques"><textarea maxLength={12000} rows={2} value={round.successful} onChange={event => set('successful', event.target.value)} /></Field>
      <Field label="Unsuccessful techniques"><textarea maxLength={12000} rows={2} value={round.unsuccessful} onChange={event => set('unsuccessful', event.target.value)} /></Field>
    </div>
  </div>
}

export function SessionEditor({ initial, journal, onSave, onClose }: {
  initial: Session; journal: Journal; onSave: (session: Session) => void; onClose: () => void
}) {
  const [draft, setDraft] = useState(initial)
  const [openRound, setOpenRound] = useState<string | null>(null)
  const [error, setError] = useState('')
  const set = <K extends keyof Session>(key: K, value: Session[K]) => setDraft(current => ({ ...current, [key]: value }))
  const save = () => {
    const updatedAt = new Date().toISOString()
    const session = sessionSchema.safeParse({
      ...draft, updatedAt,
      rounds: draft.rounds.map(round => ({ ...round, updatedAt })),
    })
    if (!session.success) {
      const issue = session.error.issues[0]
      if (issue.path[0] === 'rounds' && typeof issue.path[1] === 'number') {
        setOpenRound(draft.rounds[issue.path[1]].id)
        setError(`Round ${issue.path[1] + 1}: ${issue.message}`)
      } else setError(issue.message)
      return
    }
    try { onSave(session.data) } catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save this session.') }
  }
  const editing = journal.sessions.some(session => session.id === initial.id)
  return <Modal title={editing ? 'Edit training session' : 'Log training session'} wide onClose={onClose}>
    <form onSubmit={event => { event.preventDefault(); save() }}>
      <div className="modal-body form-flow">
        <div className="form-grid">
          <Field label="Session title"><input required maxLength={120} value={draft.title} onChange={event => set('title', event.target.value)} /></Field>
          <Field label="Date"><input required type="date" value={draft.date} onChange={event => set('date', event.target.value)} /></Field>
          <Field label="Format"><select value={draft.format} onChange={event => set('format', event.target.value as Session['format'])}><option>Gi</option><option>No-Gi</option></select></Field>
          <Field label="Duration (min)"><input required type="number" min={1} max={1440} value={draft.minutes || ''} onChange={event => set('minutes', Number(event.target.value))} /></Field>
          <Field label="Training location"><input maxLength={120} placeholder="Gym or academy" value={draft.location} onChange={event => set('location', event.target.value)} /></Field>
          <Field label="Total rolling rounds"><input required type="number" min={draft.rounds.length} max={999} value={draft.totalRounds} onChange={event => set('totalRounds', Number(event.target.value))} /></Field>
          <LabelInput label="Techniques learned" values={draft.learned} onChange={value => set('learned', value)} />
          <LabelInput label="Techniques practiced" values={draft.practiced} onChange={value => set('practiced', value)} />
        </div>
        <div className="editor-section">
          <div className="section-line"><div><h3>Rolling rounds</h3><p>Optional details for individual rounds.</p></div>
            <button type="button" className="button secondary compact" disabled={draft.rounds.length >= 999} onClick={() => {
              const round = newRound()
              setDraft(current => ({ ...current, rounds: [...current.rounds, round], totalRounds: Math.max(current.totalRounds, current.rounds.length + 1) }))
              setOpenRound(round.id)
            }}><Plus size={16} />Add round</button>
          </div>
          {draft.rounds.map((round, index) => <div className="round-editor" key={round.id}>
            <div className="round-bar">
              <button type="button" className="round-toggle" aria-expanded={openRound === round.id} onClick={() => setOpenRound(openRound === round.id ? null : round.id)}>
                <ChevronDown size={17} />Round {index + 1}{round.partnerName && <span> · {round.partnerName}</span>}
              </button>
              <button type="button" className="icon-button" aria-label={`Remove round ${index + 1}`} onClick={() => set('rounds', draft.rounds.filter(item => item.id !== round.id))}><Trash2 size={16} /></button>
            </div>
            {openRound === round.id && <RoundEditor round={round} journal={journal} onChange={updated => set('rounds', draft.rounds.map(item => item.id === round.id ? updated : item))} />}
          </div>)}
        </div>
        <div className="editor-section"><h3>Session reflection</h3>
          <div className="form-grid">{reflectionFields.map(([key, label]) => <Field key={key} label={label}>
            <textarea maxLength={12000} rows={3} value={draft[key]} onChange={event => set(key, event.target.value)} />
          </Field>)}</div>
        </div>
      </div>
      <div className="modal-footer">
        <ErrorMessage message={error} />
        <button className="button secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="button primary" type="submit">Save session</button>
      </div>
    </form>
  </Modal>
}
