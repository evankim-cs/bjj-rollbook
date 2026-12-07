import { useState } from 'react'
import type { ReactNode } from 'react'
import { ArrowUpRight, BookOpen, ExternalLink, Pencil, Search, Trash2, Users } from 'lucide-react'
import { AddButton, BeltTag, Confirm, Empty, ErrorMessage, Field, initials, Modal, PageHeading } from '../components/ui'
import { recentSessions } from '../data/analytics'
import { atLocalDate, belts, categories, partnerSchema, removePartner, stamp, techniqueSchema } from '../data/model'
import type { Journal, Partner, Session, Technique } from '../data/model'

export type SaveJournal = (update: (current: Journal) => Journal) => void

function RecordDialog<T extends { id: string; updatedAt: string }>({ title, initial, parse, save, onClose, fields }: {
  title: string; initial: T; parse: (value: T) => T; save: (value: T) => void; onClose: () => void;
  fields: (draft: T, set: <K extends keyof T>(key: K, value: T[K]) => void) => ReactNode;
}) {
  const [draft, setDraft] = useState(initial)
  const [error, setError] = useState('')
  return <Modal title={title} onClose={onClose}>
    <form onSubmit={event => {
      event.preventDefault()
      try { save(parse({ ...draft, updatedAt: new Date().toISOString() })) }
      catch (failure) { setError(failure instanceof Error ? failure.message : 'Could not save this record.') }
    }}>
      <div className="modal-body form-flow">{fields(draft, (key, value) => setDraft(current => ({ ...current, [key]: value })))}</div>
      <div className="modal-footer"><ErrorMessage message={error} />
        <button className="button secondary" type="button" onClick={onClose}>Cancel</button>
        <button className="button primary" type="submit">Save</button>
      </div>
    </form>
  </Modal>
}

function SearchBox({ label, value, change }: { label: string; value: string; change: (value: string) => void }) {
  return <label className="search"><Search size={18} /><input aria-label={label} placeholder={`${label}…`} value={value} onChange={event => change(event.target.value)} /></label>
}

