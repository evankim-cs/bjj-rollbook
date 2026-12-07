import { shiftDate, weekStart } from './analytics'
import { localDate } from './model'
import type { Journal, Partner, Round, Session, Technique } from './model'

function demoEntity(id: string, date: string) {
  const timestamp = `${date}T12:00:00.000Z`
  return { id: `demo-${id}`, createdAt: timestamp, updatedAt: timestamp }
}

export function demoJournal(now = new Date()): Journal {
  const today = localDate(now)
  const partners: Partner[] = [
    { ...demoEntity('morgan', today), name: 'Morgan Lee', belt: 'Purple', age: 31, weightKg: 76, style: 'Guard player', notes: 'Enjoys open guard exchanges.' },
    { ...demoEntity('drew', today), name: 'Drew Navarro', belt: 'Blue', age: 27, weightKg: 68, style: 'Pressure passer', notes: '' },
    { ...demoEntity('casey', today), name: 'Casey Blake', belt: 'Brown', age: 35, weightKg: 89, style: 'Top control', notes: '' },
    { ...demoEntity('sam', today), name: 'Sam Ellis', belt: 'White', age: 29, weightKg: 81, style: 'Wrestling', notes: '' },
  ]
  const techniques: Technique[] = [
    { name: 'De La Riva', category: 'Guard', notes: 'Control the far sleeve before changing angles.' },
    { name: 'Spider Guard', category: 'Guard', notes: '' },
    { name: 'X-Guard', category: 'Guard', notes: '' },
    { name: 'Butterfly Guard', category: 'Guard', notes: '' },
    { name: 'Tripod sweep', category: 'Sweep', notes: '' },
    { name: 'Armbar', category: 'Submission', notes: '' },
    { name: 'Triangle', category: 'Submission', notes: '' },
    { name: 'Rear Naked Choke', category: 'Submission', notes: '' },
    { name: 'Kimura', category: 'Submission', notes: '' },
    { name: 'Knee cut', category: 'Guard pass', notes: '' },
    { name: 'Elbow-knee escape', category: 'Escape', notes: '' },
  ].map((technique, index) => ({ ...technique, category: technique.category as Technique['category'], ...demoEntity(`tech-${index}`, today), video: '' }))
  const lastWeek = weekStart(now)
  const daysByWeek = [[0, 2], [0, 3, 5], [1, 4], [0, 2, 4, 6], [1, 3, 5], [1, 4], [0, 2, 4, 5, 6], [0, 3]]
  const schedule = Array.from({ length: 19 }, (_, index) => {
    const offset = index - 18
    const days = daysByWeek[(index + 5) % daysByWeek.length]
    return days.map(day => localDate(shiftDate(lastWeek, offset * 7 + day)))
  }).flat().filter(date => date <= today)
  const sessions: Session[] = schedule.map((date, index) => {
    const distance = schedule.length - index - 1
    const format = distance % 3 === 1 ? 'No-Gi' : 'Gi'
    const title = ['Evening Gi Class', 'No-Gi Open Mat', 'Gi Fundamentals', 'Competition Training'][distance % 4]
    const guard = techniques[index % 4].name
    const rounds: Round[] = Array.from({ length: 3 + index % 3 }, (_, roundIndex) => {
      const partner = partners[(index + roundIndex) % partners.length]
      const sweepAttempts = (index + roundIndex) % 3
      const submission = techniques[5 + ((index + roundIndex) % 4)].name
      const didSubmit = roundIndex === 0 && index % 2 === 0
      return {
        ...demoEntity(`round-${index}-${roundIndex}`, date), partnerId: partner.id, partnerName: partner.name,
        belt: partner.belt, age: partner.age, weightKg: partner.weightKg, style: partner.style,
        minutes: 5, guards: [guard],
        sweeps: sweepAttempts ? [{ name: 'Tripod sweep', guard, attempts: sweepAttempts, finishes: index % 2 }] : [],
        passes: roundIndex === 1 ? ['Knee cut'] : [],
        escapes: roundIndex === 2 ? ['Elbow-knee escape'] : [],
        submissions: roundIndex < 2 ? [{ name: submission, attempts: 1, finishes: Number(didSubmit) }] : [],
        conceded: (index + roundIndex) % 11 === 0 ? ['Armbar'] : [],
        successful: didSubmit ? 'Kept control through the transition.' : '',
        unsuccessful: '',
      }
    })
    return {
      ...demoEntity(`session-${index}`, date), date, title: title.includes('Gi') && (title.startsWith('No-Gi') !== (format === 'No-Gi'))
        ? `${format} Training` : title, format, minutes: [90, 60, 75, 90][distance % 4],
      location: 'Eastside Jiu-Jitsu', learned: [guard], practiced: [guard, 'Tripod sweep'],
      totalRounds: rounds.length, rounds,
      wentWell: 'Stayed composed through the guard exchanges.',
      wentWrong: '',
      improve: index % 3 === 0 ? 'Recover inside position before committing to the sweep.' : '',
      notes: 'Fictional example session.',
    }
  })
  return { version: 1, sessions, partners, techniques }
}
