import { useState } from 'react'
import { BookOpen, Pencil, Search, Trash2 } from 'lucide-react'
import { AddButton, BeltTag, Empty, FormatTag, Modal, PageHeading } from '../components/ui'
import { recentSessions } from '../data/analytics'
import { atLocalDate } from '../data/model'
import type { Session } from '../data/model'
import { SessionRow } from './Dashboard'

export function TrainingJournal({ sessions, date, onClearDate, onOpen, onNew }: {
  sessions: Session[]; date: string; onClearDate: () => void; onOpen: (session: Session) => void; onNew: () => void
}) {
  const [search, setSearch] = useState('')
  const [format, setFormat] = useState('All formats')
  const query = search.trim().toLocaleLowerCase()
  const matches = recentSessions(sessions).filter(session =>
    (!date || session.date === date) && (format === 'All formats' || session.format === format)
    && [session.title, session.location, session.notes, ...session.learned, ...session.practiced].some(text => text.toLocaleLowerCase().includes(query)))
  return <>
    <PageHeading title="Training Journal" description="Log classes, review rounds, and reflect on your training." action={<AddButton onClick={onNew}>Log session</AddButton>} />
    <section className="panel directory">
      <div className="filters">
        <label className="search"><Search size={18} /><input aria-label="Search sessions" placeholder="Search sessions…" value={search} onChange={event => setSearch(event.target.value)} /></label>
        <select aria-label="Filter by format" value={format} onChange={event => setFormat(event.target.value)}><option>All formats</option><option>Gi</option><option>No-Gi</option></select>
        {date && <button className="button secondary" onClick={onClearDate}>Clear {date}</button>}
      </div>
      {matches.length ? <div className="session-list">{matches.map(session => <SessionRow key={session.id} session={session} onOpen={() => onOpen(session)} />)}</div>
        : <Empty icon={<BookOpen size={24} />} title={sessions.length ? 'No matching sessions' : 'Start your training journal'}>
          {sessions.length ? 'Try a different search or clear a filter.' : 'Log your first session to start building a record of your training.'}
        </Empty>}
    </section>
  </>
}

export function SessionDetails({ session, demo, onClose, onEdit, onDelete }: {
  session: Session; demo: boolean; onClose: () => void; onEdit: () => void; onDelete: () => void
}) {
  const description = [
    ['Techniques learned', session.learned.join(', ')],
    ['Techniques practiced', session.practiced.join(', ')],
    ['What went well', session.wentWell],
    ['What went wrong', session.wentWrong],
    ['Improve next time', session.improve],
    ['Training notes', session.notes],
  ]
  return <Modal title={session.title} onClose={onClose} wide>
    <div className="modal-body form-flow">
      <div className="detail-meta"><FormatTag format={session.format} /><span>{atLocalDate(session.date).toLocaleDateString('en', { dateStyle: 'long' })}</span>
        <span>{session.minutes} min</span><span>{session.totalRounds} rounds</span>{session.location && <span>{session.location}</span>}</div>
      {description.some(([, value]) => value) && <dl className="detail-grid">{description.filter(([, value]) => value).map(([label, value]) =>
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
      <div className="editor-section"><h3>Rolling rounds</h3>
        {!session.rounds.length && <p className="muted">No individual round details recorded.</p>}
        {session.rounds.map((round, index) => {
          const entries = [
            ['Guards', round.guards.join(', ')],
            ['Sweeps', round.sweeps.map(item => `${item.name}${item.guard ? ` from ${item.guard}` : ''}: ${item.finishes}/${item.attempts}`).join(', ')],
            ['Passes', round.passes.join(', ')],
            ['Escapes', round.escapes.join(', ')],
            ['Submissions', round.submissions.map(item => `${item.name}: ${item.finishes}/${item.attempts}`).join(', ')],
            ['Conceded', round.conceded.join(', ')],
            ['Successful techniques', round.successful],
            ['Unsuccessful techniques', round.unsuccessful],
          ].filter(([, value]) => value)
          return <details className="round-editor round-detail" key={round.id}>
            <summary>Round {index + 1} · {round.partnerName || 'Unspecified partner'} <span>{round.minutes} min</span></summary>
            <div className="round-fields">
              <div className="detail-meta"><BeltTag belt={round.belt} />
                {round.age !== null && <span>Age {round.age}</span>}{round.weightKg !== null && <span>{round.weightKg} kg</span>}{round.style && <span>{round.style}</span>}</div>
              {entries.length > 0 && <dl className="detail-grid">{entries.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>}
            </div>
          </details>
        })}
      </div>
    </div>
    <div className="modal-footer">
      {!demo && <button className="button danger footer-start" onClick={onDelete}><Trash2 size={16} />Delete</button>}
      <button className="button secondary" onClick={onClose}>Close</button>
      {!demo && <button className="button primary" onClick={onEdit}><Pencil size={16} />Edit session</button>}
    </div>
  </Modal>
}
