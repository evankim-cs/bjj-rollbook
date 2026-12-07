import {
  ArrowDownRight, ArrowRight, ArrowUpRight, BookOpen, CalendarDays, Clock3,
  Flame, Layers3, MapPin, Target,
} from 'lucide-react'
import { Attendance } from '../components/Attendance'
import { Calendar } from '../components/Calendar'
import { AddButton, Empty, FormatTag, PageHeading } from '../components/ui'
import { recentSessions, shiftDate, summarize, weekStart } from '../data/analytics'
import { atLocalDate, localDate } from '../data/model'
import type { Session } from '../data/model'

const shortDate = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric', year: 'numeric' })
const monthDay = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' })

export function SessionRow({ session, onOpen }: { session: Session; onOpen: () => void }) {
  const date = atLocalDate(session.date)
  return <button className="session-row" onClick={onOpen}>
    <span className="session-date"><b>{date.getDate()}</b><span>{date.toLocaleDateString('en', { month: 'short' })}</span></span>
    <span className="session-summary"><strong>{session.title}</strong><span>{shortDate.format(date)}{session.location && <> <i /> <MapPin size={12} /> {session.location}</>}</span></span>
    <FormatTag format={session.format} />
    <span className="session-minutes">{session.minutes} min</span>
    <ArrowUpRight className="row-arrow" size={17} />
  </button>
}

export function Dashboard({ sessions, onNew, onSession, onJournal, onDate }: {
  sessions: Session[]; onNew: () => void; onSession: (session: Session) => void;
  onJournal: () => void; onDate: (date: string) => void
}) {
  const summary = summarize(sessions)
  const today = new Date()
  const monday = weekStart(today)
  const weekly = summarize(sessions.filter(session => session.date >= localDate(monday) && session.date <= localDate(today)))
  const thisWeek = weekly.sessions
  const goal = 2
  const stats = [
    { label: 'Training sessions', value: summary.sessions, detail: 'All logged sessions', icon: CalendarDays },
    { label: 'Training hours', value: new Intl.NumberFormat('en', { maximumFractionDigits: 1 }).format(summary.minutes / 60), detail: 'Total time on the mats', icon: Clock3 },
    { label: 'Rolling rounds', value: summary.rounds, detail: `${summary.detailedRounds} with round details`, icon: Layers3 },
    { label: 'Submissions landed', value: summary.finishes, detail: `From ${summary.attempts} recorded attempts`, icon: Target },
  ]

  return <>
    <PageHeading title="Dashboard" description="Your training, at a glance."
      action={<div className="dashboard-date"><CalendarDays size={15} />{today.toLocaleDateString('en', { weekday: 'long', month: 'long', day: 'numeric' })}</div>} />
    <section className="hero">
      <div className="hero-content">
        <div className="hero-kicker"><span /> YOUR JIU-JITSU JOURNAL</div>
        <h2>Every roll <em>counts.</em></h2>
        <p>Track your rounds, reflect on your training,<br className="desktop-only" /> and build a better game.</p>
        <AddButton onClick={onNew}>Log session</AddButton>
      </div>
    </section>
    <div className="stat-grid" aria-label="Training totals">
      {stats.map(({ label, value, detail, icon: Icon }) => <section className="panel stat" key={label}>
        <div className="stat-top"><span className="metric-icon"><Icon size={19} strokeWidth={1.8} /></span><h2>{label}</h2></div>
        <strong>{value}</strong><p>{detail}</p>
      </section>)}
    </div>
    <div className="dashboard-grid">
      <Attendance sessions={sessions} />
      <section className="panel weekly">
        <div className="panel-header"><div><h2>Weekly goal</h2><p>{monthDay.format(monday)} – {monthDay.format(shiftDate(monday, 6))}</p></div><div className="metric-icon"><Flame size={21} /></div></div>
        <div className="goal-total"><strong>{thisWeek}</strong><span> / {goal} sessions</span></div>
        <div className="goal-track" role="progressbar" aria-label="Weekly sessions goal" aria-valuemin={0} aria-valuemax={goal} aria-valuenow={Math.min(thisWeek, goal)}>
          <span style={{ width: `${Math.min(100, 100 * thisWeek / goal)}%` }} />
        </div>
        <p className="goal-copy">{thisWeek >= goal ? 'Weekly goal reached' : `${goal - thisWeek} more ${goal - thisWeek === 1 ? 'session' : 'sessions'} to reach your goal`}</p>
        <div className="weekly-divider" />
        <div className="weekly-metric"><span><ArrowUpRight size={16} /> Submissions landed</span><strong>{weekly.finishes}</strong></div>
        <div className="weekly-metric"><span><ArrowDownRight size={16} /> Submissions conceded</span><strong>{weekly.conceded}</strong></div>
      </section>
      <section className="panel recent">
        <div className="panel-header"><div><h2>Recent sessions</h2><p>Your latest time on the mats</p></div>
          <button className="text-button" onClick={onJournal}>View journal <ArrowRight size={15} /></button></div>
        {sessions.length ? <div className="session-list">{recentSessions(sessions).slice(0, 4).map(session =>
          <SessionRow key={session.id} session={session} onOpen={() => onSession(session)} />)}</div>
          : <Empty icon={<BookOpen size={22} />} title="No sessions yet">Your logged sessions will appear here.</Empty>}
      </section>
      <Calendar sessions={sessions} onDate={onDate} />
    </div>
  </>
}
