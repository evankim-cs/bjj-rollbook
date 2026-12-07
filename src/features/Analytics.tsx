import { useState } from 'react'
import { BarChart3, Target } from 'lucide-react'
import { Attendance } from '../components/Attendance'
import { Empty, PageHeading } from '../components/ui'
import { analyze, rate, shiftDate } from '../data/analytics'
import { localDate } from '../data/model'
import type { Session } from '../data/model'

function ResultBars({ title, description, rows, showRate = false }: {
  title: string; description: string; rows: { name: string; attempts: number; finishes: number }[]; showRate?: boolean
}) {
  const max = Math.max(1, ...rows.map(row => row.attempts))
  return <section className="panel analytic-panel">
    <div className="panel-header"><div><h2>{title}</h2><p>{description}</p></div></div>
    {rows.length ? <ul className="result-bars">{rows.map(row => {
      const percentage = rate(row.finishes, row.attempts)
      return <li key={row.name}>
        <div><strong>{row.name}</strong><span>{row.finishes}/{row.attempts}{showRate && ` · ${percentage}%`}</span></div>
        <div className="result-track" aria-hidden="true"><i style={{ width: `${showRate ? 100 : 100 * row.attempts / max}%` }} /><b style={{ width: `${showRate ? percentage : 100 * row.finishes / max}%` }} /></div>
      </li>
    })}</ul> : <Empty icon={<Target size={22} />} title="No attempts recorded">Add named attempts and outcomes to your round details.</Empty>}
  </section>
}

function Opponents({ title, rows }: { title: string; rows: ReturnType<typeof analyze>['belts'] }) {
  return <section className="panel analytic-panel">
    <div className="panel-header"><div><h2>{title}</h2><p>Submissions in detailed rounds</p></div></div>
    {rows.length ? <div className="table-scroll"><table className="analytics-table"><thead>
      <tr><th scope="col">Opponent</th><th scope="col">Rounds</th><th scope="col">Finishes / attempts</th><th scope="col">Conceded</th></tr>
    </thead><tbody>{rows.map(row => <tr key={row.name}><th scope="row">{row.name}</th><td>{row.rounds}</td><td>{row.finishes} / {row.attempts}</td><td>{row.conceded}</td></tr>)}</tbody></table></div>
      : <Empty icon={<BarChart3 size={22} />} title="No rounds in this period">Add round details to compare performance.</Empty>}
  </section>
}

export function Analytics({ sessions }: { sessions: Session[] }) {
  const [range, setRange] = useState('all')
  const [group, setGroup] = useState<'belts' | 'weights'>('belts')
  const today = new Date()
  const dates = new Intl.DateTimeFormat('en', { month: 'short', year: 'numeric' })
  const months = Array.from({ length: 6 }, (_, index) => {
    const start = new Date(today.getFullYear(), today.getMonth() + index - 5, 1, 12)
    const end = new Date(start.getFullYear(), start.getMonth() + 1, 1, 12)
    return { label: dates.format(start), start: localDate(start), end: localDate(end) }
  })
  const filtered = range === 'all' ? sessions : sessions.filter(session => session.date >= localDate(shiftDate(today, 1 - Number(range))) && session.date <= localDate(today))
  const data = analyze(filtered)
  const trends = months.map(month => ({
    ...month,
    rows: analyze(sessions.filter(session => session.date >= month.start && session.date < month.end))[group],
  }))
  const usageMax = Math.max(1, ...data.usage.map(item => item.rounds + item.sessions))

  return <>
    <PageHeading title="Analytics" description="See what you’re training and how it holds up in your rounds." />
    <Attendance sessions={sessions} title="Training frequency" />
    <div className="analytics-heading"><div><h2>Rolling performance</h2><p>Calculated from your recorded details.</p></div>
      <select aria-label="Performance date range" value={range} onChange={event => setRange(event.target.value)}>
        <option value="all">All time</option><option value="30">Last 30 days</option><option value="90">Last 90 days</option>
      </select>
    </div>
    <div className="analytics-grid">
      <ResultBars title="Sweep success by guard" description="Completed sweeps / attempts with a named guard" rows={data.guards} showRate />
      <ResultBars title="Submission attempts and finishes" description="Finishes / attempts by submission" rows={data.submissions} />
      <Opponents title="By opponent belt" rows={data.belts} />
      <Opponents title="By opponent weight" rows={data.weights} />
      <section className="panel analytic-panel">
        <div className="panel-header"><div><h2>Technique usage</h2><p>Rounds used and sessions marked as practiced</p></div></div>
        {data.usage.length ? <ul className="result-bars">{data.usage.map(item => <li key={item.name}>
          <div><strong>{item.name}</strong><span>{item.rounds} rounds · {item.sessions} sessions</span></div>
          <div className="result-track" aria-hidden="true"><i style={{ width: `${100 * (item.rounds + item.sessions) / usageMax}%` }} /><b style={{ width: `${100 * item.rounds / usageMax}%` }} /></div>
        </li>)}</ul> : <Empty icon={<BarChart3 size={22} />} title="No usage recorded">Log practiced techniques or add them to round details.</Empty>}
      </section>
      <section className="panel analytic-panel">
        <div className="panel-header"><div><h2>Areas to improve</h2><p>Your recent session reflections</p></div></div>
        {data.improvement.length ? <ul className="improvement">{data.improvement.slice(0, 8).map(item =>
          <li key={item.id}><p>{item.notes}</p><small>{item.title} · {item.date.toLocaleDateString('en', { dateStyle: 'medium' })}</small></li>
        )}</ul> : <Empty icon={<Target size={22} />} title="No improvement notes yet">Use the session reflection to capture what you want to work on.</Empty>}
      </section>
    </div>
    <section className="panel analytic-panel trend-panel">
      <div className="panel-header"><div><h2>Opponent trends</h2><p>Monthly finishes / attempts over the last six months</p></div>
        <select aria-label="Group opponent trend" value={group} onChange={event => setGroup(event.target.value as 'belts' | 'weights')}>
          <option value="belts">By belt</option><option value="weights">By weight</option>
        </select>
      </div>
      {trends.some(month => month.rows.length) ? <div className="table-scroll"><table className="analytics-table"><thead><tr>
        <th scope="col">Opponent</th>{trends.map(month => <th key={month.start} scope="col">{month.label}</th>)}
      </tr></thead><tbody>{[...new Set(trends.flatMap(month => month.rows.map(row => row.name)))].map(name =>
        <tr key={name}><th scope="row">{name}</th>{trends.map(month => {
          const row = month.rows.find(item => item.name === name)
          return <td key={month.start}>{row?.attempts ? `${row.finishes} / ${row.attempts}` : '—'}</td>
        })}</tr>
      )}</tbody></table></div> : <Empty icon={<BarChart3 size={22} />} title="No opponent trends yet">Log detailed rounds during this period to see monthly performance.</Empty>}
    </section>
  </>
}
