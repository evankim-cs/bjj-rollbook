import { useRef, useState } from 'react'
import { Download, HardDrive, Upload } from 'lucide-react'
import { Confirm, ErrorMessage, PageHeading } from '../components/ui'
import { parseBackup, storageKey } from '../data/storage'
import type { Journal } from '../data/model'
import { localDate } from '../data/model'

function download(text: string, filename: string) {
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }))
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function Settings({ personal, demo, onSwitch, onImport, storageError }: {
  personal: Journal; demo: boolean; onSwitch: (demo: boolean) => void; onImport: (data: Journal) => void; storageError: string
}) {
  const input = useRef<HTMLInputElement>(null)
  const [candidate, setCandidate] = useState<Journal | null>(null)
  const [feedback, setFeedback] = useState({ error: '', success: '' })
  return <>
    <PageHeading title="Settings" description="Manage your journal, backups, and demo view." />
    <div className="settings-grid">
      <section className="panel settings-card">
        <span className="metric-icon"><HardDrive size={20} /></span><h2>Data and privacy</h2>
        <p>Your personal journal lives in this browser on this device. Export backups before clearing site data or switching devices. Keep exported files private.</p>
        <div className="settings-actions">
          <button className="button secondary" disabled={!!storageError}
            onClick={() => {
              download(JSON.stringify(personal, null, 2), `rollbook-${localDate()}.json`)
              setFeedback({ error: '', success: 'Personal backup downloaded.' })
            }}><Download size={17} />Export JSON</button>
          <button className="button secondary" onClick={() => input.current?.click()}><Upload size={17} />Import JSON</button>
          {storageError && <button className="button secondary" onClick={() => {
            try {
              const raw = localStorage.getItem(storageKey)
              if (!raw) throw new Error('No existing journal data is available.')
              download(raw, 'rollbook-recovery.json')
            } catch (error) {
              setFeedback({ error: error instanceof Error ? error.message : 'Recovery export failed.', success: '' })
            }
          }}><Download size={17} />Download recovery data</button>}
          <input hidden ref={input} type="file" accept=".json,application/json" onChange={async event => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            try {
              if (file.size > 25_000_000) throw new Error('This backup exceeds the 25 MB import limit.')
              setCandidate(parseBackup(await file.text()))
              setFeedback({ error: '', success: '' })
            } catch (failure) {
              setFeedback({ error: failure instanceof Error ? failure.message : 'Could not read the backup.', success: '' })
            }
          }} />
        </div>
        <ErrorMessage message={feedback.error} />{feedback.success && <p role="status" className="success-message">{feedback.success}</p>}
      </section>
      <section className="panel settings-card">
        <h2>Journal view</h2>
        <p>Demo mode shows a fictional journal for exploring the app. Your personal journal has its own records and analytics.</p>
        <button className="button secondary" onClick={() => onSwitch(!demo)}>{demo ? 'Open my journal' : 'Explore the demo'}</button>
      </section>
    </div>
    {candidate && <Confirm title="Replace your personal journal?" action="Replace journal" onClose={() => setCandidate(null)} onConfirm={() => {
      try { onImport(candidate); setFeedback({ error: '', success: 'Backup restored to your personal journal.' }) }
      catch (failure) { setFeedback({ error: failure instanceof Error ? failure.message : 'Could not save the backup on this device.', success: '' }) }
      setCandidate(null)
    }}>This backup holds {candidate.sessions.length} sessions, {candidate.partners.length} partners, and {candidate.techniques.length} techniques. Importing replaces all personal records on this device.</Confirm>}
  </>
}
