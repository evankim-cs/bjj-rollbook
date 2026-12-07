import { lazy, Suspense, useState } from 'react'
import { ChartNoAxesColumn } from 'lucide-react'
import { attendance } from '../data/analytics'
import type { Session } from '../data/model'
import { Empty } from './ui'

const AttendanceChart = lazy(() => import('./AttendanceChart'))

export function Attendance({ sessions, title = 'Attendance trend' }: { sessions: Session[]; title?: string }) {
  const [period, setPeriod] = useState<'week' | 'month'>('week')
  const points = attendance(sessions, period, new Date(), period === 'week' ? 8 : 6)

  return <section className="panel attendance">
    <div className="panel-header">
      <div><h2>{title}</h2><p>Sessions by training format</p></div>
      <div className="segmented" aria-label="Attendance interval">
        <button aria-pressed={period === 'week'} onClick={() => setPeriod('week')}>Weekly</button>
        <button aria-pressed={period === 'month'} onClick={() => setPeriod('month')}>Monthly</button>
      </div>
    </div>
    {sessions.length ? <>
      <ul className="legend"><li><i />Gi</li><li><i />No-Gi</li></ul>
      <div className="chart"><Suspense fallback={null}><AttendanceChart points={points} period={period} /></Suspense></div>
    </> : <Empty icon={<ChartNoAxesColumn size={22} />} title="Your trend starts here">Log a session to see your attendance over time.</Empty>}
  </section>
}
