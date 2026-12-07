import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { localDate } from '../data/model'
import type { Session } from '../data/model'

export function Calendar({ sessions, onDate }: { sessions: Session[]; onDate: (date: string) => void }) {
  const [month, setMonth] = useState(() => new Date(new Date().getFullYear(), new Date().getMonth(), 1, 12))
  const today = localDate()
  const leading = (month.getDay() + 6) % 7
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const monthLabel = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' }).format(month)
  const move = (offset: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + offset, 1, 12))

  return <section className="panel calendar">
    <div className="panel-header"><div><h2>Training calendar</h2><p>{monthLabel}</p></div>
      <div className="inline">
        <button className="icon-button" aria-label="Previous month" onClick={() => move(-1)}><ChevronLeft size={17} /></button>
        <button className="icon-button" aria-label="Next month" onClick={() => move(1)}><ChevronRight size={17} /></button>
      </div>
    </div>
    <div className="calendar-grid">
      {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((day, index) => <span key={index} className="weekday">{day}</span>)}
      {Array.from({ length: leading }, (_, index) => <span key={`blank-${index}`} />)}
      {Array.from({ length: days }, (_, index) => {
        const day = index + 1
        const date = localDate(new Date(month.getFullYear(), month.getMonth(), day, 12))
        const count = sessions.filter(session => session.date === date).length
        const classes = `calendar-day ${date === today ? 'today' : ''} ${count ? 'has-session' : ''}`
        return count
          ? <button key={date} className={classes} onClick={() => onDate(date)} aria-label={`${monthLabel}, day ${day}, ${count} training sessions`}>{day}</button>
          : <span key={date} className={classes}>{day}</span>
      })}
    </div>
  </section>
}
