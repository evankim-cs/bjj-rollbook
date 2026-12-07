import { useEffect, useState } from 'react'
import { Activity, ArrowRight, BookOpen, FlaskConical, HardDrive, LayoutDashboard, LibraryBig, Settings as SettingsIcon, Users } from 'lucide-react'
import { Brand, Confirm, ErrorMessage } from './components/ui'
import { demoJournal } from './data/demo'
import { newSession } from './data/model'
import type { Journal, Session } from './data/model'
import { emptyJournal, readJournal, storageKey, writeJournal } from './data/storage'
import { Analytics } from './features/Analytics'
import { Dashboard } from './features/Dashboard'
import { Partners, TechniqueLibrary } from './features/Directory'
import type { SaveJournal } from './features/Directory'
import { SessionDetails, TrainingJournal } from './features/Journal'
import { SessionEditor } from './features/SessionEditor'
import { Settings } from './features/Settings'
import { en, pages } from './labels'
import type { Page } from './labels'

const icons = { dashboard: LayoutDashboard, journal: BookOpen, partners: Users, techniques: LibraryBig, analytics: Activity, settings: SettingsIcon }
const mobileLabels = { dashboard: 'Home', journal: 'Journal', partners: 'Partners', techniques: 'Techniques', analytics: 'Analytics' }
const modeKey = 'bjj-rollbook:mode'
const storageMessage = 'Your journal could not be read from this browser. Open Settings to download recovery data or restore a backup.'

function currentPage(): Page {
  return pages.find(page => page === window.location.hash.slice(1)) ?? 'dashboard'
}

function load() {
  try { return { data: readJournal(localStorage), error: '' } }
  catch { return { data: emptyJournal(), error: storageMessage } }
}

function defaultDemo(data: Journal, error: string) {
  if (error) return false
  try {
    const preference = localStorage.getItem(modeKey)
    return preference ? preference === 'demo' : !data.sessions.length && !data.partners.length && !data.techniques.length
  } catch { return false }
}

type SessionModal = { mode: 'view' | 'edit' | 'delete'; session: Session }

