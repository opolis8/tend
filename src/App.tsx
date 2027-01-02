import { useCallback, useEffect, useRef, useState } from 'react'
import { BarChart3, CalendarDays, Leaf, Plus, ShieldCheck, Sprout, type LucideIcon } from 'lucide-react'
import { habitStyle } from './components/ui'
import { DataModal } from './pages/DataModal'
import { GardenPage } from './pages/GardenPage'
import { HabitForm } from './pages/HabitForm'
import { InsightsPage } from './pages/InsightsPage'
import { TodayPage } from './pages/TodayPage'
import { WelcomeModal } from './pages/WelcomeModal'
import { WeekPrint } from './components/WeekPrint'
import {
  createEmptyState,
  createSeedState,
  daySummary,
  getCheckin,
  habitCarePoints,
  plantStage,
  ICON_MAP,
  isDue,
  loadState,
  removeHabitFrom,
  saveState,
  setCheckinIn,
  setNoteIn,
  STAGE_LABELS,
  type Checkin,
  type Energy,
  type Habit,
  type TendState,
} from './lib/model'
import { todayKey, type DateKey } from './lib/dates'
import { backupReminderDue, copyExport, daysSinceBackup, noteBackupDone, snoozeBackupReminder } from './lib/backup'
import { downloadExport } from './lib/io'
import {
  dueReminders,
  loadReminderLog,
  notificationPermission,
  saveReminderLog,
  showHabitReminder,
  snoozeHabit,
} from './lib/reminders'
import { hasWelcomed, markWelcomed } from './lib/install'
import {
  adoptRemote,
  clearSyncConfig,
  createSyncConfig,
  joinSyncConfig,
  loadSyncConfig,
  runSyncOnce,
  saveSyncConfig,
  type SyncConfig,
} from './lib/sync'
import { todayKey, type DateKey } from './lib/dates'
import { hapticTap, playChime } from './lib/sound'

type Page = 'today' | 'garden' | 'insights'

/** A toast that can carry a short action, such as Undo. */
function ActionToast({
  message,
  id,
  actionLabel,
  onAction,
}: {
  message: string | null
  id?: number
  actionLabel?: string | null
  onAction?: (() => void) | null
}) {
  return (
    <div className="toast-wrap" aria-live="polite" aria-atomic="true">
      {message && (
        <div className="toast" key={id}>
          <Leaf size={15} aria-hidden="true" />
          <span>{message}</span>
          {actionLabel && onAction && (
            <button type="button" className="toast-action" onClick={onAction}>
              {actionLabel}
            </button>
          )}
        </div>
      )}
    </div>
  )
}

const NAV: { id: Page; label: string; icon: LucideIcon }[] = [
  { id: 'today', label: 'Today', icon: CalendarDays },
  { id: 'garden', label: 'Garden', icon: Sprout },
  { id: 'insights', label: 'Insights', icon: BarChart3 },
]

