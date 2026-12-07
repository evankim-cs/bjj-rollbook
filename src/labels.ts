// Shell copy lives here so locale dictionaries can replace it in a future release.
export const en = {
  dashboard: 'Dashboard',
  journal: 'Training Journal',
  partners: 'Training Partners',
  techniques: 'Technique Library',
  analytics: 'Analytics',
  settings: 'Settings',
  local: 'Stored on this device',
  logSession: 'Log session',
  demo: 'Demo mode',
  personal: 'My journal',
}

export type Page = 'dashboard' | 'journal' | 'partners' | 'techniques' | 'analytics' | 'settings'
export const pages: Page[] = ['dashboard', 'journal', 'partners', 'techniques', 'analytics', 'settings']