export default function App() {
  const [page, setPage] = useState(currentPage)
  const [store, setStore] = useState(load)
  const [sample] = useState(demoJournal)
  const [demo, setDemo] = useState(() => defaultDemo(store.data, store.error))
  const [date, setDate] = useState('')
  const [active, setActive] = useState<SessionModal | null>(null)
  const [error, setError] = useState('')
  const journal = demo ? sample : store.data

  useEffect(() => {
    const onHashChange = () => { setPage(currentPage()); window.scrollTo(0, 0) }
    const onStorage = (event: StorageEvent) => {
      if (event.key === storageKey || event.key === null) setStore(load())
    }
    window.addEventListener('hashchange', onHashChange)
    window.addEventListener('storage', onStorage)
    return () => {
      window.removeEventListener('hashchange', onHashChange)
      window.removeEventListener('storage', onStorage)
    }
  }, [])

  const navigate = (target: Page, filter = '') => {
    setDate(filter)
    setPage(target)
    setError('')
    if (window.location.hash !== `#${target}`) window.location.hash = target
    window.scrollTo(0, 0)
  }
  const switchMode = (next: boolean) => {
    setDemo(next)
    setActive(null)
    setDate('')
    setError('')
    try { localStorage.setItem(modeKey, next ? 'demo' : 'personal') }
    catch { /* The current view still works if browser persistence is blocked. */ }
  }
  const save: SaveJournal = update => {
    if (demo) throw new Error('Open your personal journal to save records.')
    const current = load()
    if (current.error) throw new Error(storageMessage)
    try {
      const data = writeJournal(localStorage, update(current.data))
      setStore({ data, error: '' })
    } catch {
      throw new Error('Could not save changes. Check available browser storage and try again.')
    }
  }
  const importJournal = (data: Journal) => {
    try { setStore({ data: writeJournal(localStorage, data), error: '' }); switchMode(false) }
    catch { throw new Error('Could not restore the backup. Check browser storage and try again.') }
  }
  const openSession = (session: Session) => setActive({ mode: 'view', session })
  const logSession = () => {
    if (demo) switchMode(false)
    setActive({ mode: 'edit', session: newSession() })
  }
  const updateSession = (session: Session) => {
    save(journal => ({ ...journal, sessions: journal.sessions.some(item => item.id === session.id)
      ? journal.sessions.map(item => item.id === session.id ? session : item) : [...journal.sessions, session] }))
    setActive(null)
  }
  const navLink = (item: Page, label = en[item]) => {
    const Icon = icons[item]
    return <a key={item} href={`#${item}`} aria-current={item === page ? 'page' : undefined} className={`nav-link ${item === page ? 'active' : ''}`}
      onClick={event => { event.preventDefault(); navigate(item) }}><Icon size={19} strokeWidth={1.8} /><span>{label}</span></a>
  }
  const title = en[page]
  const PageIcon = icons[page]

  return <div className="app-shell">
    <a href="#main" className="skip-link" onClick={event => { event.preventDefault(); document.getElementById('main')?.focus() }}>Skip to content</a>
    <aside className="sidebar">
      <a className="brand-link" href="#dashboard" onClick={event => { event.preventDefault(); navigate('dashboard') }}><Brand /></a>
      <nav aria-label="Main navigation">{pages.filter(item => item !== 'settings').map(item => navLink(item))}</nav>
      <div className="sidebar-footer">
        {navLink('settings')}
        <div className="sidebar-storage"><HardDrive size={16} /><span><b>Local journal</b><small>{en.local}</small></span></div>
      </div>
    </aside>
    <div className="workspace">
      <header className="topbar">
        <div className="topbar-content">
          <div className="desktop-crumb"><PageIcon size={17} /><span>{title}</span></div>
          <a className="mobile-brand" href="#dashboard" onClick={event => { event.preventDefault(); navigate('dashboard') }}><Brand /></a>
          <div className="topbar-actions">
            {demo ? <><span className="demo-tag"><FlaskConical size={14} />{en.demo}</span>
              <button className="topbar-link" onClick={() => switchMode(false)}>{en.personal}<ArrowRight size={15} /></button></>
              : <span className="local-status"><i />{en.local}</span>}
            <button className="icon-button header-settings" aria-label="Open settings" onClick={() => navigate('settings')}><SettingsIcon size={19} /></button>
          </div>
        </div>
      </header>
      <main className="main-content" id="main" tabIndex={-1}>
        {demo && <p className="sr-only">This view contains fictional demo records. Open My journal to view and edit personal records.</p>}
        <ErrorMessage message={error || store.error} />
        {page === 'dashboard' && <Dashboard sessions={journal.sessions} onNew={logSession} onSession={openSession}
          onJournal={() => navigate('journal')} onDate={filter => navigate('journal', filter)} />}
        {page === 'journal' && <TrainingJournal key={String(demo)} sessions={journal.sessions} date={date}
          onClearDate={() => setDate('')} onOpen={openSession} onNew={logSession} />}
        {page === 'partners' && <Partners key={String(demo)} journal={journal} demo={demo} onPersonal={() => switchMode(false)} save={save} onSession={openSession} />}
        {page === 'techniques' && <TechniqueLibrary key={String(demo)} journal={journal} demo={demo} onPersonal={() => switchMode(false)} save={save} />}
        {page === 'analytics' && <Analytics sessions={journal.sessions} />}
        {page === 'settings' && <Settings personal={store.data} demo={demo} onSwitch={switchMode} onImport={importJournal} storageError={store.error} />}
      </main>
    </div>
    <nav className="bottom-nav" aria-label="Mobile navigation">{Object.entries(mobileLabels).map(([item, label]) => navLink(item as Page, label))}</nav>
    {active?.mode === 'view' && <SessionDetails session={active.session} demo={demo} onClose={() => setActive(null)}
      onEdit={() => setActive({ ...active, mode: 'edit' })} onDelete={() => setActive({ ...active, mode: 'delete' })} />}
    {active?.mode === 'edit' && <SessionEditor initial={active.session} journal={store.data} onSave={updateSession} onClose={() => setActive(null)} />}
    {active?.mode === 'delete' && <Confirm title="Delete training session?" action="Delete session" onClose={() => setActive(null)} onConfirm={() => {
      try { save(data => ({ ...data, sessions: data.sessions.filter(session => session.id !== active.session.id) })); setError('') }
      catch { setError('The session could not be deleted.') }
      setActive(null)
    }}>This will permanently delete the session and all of its round details from this browser.</Confirm>}
  </div>
}