export function App() {
  const [today, setToday] = useState<DateKey>(() => todayKey())
  const [state, setState] = useState<TendState>(() => loadState())
  const [page, setPage] = useState<Page>('today')
  const [selectedDate, setSelectedDate] = useState<DateKey>(() => todayKey())
  const [habitModal, setHabitModal] = useState<{ habit: Habit | null } | null>(null)
  const [dataOpen, setDataOpen] = useState(false)
  const [welcomeOpen, setWelcomeOpen] = useState(() => !hasWelcomed())
  const [syncConfig, setSyncConfig] = useState<SyncConfig | null>(() => loadSyncConfig())
  const [syncBusy, setSyncBusy] = useState(false)
  const [syncNote, setSyncNote] = useState('')
  const [toast, setToast] = useState<{
    id: number
    message: string
    actionLabel?: string | null
    onAction?: (() => void) | null
  } | null>(null)
  const [backupDays, setBackupDays] = useState<number | null>(() => {
    const now = new Date()
    return backupReminderDue(state, now) ? daysSinceBackup(now) : null
  })

  const toastTimer = useRef<number | null>(null)
  const mainRef = useRef<HTMLElement>(null)
  const stateRef = useRef(state)
  stateRef.current = state
  const todayRef = useRef(today)
  const syncConfigRef = useRef<SyncConfig | null>(syncConfig)
  const syncingRef = useRef(false)

  const showToast = useCallback(
    (message: string, options?: { actionLabel?: string; onAction?: () => void; duration?: number }) => {
      setToast({
        id: Date.now(),
        message,
        actionLabel: options?.actionLabel ?? null,
        onAction: options?.onAction ?? null,
      })
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
      toastTimer.current = window.setTimeout(() => setToast(null), options?.duration ?? 2800)
    },
    [],
  )

  // A short undo window for actions that throw something away.
  const undoToast = useCallback(
    (message: string, previous: TendState) => {
      showToast(message, {
        actionLabel: 'Undo',
        duration: 8000,
        onAction: () => {
          setState(previous)
          showToast('Undone. Nothing was lost.')
        },
      })
    },
    [showToast],
  )

  // Optional sync: record removed habit ids so the delete reaches other devices.
  const recordDeletedHabits = useCallback((ids: string[]) => {
    const config = syncConfigRef.current
    if (!config || ids.length === 0) return
    const tombstones = { ...config.tombstones }
    const now = Date.now()
    for (const id of ids) tombstones[id] = now
    const updated = { ...config, tombstones }
    saveSyncConfig(updated)
    syncConfigRef.current = updated
    setSyncConfig(updated)
  }, [])

  const runSync = useCallback(
    async (manual = false) => {
      const config = syncConfigRef.current
      if (!config || syncingRef.current) return
      syncingRef.current = true
      setSyncBusy(true)
      const attempt = await runSyncOnce(config, stateRef.current)
      syncingRef.current = false
      setSyncBusy(false)
      if (!attempt.ok) {
        setSyncNote(attempt.message)
        if (manual) showToast(attempt.message)
        return
      }
      const { config: nextConfig, state: nextState, outcome } = attempt.result
      saveSyncConfig(nextConfig)
      syncConfigRef.current = nextConfig
      setSyncConfig(nextConfig)
      if (nextState) setState(nextState)
      const message =
        outcome === 'pulled'
          ? 'Synced. Changes from your other device are here.'
          : outcome === 'merged'
            ? 'Synced. Both devices were joined and nothing was lost.'
            : outcome === 'pushed'
              ? 'Synced. Your garden was sent to your other devices.'
              : 'Synced. Everything is up to date.'
      if (outcome !== 'same') setSyncNote(message)
      if (manual) showToast(message)
    },
    [showToast],
  )

  const syncCode = syncConfig?.code ?? null

  // Keep "today" right when the clock passes midnight while Tend stays open.
  useEffect(() => {
    const syncDay = () => {
      const next = todayKey()
      const previous = todayRef.current
      if (next === previous) return
      todayRef.current = next
      setToday(next)
      setSelectedDate((selected) => (selected === previous ? next : selected))
    }
    syncDay()
    const timer = window.setInterval(syncDay, 30_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') syncDay()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])

  // Sync when sync is turned on, when the tab comes back, and after local edits.
  useEffect(() => {
    if (syncCode) void runSync(false)
  }, [syncCode, runSync])

  useEffect(() => {
    if (!syncCode) return
    const onVisible = () => {
      if (document.visibilityState === 'visible') void runSync(false)
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => document.removeEventListener('visibilitychange', onVisible)
  }, [syncCode, runSync])

  useEffect(() => {
    if (!syncCode) return
    const timer = window.setTimeout(() => void runSync(false), 2500)
    return () => window.clearTimeout(timer)
  }, [state, syncCode, runSync])

  useEffect(() => {
    saveState(state)
  }, [state])

  useEffect(
    () => () => {
      if (toastTimer.current !== null) window.clearTimeout(toastTimer.current)
    },
    [],
  )

  useEffect(() => {
    mainRef.current?.scrollTo(0, 0)
    window.scrollTo(0, 0)
  }, [page])

  // Gentle reminders: check while Tend is open. Once a day per habit at most.
  useEffect(() => {
    const checkReminders = () => {
      const now = new Date()
      const log = loadReminderLog()
      const due = dueReminders(stateRef.current, now, log)
      if (due.length === 0) return
      const today = todayKey()
      for (const habit of due) {
        log[habit.id] = today
        void showHabitReminder(habit)
      }
      saveReminderLog(log)
      if (notificationPermission() !== 'granted') {
        const first = due[0]
        showToast(
          due.length === 1
            ? `A gentle nudge: ${first.name} is waiting for a tiny step.`
            : `A gentle nudge: ${due.length} habits are waiting for a tiny step.`,
          {
            actionLabel: 'Snooze 30 min',
            duration: 8000,
            onAction: () => {
              snoozeHabit(loadReminderLog(), first.id, new Date())
              showToast('Okay. We will nudge you again in 30 minutes.')
            },
          },
        )
      }
    }

    checkReminders()
    const timer = window.setInterval(checkReminders, 30_000)
    const onVisible = () => {
      if (document.visibilityState === 'visible') checkReminders()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [showToast])

  const handleDownloadBackup = () => {
    downloadExport(stateRef.current)
    noteBackupDone(new Date())
    setBackupDays(null)
    showToast('Backup saved. Your garden is safe.')
  }

  const handleCopyBackup = async () => {
    if (await copyExport(stateRef.current, new Date())) {
      setBackupDays(null)
      showToast('Backup copied. Paste it somewhere safe.')
    } else {
      showToast('Could not copy. Use the download button instead.')
    }
  }

  const handleSnoozeBackup = () => {
    snoozeBackupReminder(new Date())
    setBackupDays(null)
    showToast('Okay. We will ask again tomorrow.')
  }

  const goToPage = (next: Page) => setPage(next)

  const goToToday = () => {
    setSelectedDate(today)
    setPage('today')
  }

  const handleCheckin = (habit: Habit, value: Checkin) => {
    const current = getCheckin(state, selectedDate, habit.id)
    const next = current === value ? null : value
    const previousPoints = habitCarePoints(state, habit.id)
    let delta = 0
    if (next === 'full') delta = current === 'tiny' ? 0.5 : current === 'full' ? 0 : 1
    else if (next === 'tiny') delta = current === 'full' ? -0.5 : current === 'tiny' ? 0 : 0.5
    else delta = current === 'full' ? -1 : current === 'tiny' ? -0.5 : 0
    const newPoints = Math.max(0, previousPoints + delta)
    const previousStage = plantStage(previousPoints)
    const newStage = plantStage(newPoints)
    setState((previous) => setCheckinIn(previous, selectedDate, habit.id, next))

    if (newStage > previousStage) {
      showToast(`${habit.name} bloomed into ${STAGE_LABELS[newStage]}.`)
      playChime()
      hapticTap()
    } else if (next === 'tiny') showToast('Tiny step logged. That counts.')
    else if (next === 'full') showToast('Tended. A little more growth.')
    else showToast('Check-in removed.')
  }

  const handleEnergy = (energy: Energy) => {
    setState((previous) => ({
      ...previous,
      energyByDate: { ...previous.energyByDate, [selectedDate]: energy },
    }))
    if (energy === 'low') showToast('Low energy noted. Tiny steps are plenty today.')
  }

  const handleNote = (date: DateKey, text: string) => {
    setState((previous) => setNoteIn(previous, date, text))
  }

  const saveHabit = (habit: Habit) => {
    const saved: Habit = { ...habit, updatedAt: new Date().toISOString() }
    const wasEditing = habitModal?.habit != null
    setState((previous) => {
      const exists = previous.habits.some((item) => item.id === saved.id)
      return {
        ...previous,
        habits: exists
          ? previous.habits.map((item) => (item.id === saved.id ? saved : item))
          : [...previous.habits, saved],
      }
    })
    setHabitModal(null)

    if (wasEditing) showToast('Changes saved. Your garden is up to date.')
    else if (isDue(habit, today)) showToast('Planted. A new thing to tend.')
    else showToast('Planted. It rests today and returns on its next due day.')
  }

  const deleteHabit = (habitId: string) => {
    const previous = stateRef.current
    recordDeletedHabits([habitId])
    setState((current) => removeHabitFrom(current, habitId))
    setHabitModal(null)
    undoToast('Habit removed. The rest of your garden is still here.', previous)
  }

  const archiveHabit = (habitId: string) => {
    const habit = stateRef.current.habits.find((item) => item.id === habitId)
    if (!habit) return
    setState((previous) => ({
      ...previous,
      habits: previous.habits.map((item) =>
        item.id === habitId ? { ...item, archivedOn: today, pausedFrom: undefined, pausedUntil: undefined } : item,
      ),
    }))
    setHabitModal(null)
    showToast(`${habit.name} is archived. Its history is safe in your garden.`)
  }

  const restoreHabit = (habitId: string) => {
    const habit = stateRef.current.habits.find((item) => item.id === habitId)
    if (!habit) return
    setState((previous) => ({
      ...previous,
      habits: previous.habits.map((item) => {
        if (item.id !== habitId) return item
        const restored = { ...item }
        delete restored.archivedOn
        return restored
      }),
    }))
    showToast(`${habit.name} is back in your garden.`)
  }

  const importState = (next: TendState) => {
    const previous = stateRef.current
    const keepIds = new Set(next.habits.map((habit) => habit.id))
    recordDeletedHabits(previous.habits.filter((habit) => !keepIds.has(habit.id)).map((habit) => habit.id))
    // Keep a safety file of the current garden before another one replaces it.
    downloadExport(previous)
    noteBackupDone(new Date())
    setState(next)
    setSelectedDate(today)
    setPage('today')
    setDataOpen(false)
    undoToast('Backup restored. The old garden was saved as a file.', previous)
  }

  const resetSample = () => {
    const previous = stateRef.current
    const next = createSeedState(today)
    const keepIds = new Set(next.habits.map((habit) => habit.id))
    recordDeletedHabits(previous.habits.filter((habit) => !keepIds.has(habit.id)).map((habit) => habit.id))
    setState(next)
    setSelectedDate(today)
    setPage('today')
    setDataOpen(false)
    undoToast('Sample garden loaded.', previous)
  }

  const clearAll = () => {
    const previous = stateRef.current
    recordDeletedHabits(previous.habits.map((habit) => habit.id))
    setState(createEmptyState())
    setSelectedDate(today)
    setPage('today')
    setDataOpen(false)
    undoToast('A clear page. Plant when you are ready.', previous)
  }

  const jumpToHabit = (habit: Habit) => {
    setSelectedDate(today)
    setPage('today')
    window.setTimeout(() => {
      document.getElementById(`habit-${habit.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 80)
  }

  const handleStartSync = async () => {
    const { config, passphrase } = await createSyncConfig()
    saveSyncConfig(config)
    syncConfigRef.current = config
    setSyncConfig(config)
    setSyncNote('Sync is on. Keep the code and passphrase safe.')
    void runSync(false)
    return { code: config.code, passphrase }
  }

  const handleJoinSync = async (codeInput: string, passphrase: string): Promise<string | null> => {
    try {
      const config = await joinSyncConfig(codeInput, passphrase)
      setSyncBusy(true)
      const attempt = await adoptRemote(config)
      setSyncBusy(false)
      if (!attempt.ok) return attempt.message
      const previous = stateRef.current
      const { config: nextConfig, state: nextState } = attempt.result
      if (nextState) {
        // Keep a safety file of the current garden before the shared one replaces it.
        downloadExport(previous)
        noteBackupDone(new Date())
        setState(nextState)
        setSelectedDate(todayRef.current)
        setBackupDays(null)
      }
      saveSyncConfig(nextConfig)
      syncConfigRef.current = nextConfig
      setSyncConfig(nextConfig)
      setSyncNote('Synced. This device now shares the garden.')
      return null
    } catch (error) {
      setSyncBusy(false)
      return error instanceof Error ? error.message : 'Could not join that sync.'
    }
  }

  const handleStopSync = () => {
    clearSyncConfig()
    syncConfigRef.current = null
    setSyncConfig(null)
    setSyncNote('')
    showToast('Sync is off on this device. Your garden stays here.')
  }

  const todaySummary = daySummary(state, today)
  const remaining = Math.max(0, todaySummary.due - todaySummary.done)

  return (
    <div className="app">
      <header className="mobile-top">
        <button type="button" className="brand brand-mobile" onClick={() => goToPage('today')} aria-label="Tend home">
          <span className="brand-mark" aria-hidden="true">
            <Sprout size={18} />
          </span>
          <span className="brand-name">
            tend<span>.</span>
          </span>
        </button>
        <button
          type="button"
          className="round-btn"
          onClick={() => setDataOpen(true)}
          aria-label="Your data and backups"
          title="Your data"
        >
          <ShieldCheck size={19} aria-hidden="true" />
        </button>
      </header>

      <div className="app-shell">
        <aside className="sidebar">
          <button type="button" className="brand" onClick={() => goToPage('today')} aria-label="Tend home">
            <span className="brand-mark" aria-hidden="true">
              <Sprout size={22} />
            </span>
            <span className="brand-text">
              <span className="brand-name">
                tend<span>.</span>
              </span>
              <small>a kinder habit garden</small>
            </span>
          </button>

          <nav className="side-nav" aria-label="Main navigation">
            {NAV.map((item) => {
              const Icon = item.icon
              const active = page === item.id
              return (
                <button
                  key={item.id}
                  type="button"
                  className={`nav-item${active ? ' is-active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  onClick={() => goToPage(item.id)}
                >
                  <Icon size={18} aria-hidden="true" />
                  <span>{item.label}</span>
                  {item.id === 'today' && remaining > 0 && (
                    <span className="nav-badge" aria-label={`${remaining} still to tend`}>
                      {remaining}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>

          <div className="side-section">
            <div className="side-head">
              <span className="section-kicker">Your garden</span>
              <span className="side-count">{state.habits.length}</span>
            </div>
            {state.habits.length === 0 ? (
              <p className="side-empty">Nothing planted yet.</p>
            ) : (
              <div className="side-habits">
                {state.habits.map((habit) => {
                  const Icon = ICON_MAP[habit.icon]
                  return (
                    <button
                      key={habit.id}
                      type="button"
                      className="side-habit"
                      style={habitStyle(habit.color)}
                      onClick={() => jumpToHabit(habit)}
                    >
                      <span className="side-habit-icon" aria-hidden="true">
                        <Icon size={14} strokeWidth={2} />
                      </span>
                      <span className="side-habit-name">{habit.name}</span>
                      {isDue(habit, today) && (
                        <span className="side-due-dot" title="Due today" aria-label="Due today" />
                      )}
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          <div className="sidebar-foot">
            <button type="button" className="btn btn-primary side-plant" onClick={() => setHabitModal({ habit: null })}>
              <Plus size={17} aria-hidden="true" />
              Plant a habit
            </button>
            <button type="button" className="side-data" onClick={() => setDataOpen(true)}>
              <ShieldCheck size={16} aria-hidden="true" />
              <span>Your data</span>
              <small>on this device</small>
            </button>
            <p className="side-motto">Small steps, tended daily.</p>
          </div>
        </aside>

        <main className="main" ref={mainRef}>
          <div className="page-wrap">
            {backupDays !== null && (
              <section className="backup-banner" aria-label="Backup reminder">
                <div className="backup-banner-text">
                  <strong>It has been {backupDays} days since your last backup.</strong>
                  <span>Your garden lives only in this browser. Save a copy to keep it safe.</span>
                </div>
                <div className="backup-banner-actions">
                  <button type="button" className="btn btn-primary btn-small" onClick={handleDownloadBackup}>
                    Download backup
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={handleCopyBackup}>
                    Copy backup
                  </button>
                  <button type="button" className="btn btn-ghost btn-small" onClick={handleSnoozeBackup}>
                    Not now
                  </button>
                </div>
              </section>
            )}
            {page === 'today' && (
              <TodayPage
                state={state}
                today={today}
                selectedDate={selectedDate}
                onSelectDate={setSelectedDate}
                onCheckin={handleCheckin}
                onEnergy={handleEnergy}
                onNote={handleNote}
                onEditHabit={(habit) => setHabitModal({ habit })}
                onNewHabit={() => setHabitModal({ habit: null })}
                onBackToToday={goToToday}
              />
            )}
            {page === 'garden' && (
              <GardenPage
                state={state}
                today={today}
                onEditHabit={(habit) => setHabitModal({ habit })}
                onNewHabit={() => setHabitModal({ habit: null })}
                onRestoreHabit={restoreHabit}
              />
            )}
            {page === 'insights' && (
              <InsightsPage state={state} today={today} onGoToday={goToToday} onToast={showToast} />
            )}

            <footer className="page-foot">
              <span>Tend · a kinder habit garden</span>
              <span>Private by design. Saved on this device.</span>
            </footer>
          </div>
        </main>
      </div>

      <nav className="mobile-nav" aria-label="Mobile navigation">
        <button
          type="button"
          className={`mobile-nav-item${page === 'today' ? ' is-active' : ''}`}
          aria-current={page === 'today' ? 'page' : undefined}
          onClick={() => goToPage('today')}
        >
          <CalendarDays size={20} aria-hidden="true" />
          <span>Today</span>
          {remaining > 0 && <span className="mobile-badge">{remaining}</span>}
        </button>
        <button
          type="button"
          className={`mobile-nav-item${page === 'garden' ? ' is-active' : ''}`}
          aria-current={page === 'garden' ? 'page' : undefined}
          onClick={() => goToPage('today')}
        >
          <Sprout size={20} aria-hidden="true" />
          <span>Garden</span>
        </button>
        <button
          type="button"
          className="mobile-plant"
          onClick={() => setHabitModal({ habit: null })}
          aria-label="Plant a habit"
        >
          <span className="mobile-plant-circle" aria-hidden="true">
            <Plus size={24} />
          </span>
          <span>Plant</span>
        </button>
        <button
          type="button"
          className={`mobile-nav-item${page === 'insights' ? ' is-active' : ''}`}
          aria-current={page === 'insights' ? 'page' : undefined}
          onClick={() => goToPage('insights')}
        >
          <BarChart3 size={20} aria-hidden="true" />
          <span>Insights</span>
        </button>
      </nav>

      {habitModal && (
        <HabitForm
          key={habitModal.habit?.id ?? 'new'}
          habit={habitModal.habit}
          today={today}
          onSave={saveHabit}
          onDelete={deleteHabit}
          onArchive={archiveHabit}
          onClose={() => setHabitModal(null)}
        />
      )}
      {dataOpen && (
        <DataModal
          state={state}
          onImport={importState}
          onResetSample={resetSample}
          onClearAll={clearAll}
          onBackupSaved={() => setBackupDays(null)}
          onClose={() => setDataOpen(false)}
          sync={{ enabled: syncConfig !== null, busy: syncBusy, message: syncNote, code: syncConfig?.code ?? null }}
          onStartSync={handleStartSync}
          onJoinSync={handleJoinSync}
          onSyncNow={() => void runSync(true)}
          onStopSync={handleStopSync}
        />
      )}

      <ActionToast
        message={toast?.message ?? null}
        id={toast?.id}
        actionLabel={toast?.actionLabel ?? null}
        onAction={toast?.onAction ?? null}
      />

      {page === 'insights' && <WeekPrint state={state} today={today} />}

      {welcomeOpen && (
        <WelcomeModal
          onClose={() => {
            markWelcomed()
            setWelcomeOpen(false)
          }}
        />
      )}
    </div>
  )
}