export function Partners({ journal, demo, onPersonal, save, onSession }: {
  journal: Journal; demo: boolean; onPersonal: () => void; save: SaveJournal; onSession: (session: Session) => void
}) {
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<{ mode: 'view' | 'edit' | 'delete'; partner: Partner } | null>(null)
  const [error, setError] = useState('')
  const close = () => setActive(null)
  const start = () => {
    if (demo) { onPersonal(); return }
    setActive({ mode: 'edit', partner: { ...stamp(), name: '', belt: null, style: '', age: null, weightKg: null, notes: '' } })
  }
  const matches = journal.partners.filter(partner => partner.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  const partner = active?.partner
  const history = partner ? recentSessions(journal.sessions).flatMap(session => session.rounds
    .filter(round => round.partnerId === partner.id).map(round => ({ session, round }))) : []

  return <>
    <PageHeading title="Training Partners" description="Keep partner profiles and find the rounds you’ve logged together."
      action={<AddButton onClick={start}>{demo ? 'Open my journal' : 'Add partner'}</AddButton>} />
    <div className="filters"><SearchBox label="Search partners" value={search} change={setSearch} /></div>
    <ErrorMessage message={error} />
    {matches.length ? <div className="card-grid">{matches.map(item =>
      <button className="panel profile-card" key={item.id} onClick={() => setActive({ mode: 'view', partner: item })}>
        <div className="profile-top"><span className="profile-avatar">{initials(item.name)}</span><ArrowUpRight size={18} /></div>
        <h2>{item.name}</h2><BeltTag belt={item.belt} />
        <p>{item.style || 'Style unspecified'}</p>
        <span className="profile-count">{journal.sessions.reduce((sum, session) => sum + session.rounds.filter(round => round.partnerId === item.id).length, 0)} logged rounds</span>
      </button>)}</div> : <section className="panel"><Empty icon={<Users size={24} />} title={journal.partners.length ? 'No matching partners' : 'Build your partner list'}>
        {journal.partners.length ? 'Try a different name.' : 'Add regular training partners to link them to future rounds.'}
      </Empty></section>}
    {active?.mode === 'edit' && partner && <RecordDialog title={partner.name ? 'Edit partner' : 'Add partner'} initial={partner}
      parse={value => {
        const parsed = partnerSchema.safeParse(value)
        if (!parsed.success) throw new Error('Enter a partner name and valid profile details.')
        return parsed.data
      }} onClose={close} save={value => {
        save(data => ({ ...data, partners: data.partners.some(item => item.id === value.id)
          ? data.partners.map(item => item.id === value.id ? value : item) : [...data.partners, value] }))
        close()
      }} fields={(draft, set) => <>
        <div className="form-grid">
          <Field label="Name"><input required maxLength={120} value={draft.name} onChange={event => set('name', event.target.value)} /></Field>
          <Field label="Belt"><select value={draft.belt ?? ''} onChange={event => set('belt', (event.target.value || null) as Partner['belt'])}>
            <option value="">Unspecified</option>{belts.map(belt => <option key={belt}>{belt}</option>)}
          </select></Field>
          <Field label="Approximate age"><input type="number" min={1} max={120} value={draft.age ?? ''} onChange={event => set('age', event.target.value ? Number(event.target.value) : null)} /></Field>
          <Field label="Approximate weight (kg)"><input type="number" min={1} max={500} step="any" value={draft.weightKg ?? ''} onChange={event => set('weightKg', event.target.value ? Number(event.target.value) : null)} /></Field>
        </div>
        <Field label="Fighting style"><input maxLength={120} value={draft.style} onChange={event => set('style', event.target.value)} /></Field>
        <Field label="Private notes"><textarea rows={4} maxLength={12000} value={draft.notes} onChange={event => set('notes', event.target.value)} /></Field>
      </>} />}
    {active?.mode === 'view' && partner && <Modal title={partner.name} onClose={close}>
      <div className="modal-body form-flow">
        <div className="detail-meta"><BeltTag belt={partner.belt} />{partner.age !== null && <span>Age {partner.age}</span>}
          {partner.weightKg !== null && <span>{partner.weightKg} kg</span>}{partner.style && <span>{partner.style}</span>}</div>
        {partner.notes && <p className="note-copy">{partner.notes}</p>}
        <div><h3>Rolling history</h3>{history.length ? <div className="history-list">
          {history.map(({ session, round }) => <button className="history-row" key={round.id} onClick={() => { close(); onSession(session) }}>
            <span>{session.title}<small>{atLocalDate(session.date).toLocaleDateString('en', { dateStyle: 'medium' })}</small></span>
            <span>{round.minutes} min <ArrowUpRight size={14} /></span>
          </button>)}
        </div> : <p className="muted">No rounds linked to this profile yet.</p>}</div>
      </div>
      <div className="modal-footer">{!demo && <>
        <button className="button danger footer-start" onClick={() => setActive({ mode: 'delete', partner })}><Trash2 size={16} />Delete</button>
        <button className="button primary" onClick={() => setActive({ mode: 'edit', partner })}><Pencil size={16} />Edit partner</button>
      </>}<button className="button secondary" onClick={close}>Close</button></div>
    </Modal>}
    {active?.mode === 'delete' && partner && <Confirm title="Delete partner?" action="Delete partner" onClose={close} onConfirm={() => {
      try { save(data => removePartner(data, partner.id)); setError(''); close() }
      catch { setError('The partner could not be deleted.'); close() }
    }}>Delete {partner.name}’s profile? Past rounds will keep their recorded partner details.</Confirm>}
  </>
}

export function TechniqueLibrary({ journal, demo, onPersonal, save }: {
  journal: Journal; demo: boolean; onPersonal: () => void; save: SaveJournal
}) {
  const [category, setCategory] = useState('All categories')
  const [search, setSearch] = useState('')
  const [active, setActive] = useState<{ mode: 'view' | 'edit' | 'delete'; technique: Technique } | null>(null)
  const [error, setError] = useState('')
  const close = () => setActive(null)
  const technique = active?.technique
  const matches = journal.techniques.filter(item => (category === 'All categories' || category === item.category)
    && item.name.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase()))
  const start = () => {
    if (demo) { onPersonal(); return }
    setActive({ mode: 'edit', technique: { ...stamp(), name: '', category: 'Guard', video: '', notes: '' } })
  }
  return <>
    <PageHeading title="Technique Library" description="Organize your game and keep your study notes within reach."
      action={<AddButton onClick={start}>{demo ? 'Open my journal' : 'Add technique'}</AddButton>} />
    <div className="filters">
      <SearchBox label="Search techniques" value={search} change={setSearch} />
      <select aria-label="Filter by category" value={category} onChange={event => setCategory(event.target.value)}>
        <option>All categories</option>{categories.map(item => <option key={item}>{item}</option>)}
      </select>
    </div>
    <ErrorMessage message={error} />
    {matches.length ? <div className="card-grid">{matches.map(item =>
      <button className="panel profile-card" key={item.id} onClick={() => setActive({ mode: 'view', technique: item })}>
        <div className="profile-top"><span className="metric-icon"><BookOpen size={18} /></span><ArrowUpRight size={18} /></div>
        <h2>{item.name}</h2><span className="format-tag gi">{item.category}</span>{item.notes && <p className="clamp">{item.notes}</p>}
      </button>)}</div> : <section className="panel"><Empty icon={<BookOpen size={24} />} title={journal.techniques.length ? 'No matching techniques' : 'Start your technique library'}>
        {journal.techniques.length ? 'Try another search or category.' : 'Add a technique to collect your study notes or a video reference.'}
    </Empty></section>}
    {active?.mode === 'edit' && technique && <RecordDialog title={technique.name ? 'Edit technique' : 'Add technique'} initial={technique}
      parse={value => {
        const parsed = techniqueSchema.safeParse(value)
        if (!parsed.success) throw new Error(parsed.error.issues[0].path[0] === 'video' ? 'Enter a valid HTTPS YouTube URL.' : 'Enter a valid technique name and details.')
        return parsed.data
      }} onClose={close} save={value => {
        save(data => ({ ...data, techniques: data.techniques.some(item => item.id === value.id)
          ? data.techniques.map(item => item.id === value.id ? value : item) : [...data.techniques, value] }))
        close()
      }} fields={(draft, set) => <>
        <Field label="Technique name"><input required maxLength={120} value={draft.name} onChange={event => set('name', event.target.value)} /></Field>
        <Field label="Category"><select value={draft.category} onChange={event => set('category', event.target.value as Technique['category'])}>
          {categories.map(item => <option key={item}>{item}</option>)}
        </select></Field>
        <Field label="YouTube link"><input type="url" maxLength={2000} placeholder="https://www.youtube.com/…" value={draft.video} onChange={event => set('video', event.target.value)} /></Field>
        <Field label="Study notes"><textarea rows={4} maxLength={12000} value={draft.notes} onChange={event => set('notes', event.target.value)} /></Field>
      </>} />}
    {active?.mode === 'view' && technique && <Modal title={technique.name} onClose={close}>
      <div className="modal-body form-flow">
        <div><span className="format-tag gi">{technique.category}</span></div>
        {technique.notes && <p className="note-copy">{technique.notes}</p>}
        {technique.video && <div><a className="text-button" href={technique.video} target="_blank" rel="noreferrer">Open YouTube video <ExternalLink size={15} /></a></div>}
      </div>
      <div className="modal-footer">{!demo && <>
        <button className="button danger footer-start" onClick={() => setActive({ mode: 'delete', technique })}><Trash2 size={16} />Delete</button>
        <button className="button primary" onClick={() => setActive({ mode: 'edit', technique })}><Pencil size={16} />Edit technique</button>
      </>}<button className="button secondary" onClick={close}>Close</button></div>
    </Modal>}
    {active?.mode === 'delete' && technique && <Confirm title="Delete technique?" action="Delete technique" onClose={close} onConfirm={() => {
      try { save(data => ({ ...data, techniques: data.techniques.filter(item => item.id !== technique.id) })); setError(''); close() }
      catch { setError('The technique could not be deleted.'); close() }
    }}>Delete {technique.name} from the library? Existing session and round entries will retain the technique name.</Confirm>}
  </>
}
